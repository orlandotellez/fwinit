/** Pure design-editor model: block operations, AI actions, scoped canvas CSS and exported HTML/CSS generation. */
export type DesignBlockType =
  | "section"
  | "container"
  | "heading"
  | "text"
  | "button"
  | "input"
  | "card"
  | "image"
  | "divider";

export interface DesignBlock {
  id: string;
  type: DesignBlockType;
  text?: string;
  src?: string;
  alt?: string;
  children?: DesignBlock[];
  style?: Record<string, string>;
}

export interface DesignPaletteToken {
  token: string;
  hex: string;
}

export interface DesignSystemInfo {
  id?: string;
  name?: string;
  title?: string;
  palette?: readonly DesignPaletteToken[];
  fontFamily?: string | null;
}

export interface DesignDocument {
  name: string;
  designSystem: string | null;
  createdAt: string;
  updatedAt: string;
  blocks: DesignBlock[];
}

export type DesignAiAction =
  | { type: "set_blocks"; blocks: DesignBlock[] }
  | { type: "insert_block"; parentId: string | null; index?: number; block: DesignBlock }
  | { type: "update_block"; id: string; patch: Partial<Pick<DesignBlock, "text" | "src" | "alt" | "style">> }
  | { type: "delete_block"; id: string };

export const DESIGN_BLOCK_TYPES: readonly DesignBlockType[] = [
  "section",
  "container",
  "heading",
  "text",
  "button",
  "input",
  "card",
  "image",
  "divider",
];

export const DESIGN_BLOCK_LABELS: Record<DesignBlockType, string> = {
  section: "Sección",
  container: "Contenedor",
  heading: "Título",
  text: "Texto",
  button: "Botón",
  input: "Campo",
  card: "Tarjeta",
  image: "Imagen",
  divider: "Divisor",
};

const BLOCK_DEFAULTS: Record<DesignBlockType, Partial<DesignBlock>> = {
  section: { children: [], style: { padding: "32px", gap: "16px", "flex-direction": "column" } },
  container: { children: [], style: { padding: "16px", gap: "12px", "flex-direction": "column" } },
  heading: { text: "Título", style: { "font-size": "32px", "font-weight": "700" } },
  text: { text: "Escribe tu texto aquí.", style: { "font-size": "16px" } },
  button: { text: "Botón", style: { "font-size": "16px", "font-weight": "600" } },
  input: { text: "Escribe acá", style: { padding: "12px", "border-radius": "8px" } },
  card: {
    children: [],
    style: {
      padding: "24px",
      gap: "12px",
      "flex-direction": "column",
      "border-radius": "16px",
    },
  },
  image: { src: "", alt: "Imagen", style: { "max-width": "100%" } },
  divider: { style: { margin: "16px 0" } },
};

const DEFAULT_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export function isContainerBlock(type: string): boolean {
  return type === "section" || type === "container" || type === "card";
}

function collectBlockIds(blocks: DesignBlock[] | undefined, ids: Set<string>): void {
  for (const block of blocks || []) {
    if (!block || typeof block !== "object") continue;
    if (typeof block.id === "string" && block.id) ids.add(block.id);
    collectBlockIds(block.children, ids);
  }
}

function nextIdFromSet(ids: Set<string>): string {
  let max = 0;
  for (const id of ids) {
    const match = /^blk-(\d+)$/.exec(id);
    if (match) max = Math.max(max, Number(match[1]));
  }
  let next = max + 1;
  let candidate = `blk-${next}`;
  while (ids.has(candidate)) {
    next += 1;
    candidate = `blk-${next}`;
  }
  ids.add(candidate);
  return candidate;
}

export function generateDesignBlockId(blocks: DesignBlock[]): string {
  const ids = new Set<string>();
  collectBlockIds(blocks, ids);
  return nextIdFromSet(ids);
}

export function createDesignBlock(type: DesignBlockType, id?: string): DesignBlock {
  const defaults = BLOCK_DEFAULTS[type] || {};
  const block: DesignBlock = {
    id: id || "blk-1",
    type,
    ...JSON.parse(JSON.stringify(defaults)),
  };
  if (isContainerBlock(type) && !Array.isArray(block.children)) block.children = [];
  return block;
}

