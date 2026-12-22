/** Stdio MCP server that exposes the studio's design systems, designs and validated file editing tools. */
import { rmSync } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";
import { EMBEDDED_DESIGN_PREVIEWS } from "../design-preview-data.js";
import { getDesignSystemTemplates } from "../templates.js";
import { ProjectDesignPathError, readProjectDesignFile } from "./design.js";
import { listDesigns, readDesignDocument, readDesignFile, writeDesignFile } from "./designs.js";
import { defaultMcpStateRoot, mcpSessionStatusPath } from "./mcp-status.js";
import {
  generateDesignExportCss,
  renderDesignBlockHtml,
  type DesignBlock,
  type DesignPaletteToken,
  type DesignScreen,
  type DesignSystemInfo,
} from "./ui/design-model.js";

const DEFAULT_PROTOCOL_VERSION = "2025-06-18";
const SYSTEM_ID_PATTERN = /^[a-z0-9-]+$/;
const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".svg",
  ".ico",
  ".bmp",
  ".avif",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".pdf",
]);

export interface StudioMcpOptions {
  projectRoot?: string;
  version?: string;
  input?: NodeJS.ReadableStream;
  output?: NodeJS.WritableStream;
  stateRoot?: string;
}

type DesignSystemSource = "project" | "embedded";

interface DesignSystemContext {
  id: string;
  name: string;
  title: string;
  brief: string;
  palette: DesignPaletteToken[];
  fontFamily: string | null;
  source: DesignSystemSource;
  files: string[];
}

interface StoredDocument {
  name: string;
  designSystem: string | null;
  createdAt: string;
  updatedAt: string;
  blocks: DesignBlock[];
  screens?: DesignScreen[];
  activeScreenId?: string;
}

interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
}

const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: "studio_context",
    description:
      "Devuelve el contexto del Studio: diseños del proyecto, sistemas de diseño disponibles con su paleta y tipografía, y el sistema activo de un diseño.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Slug opcional del diseño para incluir su resumen y sistema." },
      },
    },
  },
  {
    name: "read_design",
    description:
      "Lee un diseño completo: metadatos, design.json, styles.css, assets y el contexto de su sistema de diseño.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Slug del diseño." },
      },
      required: ["slug"],
    },
  },
  {
    name: "read_design_file",
    description: "Lee design.json, index.html o styles.css de un diseño de forma confinada.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Slug del diseño." },
        path: { type: "string", description: "design.json, index.html o styles.css." },
      },
      required: ["slug", "path"],
    },
  },
  {
    name: "read_design_system_file",
    description: "Lee un archivo de texto de design-system/<system>/ de forma confinada.",
    inputSchema: {
      type: "object",
      properties: {
        system: { type: "string", description: "Id del sistema de diseño." },
        path: { type: "string", description: "Ruta relativa dentro del sistema de diseño." },
      },
      required: ["system", "path"],
    },
  },
  {
    name: "write_design",
    description:
      "Valida y guarda design.json, y regenera styles.css e index.html con el preview multi-pantalla usando los tokens del sistema de diseño.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Slug del diseño." },
        document: { type: "object", description: "Documento completo de design.json." },
      },
      required: ["slug", "document"],
    },
  },
];

const INSTRUCTIONS =
  "Local MCP server for the fwinit Studio. Use studio_context and read_design to inspect the active design system (design/system.md when present, design-system palette and fontFamily) before editing; keep block styles token-aware with CSS variables (var(--token)) and save complete documents with write_design so design.json, styles.css and the multi-screen index.html preview stay in sync.";

