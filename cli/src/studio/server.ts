/**
 * Loopback HTTP server for the studio: serves specs, skills and design systems
 * over GET/HEAD and exposes the design editor's confined JSON write and AI routes.
 */
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { join, resolve } from "node:path";
import { EMBEDDED_DESIGN_PREVIEWS } from "../design-preview-data.js";
import { readDesignPreview } from "../design-preview.js";
import { getDesignSystemTemplates } from "../templates.js";
import {
  createDesignRepo,
  buildDesignReport,
  readDesignGallery,
  readProjectDesignFile,
  DesignGalleryError,
  ProjectDesignPathError,
} from "./design.js";
import {
  DesignError,
  createDesign,
  deleteDesign,
  deleteDesignAsset,
  duplicateDesign,
  listDesigns,
  readDesignAsset,
  readDesignDocument,
  readDesignFile,
  readDesignPreviewFile,
  uploadDesignAsset,
  writeDesignFile,
} from "./designs.js";
import { listSkillFiles, readSkillFile, SkillFileError } from "./skill-files.js";
import { buildSpecsTree, readSpecAsset, readSpecFile, SpecPathError } from "./specs.js";
import { discoverSkills } from "./skills.js";
import type {
  BlockNode,
  DesignAiAction,
  DesignAiHistoryMessage,
  DesignAiProviderId,
  DesignDocument,
  DesignPaletteToken,
  SkillFileRef,
  StudioOpenOptions,
  StudioServer,
} from "./types.js";
import { renderStudioHtml } from "./ui/document.js";
import { openBrowser } from "./open-browser.js";

const HOST = "127.0.0.1";
const MAX_BODY_BYTES = 10 * 1024 * 1024;
const AI_TIMEOUT_MS = 60_000;

const READ_ROUTES = new Set([
  "/",
  "/index.html",
  "/health",
  "/api/meta",
  "/api/skills",
  "/api/skills/files",
  "/api/skills/file",
  "/api/specs",
  "/api/specs/file",
  "/api/specs/asset",
  "/api/design",
  "/api/design/gallery",
]);

const DESIGN_ROUTE_METHODS: Record<string, string[]> = {
  "/api/designs": ["GET", "HEAD", "POST", "DELETE"],
  "/api/designs/duplicate": ["POST"],
  "/api/designs/file": ["GET", "HEAD", "PUT"],
  "/api/designs/asset": ["GET", "HEAD", "POST", "DELETE"],
  "/api/designs/ai": ["POST"],
};

const WRITE_METHODS = new Set(["POST", "PUT", "DELETE"]);

const LOOPBACK_HOSTNAMES = new Set(["127.0.0.1", "localhost", "[::1]"]);

function isAllowedHost(header: string | undefined, port: number): boolean {
  if (typeof header !== "string") return false;
  const value = header.trim().toLowerCase();
  if (value === "") return false;

  if (value.startsWith("[")) {
    const close = value.indexOf("]");
    if (close === -1) return false;
    const hostname = value.slice(0, close + 1);
    const rest = value.slice(close + 1);
    if (!LOOPBACK_HOSTNAMES.has(hostname)) return false;
    if (rest === "") return true;
    return rest.startsWith(":") && rest.slice(1) !== "" && rest.slice(1) === String(port);
  }

  const colon = value.lastIndexOf(":");
  const hostname = colon === -1 ? value : value.slice(0, colon);
  if (!LOOPBACK_HOSTNAMES.has(hostname)) return false;
  if (colon === -1) return true;
  const requestedPort = value.slice(colon + 1);
  return requestedPort !== "" && requestedPort === String(port);
}

function isAllowedOrigin(origin: string | undefined, port: number): boolean {
  if (origin === undefined) return true;
  const value = origin.trim().toLowerCase();
  return value === `http://127.0.0.1:${port}` || value === `http://localhost:${port}`;
}

function hasJsonContentType(header: string | string[] | undefined): boolean {
  if (typeof header !== "string") return false;
  return header.split(";")[0]?.trim().toLowerCase() === "application/json";
}

const SECURITY_BASE_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Opener-Policy": "same-origin",
};

const SECURITY_HEADERS: Record<string, string> = {
  ...SECURITY_BASE_HEADERS,
  "Content-Security-Policy": [
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
    "img-src 'self' data:",
    "style-src 'unsafe-inline'",
    "script-src 'unsafe-inline'",
    "connect-src 'self'",
    "frame-src 'self'",
  ].join("; "),
};

const GALLERY_CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "script-src 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");

const PROJECT_DESIGN_CSP = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");

const SPEC_ERROR_STATUS: Record<string, number> = {
  invalid: 400,
  outside: 403,
  missing: 404,
  unsupported: 415,
};

const PROJECT_DESIGN_ERROR_STATUS: Record<string, number> = {
  invalid: 400,
  outside: 403,
  missing: 404,
  unsupported: 415,
};

const SKILL_ERROR_STATUS = SPEC_ERROR_STATUS;

const DESIGN_ERROR_STATUS: Record<string, number> = {
  invalid: 400,
  missing: 404,
};

