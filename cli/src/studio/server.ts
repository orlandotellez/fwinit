/**
 * Loopback HTTP server for the studio: serves specs, skills and design systems
 * over GET/HEAD and exposes the design editor's confined JSON write routes.
 */
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { realpath } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { join, resolve } from "node:path";
import { EMBEDDED_DESIGN_PREVIEWS } from "../design-preview-data.js";
import { readDesignPreview } from "../design-preview.js";
import { getDesignSystemTemplates, isDashboardTemplate, listTemplates } from "../templates.js";
import {
  createDesignRepo,
  buildDesignReport,
  listInstalledProjectSystems,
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
  readDesignFile,
  readDesignPreviewFile,
  uploadDesignAsset,
  writeDesignFile,
} from "./designs.js";
import { listSkillFiles, readSkillFile, SkillFileError } from "./skill-files.js";
import { buildSpecsTree, readSpecAsset, readSpecFile, SpecPathError } from "./specs.js";
import { discoverSkills } from "./skills.js";
import type {
  DesignPaletteToken,
  SkillFileRef,
  StudioOpenOptions,
  StudioServer,
} from "./types.js";
import { renderStudioHtml } from "./ui/document.js";
import { openBrowser } from "./open-browser.js";
import { regenerateDesignPreviewFiles } from "./mcp.js";
import { createProject, createProjectFromAnswers } from "./create-project.js";
import {
  FlowAnswersError,
  nextCreationStep,
  parseFlowAnswers,
} from "./flow-questions.js";
import { listProjects, registerProject, removeProject, resolveProjectsConfigPath } from "./projects.js";
import { resolveResourcesRoot } from "./resources.js";

const HOST = "127.0.0.1";
const MAX_BODY_BYTES = 10 * 1024 * 1024;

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

function sendHtml(
  response: ServerResponse,
  html: string,
  extraHeaders: Record<string, string> = {}
): void {
  response.writeHead(200, {
    ...SECURITY_HEADERS,
    ...extraHeaders,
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

export interface StudioServerOptions extends StudioOpenOptions {
  projectsConfigPath?: string;
  token?: string;
  resourcesRoot?: string;
}

function parseCookieHeader(header: string | undefined): Map<string, string> {
  const cookies = new Map<string, string>();
  if (typeof header !== "string") return cookies;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (name !== "") cookies.set(name, value);
  }
  return cookies;
}

function hasStudioToken(request: IncomingMessage, token: string): boolean {
  const authorization = request.headers.authorization;
  if (
    typeof authorization === "string" &&
    authorization.startsWith("Bearer ") &&
    authorization.slice("Bearer ".length).trim() === token
  ) {
    return true;
  }
  const headerToken = request.headers["x-fwinit-token"];
  if (typeof headerToken === "string" && headerToken.trim() === token) return true;
  const cookieHeader = request.headers.cookie;
  if (typeof cookieHeader === "string") {
    return parseCookieHeader(cookieHeader).get("fwinit_studio") === token;
  }
  return false;
}

function isProtectedStudioPath(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/index.html" ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/design-preview/") ||
    pathname.startsWith("/design-project/")
  );
}

