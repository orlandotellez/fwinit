/**
 * Reads the real design-system galleries into a compact preview model and
 * renders the truecolor/plain preview card used by the CLI menu.
 */
import { existsSync, readdirSync, readFileSync as readFileSyncSafe } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import chalk from "chalk";
import { EMBEDDED_DESIGN_PREVIEWS } from "./design-preview-data.js";
import { DASHBOARD_APPS, type DashboardApp, type Template } from "./templates.js";

export interface DesignPaletteToken {
  token: string;
  hex: string;
}

export interface DesignPreviewApp extends DashboardApp {
  purpose: string;
}

export interface DesignPreview {
  id: string;
  name: string;
  title: string;
  brief: string;
  palette: DesignPaletteToken[];
  fontFamily: string | null;
  apps: DesignPreviewApp[];
  source: string | null;
}

const APP_PURPOSES: Record<string, string> = {
  barberia: "Turnos, servicios y clientes de una barbería",
  inventario: "Productos, órdenes, proveedores y movimientos",
  pos: "Punto de venta con caja y ventas",
  agenda: "Turnos y agenda de profesionales",
  restaurante: "Menú, pedidos y KDS en cocina",
  finanzas: "Cuentas, flujo y seguimiento financiero",
  rrhh: "Empleados, fichaje y comisiones",
  crm: "Clientes, campañas y puntos de fidelidad",
};

export function dashboardAppPurpose(slug: string): string {
  return APP_PURPOSES[slug.toLowerCase()] ?? "Dashboard de ejemplo";
}

const PALETTE_CANDIDATES = [
  "--primary",
  "--secondary",
  "--tertiary",
  "--accent",
  "--tint",
  "--colorBrandBackground",
  "--error",
  "--danger",
  "--red",
  "--colorStatusDangerForeground1",
  "--surface",
  "--surface-container",
  "--bg-elevated",
  "--panel",
  "--background",
  "--bg-app",
  "--bg",
  "--page",
  "--on-surface",
  "--text",
  "--text-primary",
  "--label",
  "--colorNeutralForeground1",
];

interface GallerySource {
  htmlFile: string;
  dir: string;
}

function pickHtmlFromDir(dir: string): string | null {
  if (!existsSync(dir)) return null;
  let entries: string[];
  try {
    entries = readdirSync(dir).filter((name) => name.endsWith(".html")).sort();
  } catch {
    return null;
  }
  const designJson = join(dir, "design.json");
  if (existsSync(designJson)) {
    try {
      const parsed = JSON.parse(readFileSyncSafe(designJson, "utf-8")) as {
        artboards?: Array<{ file?: unknown }>;
      };
      const candidate = parsed.artboards?.[0]?.file;
      if (typeof candidate === "string" && entries.includes(candidate)) {
        return join(dir, candidate);
      }
    } catch {}
  }
  if (entries.includes("index.html")) return join(dir, "index.html");
  const gallery = entries.filter((name) => /^01-galeria-.*\.html$/.test(name));
  if (gallery.length === 1) return join(dir, gallery[0]);
  return entries[0] !== undefined ? join(dir, entries[0]) : null;
}

function resolveGallerySource(
  repoRoot: string | undefined,
  id: string
): GallerySource | null {
  if (repoRoot === undefined || repoRoot === "") return null;
  const dirs = [
    join(repoRoot, "material-web", "design", `${id}-gallery`),
    join(repoRoot, `${id}-gallery`),
  ];
  for (const dir of dirs) {
    const html = pickHtmlFromDir(dir);
    if (html !== null) return { htmlFile: html, dir };
  }
  const publicHtml = join(
    repoRoot,
    "landing-page",
    "public",
    "sistemas",
    id,
    "index.html"
  );
  if (existsSync(publicHtml)) {
    return { htmlFile: publicHtml, dir: join(repoRoot, "landing-page", "public", "sistemas", id) };
  }
  return null;
}