const DESIGN_EDITOR_ERROR_STATUS: Record<string, number> = {
  invalid: 400,
  outside: 403,
  missing: 404,
  unsupported: 415,
  too_large: 413,
};

const BLOCK_TYPES = new Set([
  "section",
  "container",
  "heading",
  "text",
  "button",
  "input",
  "card",
  "image",
  "divider",
]);

class BodyError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "BodyError";
    this.code = code;
    this.status = status;
  }
}

class AiProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiProviderError";
  }
}

class AiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiConfigError";
  }
}

interface AiProviderConfig {
  name: DesignAiProviderId;
  apiKey: string;
  baseUrl: string;
  model: string;
}

const AI_CONFIG_FIELD_MAX = 4096;
const AI_PROVIDER_IDS = new Set<DesignAiProviderId>([
  "openai",
  "anthropic",
  "openrouter",
  "compatible",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    ...SECURITY_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
  });
  response.end(payload);
}

function sendHtml(response: ServerResponse, html: string): void {
  response.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": Buffer.byteLength(html),
    "Cache-Control": "no-store",
  });
  response.end(html);
}

function sendGalleryHtml(response: ServerResponse, html: string): void {
  const payload = Buffer.from(html, "utf8");
  response.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Security-Policy": GALLERY_CSP,
    "X-Frame-Options": "SAMEORIGIN",
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": payload.length,
    "Cache-Control": "no-store",
  });
  response.end(payload);
}

function sendAsset(
  response: ServerResponse,
  asset: { contentType: string; data: Uint8Array }
): void {
  const payload = Buffer.from(asset.data);
  response.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Type": asset.contentType,
    "Content-Length": payload.length,
    "Cache-Control": "no-store",
  });
  response.end(payload);
}

function sendProjectDesignFile(
  response: ServerResponse,
  file: { contentType: string; html: boolean; data: Uint8Array }
): void {
  const payload = Buffer.from(file.data);
  if (file.html) {
    response.writeHead(200, {
      ...SECURITY_BASE_HEADERS,
      "X-Frame-Options": "SAMEORIGIN",
      "Content-Security-Policy": PROJECT_DESIGN_CSP,
      "Content-Type": file.contentType,
      "Content-Length": payload.length,
      "Cache-Control": "no-store",
    });
  } else {
    response.writeHead(200, {
      ...SECURITY_BASE_HEADERS,
      "Content-Type": file.contentType,
      "Content-Length": payload.length,
      "Cache-Control": "no-store",
    });
  }
  response.end(payload);
}

function sendText(response: ServerResponse, status: number, text: string): void {
  response.writeHead(status, {
    ...SECURITY_HEADERS,
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(text),
    "Cache-Control": "no-store",
  });
  response.end(text);
}

function sendDesignError(response: ServerResponse, error: unknown): boolean {
  if (!(error instanceof DesignError)) return false;
  sendJson(response, DESIGN_EDITOR_ERROR_STATUS[error.code] ?? 400, {
    error: error.message,
    code: error.code,
  });
  return true;
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  let exceeded = false;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    if (exceeded) continue;
    total += buffer.length;
    if (total > MAX_BODY_BYTES) {
      exceeded = true;
      chunks.length = 0;
      continue;
    }
    chunks.push(buffer);
  }
  if (exceeded) {
    throw new BodyError(413, "too_large", "El cuerpo JSON supera el límite de 10 MB.");
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (raw.trim() === "") return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    throw new BodyError(400, "invalid_json", "JSON inválido.");
  }
}

function allowedMethodsFor(pathname: string): string[] | null {
  if (
    READ_ROUTES.has(pathname) ||
    pathname.startsWith("/design-project/") ||
    pathname.startsWith("/design-preview/")
  ) {
    return ["GET", "HEAD"];
  }
  return DESIGN_ROUTE_METHODS[pathname] ?? null;
}

function resolveAiProvider(): AiProviderConfig | null {
  const fwinitKey = process.env.FWINIT_AI_API_KEY?.trim();
  if (fwinitKey) {
    return {
      name: "openai",
      apiKey: fwinitKey,
      baseUrl: process.env.FWINIT_AI_BASE_URL?.trim() || "https://api.openai.com/v1",
      model: process.env.FWINIT_AI_MODEL?.trim() || "gpt-4o-mini",
    };
  }
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    return {
      name: "openai",
      apiKey: openaiKey,
      baseUrl: process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
      model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    };
  }
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (anthropicKey) {
    return {
      name: "anthropic",
      apiKey: anthropicKey,
      baseUrl: "https://api.anthropic.com/v1/messages",
      model: process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest",
    };
  }
  return null;
}