export function cloneDesignBlocks(blocks: DesignBlock[] | undefined): DesignBlock[] {
  if (!Array.isArray(blocks)) return [];
  return blocks.map((block) => {
    const copy: DesignBlock = {
      id: block.id,
      type: block.type,
    };
    if (block.text !== undefined) copy.text = block.text;
    if (block.src !== undefined) copy.src = block.src;
    if (block.alt !== undefined) copy.alt = block.alt;
    if (block.style) copy.style = { ...block.style };
    if (block.children) copy.children = cloneDesignBlocks(block.children);
    return copy;
  });
}

export function findDesignBlock(blocks: DesignBlock[] | undefined, id: string | null | undefined): DesignBlock | null {
  if (!id) return null;
  for (const block of blocks || []) {
    if (!block || typeof block !== "object") continue;
    if (block.id === id) return block;
    const found = findDesignBlock(block.children, id);
    if (found) return found;
  }
  return null;
}

export interface DesignBlockLocation {
  parent: DesignBlock | null;
  list: DesignBlock[];
  index: number;
}

export function findDesignBlockParent(
  blocks: DesignBlock[],
  id: string | null | undefined
): DesignBlockLocation | null {
  if (!id) return null;
  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    if (block.id === id) return { parent: null, list: blocks, index };
    if (block.children && block.children.length) {
      const child = block.children.findIndex((entry) => entry.id === id);
      if (child !== -1) return { parent: block, list: block.children, index: child };
      const nested = findDesignBlockParent(block.children, id);
      if (nested) return nested;
    }
  }
  return null;
}

function insertIntoList(list: DesignBlock[], block: DesignBlock, index?: number): void {
  if (index === undefined || index === null || Number.isNaN(Number(index))) {
    list.push(block);
    return;
  }
  const position = Math.max(0, Math.min(list.length, Math.floor(Number(index))));
  list.splice(position, 0, block);
}

export function insertDesignBlock(
  blocks: DesignBlock[],
  block: DesignBlock,
  parentId: string | null,
  index?: number
): DesignBlock[] {
  if (parentId) {
    const parent = findDesignBlock(blocks, parentId);
    if (parent && isContainerBlock(parent.type)) {
      if (!Array.isArray(parent.children)) parent.children = [];
      insertIntoList(parent.children, block, index);
      return blocks;
    }
  }
  insertIntoList(blocks, block, index);
  return blocks;
}

export function updateDesignBlock(
  blocks: DesignBlock[],
  id: string,
  patch: Partial<Pick<DesignBlock, "text" | "src" | "alt" | "style">>
): DesignBlock | null {
  const block = findDesignBlock(blocks, id);
  if (!block) return null;
  for (const key of ["text", "src", "alt"] as const) {
    if (!Object.prototype.hasOwnProperty.call(patch, key)) continue;
    const value = patch[key];
    if (typeof value === "string") block[key] = value;
    else delete block[key];
  }
  if (patch.style && typeof patch.style === "object") {
    const style = { ...(block.style || {}) };
    for (const [property, value] of Object.entries(patch.style)) {
      if (typeof value === "string" && value !== "") style[property] = value;
      else delete style[property];
    }
    block.style = style;
  }
  return block;
}

export function deleteDesignBlock(blocks: DesignBlock[], id: string): DesignBlock | null {
  const location = findDesignBlockParent(blocks, id);
  if (!location) return null;
  const removed = location.list.splice(location.index, 1);
  return removed[0] || null;
}

export function moveDesignBlock(blocks: DesignBlock[], id: string, direction: -1 | 1): boolean {
  const location = findDesignBlockParent(blocks, id);
  if (!location) return false;
  const target = location.index + direction;
  if (target < 0 || target >= location.list.length) return false;
  const current = location.list[location.index];
  location.list[location.index] = location.list[target];
  location.list[target] = current;
  return true;
}

function cloneBlockWithFreshIds(block: DesignBlock, ids: Set<string>): DesignBlock {
  const copy: DesignBlock = {
    id: nextIdFromSet(ids),
    type: block.type,
  };
  if (block.text !== undefined) copy.text = block.text;
  if (block.src !== undefined) copy.src = block.src;
  if (block.alt !== undefined) copy.alt = block.alt;
  if (block.style) copy.style = { ...block.style };
  if (block.children) copy.children = block.children.map((child) => cloneBlockWithFreshIds(child, ids));
  return copy;
}

export function duplicateDesignBlock(blocks: DesignBlock[], id: string): DesignBlock | null {
  const location = findDesignBlockParent(blocks, id);
  if (!location) return null;
  const original = location.list[location.index];
  const ids = new Set<string>();
  collectBlockIds(blocks, ids);
  const copy = cloneBlockWithFreshIds(original, ids);
  location.list.splice(location.index + 1, 0, copy);
  return copy;
}