const PREVIEW_SHELL_CSS = [
  "*,*::before,*::after{box-sizing:border-box}",
  "html,body{height:100%;margin:0}",
  "body{font-family:var(--fw-font,system-ui,sans-serif);background:var(--surface-container-low,#f6f1ea);color:var(--on-surface,#1d1b20);overflow:hidden}",
  ".pv-app{display:flex;height:100vh;height:100dvh}",
  ".pv-sidebar{flex:none;width:260px;height:100%;overflow-y:auto;padding:20px 16px;background:var(--surface,#fff);border-right:1px solid var(--outline-variant,#e3ded7);scrollbar-width:thin}",
  ".pv-brand{display:grid;gap:4px;padding:4px 6px 16px}",
  ".pv-name{font-size:20px;font-weight:700;letter-spacing:-.01em}",
  ".pv-sub{font-size:11px;color:var(--on-surface-variant,#756c66);font-family:var(--font-mono,monospace)}",
  ".pv-nav{display:grid;gap:14px}",
  ".pv-group{display:grid;gap:2px}",
  ".pv-group-title{margin:0;padding:4px 8px;color:var(--on-surface-variant,#756c66);font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-family:var(--font-mono,monospace)}",
  ".pv-link{display:flex;align-items:center;gap:8px;width:100%;padding:7px 10px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--on-surface-variant,#756c66);font:inherit;font-size:13px;text-align:left;cursor:pointer}",
  ".pv-link:hover{background:color-mix(in srgb,var(--on-surface,#1d1b20) 6%,transparent);color:var(--on-surface,#1d1b20)}",
  '.pv-link[aria-current="true"]{border-color:var(--primary,#6750a4);background:var(--primary-container,#eaddff);color:var(--on-primary-container,#21005d);font-weight:600}',
  ".pv-link-mark{flex:none;font-family:var(--font-mono,monospace);opacity:.7}",
  ".pv-link-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".pv-main{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0;position:relative}",
  ".pv-top{position:absolute;top:12px;right:12px;z-index:20;display:flex;justify-content:flex-end;align-items:center;padding:0}",
  ".pv-mode{display:inline-flex;gap:2px;padding:3px;border:1px solid var(--outline-variant,#e3ded7);border-radius:999px;background:var(--surface,#fff)}",
  ".pv-mode-btn{padding:5px 12px;border:0;border-radius:999px;background:transparent;color:var(--on-surface-variant,#756c66);font:inherit;font-size:12px;font-weight:600;cursor:pointer}",
  '.pv-mode-btn[aria-pressed="true"]{background:var(--primary,#6750a4);color:var(--on-primary,#fff)}',
  ".pv-stage{flex:1;min-height:0;display:flex;justify-content:center;padding:0;overflow:hidden}",
  ".pv-frame{width:100%;max-width:none;height:100%;overflow:auto;border:0;border-radius:0;background:var(--surface,#fff);box-shadow:none;scrollbar-width:thin}",
  ".pv-screen{min-height:100%;background:var(--surface,#fff);color:var(--on-surface,#1d1b20);font-family:var(--fw-font,system-ui,sans-serif);line-height:1.5}",
  ".pv-screen[hidden]{display:none}",
  'body[data-preview-mode="app"] .pv-sidebar{display:none}',
  'body[data-preview-mode="app"] .pv-main{display:block}',
  'body[data-preview-mode="app"] .pv-top{position:fixed;top:12px;right:12px;z-index:20;padding:0}',
  'body[data-preview-mode="app"] .pv-stage{padding:0;height:100vh}',
  'body[data-preview-mode="app"] .pv-frame{max-width:none;width:100%;height:100vh;border:0;border-radius:0;box-shadow:none}',
  'body[data-preview-mode="app"] .pv-screen{min-height:100vh}',
].join("\n");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function escapeHtml(value: string): string {
  return String(value === undefined || value === null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeEntities(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function htmlTitle(html: string): string | null {
  const match = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (!match) return null;
  const title = decodeEntities(match[1]);
  return title === "" ? null : title;
}

function normalizeColor(value: string): string | null {
  const raw = value.trim().replace(/\s*!important$/i, "").trim();
  const hex = /^#([0-9a-fA-F]{3,8})$/.exec(raw);
  if (hex) {
    const digits = hex[1];
    if (digits.length === 3) {
      return `#${digits
        .split("")
        .map((digit) => digit + digit)
        .join("")
        .toUpperCase()}`;
    }
    if (digits.length === 4) {
      if (digits[3].toLowerCase() !== "f") return null;
      return `#${digits
        .slice(0, 3)
        .split("")
        .map((digit) => digit + digit)
        .join("")
        .toUpperCase()}`;
    }
    if (digits.length === 6) return `#${digits.toUpperCase()}`;
    if (digits.length === 8) {
      if (digits.slice(6).toLowerCase() !== "ff") return null;
      return `#${digits.slice(0, 6).toUpperCase()}`;
    }
    return null;
  }
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(raw);
  if (rgb) {
    const parts = rgb[1].split(",").map((part) => part.trim());
    if (parts.length < 3) return null;
    const channels = parts.slice(0, 3).map((part) => Number(part));
    if (channels.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
      return null;
    }
    if (parts.length === 4) {
      const alpha = Number(parts[3]);
      if (!Number.isFinite(alpha) || alpha < 1) return null;
    }
    return `#${channels
      .map((part) => part.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()}`;
  }
  return null;
}

function extractStyleBlocks(html: string): string {
  const blocks: string[] = [];
  const style = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  let match: RegExpExecArray | null;
  while ((match = style.exec(html)) !== null) blocks.push(match[1]);
  return blocks.join("\n");
}

function parseCustomProperties(css: string): Map<string, string> {
  const props = new Map<string, string>();
  const root = /:root\s*\{([^}]*)\}/g;
  const rootMatches: string[] = [];
  let rootMatch: RegExpExecArray | null;
  while ((rootMatch = root.exec(css)) !== null) rootMatches.push(rootMatch[1]);
  const bodies = rootMatches.length > 0 ? rootMatches : [css];
  const prop = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+)(?:;|$)/g;
  for (const body of bodies) {
    let entry: RegExpExecArray | null;
    prop.lastIndex = 0;
    while ((entry = prop.exec(body)) !== null) {
      const token = entry[1];
      const value = entry[2].trim().replace(/\s*!important$/i, "");
      if (!props.has(token)) props.set(token, value);
    }
  }
  return props;
}

function collectCssProps(html: string | null, stylesCss: string | null): Map<string, string> {
  const sources: string[] = [];
  if (html !== null) {
    const styles = extractStyleBlocks(html);
    if (styles.trim() !== "") sources.push(styles);
    else if (html.includes(":root")) sources.push(html);
  }
  if (stylesCss !== null && stylesCss.trim() !== "") sources.push(stylesCss);
  const merged = new Map<string, string>();
  for (const source of sources) {
    const props = parseCustomProperties(source);
    for (const [token, value] of props) {
      if (!merged.has(token)) merged.set(token, value);
    }
  }
  return merged;
}

function parsePaletteFromProps(props: Map<string, string>): DesignPaletteToken[] {
  const palette: DesignPaletteToken[] = [];
  for (const [token, value] of props) {
    if (!/^--[a-zA-Z0-9-]+$/.test(token)) continue;
    const hex = normalizeColor(value);
    if (hex === null) continue;
    palette.push({ token, hex });
  }
  return palette;
}

function parseFontFromProps(props: Map<string, string>, html: string | null, stylesCss: string | null): string | null {
  for (const key of ["--font", "--font-sans", "--font-display", "--font-family", "--fw-font"]) {
    const value = props.get(key);
    if (value !== undefined && value.trim() !== "") return value.trim();
  }
  const css = [html === null ? "" : extractStyleBlocks(html), stylesCss ?? ""].join("\n");
  const direct = /font-family\s*:\s*([^;{}]+)/i.exec(css);
  if (direct?.[1]?.trim()) return direct[1].trim();
  return null;
}

interface DesignJsonDescriptor {
  title?: string;
  brief?: string;
}

async function readProjectSystemData(projectRoot: string, id: string): Promise<{
  html: string | null;
  stylesCss: string | null;
  descriptor: DesignJsonDescriptor;
  files: string[];
}> {
  const files: string[] = [];
  let html: string | null = null;
  let stylesCss: string | null = null;
  let descriptor: DesignJsonDescriptor = {};
  try {
    const file = await readProjectDesignFile(projectRoot, id, "index.html");
    html = Buffer.from(file.data).toString("utf8");
    files.push("index.html");
  } catch (error) {
    if (!(error instanceof ProjectDesignPathError)) throw error;
  }
  try {
    const file = await readProjectDesignFile(projectRoot, id, "design.json");
    files.push("design.json");
    try {
      const parsed = JSON.parse(Buffer.from(file.data).toString("utf8")) as Record<string, unknown>;
      if (typeof parsed.title === "string" && parsed.title.trim() !== "") {
        descriptor.title = parsed.title.trim();
      }
      if (typeof parsed.brief === "string" && parsed.brief.trim() !== "") {
        descriptor.brief = parsed.brief.trim();
      }
    } catch {
      descriptor = {};
    }
  } catch (error) {
    if (!(error instanceof ProjectDesignPathError)) throw error;
  }
  try {
    const file = await readProjectDesignFile(projectRoot, id, "styles.css");
    stylesCss = Buffer.from(file.data).toString("utf8");
    files.push("styles.css");
  } catch (error) {
    if (!(error instanceof ProjectDesignPathError)) throw error;
  }
  return { html, stylesCss, descriptor, files };
}

async function buildSystemContext(
  projectRoot: string,
  id: string,
  hint?: { name?: string; title?: string; brief?: string }
): Promise<DesignSystemContext | null> {
  if (!SYSTEM_ID_PATTERN.test(id)) return null;
  const template = getDesignSystemTemplates().find(
    (entry) => entry.folder.toLowerCase() === id
  );
  const embedded = EMBEDDED_DESIGN_PREVIEWS[id];
  const project = await readProjectSystemData(projectRoot, id);
  const hasProjectFiles = project.files.length > 0;
  if (hasProjectFiles) {
    const props = collectCssProps(project.html, project.stylesCss);
    const projectPalette = parsePaletteFromProps(props);
    const palette =
      projectPalette.length > 0
        ? projectPalette
        : (embedded?.palette.map((entry) => ({ ...entry })) ?? []);
    const fontFamily =
      parseFontFromProps(props, project.html, project.stylesCss) ??
      embedded?.fontFamily ??
      null;
    const title =
      project.descriptor.title ??
      (project.html !== null ? htmlTitle(project.html) : null) ??
      hint?.title ??
      embedded?.title ??
      template?.name ??
      id;
    const brief =
      project.descriptor.brief ??
      hint?.brief ??
      embedded?.brief ??
      template?.description ??
      title;
    return {
      id,
      name: template?.name ?? hint?.name ?? id,
      title,
      brief,
      palette,
      fontFamily,
      source: "project",
      files: project.files,
    };
  }
  if (embedded || template) {
    const title = embedded?.title ?? hint?.title ?? template?.name ?? id;
    return {
      id,
      name: template?.name ?? hint?.name ?? id,
      title,
      brief: embedded?.brief ?? hint?.brief ?? template?.description ?? title,
      palette: embedded?.palette.map((entry) => ({ ...entry })) ?? [],
      fontFamily: embedded?.fontFamily ?? null,
      source: "embedded",
      files: [],
    };
  }
  return null;
}

async function listSystemContexts(projectRoot: string): Promise<DesignSystemContext[]> {
  const contexts: DesignSystemContext[] = [];
  const catalogIds: string[] = [];
  for (const template of getDesignSystemTemplates()) {
    const id = template.folder.toLowerCase();
    catalogIds.push(id);
    const context = await buildSystemContext(projectRoot, id, {
      name: template.name,
    });
    if (context !== null) contexts.push(context);
  }
  let customIds: string[] = [];
  try {
    const entries = await readdir(join(projectRoot, "design-system"), { withFileTypes: true });
    customIds = entries
      .filter((entry) => entry.isDirectory() && SYSTEM_ID_PATTERN.test(entry.name))
      .map((entry) => entry.name)
      .filter((name) => !catalogIds.includes(name))
      .sort();
  } catch {
    customIds = [];
  }
  for (const id of customIds) {
    const context = await buildSystemContext(projectRoot, id);
    if (context !== null) contexts.push(context);
  }
  return contexts;
}

function publicSystemEntry(context: DesignSystemContext): Omit<DesignSystemContext, "files"> {
  return {
    id: context.id,
    name: context.name,
    title: context.title,
    brief: context.brief,
    palette: context.palette,
    fontFamily: context.fontFamily,
    source: context.source,
  };
}

async function resolveSystemContext(
  projectRoot: string,
  id: string | null | undefined
): Promise<DesignSystemContext | null> {
  if (typeof id !== "string" || id.trim() === "") return null;
  return buildSystemContext(projectRoot, id.trim());
}

function requireString(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Falta el parámetro ${key}.`);
  }
  return value;
}

function collectAllBlocks(document: StoredDocument): DesignBlock[] {
  if (Array.isArray(document.screens) && document.screens.length > 0) {
    const blocks: DesignBlock[] = [];
    for (const screen of document.screens) {
      for (const block of screen.blocks || []) blocks.push(block);
    }
    return blocks;
  }
  return Array.isArray(document.blocks) ? document.blocks : [];
}

function renderStudioPreviewHtml(options: {
  slug: string;
  name: string;
  blocks: DesignBlock[];
  screens?: DesignScreen[];
  activeScreenId?: string;
}): string {
  const list: DesignScreen[] =
    Array.isArray(options.screens) && options.screens.length
      ? options.screens
      : [
          {
            id: "inicio",
            name: "Inicio",
            group: "General",
            blocks: options.blocks || [],
          },
        ];
  let validActive = options.activeScreenId;
  const hasActive = list.some((screen) => screen.id === validActive);
  if (!hasActive) validActive = list[0]?.id;
  const groups: Array<{ name: string; screens: DesignScreen[] }> = [];
  const groupMap = new Map<string, { name: string; screens: DesignScreen[] }>();
  for (const screen of list) {
    const groupName = screen.group || "Pantallas";
    let group = groupMap.get(groupName);
    if (!group) {
      group = { name: groupName, screens: [] };
      groupMap.set(groupName, group);
      groups.push(group);
    }
    group.screens.push(screen);
  }
  const navHtml = groups
    .map((group) => {
      const rows = group.screens
        .map((screen) => {
          const active = screen.id === validActive;
          return `<button type="button" class="pv-link" data-pv-target="${escapeHtml(screen.id)}" aria-current="${active ? "true" : "false"}"><span class="pv-link-mark" aria-hidden="true">–</span><span class="pv-link-name">${escapeHtml(screen.name || screen.id)}</span></button>`;
        })
        .join("\n");
      return `<section class="pv-group"><h2 class="pv-group-title">${escapeHtml(group.name)}</h2>\n${rows}\n</section>`;
    })
    .join("\n");
  const screensHtml = list
    .map((screen) => {
      const body = (screen.blocks || [])
        .filter((block) => isRecord(block))
        .map((block) => renderDesignBlockHtml(block))
        .join("\n");
      return `<section class="pv-screen" data-pv-screen="${escapeHtml(screen.id)}"${screen.id === validActive ? "" : " hidden"}>\n${body}\n</section>`;
    })
    .join("\n");
  const script = [
    "(function(){",
    '  var links = Array.prototype.slice.call(document.querySelectorAll("[data-pv-target]"));',
    '  var screens = Array.prototype.slice.call(document.querySelectorAll("[data-pv-screen]"));',
    "  function showScreen(id) {",
    '    screens.forEach(function(screen){ screen.hidden = screen.getAttribute("data-pv-screen") !== id; });',
    '    links.forEach(function(link){ link.setAttribute("aria-current", link.getAttribute("data-pv-target") === id ? "true" : "false"); });',
    "  }",
    '  links.forEach(function(link){ link.addEventListener("click", function(){ showScreen(link.getAttribute("data-pv-target")); }); });',
    '  Array.prototype.slice.call(document.querySelectorAll("[data-fw-screen]")).forEach(function(block){',
    '    block.addEventListener("click", function(){ var id = block.getAttribute("data-fw-screen"); if (id) showScreen(id); });',
    "  });",
    '  var modeButtons = Array.prototype.slice.call(document.querySelectorAll("[data-pv-mode]"));',
    "  modeButtons.forEach(function(button){",
    "    button.addEventListener(\"click\", function(){",
    '      var mode = button.getAttribute("data-pv-mode");',
    '      document.body.setAttribute("data-preview-mode", mode);',
    '      modeButtons.forEach(function(other){ other.setAttribute("aria-pressed", other === button ? "true" : "false"); });',
    "    });",
    "  });",
    "})();",
  ].join("\n");
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(options.name || options.slug)}</title>
<link rel="stylesheet" href="styles.css" />
<style>
${PREVIEW_SHELL_CSS}
</style>
</head>
<body data-preview-mode="design" data-design="${escapeHtml(options.slug)}">
<div class="pv-app">
<aside class="pv-sidebar">
<header class="pv-brand"><span class="pv-name">${escapeHtml(options.name || options.slug)}</span><span class="pv-sub">${list.length} pantallas</span></header>
<nav class="pv-nav" aria-label="Pantallas">
${navHtml}
</nav>
</aside>
<main class="pv-main">
<div class="pv-top"><div class="pv-mode" role="group" aria-label="Modo de preview"><button type="button" class="pv-mode-btn" data-pv-mode="design" aria-pressed="true">Diseño</button><button type="button" class="pv-mode-btn" data-pv-mode="app" aria-pressed="false">App</button></div></div>
<div class="pv-stage"><div class="pv-frame">
${screensHtml}
</div></div>
</main>
</div>
<script>
${script}
</script>
</body>
</html>
`;
}

async function studioContextTool(
  projectRoot: string,
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const slug = args.slug;
  if (slug !== undefined && typeof slug !== "string") {
    throw new Error("slug debe ser un string.");
  }
  const designs = await listDesigns(projectRoot);
  const systemContexts = await listSystemContexts(projectRoot);
  let projectDesignSystemDoc: { path: string; content: string } | null = null;
  try {
    const content = await readFile(join(projectRoot, "design", "system.md"), "utf8");
    if (content.trim() !== "") {
      projectDesignSystemDoc = { path: "design/system.md", content };
    }
  } catch {
    projectDesignSystemDoc = null;
  }
  const result: Record<string, unknown> = {
    projectRoot,
    projectDesignSystemDoc,
    designs,
    designSystems: systemContexts.map((context) => publicSystemEntry(context)),
  };
  if (typeof slug === "string") {
    const summary = designs.find((entry) => entry.slug === slug);
    if (!summary) throw new Error(`No existe el diseño ${slug}.`);
    result.design = summary;
    result.designSystem = await resolveSystemContext(projectRoot, summary.designSystem);
  }
  return result;
}

async function readDesignTool(
  projectRoot: string,
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const slug = requireString(args, "slug");
  const documentContext = await readDesignDocument(projectRoot, slug);
  const { slug: _slug, ...document } = documentContext.meta;
  const designSystem = "designSystem" in document ? document.designSystem : null;
  return {
    slug,
    document,
    designJson: documentContext.designJson,
    stylesCss: documentContext.stylesCss,
    assets: documentContext.assets,
    designSystem: await resolveSystemContext(projectRoot, designSystem),
  };
}

async function readDesignFileTool(
  projectRoot: string,
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const slug = requireString(args, "slug");
  const path = requireString(args, "path");
  const file = await readDesignFile(projectRoot, slug, path);
  return { slug, ...file };
}

async function readDesignSystemFileTool(
  projectRoot: string,
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const system = requireString(args, "system");
  const path = requireString(args, "path");
  const extension = extname(path).toLowerCase();
  if (BINARY_EXTENSIONS.has(extension)) {
    throw new Error("No se pueden leer archivos binarios o imágenes; solo texto.");
  }
  const file = await readProjectDesignFile(projectRoot, system, path);
  const normalized = path
    .split(/[\\/]+/)
    .filter((segment) => segment !== "" && segment !== ".")
    .join("/");
  return {
    system,
    path: normalized,
    contentType: file.contentType,
    html: file.html,
    content: Buffer.from(file.data).toString("utf8"),
  };
}

export async function regenerateDesignPreviewFiles(
  projectRoot: string,
  slug: string
): Promise<{ slug: string; files: string[]; updatedAt: string }> {
  const storedFile = await readDesignFile(projectRoot, slug, "design.json");
  const saved = JSON.parse(storedFile.content) as StoredDocument;
  const systemContext = await resolveSystemContext(projectRoot, saved.designSystem);
  const systemInfo: DesignSystemInfo | null = systemContext
    ? {
        id: systemContext.id,
        name: systemContext.name,
        title: systemContext.title,
        palette: systemContext.palette,
        fontFamily: systemContext.fontFamily,
      }
    : null;
  const allBlocks = collectAllBlocks(saved).filter((block) => isRecord(block)) as DesignBlock[];
  const stylesCss = generateDesignExportCss(systemInfo, allBlocks);
  const indexHtml = renderStudioPreviewHtml({
    slug,
    name: saved.name || slug,
    blocks: Array.isArray(saved.blocks) ? saved.blocks : [],
    screens: saved.screens,
    activeScreenId: saved.activeScreenId,
  });
  let updatedAt = storedFile.updatedAt;
  const currentCss = await readDesignFile(projectRoot, slug, "styles.css").catch(() => null);
  if (!currentCss || currentCss.content !== stylesCss) {
    const cssResult = await writeDesignFile(projectRoot, slug, "styles.css", stylesCss);
    updatedAt = cssResult.updatedAt;
  }
  const currentHtml = await readDesignFile(projectRoot, slug, "index.html").catch(() => null);
  if (!currentHtml || currentHtml.content !== indexHtml) {
    const htmlResult = await writeDesignFile(projectRoot, slug, "index.html", indexHtml);
    updatedAt = htmlResult.updatedAt;
  }
  return {
    slug,
    files: ["design.json", "index.html", "styles.css"],
    updatedAt,
  };
}

async function writeDesignTool(
  projectRoot: string,
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const slug = requireString(args, "slug");
  const document = args.document;
  if (!isRecord(document)) {
    throw new Error("document debe ser un objeto JSON.");
  }
  if (typeof document.name !== "string" || document.name.trim() === "") {
    throw new Error("document.name debe ser un string no vacío.");
  }
  if (!Array.isArray(document.blocks)) {
    throw new Error("document.blocks debe ser un array.");
  }
  if (document.screens !== undefined && !Array.isArray(document.screens)) {
    throw new Error("document.screens debe ser un array.");
  }
  const content = `${JSON.stringify(document, null, 2)}\n`;
  await writeDesignFile(projectRoot, slug, "design.json", content);
  return regenerateDesignPreviewFiles(projectRoot, slug);
}

async function executeTool(
  projectRoot: string,
  name: string,
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  switch (name) {
    case "studio_context":
      return studioContextTool(projectRoot, args);
    case "read_design":
      return readDesignTool(projectRoot, args);
    case "read_design_file":
      return readDesignFileTool(projectRoot, args);
    case "read_design_system_file":
      return readDesignSystemFileTool(projectRoot, args);
    case "write_design":
      return writeDesignTool(projectRoot, args);
    default:
      throw new Error(`Herramienta desconocida: ${name}`);
  }
}

function toolErrorResult(message: string): Record<string, unknown> {
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

async function handleToolCall(
  projectRoot: string,
  params: unknown
): Promise<Record<string, unknown>> {
  const record = isRecord(params) ? params : {};
  const name = typeof record.name === "string" ? record.name : "";
  if (name === "") return toolErrorResult("Falta el nombre de la herramienta.");
  const rawArgs = record.arguments;
  if (rawArgs !== undefined && rawArgs !== null && !isRecord(rawArgs)) {
    return toolErrorResult("Los argumentos deben ser un objeto JSON.");
  }
  const args = isRecord(rawArgs) ? rawArgs : {};
  try {
    const payload = await executeTool(projectRoot, name, args);
    return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return toolErrorResult(message);
  }
}

function jsonRpcError(
  id: string | number | null,
  code: number,
  message: string
): JsonRpcResponse {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

function normalizeId(value: unknown): string | number | null {
  if (typeof value === "string" || typeof value === "number" || value === null) {
    return value;
  }
  return null;
}

async function handleMessage(
  line: string,
  projectRoot: string,
  version: string,
  onRequest?: (method: string, params: Record<string, unknown>) => Promise<void> | void
): Promise<JsonRpcResponse | null> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    return jsonRpcError(null, -32700, "Parse error");
  }
  if (!isRecord(parsed)) {
    return jsonRpcError(null, -32600, "Invalid Request");
  }
  const hasId =
    Object.prototype.hasOwnProperty.call(parsed, "id") && parsed.id !== undefined;
  if (!hasId) return null;
  const id = normalizeId(parsed.id);
  const method = parsed.method;
  if (typeof method !== "string") {
    return jsonRpcError(id, -32600, "Invalid Request");
  }
  await onRequest?.(method, isRecord(parsed.params) ? parsed.params : {});
  if (method === "notifications/initialized") {
    return { jsonrpc: "2.0", id, result: {} };
  }
  if (method === "initialize") {
    const params = isRecord(parsed.params) ? parsed.params : {};
    const protocolVersion =
      typeof params.protocolVersion === "string"
        ? params.protocolVersion
        : DEFAULT_PROTOCOL_VERSION;
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: "fwinit-studio", version },
        instructions: INSTRUCTIONS,
      },
    };
  }
  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOL_DEFINITIONS } };
  }
  if (method === "tools/call") {
    const result = await handleToolCall(projectRoot, parsed.params);
    return { jsonrpc: "2.0", id, result };
  }
  return jsonRpcError(id, -32601, "Method not found");
}