function readAiConfigField(
  record: Record<string, unknown>,
  field: "provider" | "apiKey" | "model" | "baseUrl"
): string | undefined {
  const value = record[field];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") {
    throw new AiConfigError(`El campo ${field} de configuración de IA debe ser string.`);
  }
  if (value.length > AI_CONFIG_FIELD_MAX) {
    throw new AiConfigError(`El campo ${field} de configuración de IA supera 4 KB.`);
  }
  return value.trim();
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function resolveRequestAiProvider(
  body: Record<string, unknown>
): AiProviderConfig | null {
  const rawProvider = readAiConfigField(body, "provider");
  const apiKey = readAiConfigField(body, "apiKey") ?? "";
  const rawModel = readAiConfigField(body, "model");
  const rawBaseUrl = readAiConfigField(body, "baseUrl");
  if (apiKey === "") return null;
  const providerId =
    rawProvider === undefined || rawProvider === "" ? "openai" : rawProvider;
  if (!AI_PROVIDER_IDS.has(providerId as DesignAiProviderId)) {
    throw new AiConfigError("Proveedor de IA inválido.");
  }
  const provider = providerId as DesignAiProviderId;
  const baseUrlInput =
    rawBaseUrl === undefined || rawBaseUrl === "" ? undefined : rawBaseUrl;
  if (baseUrlInput !== undefined && !isHttpUrl(baseUrlInput)) {
    throw new AiConfigError(
      "La baseUrl del proveedor de IA debe ser una URL http o https válida."
    );
  }
  const modelInput =
    rawModel === undefined || rawModel === "" ? undefined : rawModel;
  if (provider === "compatible") {
    if (baseUrlInput === undefined) {
      throw new AiConfigError("El proveedor compatible requiere baseUrl.");
    }
    if (modelInput === undefined) {
      throw new AiConfigError("El proveedor compatible requiere model.");
    }
    return { name: provider, apiKey, baseUrl: baseUrlInput, model: modelInput };
  }
  if (provider === "anthropic") {
    return {
      name: provider,
      apiKey,
      baseUrl: baseUrlInput ?? "https://api.anthropic.com/v1",
      model:
        modelInput ??
        (process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest"),
    };
  }
  if (provider === "openrouter") {
    return {
      name: provider,
      apiKey,
      baseUrl: baseUrlInput ?? "https://openrouter.ai/api/v1",
      model: modelInput ?? "openai/gpt-4o-mini",
    };
  }
  return {
    name: "openai",
    apiKey,
    baseUrl:
      baseUrlInput ??
      (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1"),
    model:
      modelInput ?? (process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini"),
  };
}

function anthropicMessagesUrl(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/+$/g, "");
  return trimmed.endsWith("/messages") ? trimmed : `${trimmed}/messages`;
}

interface DesignSystemPreviewMeta {
  title: string;
  palette: DesignPaletteToken[];
  fontFamily: string;
}

async function previewMetaForSystem(
  id: string,
  repoRoot: string | null
): Promise<DesignSystemPreviewMeta | null> {
  const embedded = EMBEDDED_DESIGN_PREVIEWS[id];
  const template = getDesignSystemTemplates().find(
    (entry) => entry.folder.toLowerCase() === id
  );
  if (embedded) {
    return {
      title: embedded.title,
      palette: embedded.palette.map((entry) => ({ ...entry })),
      fontFamily: embedded.fontFamily,
    };
  }
  if (!template) return null;
  const preview = await readDesignPreview(repoRoot ?? undefined, template);
  if (preview.palette.length === 0 && !preview.fontFamily) return null;
  return {
    title: preview.title,
    palette: preview.palette.map((entry) => ({ ...entry })),
    fontFamily: preview.fontFamily ?? "",
  };
}

interface DesignSystemAiContext {
  id: string;
  name: string;
  palette: DesignPaletteToken[];
  fontFamily: string;
}

async function designSystemAiContext(
  designSystem: string | null,
  repoRoot: string | null
): Promise<DesignSystemAiContext | null> {
  if (!designSystem) return null;
  const id = designSystem.trim().toLowerCase();
  if (!id) return null;
  const template = getDesignSystemTemplates().find(
    (entry) => entry.folder.toLowerCase() === id
  );
  const embedded = EMBEDDED_DESIGN_PREVIEWS[id];
  if (embedded) {
    return {
      id,
      name: template?.name ?? id,
      palette: embedded.palette.map((entry) => ({ ...entry })),
      fontFamily: embedded.fontFamily,
    };
  }
  if (!template) return null;
  const preview = await readDesignPreview(repoRoot ?? undefined, template);
  return {
    id,
    name: template.name,
    palette: preview.palette.map((entry) => ({ ...entry })),
    fontFamily: preview.fontFamily ?? "",
  };
}

function buildDesignAiSystemPrompt(options: {
  designName: string;
  designSystemId: string | null;
  designSystem: DesignSystemAiContext | null;
  blocks: BlockNode[];
  assets: Array<{ path: string; bytes: number }>;
  stylesCss: string;
  selectionId: string | null;
}): string {
  const palette =
    options.designSystem && options.designSystem.palette.length > 0
      ? options.designSystem.palette
          .map(
            (entry) => `- ${entry.token} = ${entry.hex} (usar var(${entry.token}))`
          )
          .join("\n")
      : "- (sin tokens definidos)";
  const fontFamily = options.designSystem?.fontFamily
    ? options.designSystem.fontFamily
    : "(sin tipografía definida)";
  const assets =
    options.assets.length > 0
      ? options.assets.map((asset) => `- ${asset.path} (${asset.bytes} bytes)`).join("\n")
      : "- (sin assets)";
  const selection = options.selectionId ?? "(ninguna)";
  const styles =
    options.stylesCss.trim() === ""
      ? "(vacío)"
      : options.stylesCss.slice(0, 8000);
  const systemId = options.designSystemId ?? "(ninguno)";
  return [
    "Sos un diseñador de UI experto y design engineer. Creás y editás interfaces HTML/CSS responsive basadas en bloques y en el sistema de diseño elegido.",
    "Respondé ÚNICAMENTE con un objeto JSON estricto con la forma { \"message\": string, \"actions\": DesignAiAction[] }. No agregues markdown, comillas triples, texto fuera del JSON ni comentarios.",
    "Tipos de bloque permitidos: \"section\", \"container\", \"heading\", \"text\", \"button\", \"input\", \"card\", \"image\", \"divider\".",
    "BlockNode = { \"id\": string, \"type\": uno de los tipos permitidos, \"text\"?: string, \"src\"?: string, \"alt\"?: string, \"children\"?: BlockNode[], \"style\"?: Record<string, string> }.",
    "style es un objeto de declaraciones CSS como Record<string,string> (por ejemplo { \"color\": \"var(--primary)\", \"padding\": \"1rem\" }); para colores usá tokens del sistema de diseño con var(--token).",
    "Acciones permitidas en actions: {\"type\":\"set_blocks\",\"blocks\":BlockNode[]}, {\"type\":\"insert_block\",\"parentId\":string|null,\"index\"?:number,\"block\":BlockNode}, {\"type\":\"update_block\",\"id\":string,\"patch\":{\"text\"?:string,\"style\"?:Record<string,string>,\"src\"?:string,\"alt\"?:string}}, {\"type\":\"delete_block\",\"id\":string}.",
    "Conservá los ids de los bloques existentes y una estructura BlockNode válida; no inventes tipos ni acciones fuera de las permitidas.",
    "El campo message debe ser breve, claro y en el idioma del usuario.",
    "",
    "Contexto del diseño:",
    `Nombre del diseño: ${options.designName}`,
    `Sistema de diseño: ${systemId}${options.designSystem ? ` (${options.designSystem.name})` : ""}`,
    "Paleta del sistema de diseño:",
    palette,
    `Tipografía: ${fontFamily}`,
    `Bloques actuales (design.json): ${JSON.stringify(options.blocks)}`,
    "Archivos del diseño: design.json, index.html, styles.css",
    "Assets:",
    assets,
    `Selección actual (id de bloque): ${selection}`,
    "styles.css actual:",
    styles,
  ].join("\n");
}

async function callAiProvider(
  config: AiProviderConfig,
  systemPrompt: string,
  messages: DesignAiHistoryMessage[]
): Promise<string> {
  if (config.name === "anthropic") {
    let response: Response;
    try {
      response = await fetch(anthropicMessagesUrl(config.baseUrl), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": config.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: config.model,
          max_tokens: 2000,
          temperature: 0.4,
          system: systemPrompt,
          messages,
        }),
        signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      });
    } catch {
      throw new AiProviderError("No se pudo contactar al proveedor de IA.");
    }
    if (!response.ok) {
      throw new AiProviderError(
        `El proveedor de IA respondió con HTTP ${response.status}.`
      );
    }
    const data = (await response.json().catch(() => null)) as {
      content?: Array<{ type?: unknown; text?: unknown }>;
    } | null;
    const text = Array.isArray(data?.content)
      ? data.content
          .filter(
            (block) => block?.type === "text" && typeof block.text === "string"
          )
          .map((block) => block.text as string)
          .join("")
      : "";
    if (text === "") {
      throw new AiProviderError("El proveedor de IA devolvió una respuesta vacía.");
    }
    return text;
  }

  const url = `${config.baseUrl.replace(/\/+$/g, "")}/chat/completions`;
  const headers: Record<string, string> = {
    "content-type": "application/json",
    authorization: `Bearer ${config.apiKey}`,
  };
  if (config.name === "openrouter") {
    headers["HTTP-Referer"] = "http://127.0.0.1";
    headers["X-Title"] = "fwinit studio";
  }
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: config.model,
        max_tokens: 2000,
        temperature: 0.4,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
  } catch {
    throw new AiProviderError("No se pudo contactar al proveedor de IA.");
  }
  if (!response.ok) {
    throw new AiProviderError(
      `El proveedor de IA respondió con HTTP ${response.status}.`
    );
  }
  const data = (await response.json().catch(() => null)) as {
    choices?: Array<{ message?: { content?: unknown } }>;
  } | null;
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content === "") {
    throw new AiProviderError("El proveedor de IA devolvió una respuesta inválida.");
  }
  return content;
}