function ensureBlockIds(blocks: DesignBlock[]): void {
  const ids = new Set<string>();
  collectBlockIds(blocks, ids);
  const visit = (list: DesignBlock[]): void => {
    for (const block of list) {
      if (!block || typeof block !== "object") continue;
      if (!block.id) block.id = nextIdFromSet(ids);
      else ids.add(block.id);
      if (Array.isArray(block.children)) visit(block.children);
    }
  };
  visit(blocks);
}

export function applyDesignAiActions(blocks: DesignBlock[], actions: DesignAiAction[]): DesignBlock[] {
  let current = blocks;
  for (const action of actions || []) {
    if (!action || typeof action !== "object") continue;
    if (action.type === "set_blocks") {
      if (Array.isArray(action.blocks)) {
        current = cloneDesignBlocks(action.blocks);
        ensureBlockIds(current);
      }
      continue;
    }
    if (action.type === "insert_block") {
      if (action.block && typeof action.block === "object") {
        const block = action.block as DesignBlock;
        if (!block.id) block.id = generateDesignBlockId(current);
        if (isContainerBlock(block.type) && !Array.isArray(block.children)) block.children = [];
        insertDesignBlock(current, block, action.parentId ?? null, action.index);
      }
      continue;
    }
    if (action.type === "update_block") {
      updateDesignBlock(current, action.id, action.patch || {});
      continue;
    }
    if (action.type === "delete_block") {
      deleteDesignBlock(current, action.id);
    }
  }
  return current;
}

export function assetPathFromDesignSrc(src?: string | null): string | null {
  const value = String(src || "").trim();
  if (!value) return null;
  if (value.indexOf("/api/designs/asset") === 0) {
    const queryIndex = value.indexOf("?");
    if (queryIndex === -1) return null;
    const params = new URLSearchParams(value.slice(queryIndex + 1));
    const path = params.get("path");
    if (!path) return null;
    const normalized = path.replace(/^\/+/, "");
    return normalized.indexOf("assets/") === 0 ? normalized : null;
  }
  if (value.indexOf("assets/") === 0) return value;
  return null;
}

export function designAssetApiUrl(slug: string, path: string): string {
  return `/api/designs/asset?slug=${encodeURIComponent(slug)}&path=${encodeURIComponent(path)}`;
}

function relativeAssetSrc(src?: string | null): string {
  const value = String(src || "").trim();
  if (!value) return "";
  const path = assetPathFromDesignSrc(value);
  return path || value;
}

function safeCssValue(value: string): string {
  return String(value)
    .replace(/[;{}<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function designSystemCssVars(system?: DesignSystemInfo | null): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const entry of system?.palette || []) {
    if (!entry || typeof entry.token !== "string" || typeof entry.hex !== "string") continue;
    const rawToken = entry.token.trim();
    const token = rawToken.indexOf("--") === 0 ? rawToken : `--${rawToken.replace(/^-+/, "")}`;
    if (!/^--[a-zA-Z0-9-]+$/.test(token)) continue;
    const value = safeCssValue(entry.hex);
    if (!value) continue;
    vars[token] = value;
  }
  const font = safeCssValue(String(system?.fontFamily || "")) || DEFAULT_FONT;
  vars["--fw-font"] = font;
  return vars;
}

export function designCssDeclarations(style?: Record<string, string>): string[] {
  const declarations: string[] = [];
  for (const [property, value] of Object.entries(style || {})) {
    if (!/^[a-zA-Z-]+$/.test(property)) continue;
    if (typeof value !== "string") continue;
    const raw = value.trim();
    if (!raw || /[;{}<>]/.test(raw)) continue;
    declarations.push(`${property}: ${raw};`);
  }
  return declarations;
}

function escapeCssAttr(value: string): string {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/[\r\n<>{};]/g, "");
}

function collectBlockRules(blocks: DesignBlock[] | undefined, prefix: string, out: string[]): void {
  for (const block of blocks || []) {
    if (!block || typeof block !== "object") continue;
    const declarations = designCssDeclarations(block.style);
    if (declarations.length) {
      const selector = `${prefix ? `${prefix} ` : ""}[data-fw-id="${escapeCssAttr(block.id)}"]`;
      out.push(`${selector} {\n${declarations.map((line) => `  ${line}`).join("\n")}\n}`);
    }
    collectBlockRules(block.children, prefix, out);
  }
}