function normalizeHex(value: string): string | null {
  const raw = value.trim();
  const hex = /^#([0-9a-fA-F]{3,8})$/.exec(raw);
  if (hex) {
    const digits = hex[1];
    if (digits.length === 3) {
      return `#${digits
        .split("")
        .map((d) => d + d)
        .join("")
        .toUpperCase()}`;
    }
    if (digits.length === 4) {
      if (digits[3].toLowerCase() !== "f") return null;
      return `#${digits
        .slice(0, 3)
        .split("")
        .map((d) => d + d)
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
  let match: RegExpExecArray | null;
  let first = true;
  while ((match = root.exec(css)) !== null) {
    if (!first) break;
    first = false;
    const body = match[1];
    const prop = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
    let entry: RegExpExecArray | null;
    while ((entry = prop.exec(body)) !== null) {
      props.set(entry[1], entry[2].trim());
    }
  }
  if (props.size === 0) {
    const anyProp = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
    let entry: RegExpExecArray | null;
    while ((entry = anyProp.exec(css)) !== null) {
      if (!props.has(entry[1])) props.set(entry[1], entry[2].trim());
    }
  }
  return props;
}

function parsePalette(props: Map<string, string>): DesignPaletteToken[] {
  const palette: DesignPaletteToken[] = [];
  const seen = new Set<string>();
  for (const token of PALETTE_CANDIDATES) {
    if (seen.has(token)) continue;
    const raw = props.get(token);
    if (raw === undefined) continue;
    const hex = normalizeHex(raw);
    if (hex === null) continue;
    palette.push({ token, hex });
    seen.add(token);
    if (palette.length >= 8) break;
  }
  return palette;
}

function parseFont(props: Map<string, string>, css: string): string | null {
  for (const key of ["--font", "--font-sans", "--font-display", "--font-family"]) {
    const value = props.get(key);
    if (value !== undefined && value.trim() !== "") return value.trim();
  }
  const direct = /font-family\s*:\s*([^;{}]+);/i.exec(css);
  if (direct?.[1]?.trim()) return direct[1].trim();
  return null;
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

function readDesignJson(dir: string): { title?: string; brief?: string } | null {
  const file = join(dir, "design.json");
  if (!existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSyncSafe(file, "utf-8")) as {
      title?: unknown;
      brief?: unknown;
    };
    const result: { title?: string; brief?: string } = {};
    if (typeof parsed.title === "string" && parsed.title.trim() !== "") {
      result.title = parsed.title.trim();
    }
    if (typeof parsed.brief === "string" && parsed.brief.trim() !== "") {
      result.brief = parsed.brief.trim();
    }
    return result;
  } catch {
    return null;
  }
}

function buildApps(template: Template): DesignPreviewApp[] {
  const apps = template.apps ?? DASHBOARD_APPS;
  return apps.map((app) => ({
    slug: app.slug,
    label: app.label,
    purpose: dashboardAppPurpose(app.slug),
  }));
}

export async function readDesignPreview(
  repoRoot: string | undefined,
  template: Template
): Promise<DesignPreview> {
  const id = template.folder.toLowerCase();
  const embedded = EMBEDDED_DESIGN_PREVIEWS[id];
  const source = resolveGallerySource(repoRoot, id);
  const base: DesignPreview = {
    id,
    name: template.name,
    title: embedded?.title ?? template.name,
    brief: embedded?.brief ?? template.description,
    palette: embedded?.palette.map((entry) => ({ ...entry })) ?? [],
    fontFamily: embedded?.fontFamily ?? null,
    apps: buildApps(template),
    source: source?.htmlFile ?? null,
  };
  if (source === null) return base;

  let html: string;
  try {
    html = await readFile(source.htmlFile, "utf-8");
  } catch {
    return base;
  }
  const json = readDesignJson(source.dir);
  const liveTitle = json?.title ?? htmlTitle(html);
  const liveBrief = json?.brief ?? liveTitle;
  const css = extractStyleBlocks(html);
  const props = parseCustomProperties(css);
  const livePalette = parsePalette(props);
  const liveFont = parseFont(props, css);
  return {
    ...base,
    title:
      liveTitle !== null && liveTitle.trim() !== "" ? liveTitle : base.title,
    brief:
      liveBrief !== null && liveBrief.trim() !== "" ? liveBrief : base.brief,
    palette: livePalette.length > 0 ? livePalette : base.palette,
    fontFamily:
      liveFont !== null && liveFont.trim() !== ""
        ? liveFont
        : base.fontFamily,
  };
}

export function firstFontFamily(font: string): string {
  const first = font.split(",")[0]?.trim() ?? font;
  return first.replace(/^["']|["']$/g, "");
}

function visibleLength(text: string): number {
  return [...text.replace(/\u001b\[[0-9;]*m/g, "")].length;
}

function wrapPlain(text: string, width: number, indent = ""): string[] {
  const limit = Math.max(8, width - [...indent].length);
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [indent];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current === "" ? word : `${current} ${word}`;
    if (visibleLength(candidate) <= limit) {
      current = candidate;
      continue;
    }
    if (current !== "") lines.push(indent + current);
    if (visibleLength(word) <= limit) {
      current = word;
    } else {
      let chunk = "";
      for (const char of word) {
        if (visibleLength(chunk + char) > limit) {
          lines.push(indent + chunk);
          chunk = char;
        } else {
          chunk += char;
        }
      }
      current = chunk;
    }
  }
  if (current !== "") lines.push(indent + current);
  return lines;
}

function packItems(
  prefix: string,
  items: string[],
  width: number,
  separator = "  "
): string[] {
  const indent = " ".repeat(prefix.length);
  const lines: string[] = [];
  let current = prefix;
  let currentLength = visibleLength(prefix);
  for (const item of items) {
    const itemLength = visibleLength(item);
    const addition = currentLength === visibleLength(prefix) ? item : separator + item;
    if (currentLength + visibleLength(addition) > width && currentLength > visibleLength(prefix)) {
      lines.push(current);
      current = indent + item;
      currentLength = [...indent].length + itemLength;
    } else {
      current += addition;
      currentLength += visibleLength(addition);
    }
  }
  if (currentLength > visibleLength(prefix) || lines.length === 0) lines.push(current);
  return lines;
}

export function renderDesignPreviewCard(
  preview: DesignPreview,
  options: { columns?: number; color?: boolean; prefix?: string } = {}
): string {
  const columns = options.columns ?? 80;
  const color = options.color ?? chalk.level > 0;
  const width = Math.max(32, columns);
  const prefix = options.prefix ?? "";
  const bold = (text: string): string =>
    color && chalk.level > 0 ? chalk.bold(text) : text;
  const dim = (text: string): string =>
    color && chalk.level > 0 ? chalk.dim(text) : text;
  const paintHex = (hex: string, text: string): string =>
    color && chalk.level > 0 ? chalk.hex(hex)(text) : text;

  const lines: string[] = [];
  for (const line of wrapPlain(`${bold(preview.title)}`, width, prefix)) {
    lines.push(line);
  }
  if (preview.brief !== "" && preview.brief !== preview.title) {
    for (const line of wrapPlain(preview.brief, width, `${prefix}  `)) {
      lines.push(dim(line));
    }
  }

  const palettePrefix = `${prefix}  paleta     `;
  if (preview.palette.length === 0) {
    lines.push(dim(`${palettePrefix}sin tokens legibles`));
  } else {
    const items = preview.palette.map(
      (entry) => `${paintHex(entry.hex, "███")} ${entry.hex} ${entry.token}`
    );
    lines.push(...packItems(palettePrefix, items, width));
  }

  const fontPrefix = `${prefix}  tipografía `;
  if (preview.fontFamily === null || preview.fontFamily.trim() === "") {
    lines.push(dim(`${fontPrefix}sin tipografía legible`));
  } else {
    const family = firstFontFamily(preview.fontFamily);
    const sample = `${family} — Aa Bb Cc 0123`;
    const wrapped = wrapPlain(sample, width, fontPrefix);
    lines.push(wrapped[0] ?? `${fontPrefix}${sample}`);
    for (const extra of wrapped.slice(1)) lines.push(extra);
  }

  const appsPrefix = `${prefix}  apps       `;
  const appsText = preview.apps.map((app) => app.label).join(" · ");
  const appLines = wrapPlain(appsText === "" ? "sin apps" : appsText, width, appsPrefix);
  lines.push(appLines[0] ?? `${appsPrefix}sin apps`);
  for (const extra of appLines.slice(1)) lines.push(extra);

  return lines.join("\n");
}

export function designPreviewDetailLines(
  preview: DesignPreview,
  options: { color?: boolean } = {}
): string[] {
  const color = options.color ?? chalk.level > 0;
  const paint = (text: string, style: (value: string) => string): string =>
    color && chalk.level > 0 ? style(text) : text;
  const lines: string[] = [];
  lines.push(paint(preview.title, (value) => chalk.bold(value)));
  const brief = preview.brief.trim();
  if (brief !== "" && brief !== preview.title.trim()) {
    lines.push(brief);
  }
  lines.push("");
  if (preview.palette.length === 0) {
    lines.push(paint("Paleta: sin tokens legibles", (value) => chalk.dim(value)));
  } else {
    lines.push("Paleta:");
    for (const entry of preview.palette) {
      const swatch = color && chalk.level > 0 ? chalk.hex(entry.hex)("███") : "███";
      lines.push(`${swatch} ${entry.hex} ${entry.token}`);
    }
  }
  if (preview.fontFamily === null || preview.fontFamily.trim() === "") {
    lines.push(paint("Tipografía: sin tipografía legible", (value) => chalk.dim(value)));
  } else {
    const family = firstFontFamily(preview.fontFamily);
    lines.push(`Tipografía: ${family} — Aa Bb Cc 0123`);
  }
  const appsText = preview.apps.map((app) => app.label).join(" · ");
  lines.push(`Apps: ${appsText === "" ? "sin apps" : appsText}`);
  return lines;
}

export function formatDesignChoiceDescription(
  preview: DesignPreview,
  fallback: string,
  options: { color?: boolean } = {}
): string {
  const color = options.color ?? chalk.level > 0;
  const paint = (hex: string, text: string): string =>
    color && chalk.level > 0 ? chalk.hex(hex)(text) : text;
  const dots = preview.palette
    .slice(0, 5)
    .map((entry) => paint(entry.hex, "███"))
    .join(" ");
  const text = preview.brief.trim() === "" ? fallback : preview.brief.trim();
  return dots === "" ? text : `${dots}  ${text}`;
}