function sanitizeBlock(value: unknown, depth = 0): BlockNode | null {
  if (depth > 50 || !isRecord(value)) return null;
  if (typeof value.id !== "string" || value.id.trim() === "") return null;
  if (typeof value.type !== "string" || !BLOCK_TYPES.has(value.type)) return null;
  const block: BlockNode = {
    id: value.id,
    type: value.type as BlockNode["type"],
  };
  if (typeof value.text === "string") block.text = value.text;
  if (typeof value.src === "string") block.src = value.src;
  if (typeof value.alt === "string") block.alt = value.alt;
  if (Array.isArray(value.children)) {
    const children: BlockNode[] = [];
    for (const child of value.children) {
      const sanitized = sanitizeBlock(child, depth + 1);
      if (sanitized === null) return null;
      children.push(sanitized);
    }
    block.children = children;
  }
  if (isRecord(value.style)) {
    const style: Record<string, string> = {};
    for (const [key, raw] of Object.entries(value.style)) {
      if (typeof raw === "string") style[key] = raw;
    }
    block.style = style;
  }
  return block;
}

function sanitizeBlockList(value: unknown): BlockNode[] | null {
  if (!Array.isArray(value)) return null;
  const blocks: BlockNode[] = [];
  for (const item of value) {
    const block = sanitizeBlock(item);
    if (block === null) return null;
    blocks.push(block);
  }
  return blocks;
}