function allowedMethodsFor(pathname: string): string[] | null {
  if (pathname === "/api/health" || pathname === "/api/templates") {
    return ["GET", "HEAD"];
  }
  if (pathname === "/api/projects") return ["GET", "HEAD", "POST"];
  if (pathname === "/api/projects/create") return ["POST"];
  if (pathname === "/api/projects/create/step") return ["POST"];
  if (pathname.startsWith("/api/projects/")) {
    const id = pathname.slice("/api/projects/".length);
    return id !== "" && !id.includes("/") ? ["DELETE"] : null;
  }
  if (
    READ_ROUTES.has(pathname) ||
    pathname.startsWith("/design-project/") ||
    pathname.startsWith("/design-preview/")
  ) {
    return ["GET", "HEAD"];
  }
  return DESIGN_ROUTE_METHODS[pathname] ?? null;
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
  const template = getDesignSystemTemplates(repoRoot ?? undefined).find(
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

export async function startStudio(
  options: StudioServerOptions = {}
): Promise<StudioServer> {
  const defaultProjectRoot = resolve(options.projectRoot ?? process.cwd());
  const projectsConfigPath = resolveProjectsConfigPath(options.projectsConfigPath);
  const resourcesRoot = resolveResourcesRoot(options.resourcesRoot);
  const rawToken = options.token ?? process.env.FWINIT_STUDIO_TOKEN;
  const trimmedToken = typeof rawToken === "string" ? rawToken.trim() : "";
  const configuredToken = trimmedToken === "" ? null : trimmedToken;
  const version = options.version ?? "0.0.0";
  const home = options.home;
  let listeningPort = options.port ?? 0;
  const designRepo = createDesignRepo(options.resourcesRoot);
  for (const design of await listDesigns(defaultProjectRoot).catch(() => [])) {
    await regenerateDesignPreviewFiles(defaultProjectRoot, design.slug).catch(() => undefined);
  }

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

    let setAuthCookie = false;
    if (configuredToken !== null && isProtectedStudioPath(pathname)) {
      let authorized = hasStudioToken(request, configuredToken);
      if (!authorized && (pathname === "/" || pathname === "/index.html")) {
        const queryToken = url.searchParams.get("token");
        if (queryToken !== null && queryToken === configuredToken) {
          authorized = true;
          setAuthCookie = true;
        }
      }
      if (!authorized) {
        sendJson(response, 401, { error: "Token de sesión inválido o ausente." });
        return;
      }
    }

    let projectRoot = defaultProjectRoot;
    const requestedProject = url.searchParams.get("project");
    if (requestedProject !== null && requestedProject.trim() !== "") {
      const projects = await listProjects(projectsConfigPath).catch(() => []);
      const selected = projects.find((entry) => entry.id === requestedProject.trim());
      if (selected !== undefined) projectRoot = resolve(selected.path);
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
    const projectDeleteWithoutBody =
      method === "DELETE" &&
      pathname.startsWith("/api/projects/") &&
      request.headers["content-type"] === undefined;
    let body: unknown;
    if (isWrite) {
      if (!isAllowedOrigin(request.headers.origin, hostPort)) {
        sendJson(response, 403, { error: "Origen no permitido." });
        return;
      }
      if (!projectDeleteWithoutBody) {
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
    }

    if (pathname === "/" || pathname === "/index.html") {
      sendHtml(
        response,
        renderStudioHtml({
          version,
          projectRoot,
          home: home ?? process.env.HOME ?? "",
          projectScoped: options.projectScoped === true,
        }),
        setAuthCookie
          ? { "Set-Cookie": `fwinit_studio=${configuredToken}; HttpOnly; SameSite=Strict; Path=/` }
          : {}
      );
      return;
    }

    if (pathname === "/api/health") {
      sendJson(response, 200, {
        ok: true,
        version,
        resources: {
          root: resourcesRoot,
          templates: resourcesRoot === null ? null : join(resourcesRoot, "templates"),
          galleries: resourcesRoot === null ? null : join(resourcesRoot, "galleries"),
          skills: resourcesRoot === null ? null : join(resourcesRoot, "skills"),
        },
        projects: projectsConfigPath,
      });
      return;
    }

    if (pathname === "/api/templates") {
      const templates = listTemplates(options.resourcesRoot).map((template) => ({
        slug: template.folder.toLowerCase(),
        name: template.name,
        folder: template.folder,
        layer: template.layer,
        runtime: template.runtime,
        description: template.description,
        aliases: [...template.alias],
        dashboard: isDashboardTemplate(template),
      }));
      sendJson(response, 200, { templates });
      return;
    }

    if (pathname === "/api/projects") {
      if (method === "POST") {
        if (!isRecord(body) || typeof body.path !== "string" || body.path.trim() === "") {
          sendJson(response, 400, { error: "Falta la ruta del proyecto." });
          return;
        }
        try {
          const project = await registerProject(body.path, projectsConfigPath);
          sendJson(response, 201, { project });
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          sendJson(response, 400, { error: message });
        }
        return;
      }
      const projects = await listProjects(projectsConfigPath);
      let canonicalDefaultRoot = resolve(defaultProjectRoot);
      try {
        canonicalDefaultRoot = await realpath(canonicalDefaultRoot);
      } catch {}
      const current =
        projects.find((entry) => entry.path === canonicalDefaultRoot) ?? null;
      sendJson(response, 200, { projects, current });
      return;
    }

    if (pathname === "/api/projects/create/step") {
      if (!isRecord(body) || !isRecord(body.answers)) {
        sendJson(response, 400, {
          error: "Faltan las respuestas del flujo (answers).",
        });
        return;
      }
      try {
        const answers = parseFlowAnswers(body.answers, options.resourcesRoot);
        const result = await nextCreationStep(answers, {
          resourcesRoot: options.resourcesRoot,
        });
        sendJson(response, 200, result);
      } catch (error) {
        if (error instanceof FlowAnswersError) {
          sendJson(response, 400, { error: error.message });
          return;
        }
        throw error;
      }
      return;
    }

    if (pathname === "/api/projects/create") {
      if (isRecord(body) && body.answers !== undefined) {
        if (typeof body.parentDir !== "string" || !isRecord(body.answers)) {
          sendJson(response, 400, {
            error: "Faltan los campos parentDir y answers.",
          });
          return;
        }
        try {
          const project = await createProjectFromAnswers({
            parentDir: body.parentDir,
            answers: body.answers,
            resourcesRoot: options.resourcesRoot,
            configPath: projectsConfigPath,
          });
          sendJson(response, 201, { project });
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          sendJson(response, 400, { error: message });
        }
        return;
      }
      if (
        !isRecord(body) ||
        typeof body.template !== "string" ||
        typeof body.name !== "string" ||
        typeof body.parentDir !== "string"
      ) {
        sendJson(response, 400, {
          error: "Faltan los campos template, name y parentDir.",
        });
        return;
      }
      try {
        const project = await createProject({
          template: body.template,
          name: body.name,
          parentDir: body.parentDir,
          resourcesRoot: options.resourcesRoot,
          configPath: projectsConfigPath,
        });
        sendJson(response, 201, { project });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        sendJson(response, 400, { error: message });
      }
      return;
    }

    if (pathname.startsWith("/api/projects/") && method === "DELETE") {
      const id = pathname.slice("/api/projects/".length);
      const removed = await removeProject(id, projectsConfigPath);
      if (!removed) {
        sendJson(response, 404, { error: "Proyecto no encontrado." });
        return;
      }
      sendJson(response, 200, { ok: true });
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
          const requestedDesignSystem =
            body.designSystem === undefined || body.designSystem === null
              ? null
              : (body.designSystem as string).trim() || null;
          const installedSystems = await listInstalledProjectSystems(projectRoot);
          let designSystem = requestedDesignSystem;
          if (installedSystems.length > 0) {
            if (designSystem === null) {
              if (installedSystems.length === 1) {
                designSystem = installedSystems[0];
              } else {
                sendJson(response, 400, {
                  error: `Elegí un sistema de diseño instalado en el proyecto. Los sistemas instalados en el proyecto son: ${installedSystems.join(", ")}.`,
                });
                return;
              }
            } else if (!installedSystems.includes(designSystem)) {
              sendJson(response, 400, {
                error: `El sistema de diseño "${designSystem}" no está instalado en el proyecto. Los sistemas instalados en el proyecto son: ${installedSystems.join(", ")}.`,
              });
              return;
            }
          }
          const created = await createDesign(projectRoot, {
            name: body.name,
            designSystem,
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

  const opened =
    options.open === false
      ? false
      : openBrowser(
          configuredToken === null
            ? url
            : `${url}/?token=${encodeURIComponent(configuredToken)}`
        );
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