function baseCanvasCss(): string[] {
  return [
    ".fw-canvas-scope *,",
    ".fw-canvas-scope *::before,",
    ".fw-canvas-scope *::after {",
    "  box-sizing: border-box;",
    "}",
    ".fw-canvas-scope .fw-block {",
    "  min-width: 0;",
    "}",
    ".fw-canvas-scope .fw-section,",
    ".fw-canvas-scope .fw-container,",
    ".fw-canvas-scope .fw-card {",
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: 16px;",
    "}",
    ".fw-canvas-scope .fw-heading {",
    "  margin: 0;",
    "  font-family: inherit;",
    "  line-height: 1.2;",
    "}",
    ".fw-canvas-scope .fw-text {",
    "  margin: 0;",
    "}",
    ".fw-canvas-scope .fw-button {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  align-self: flex-start;",
    "  padding: 10px 18px;",
    "  border: 0;",
    "  border-radius: 8px;",
    "  background: var(--primary, #6750a4);",
    "  color: var(--on-primary, #ffffff);",
    "  font: inherit;",
    "  font-weight: 600;",
    "  cursor: pointer;",
    "}",
    ".fw-canvas-scope .fw-input {",
    "  width: 100%;",
    "  padding: 10px 12px;",
    "  border: 1px solid color-mix(in srgb, currentColor 22%, transparent);",
    "  border-radius: 8px;",
    "  background: transparent;",
    "  color: inherit;",
    "  font: inherit;",
    "}",
    ".fw-canvas-scope .fw-card {",
    "  padding: 16px;",
    "  border-radius: 12px;",
    "  background: color-mix(in srgb, var(--surface-container, var(--bg-elevated, #ffffff)) 70%, transparent);",
    "  box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);",
    "}",
    ".fw-canvas-scope .fw-image {",
    "  display: block;",
    "  max-width: 100%;",
    "  height: auto;",
    "}",
    ".fw-canvas-scope .fw-divider {",
    "  width: 100%;",
    "  margin: 16px 0;",
    "  border: 0;",
    "  border-top: 1px solid color-mix(in srgb, currentColor 20%, transparent);",
    "}",
  ];
}

function baseExportCss(): string[] {
  return [
    "*,",
    "*::before,",
    "*::after {",
    "  box-sizing: border-box;",
    "}",
    "html,",
    "body {",
    "  margin: 0;",
    "}",
    "body {",
    "  font-family: var(--fw-font);",
    "  color: var(--on-surface, var(--label, var(--text-primary, #1d1b20)));",
    "  background: var(--background, var(--bg, var(--bg-app, #ffffff)));",
    "  line-height: 1.5;",
    "}",
    "#page {",
    "  min-height: 100vh;",
    "  padding: 24px;",
    "}",
    ".fw-block {",
    "  min-width: 0;",
    "}",
    ".fw-section,",
    ".fw-container,",
    ".fw-card {",
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: 16px;",
    "}",
    ".fw-heading {",
    "  margin: 0;",
    "  font-family: inherit;",
    "  line-height: 1.2;",
    "}",
    ".fw-text {",
    "  margin: 0;",
    "}",
    ".fw-button {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  align-self: flex-start;",
    "  padding: 10px 18px;",
    "  border: 0;",
    "  border-radius: 8px;",
    "  background: var(--primary, #6750a4);",
    "  color: var(--on-primary, #ffffff);",
    "  font: inherit;",
    "  font-weight: 600;",
    "  cursor: pointer;",
    "}",
    ".fw-input {",
    "  width: 100%;",
    "  padding: 10px 12px;",
    "  border: 1px solid color-mix(in srgb, currentColor 22%, transparent);",
    "  border-radius: 8px;",
    "  background: transparent;",
    "  color: inherit;",
    "  font: inherit;",
    "}",
    ".fw-card {",
    "  padding: 16px;",
    "  border-radius: 12px;",
    "  background: color-mix(in srgb, var(--surface-container, var(--bg-elevated, #ffffff)) 70%, transparent);",
    "  box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);",
    "}",
    ".fw-image {",
    "  display: block;",
    "  max-width: 100%;",
    "  height: auto;",
    "}",
    ".fw-divider {",
    "  width: 100%;",
    "  margin: 16px 0;",
    "  border: 0;",
    "  border-top: 1px solid color-mix(in srgb, currentColor 20%, transparent);",
    "}",
  ];
}