function sanitizeAiAction(value: unknown): DesignAiAction | null {
  if (!isRecord(value) || typeof value.type !== "string") return null;
  if (value.type === "set_blocks") {
    const blocks = sanitizeBlockList(value.blocks);
    if (blocks === null) return null;
    return { type: "set_blocks", blocks };
  }
  if (value.type === "insert_block") {
    if (value.parentId !== null && typeof value.parentId !== "string") return null;
    const block = sanitizeBlock(value.block);
    if (block === null) return null;
    const action: DesignAiAction = {
      type: "insert_block",
      parentId: value.parentId,
      block,
    };
    if (value.index !== undefined) {
      if (
        typeof value.index !== "number" ||
        !Number.isInteger(value.index) ||
        value.index < 0
      ) {
        return null;
      }
      action.index = value.index;
    }
    return action;
  }
  if (value.type === "update_block") {
    if (typeof value.id !== "string" || value.id.trim() === "") return null;
    if (!isRecord(value.patch)) return null;
    const patch: { text?: string; style?: Record<string, string>; src?: string; alt?: string } = {};
    let hasPatch = false;
    if (value.patch.text !== undefined) {
      if (typeof value.patch.text !== "string") return null;
      patch.text = value.patch.text;
      hasPatch = true;
    }
    if (value.patch.src !== undefined) {
      if (typeof value.patch.src !== "string") return null;
      patch.src = value.patch.src;
      hasPatch = true;
    }
    if (value.patch.alt !== undefined) {
      if (typeof value.patch.alt !== "string") return null;
      patch.alt = value.patch.alt;
      hasPatch = true;
    }
    if (value.patch.style !== undefined) {
      if (!isRecord(value.patch.style)) return null;
      const style: Record<string, string> = {};
      for (const [key, raw] of Object.entries(value.patch.style)) {
        if (typeof raw !== "string") return null;
        style[key] = raw;
      }
      patch.style = style;
      hasPatch = true;
    }
    if (!hasPatch) return null;
    return { type: "update_block", id: value.id, patch };
  }
  if (value.type === "delete_block") {
    if (typeof value.id !== "string" || value.id.trim() === "") return null;
    return { type: "delete_block", id: value.id };
  }
  return null;
}

function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  const match = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (match && typeof match[1] === "string") return match[1].trim();
  return trimmed;
}

function parseDesignAiText(
  raw: string,
  provider: string
): { reply: string; actions: DesignAiAction[]; provider: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripCodeFences(raw));
  } catch {
    return { reply: raw, actions: [], provider };
  }
  if (
    !isRecord(parsed) ||
    typeof parsed.message !== "string" ||
    !Array.isArray(parsed.actions)
  ) {
    return { reply: raw, actions: [], provider };
  }
  const actions: DesignAiAction[] = [];
  for (const candidate of parsed.actions) {
    const action = sanitizeAiAction(candidate);
    if (action !== null) actions.push(action);
  }
  return { reply: parsed.message, actions, provider };
}