function writeResponse(
  output: NodeJS.WritableStream,
  payload: JsonRpcResponse
): Promise<void> {
  const line = `${JSON.stringify(payload)}\n`;
  return new Promise((resolve, reject) => {
    try {
      output.write(line, (error?: Error | null) => {
        if (error) reject(error);
        else resolve();
      });
    } catch (error) {
      reject(error);
    }
  });
}

export async function runStudioMcp(options: StudioMcpOptions = {}): Promise<void> {
  const projectRoot = options.projectRoot ?? process.cwd();
  const version = options.version ?? "0.0.0";
  const input = options.input ?? process.stdin;
  const output = options.output ?? process.stdout;
  const stateRoot = options.stateRoot ?? defaultMcpStateRoot(process.env.HOME);
  const resolvedProjectRoot = resolve(projectRoot);
  const sessionPath = mcpSessionStatusPath(
    stateRoot,
    resolvedProjectRoot,
    process.pid
  );
  const now = new Date().toISOString();
  const session: {
    pid: number;
    projectRoot: string;
    version: string;
    startedAt: string;
    lastSeenAt: string;
    clientName?: string;
    clientVersion?: string;
  } = {
    pid: process.pid,
    projectRoot: resolvedProjectRoot,
    version,
    startedAt: now,
    lastSeenAt: now,
  };
  const writeSession = async (): Promise<void> => {
    try {
      await mkdir(dirname(sessionPath), { recursive: true });
      await writeFile(sessionPath, `${JSON.stringify(session)}\n`, "utf8");
    } catch {}
  };
  const clearSession = (): void => {
    try {
      rmSync(sessionPath, { force: true });
    } catch {}
  };
  const trackRequest = async (
    method: string,
    params: Record<string, unknown>
  ): Promise<void> => {
    session.lastSeenAt = new Date().toISOString();
    if (method === "initialize" && isRecord(params.clientInfo)) {
      if (typeof params.clientInfo.name === "string") {
        session.clientName = params.clientInfo.name;
      }
      if (typeof params.clientInfo.version === "string") {
        session.clientVersion = params.clientInfo.version;
      }
    }
    await writeSession();
  };
  const usesProcessStreams = !options.input && !options.output;
  await writeSession();
  if (usesProcessStreams) process.once("exit", clearSession);
  let buffer = "";
  const processLine = async (line: string): Promise<void> => {
    const normalized = line.endsWith("\r") ? line.slice(0, -1) : line;
    if (normalized.trim() === "") return;
    const response = await handleMessage(
      normalized,
      projectRoot,
      version,
      trackRequest
    );
    if (response !== null) await writeResponse(output, response);
  };
  try {
    for await (const chunk of input) {
      const text =
        typeof chunk === "string"
          ? chunk
          : Buffer.from(chunk as Uint8Array).toString("utf8");
      buffer += text;
      let newline = buffer.indexOf("\n");
      while (newline !== -1) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        await processLine(line);
        newline = buffer.indexOf("\n");
      }
    }
    if (buffer.trim() !== "") await processLine(buffer);
  } finally {
    if (usesProcessStreams) process.removeListener("exit", clearSession);
    await rm(sessionPath, { force: true }).catch(() => undefined);
  }
}