export function generateCanvasCss(system: DesignSystemInfo | null | undefined, blocks: DesignBlock[]): string {
  const vars = designSystemCssVars(system);
  const varLines = Object.entries(vars).map(([token, value]) => `  ${token}: ${value};`);
  const root = [
    ".fw-canvas-scope {",
    ...varLines,
    "  color: var(--on-surface, var(--label, var(--text-primary, #1d1b20)));",
    "  background: var(--background, var(--bg, var(--bg-app, #ffffff)));",
    "  font-family: var(--fw-font);",
    "  line-height: 1.5;",
    "}",
  ];
  const rules: string[] = [];
  collectBlockRules(blocks, ".fw-canvas-scope", rules);
  return `${root.join("\n")}\n${baseCanvasCss().join("\n")}\n${rules.join("\n")}\n`;
}

export function generateDesignExportCss(
  system: DesignSystemInfo | null | undefined,
  blocks: DesignBlock[]
): string {
  const vars = designSystemCssVars(system);
  const root = [":root {", ...Object.entries(vars).map(([token, value]) => `  ${token}: ${value};`), "}"];
  const rules: string[] = [];
  collectBlockRules(blocks, "", rules);
  return `${root.join("\n")}\n${baseExportCss().join("\n")}\n${rules.join("\n")}\n`;
}

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderBlockOpen(block: DesignBlock, tag: string): string {
  const type = DESIGN_BLOCK_TYPES.includes(block.type) ? block.type : "container";
  return `<${tag} class="fw-block fw-${type}" data-fw-id="${escapeHtml(block.id || "")}"`;
}

export function renderDesignBlockHtml(block: DesignBlock): string {
  const children = (block.children || []).map(renderDesignBlockHtml).join("\n");
  switch (block.type) {
    case "section":
      return `${renderBlockOpen(block, "section")}>\n${children}\n</section>`;
    case "container":
      return `${renderBlockOpen(block, "div")}>\n${children}\n</div>`;
    case "card":
      return `${renderBlockOpen(block, "article")}>\n${children}\n</article>`;
    case "heading":
      return `${renderBlockOpen(block, "h2")}>${escapeHtml(block.text || "")}</h2>`;
    case "text":
      return `${renderBlockOpen(block, "p")}>${escapeHtml(block.text || "")}</p>`;
    case "button":
      return `${renderBlockOpen(block, "button")} type="button">${escapeHtml(block.text || "")}</button>`;
    case "input":
      return `${renderBlockOpen(block, "input")} type="text" placeholder="${escapeHtml(block.text || "")}" />`;
    case "image":
      return `${renderBlockOpen(block, "img")} src="${escapeHtml(relativeAssetSrc(block.src))}" alt="${escapeHtml(block.alt || "")}" />`;
    case "divider":
      return `${renderBlockOpen(block, "hr")} />`;
    default:
      return `${renderBlockOpen(block, "div")}>\n${children}\n</div>`;
  }
}

export function generateDesignHtml(options: { slug: string; name: string; blocks: DesignBlock[] }): string {
  const body = (options.blocks || []).map(renderDesignBlockHtml).join("\n");
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(options.name || options.slug)}</title>
<link rel="stylesheet" href="styles.css" />
</head>
<body>
<div id="page" data-design="${escapeHtml(options.slug)}">
${body}
</div>
</body>
</html>
`;
}

export function buildDesignJson(options: {
  name: string;
  designSystem: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  blocks: DesignBlock[];
}): string {
  const now = new Date().toISOString();
  const document: DesignDocument = {
    name: options.name,
    designSystem: options.designSystem ?? null,
    createdAt: options.createdAt || now,
    updatedAt: options.updatedAt || now,
    blocks: options.blocks || [],
  };
  return `${JSON.stringify(document, null, 2)}\n`;
}

export function parseDesignJson(content: string | object): Partial<DesignDocument> {
  const raw = typeof content === "string" ? JSON.parse(content) : content;
  if (!raw || typeof raw !== "object") return {};
  const source = raw as Record<string, unknown>;
  const result: Partial<DesignDocument> = {};
  if (typeof source.name === "string") result.name = source.name;
  if (typeof source.designSystem === "string" || source.designSystem === null) {
    result.designSystem = (source.designSystem as string | null) ?? null;
  }
  if (typeof source.createdAt === "string") result.createdAt = source.createdAt;
  if (typeof source.updatedAt === "string") result.updatedAt = source.updatedAt;
  if (Array.isArray(source.blocks)) result.blocks = cloneDesignBlocks(source.blocks as DesignBlock[]);
  return result;
}