export async function startStudio(options: StudioOpenOptions = {}): Promise<StudioServer> {
  const projectRoot = resolve(options.projectRoot ?? process.cwd());
  const version = options.version ?? "0.0.0";
  const home = options.home;
  let listeningPort = options.port ?? 0;
  const designRepo = createDesignRepo();

  const server = createServer((request, response) => {
    handle(request, response).catch((error: unknown) => {
      if (response.headersSent) {
        response.end();
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(`fwinit studio: ${message}\n`);
      sendJson(response, 500, { error: "No se pudo completar la solicitud." });
    });
  });

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const method = request.method ?? "GET";
    const hostPort = listeningPort || request.socket.localPort || 0;
    if (!isAllowedHost(request.headers.host, hostPort)) {
      sendJson(response, 403, { error: "Host no permitido." });
      return;
    }

    const url = new URL(request.url ?? "/", `http://${HOST}`);
    let pathname: string;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      sendJson(response, 400, { error: "Ruta inválida." });
      return;
    }

    const allowedMethods = allowedMethodsFor(pathname);
    if (allowedMethods === null) {
      sendText(response, 404, "Not found");
      return;
    }
    if (!allowedMethods.includes(method)) {
      response.setHeader("Allow", allowedMethods.join(", "));
      sendJson(response, 405, { error: "Método no permitido." });
      return;
    }

    const isWrite = WRITE_METHODS.has(method);
    let body: unknown;
    if (isWrite) {
      if (!isAllowedOrigin(request.headers.origin, hostPort)) {
        sendJson(response, 403, { error: "Origen no permitido." });
        return;
      }
      if (!hasJsonContentType(request.headers["content-type"])) {
        sendJson(response, 415, {
          error: "Content-Type debe ser application/json.",
          code: "unsupported_media_type",
        });
        return;
      }
      try {
        body = await readJsonBody(request);
      } catch (error) {
        if (error instanceof BodyError) {
          sendJson(response, error.status, { error: error.message, code: error.code });
          return;
        }
        throw error;
      }
    }

    if (pathname === "/" || pathname === "/index.html") {
      sendHtml(
        response,
        renderStudioHtml({
          version,
          projectRoot,
          home: home ?? process.env.HOME ?? "",
        })
      );
      return;
    }

    if (pathname === "/health") {
      sendJson(response, 200, { ok: true, projectRoot });
      return;
    }

    if (pathname === "/api/meta") {
      sendJson(response, 200, {
        version,
        projectRoot,
        home: home ?? process.env.HOME ?? "",
        platform: process.platform,
      });
      return;
    }

    if (pathname === "/api/skills") {
      sendJson(response, 200, await discoverSkills({ projectRoot, home }));
      return;
    }

    if (pathname === "/api/skills/files" || pathname === "/api/skills/file") {
      const wantsFile = pathname === "/api/skills/file";
      const target = url.searchParams.get("target");
      const scope = url.searchParams.get("scope");
      const name = url.searchParams.get("name");
      if (!target || !scope || !name) {
        sendJson(response, 400, { error: "Faltan los parámetros target, scope y name." });
        return;
      }
      const ref: SkillFileRef = {
        target: target as SkillFileRef["target"],
        scope: scope as SkillFileRef["scope"],
        name,
      };
      const relativePath = wantsFile ? url.searchParams.get("path") : null;
      if (wantsFile && !relativePath) {
        sendJson(response, 400, { error: "Falta el parámetro path." });
        return;
      }

      try {
        const context = { projectRoot, home };
        sendJson(
          response,
          200,
          wantsFile
            ? await readSkillFile(context, ref, relativePath as string)
            : await listSkillFiles(context, ref)
        );
      } catch (error) {
        if (error instanceof SkillFileError) {
          sendJson(response, SKILL_ERROR_STATUS[error.code] ?? 400, {
            error: error.message,
            code: error.code,
          });
          return;
        }
        throw error;
      }
      return;
    }

    if (pathname === "/api/specs") {
      sendJson(response, 200, await buildSpecsTree(projectRoot));
      return;
    }

    if (pathname === "/api/specs/asset") {
      const relativePath = url.searchParams.get("path");
      if (!relativePath) {
        sendJson(response, 400, { error: "Falta el parámetro path." });
        return;
      }
      const specsRoot = join(projectRoot, "specs");
      try {
        sendAsset(response, await readSpecAsset({ specsRoot, projectRoot }, relativePath));
      } catch (error) {
        if (error instanceof SpecPathError) {
          sendJson(response, SPEC_ERROR_STATUS[error.code] ?? 400, {
            error: error.message,
            code: error.code,
          });
          return;
        }
        throw error;
      }
      return;
    }

    if (pathname === "/api/specs/file") {
      const relativePath = url.searchParams.get("path");
      if (!relativePath) {
        sendJson(response, 400, { error: "Falta el parámetro path." });
        return;
      }
      const specsRoot = join(projectRoot, "specs");
      try {
        const file = await readSpecFile({ specsRoot, projectRoot }, relativePath);
        sendJson(response, 200, file);
      } catch (error) {
        if (error instanceof SpecPathError) {
          sendJson(response, SPEC_ERROR_STATUS[error.code] ?? 400, {
            error: error.message,
            code: error.code,
          });
          return;
        }
        throw error;
      }
      return;
    }

    if (pathname === "/api/design") {
      const resolved = await designRepo.resolve();
      const report = await buildDesignReport(
        resolved.repoRoot,
        resolved.reason ?? undefined,
        projectRoot
      );
      const catalogMeta = new Map<string, DesignSystemPreviewMeta>();
      for (const system of report.systems) {
        const meta = await previewMetaForSystem(system.id, resolved.repoRoot);
        if (meta === null) continue;
        system.palette = meta.palette;
        system.fontFamily = meta.fontFamily;
        catalogMeta.set(system.id, meta);
      }
      for (const system of report.project.systems) {
        const meta = catalogMeta.get(system.id);
        if (meta === null || meta === undefined) continue;
        system.palette = meta.palette.map((entry) => ({ ...entry }));
        system.fontFamily = meta.fontFamily;
      }
      sendJson(response, 200, report);
      return;
    }

    if (pathname === "/api/design/gallery") {
      const system = url.searchParams.get("system");
      if (!system) {
        sendJson(response, 400, { error: "Falta el parámetro system." });
        return;
      }
      const resolved = await designRepo.resolve();
      if (resolved.repoRoot === null) {
        sendJson(response, 404, {
          error: resolved.reason ?? "Los sistemas de diseño no están disponibles.",
          code: "missing",
        });
        return;
      }
      try {
        const html = await readDesignGallery(resolved.repoRoot, system);
        sendGalleryHtml(response, html);
      } catch (error) {
        if (error instanceof DesignGalleryError) {
          sendJson(response, DESIGN_ERROR_STATUS[error.code] ?? 400, {
            error: error.message,
            code: error.code,
          });
          return;
        }
        throw error;
      }
      return;
    }

    if (pathname === "/api/designs") {
      try {
        if (method === "POST") {
          if (!isRecord(body)) {
            sendJson(response, 400, { error: "Falta el nombre del diseño." });
            return;
          }
          if (typeof body.name !== "string" || body.name.trim() === "") {
            sendJson(response, 400, { error: "Falta el nombre del diseño." });
            return;
          }
          if (
            body.designSystem !== undefined &&
            body.designSystem !== null &&
            typeof body.designSystem !== "string"
          ) {
            sendJson(response, 400, { error: "designSystem debe ser string o null." });
            return;
          }
          const created = await createDesign(projectRoot, {
            name: body.name,
            designSystem:
              body.designSystem === undefined || body.designSystem === null
                ? null
                : (body.designSystem as string),
          });
          sendJson(response, 201, created);
          return;
        }
        if (method === "DELETE") {
          const querySlug = url.searchParams.get("slug");
          const bodySlug =
            isRecord(body) && typeof body.slug === "string" ? body.slug : null;
          const slug = querySlug !== null && querySlug !== "" ? querySlug : bodySlug;
          if (slug === null || slug === "") {
            sendJson(response, 400, { error: "Falta el parámetro slug." });
            return;
          }
          await deleteDesign(projectRoot, slug);
          sendJson(response, 200, { ok: true, slug });
          return;
        }
        sendJson(response, 200, { designs: await listDesigns(projectRoot) });
      } catch (error) {
        if (sendDesignError(response, error)) return;
        throw error;
      }
      return;
    }

    if (pathname === "/api/designs/duplicate") {
      if (!isRecord(body) || typeof body.slug !== "string" || body.slug.trim() === "") {
        sendJson(response, 400, { error: "Falta el parámetro slug." });
        return;
      }
      if (body.name !== undefined && typeof body.name !== "string") {
        sendJson(response, 400, { error: "name debe ser string." });
        return;
      }
      try {
        const duplicated = await duplicateDesign(projectRoot, {
          slug: body.slug,
          name: typeof body.name === "string" ? body.name : undefined,
        });
        sendJson(response, 201, duplicated);
      } catch (error) {
        if (sendDesignError(response, error)) return;
        throw error;
      }
      return;
    }

    if (pathname === "/api/designs/file") {
      try {
        if (method === "PUT") {
          if (
            !isRecord(body) ||
            typeof body.slug !== "string" ||
            typeof body.path !== "string" ||
            typeof body.content !== "string"
          ) {
            sendJson(response, 400, {
              error: "Faltan los campos slug, path y content.",
            });
            return;
          }
          const result = await writeDesignFile(
            projectRoot,
            body.slug,
            body.path,
            body.content
          );
          sendJson(response, 200, result);
          return;
        }
        const slug = url.searchParams.get("slug");
        const relativePath = url.searchParams.get("path");
        if (!slug || !relativePath) {
          sendJson(response, 400, { error: "Faltan los parámetros slug y path." });
          return;
        }
        sendJson(response, 200, await readDesignFile(projectRoot, slug, relativePath));
      } catch (error) {
        if (sendDesignError(response, error)) return;
        throw error;
      }
      return;
    }

    if (pathname === "/api/designs/asset") {
      try {
        if (method === "POST") {
          if (
            !isRecord(body) ||
            typeof body.slug !== "string" ||
            typeof body.name !== "string" ||
            typeof body.dataBase64 !== "string" ||
            typeof body.mime !== "string"
          ) {
            sendJson(response, 400, {
              error: "Faltan los campos slug, name, dataBase64 y mime.",
            });
            return;
          }
          const uploaded = await uploadDesignAsset(projectRoot, {
            slug: body.slug,
            name: body.name,
            dataBase64: body.dataBase64,
            mime: body.mime,
          });
          sendJson(response, 201, uploaded);
          return;
        }
        if (method === "DELETE") {
          const bodySlug =
            isRecord(body) && typeof body.slug === "string" ? body.slug : null;
          const bodyPath =
            isRecord(body) && typeof body.path === "string" ? body.path : null;
          const slug = url.searchParams.get("slug") ?? bodySlug;
          const relativePath = url.searchParams.get("path") ?? bodyPath;
          if (!slug || !relativePath) {
            sendJson(response, 400, { error: "Faltan los parámetros slug y path." });
            return;
          }
          await deleteDesignAsset(projectRoot, slug, relativePath);
          sendJson(response, 200, { ok: true, path: relativePath });
          return;
        }
        const slug = url.searchParams.get("slug");
        const relativePath = url.searchParams.get("path");
        if (!slug || !relativePath) {
          sendJson(response, 400, { error: "Faltan los parámetros slug y path." });
          return;
        }
        sendAsset(response, await readDesignAsset(projectRoot, slug, relativePath));
      } catch (error) {
        if (sendDesignError(response, error)) return;
        throw error;
      }
      return;
    }

    if (pathname === "/api/designs/ai") {
      let requestProvider: AiProviderConfig | null = null;
      if (isRecord(body)) {
        try {
          requestProvider = resolveRequestAiProvider(body);
        } catch (error) {
          if (error instanceof AiConfigError) {
            sendJson(response, 400, {
              error: error.message,
              code: "ai_config_invalid",
            });
            return;
          }
          throw error;
        }
      }
      const provider = requestProvider ?? resolveAiProvider();
      if (provider === null) {
        sendJson(response, 503, {
          error:
            "Configurá el proveedor de IA en el panel IA del studio o definí OPENAI_API_KEY, ANTHROPIC_API_KEY o FWINIT_AI_API_KEY.",
          code: "ai_not_configured",
        });
        return;
      }
      if (!isRecord(body)) {
        sendJson(response, 400, { error: "Faltan los campos slug y prompt." });
        return;
      }
      if (
        typeof body.slug !== "string" ||
        body.slug.trim() === "" ||
        typeof body.prompt !== "string" ||
        body.prompt.trim() === ""
      ) {
        sendJson(response, 400, { error: "Faltan los campos slug y prompt." });
        return;
      }
      const history: DesignAiHistoryMessage[] = [];
      if (Array.isArray(body.history)) {
        for (const entry of body.history) {
          if (!isRecord(entry)) continue;
          if (entry.role !== "user" && entry.role !== "assistant") continue;
          if (typeof entry.content !== "string") continue;
          history.push({ role: entry.role, content: entry.content });
        }
      }
      const selectionId =
        isRecord(body.selection) && typeof body.selection.id === "string"
          ? body.selection.id
          : null;
      let context;
      try {
        context = await readDesignDocument(projectRoot, body.slug);
      } catch (error) {
        if (sendDesignError(response, error)) return;
        throw error;
      }
      const resolved = await designRepo.resolve();
      const systemContext = await designSystemAiContext(
        context.meta.designSystem,
        resolved.repoRoot
      );
      const systemPrompt = buildDesignAiSystemPrompt({
        designName: context.meta.name,
        designSystemId: context.meta.designSystem,
        designSystem: systemContext,
        blocks: context.meta.blocks,
        assets: context.assets,
        stylesCss: context.stylesCss,
        selectionId,
      });
      let raw: string;
      try {
        raw = await callAiProvider(provider, systemPrompt, [
          ...history,
          { role: "user", content: body.prompt },
        ]);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "No se pudo contactar al proveedor de IA.";
        const safeMessage = provider.apiKey
          ? message.split(provider.apiKey).join("***")
          : message;
        sendJson(response, 502, {
          error: safeMessage,
          code: "ai_provider_error",
        });
        return;
      }
      sendJson(response, 200, parseDesignAiText(raw, provider.name));
      return;
    }

    if (pathname.startsWith("/design-project/")) {
      const remainder = pathname.slice("/design-project/".length);
      const slash = remainder.indexOf("/");
      if (slash <= 0) {
        sendText(response, 404, "Not found");
        return;
      }
      const systemId = remainder.slice(0, slash);
      const rest = remainder.slice(slash + 1);
      try {
        const file = await readProjectDesignFile(projectRoot, systemId, rest);
        sendProjectDesignFile(response, file);
      } catch (error) {
        if (error instanceof ProjectDesignPathError) {
          sendJson(response, PROJECT_DESIGN_ERROR_STATUS[error.code] ?? 400, {
            error: error.message,
            code: error.code,
          });
          return;
        }
        throw error;
      }
      return;
    }

    if (pathname.startsWith("/design-preview/")) {
      const remainder = pathname.slice("/design-preview/".length);
      const slash = remainder.indexOf("/");
      if (slash <= 0) {
        sendText(response, 404, "Not found");
        return;
      }
      const slug = remainder.slice(0, slash);
      const rest = remainder.slice(slash + 1);
      try {
        const file = await readDesignPreviewFile(
          projectRoot,
          slug,
          rest === "" ? "index.html" : rest
        );
        sendProjectDesignFile(response, file);
      } catch (error) {
        if (sendDesignError(response, error)) return;
        throw error;
      }
      return;
    }

    sendText(response, 404, "Not found");
  }

  await new Promise<void>((resolveListen, rejectListen) => {
    const onError = (error: Error): void => {
      server.off("listening", onListening);
      rejectListen(error);
    };
    const onListening = (): void => {
      server.off("error", onError);
      resolveListen();
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(options.port ?? 0, HOST);
  });

  const address = server.address() as AddressInfo | null;
  const port = address?.port ?? 0;
  listeningPort = port;
  const url = `http://${HOST}:${port}`;

  const opened = options.open === false ? false : openBrowser(url);
  void opened;

  let closing: Promise<void> | null = null;

  return {
    address: { url, host: HOST, port },
    close: () => {
      if (!closing) {
        closing = (async () => {
          await new Promise<void>((resolveClose) => {
            server.close(() => resolveClose());
            server.closeAllConnections?.();
          });
          await designRepo.close();
        })();
      }
      return closing;
    },
  };
}
