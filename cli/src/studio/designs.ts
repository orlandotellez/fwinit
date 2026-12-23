/** Storage, path confinement and asset rules for the studio design editor. */
import type { Stats } from "node:fs";
import {
  lstat,
  mkdir,
  readdir,
  readFile,
  realpath,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import type {
  BlockNode,
  DesignDocument,
  DesignMeta,
  DesignScreen,
  DesignSummary,
} from "./types.js";

const SLUG_PATTERN = /^[a-z0-9-]{1,40}$/;
const ALLOWED_DESIGN_FILES = new Set(["design.json", "index.html", "styles.css"]);
const MAX_TEXT_BYTES = 2 * 1024 * 1024;
const MAX_ASSET_BYTES = 5 * 1024 * 1024;

const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const MIME_ALLOWED_EXTENSIONS: Record<string, string[]> = {
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/webp": [".webp"],
  "image/gif": [".gif"],
};

const ASSET_EXTENSION_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

const PREVIEW_EXTENSIONS: Record<string, { contentType: string; html: boolean }> = {
  ".html": { contentType: "text/html; charset=utf-8", html: true },
  ".css": { contentType: "text/css; charset=utf-8", html: false },
  ".js": { contentType: "text/javascript; charset=utf-8", html: false },
  ".mjs": { contentType: "text/javascript; charset=utf-8", html: false },
  ".json": { contentType: "application/json; charset=utf-8", html: false },
  ".svg": { contentType: "image/svg+xml", html: false },
  ".webp": { contentType: "image/webp", html: false },
  ".png": { contentType: "image/png", html: false },
  ".jpg": { contentType: "image/jpeg", html: false },
  ".jpeg": { contentType: "image/jpeg", html: false },
  ".gif": { contentType: "image/gif", html: false },
  ".ico": { contentType: "image/x-icon", html: false },
  ".woff": { contentType: "font/woff", html: false },
  ".woff2": { contentType: "font/woff2", html: false },
  ".txt": { contentType: "text/plain; charset=utf-8", html: false },
};

export type DesignErrorCode =
  | "invalid"
  | "outside"
  | "missing"
  | "unsupported"
  | "too_large";

export class DesignError extends Error {
  readonly code: DesignErrorCode;
  readonly path: string;

  constructor(code: DesignErrorCode, path: string, message: string) {
    super(message);
    this.name = "DesignError";
    this.code = code;
    this.path = path;
  }
}

export interface CreateDesignInput {
  name: string;
  designSystem?: string | null;
}

export interface DuplicateDesignInput {
  slug: string;
  name?: string;
}

export interface UploadDesignAssetInput {
  slug: string;
  name: string;
  dataBase64: string;
  mime: string;
}

export interface DesignFileContent {
  path: string;
  content: string;
  updatedAt: string;
}

export interface DesignFileWriteResult {
  ok: true;
  bytes: number;
  updatedAt: string;
}

export interface DesignAsset {
  path: string;
  contentType: string;
  bytes: number;
  modified: string;
  data: Uint8Array;
}

export interface DesignAssetUpload {
  path: string;
  url: string;
}

export interface DesignDocumentContext {
  meta: DesignMeta;
  designJson: string;
  stylesCss: string;
  assets: Array<{ path: string; bytes: number }>;
}

export interface DesignPreviewFile {
  contentType: string;
  html: boolean;
  data: Uint8Array;
}

interface ResolvedDesign {
  slug: string;
  dir: string;
  real: string;
}

interface StoredDesign {
  document: DesignDocument;
  raw: string;
}

function fail(code: DesignErrorCode, path: string, message: string): never {
  throw new DesignError(code, path, message);
}

function isInside(root: string, candidate: string): boolean {
  if (candidate === root) return true;
  const prefix = root.endsWith(sep) ? root : `${root}${sep}`;
  return candidate.startsWith(prefix);
}

async function realpathOrNull(path: string): Promise<string | null> {
  try {
    return await realpath(path);
  } catch {
    return null;
  }
}

async function lstatOrNull(path: string) {
  try {
    return await lstat(path);
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isValidDesignSlug(slug: string): boolean {
  return typeof slug === "string" && SLUG_PATTERN.test(slug);
}

function assertSlug(slug: unknown): string {
  if (typeof slug !== "string" || !SLUG_PATTERN.test(slug)) {
    fail("invalid", String(slug), "Slug de diseño inválido.");
  }
  return slug;
}

export function slugifyDesignName(name: string): string {
  const normalized = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const slug = normalized
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return slug === "" ? "diseno" : slug;
}

function slugWithSuffix(base: string, attempt: number): string {
  if (attempt <= 1) return base;
  const suffix = `-${attempt}`;
  const trimmed = base.slice(0, 40 - suffix.length).replace(/-+$/g, "");
  return `${trimmed === "" ? "diseno" : trimmed}${suffix}`;
}

async function designRootExists(designRoot: string): Promise<boolean> {
  try {
    const info = await lstat(designRoot);
    return info.isDirectory();
  } catch {
    return false;
  }
}

async function pickUniqueSlug(designRoot: string, name: string): Promise<string> {
  const base = slugifyDesignName(name);
  for (let attempt = 1; attempt <= 1000; attempt += 1) {
    const candidate = slugWithSuffix(base, attempt);
    if ((await lstatOrNull(join(designRoot, candidate))) === null) return candidate;
  }
  fail("invalid", name, "No se pudo generar un slug único para el diseño.");
}

async function resolveDesignDir(projectRoot: string, slug: unknown): Promise<ResolvedDesign> {
  const validSlug = assertSlug(slug);
  const logicalRoot = resolve(projectRoot, "design");
  const logical = resolve(logicalRoot, validSlug);
  if (!isInside(logicalRoot, logical)) {
    fail("outside", validSlug, "El diseño pedido está fuera de design/.");
  }
  const realRoot = await realpathOrNull(logicalRoot);
  if (realRoot === null) {
    fail("missing", validSlug, "El proyecto no tiene carpeta design/.");
  }
  const rootInfo = await stat(realRoot).catch(() => null);
  if (rootInfo === null || !rootInfo.isDirectory()) {
    fail("missing", validSlug, "El proyecto no tiene carpeta design/.");
  }
  const real = await realpathOrNull(logical);
  if (real === null) {
    fail("missing", validSlug, `No existe el diseño ${validSlug}.`);
  }
  if (!isInside(realRoot, real)) {
    fail("outside", validSlug, "El diseño resuelve fuera de design/.");
  }
  const info = await stat(real).catch(() => null);
  if (info === null || !info.isDirectory()) {
    fail("missing", validSlug, `No existe el diseño ${validSlug}.`);
  }
  return { slug: validSlug, dir: logical, real };
}

function splitRelativePath(requested: unknown): string[] {
  if (typeof requested !== "string" || requested.trim() === "") {
    fail("invalid", String(requested), "La ruta del archivo está vacía.");
  }
  if (requested.includes("\u0000")) {
    fail("invalid", requested, "La ruta del archivo contiene un NUL.");
  }
  if (
    requested.startsWith("/") ||
    requested.startsWith("\\") ||
    /^[A-Za-z]:[\\/]/.test(requested)
  ) {
    fail("invalid", requested, "La ruta del archivo debe ser relativa al diseño.");
  }
  const segments = requested
    .split(/[\\/]+/)
    .filter((segment) => segment !== "" && segment !== ".");
  if (segments.includes("..")) {
    fail("outside", requested, "La ruta del archivo no puede salir del diseño.");
  }
  if (segments.length === 0) {
    fail("invalid", requested, "La ruta del archivo está vacía.");
  }
  return segments;
}

function allowedDesignFile(requested: unknown): string {
  const segments = splitRelativePath(requested);
  const posixPath = segments.join("/");
  if (segments.length !== 1 || !ALLOWED_DESIGN_FILES.has(segments[0] ?? "")) {
    fail(
      "unsupported",
      posixPath,
      "Solo se permiten los archivos design.json, index.html y styles.css."
    );
  }
  return posixPath;
}

async function readConfinedFile(
  design: ResolvedDesign,
  relativePath: unknown,
  options: { requireAssets?: boolean } = {}
): Promise<{ posixPath: string; logical: string; real: string; info: Stats }> {
  const segments = splitRelativePath(relativePath);
  const posixPath = segments.join("/");
  if (options.requireAssets) {
    if (segments[0] !== "assets") {
      fail("invalid", posixPath, "La ruta debe apuntar a assets/.");
    }
    if (segments.length !== 2) {
      fail("invalid", posixPath, "La ruta de asset debe ser assets/<archivo>.");
    }
  }
  const logical = resolve(design.dir, ...segments);
  if (!isInside(design.dir, logical)) {
    fail("outside", posixPath, "La ruta pedida está fuera del diseño.");
  }
  const real = await realpathOrNull(logical);
  if (real === null) {
    fail("missing", posixPath, `No existe el archivo ${posixPath}.`);
  }
  if (!isInside(design.real, real)) {
    fail("outside", posixPath, "El archivo resuelve fuera del diseño.");
  }
  const info = await stat(real).catch(() => null);
  if (info === null) {
    fail("missing", posixPath, `No existe el archivo ${posixPath}.`);
  }
  if (!info.isFile()) {
    fail("unsupported", posixPath, "El recurso no es un archivo regular.");
  }
  return { posixPath, logical, real, info };
}

async function resolveWriteTarget(design: ResolvedDesign, posixPath: string): Promise<string> {
  const logical = resolve(design.dir, posixPath);
  if (!isInside(design.dir, logical)) {
    fail("outside", posixPath, "La ruta pedida está fuera del diseño.");
  }
  const existing = await lstatOrNull(logical);
  if (existing !== null) {
    if (existing.isSymbolicLink()) {
      fail("outside", posixPath, "No se puede escribir a través de un symlink.");
    }
    if (!existing.isFile()) {
      fail("unsupported", posixPath, "El destino no es un archivo regular.");
    }
  }
  return logical;
}

async function readConfinedText(
  design: ResolvedDesign,
  relativePath: string
): Promise<{ text: string; info: Stats }> {
  const file = await readConfinedFile(design, relativePath);
  const buffer = await readFile(file.real).catch(() => null);
  if (buffer === null) {
    fail("missing", relativePath, `No se pudo leer ${relativePath}.`);
  }
  return { text: buffer.toString("utf8"), info: file.info };
}

async function readStoredDesign(design: ResolvedDesign): Promise<StoredDesign> {
  const { text, info } = await readConfinedText(design, "design.json");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    fail("invalid", "design.json", "design.json no es JSON válido.");
  }
  if (!isRecord(parsed)) {
    fail("invalid", "design.json", "design.json debe ser un objeto JSON.");
  }
  const fallbackTime = info.mtime.toISOString();
  if (parsed.html === true) {
    const parsedTitle = typeof parsed.title === "string" ? parsed.title.trim() : "";
    const parsedName = typeof parsed.name === "string" ? parsed.name.trim() : "";
    const name = parsedTitle !== "" ? parsedTitle : parsedName !== "" ? parsedName : design.slug;
    const designSystem = typeof parsed.designSystem === "string" ? parsed.designSystem : null;
    const createdAt = typeof parsed.createdAt === "string" ? parsed.createdAt : fallbackTime;
    const updatedAt = typeof parsed.updatedAt === "string" ? parsed.updatedAt : fallbackTime;
    const document: DesignDocument = {
      name,
      designSystem,
      createdAt,
      updatedAt,
      blocks: [],
      html: true,
    };
    return { raw: text, document };
  }
  if (typeof parsed.name !== "string") {
    fail("invalid", "design.json", "design.json debe tener name string.");
  }
  if (!Array.isArray(parsed.blocks)) {
    fail("invalid", "design.json", "design.json debe tener blocks array.");
  }
  const screens = normalizeStoredScreens(parsed.screens);
  const activeScreenId =
    typeof parsed.activeScreenId === "string" && parsed.activeScreenId.trim() !== ""
      ? parsed.activeScreenId
      : undefined;
  const designSystem = typeof parsed.designSystem === "string" ? parsed.designSystem : null;
  const createdAt = typeof parsed.createdAt === "string" ? parsed.createdAt : fallbackTime;
  const updatedAt = typeof parsed.updatedAt === "string" ? parsed.updatedAt : fallbackTime;
  const document: DesignDocument = {
    name: parsed.name,
    designSystem,
    createdAt,
    updatedAt,
    blocks: parsed.blocks as BlockNode[],
  };
  if (screens !== undefined) document.screens = screens;
  if (activeScreenId !== undefined) document.activeScreenId = activeScreenId;
  return { raw: text, document };
}

function htmlDesignPayload(document: DesignDocument): Record<string, unknown> {
  const payload: Record<string, unknown> = { title: document.name, html: true };
  if (document.designSystem !== null) payload.designSystem = document.designSystem;
  return payload;
}

function normalizeStoredScreens(value: unknown): DesignScreen[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    fail("invalid", "design.json", "design.json screens debe ser un array.");
  }
  const screens: DesignScreen[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) {
      fail("invalid", "design.json", "Cada pantalla debe ser un objeto.");
    }
    if (typeof entry.id !== "string" || entry.id.trim() === "") {
      fail("invalid", "design.json", "Cada pantalla debe tener id string.");
    }
    if (typeof entry.name !== "string" || entry.name.trim() === "") {
      fail("invalid", "design.json", "Cada pantalla debe tener name string.");
    }
    if (!Array.isArray(entry.blocks)) {
      fail("invalid", "design.json", "Cada pantalla debe tener blocks array.");
    }
    const screen: DesignScreen = {
      id: entry.id,
      name: entry.name,
      blocks: entry.blocks as BlockNode[],
    };
    if (typeof entry.group === "string" && entry.group.trim() !== "") {
      screen.group = entry.group;
    }
    screens.push(screen);
  }
  return screens;
}

async function touchDesignUpdatedAt(design: ResolvedDesign, updatedAt: string): Promise<void> {
  const stored = await readStoredDesign(design);
  const document: DesignDocument = { ...stored.document, updatedAt };
  const target = await resolveWriteTarget(design, "design.json");
  await writeFile(target, `${JSON.stringify(document, null, 2)}\n`, "utf8");
}

function toSummary(design: ResolvedDesign, document: DesignDocument): DesignSummary {
  const summary: DesignSummary = {
    slug: design.slug,
    name: document.name,
    designSystem: document.designSystem,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
  if (document.html === true) summary.html = true;
  return summary;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function scaffoldHtml(name: string, designSystem: string | null): string {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(name)}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body data-fw-design="${escapeHtml(designSystem ?? "")}">
  <div id="page"></div>
</body>
</html>
`;
}

const DEFAULT_STYLES = `:root {
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  color-scheme: light dark;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

body {
  margin: 0;
}

#page {
  min-height: 100vh;
}
`;

function normalizeName(name: unknown): string {
  if (typeof name !== "string" || name.trim() === "") {
    fail("invalid", String(name), "Falta el nombre del diseño.");
  }
  return name.trim();
}

function normalizeDesignSystem(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") {
    fail("invalid", String(value), "designSystem debe ser string o null.");
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export async function listDesigns(projectRoot: string): Promise<DesignSummary[]> {
  const designRoot = resolve(projectRoot, "design");
  if (!(await designRootExists(designRoot))) return [];
  let entries;
  try {
    entries = await readdir(designRoot, { withFileTypes: true });
  } catch {
    return [];
  }
  const designs: DesignSummary[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !isValidDesignSlug(entry.name)) continue;
    try {
      const design = await resolveDesignDir(projectRoot, entry.name);
      const stored = await readStoredDesign(design);
      designs.push(toSummary(design, stored.document));
    } catch {
      continue;
    }
  }
  designs.sort((a, b) => {
    const byDate = b.updatedAt.localeCompare(a.updatedAt);
    return byDate !== 0 ? byDate : a.slug.localeCompare(b.slug);
  });
  return designs;
}

export async function createDesign(
  projectRoot: string,
  input: CreateDesignInput
): Promise<DesignSummary> {
  const name = normalizeName(input?.name);
  const designSystem = normalizeDesignSystem(input?.designSystem);
  const designRoot = resolve(projectRoot, "design");
  await mkdir(designRoot, { recursive: true });

  let slug = "";
  let dir = "";
  for (let attempt = 1; attempt <= 1000; attempt += 1) {
    const candidate = await pickUniqueSlug(designRoot, name);
    const candidateDir = join(designRoot, candidate);
    try {
      await mkdir(candidateDir);
      slug = candidate;
      dir = candidateDir;
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") continue;
      throw error;
    }
  }
  if (slug === "" || dir === "") {
    fail("invalid", name, "No se pudo crear la carpeta del diseño.");
  }

  const now = new Date().toISOString();
  const document: DesignDocument = {
    name,
    designSystem,
    createdAt: now,
    updatedAt: now,
    blocks: [],
  };
  await writeFile(join(dir, "design.json"), `${JSON.stringify(document, null, 2)}\n`, "utf8");
  await writeFile(join(dir, "index.html"), scaffoldHtml(name, designSystem), "utf8");
  await writeFile(join(dir, "styles.css"), DEFAULT_STYLES, "utf8");
  return {
    slug,
    name,
    designSystem,
    createdAt: now,
    updatedAt: now,
  };
}

async function copyDirectoryContents(sourceDir: string, targetDir: string): Promise<void> {
  const entries = await readdir(sourceDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const source = join(sourceDir, entry.name);
    const target = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      await mkdir(target, { recursive: true });
      await copyDirectoryContents(source, target);
      continue;
    }
    if (!entry.isFile()) continue;
    if (entry.name === "design.json") continue;
    await writeFile(target, await readFile(source));
  }
}

export async function duplicateDesign(
  projectRoot: string,
  input: DuplicateDesignInput
): Promise<DesignSummary> {
  const source = await resolveDesignDir(projectRoot, input?.slug);
  const stored = await readStoredDesign(source);
  const name =
    input?.name === undefined || input.name === null
      ? `${stored.document.name} (copia)`
      : normalizeName(input.name);
  const designRoot = resolve(projectRoot, "design");
  await mkdir(designRoot, { recursive: true });

  let slug = "";
  let dir = "";
  for (let attempt = 1; attempt <= 1000; attempt += 1) {
    const candidate = await pickUniqueSlug(designRoot, name);
    const candidateDir = join(designRoot, candidate);
    try {
      await mkdir(candidateDir);
      slug = candidate;
      dir = candidateDir;
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") continue;
      throw error;
    }
  }
  if (slug === "" || dir === "") {
    fail("invalid", name, "No se pudo crear la carpeta duplicada.");
  }

  await copyDirectoryContents(source.real, dir);
  const now = new Date().toISOString();
  if (stored.document.html === true) {
    const document: DesignDocument = {
      name,
      designSystem: stored.document.designSystem,
      createdAt: now,
      updatedAt: now,
      blocks: [],
      html: true,
    };
    await writeFile(
      join(dir, "design.json"),
      `${JSON.stringify(htmlDesignPayload(document), null, 2)}\n`,
      "utf8"
    );
    const resolvedCopy = await resolveDesignDir(projectRoot, slug);
    return toSummary(resolvedCopy, document);
  }
  const document: DesignDocument = {
    name,
    designSystem: stored.document.designSystem,
    createdAt: now,
    updatedAt: now,
    blocks: stored.document.blocks,
  };
  if (stored.document.screens !== undefined) document.screens = stored.document.screens;
  if (stored.document.activeScreenId !== undefined) {
    document.activeScreenId = stored.document.activeScreenId;
  }
  await writeFile(join(dir, "design.json"), `${JSON.stringify(document, null, 2)}\n`, "utf8");
  const resolvedCopy = await resolveDesignDir(projectRoot, slug);
  return toSummary(resolvedCopy, document);
}

export async function deleteDesign(projectRoot: string, slug: string): Promise<void> {
  const design = await resolveDesignDir(projectRoot, slug);
  await rm(design.dir, { recursive: true, force: false });
}

export async function readDesignFile(
  projectRoot: string,
  slug: string,
  path: string
): Promise<DesignFileContent> {
  const posixPath = allowedDesignFile(path);
  const design = await resolveDesignDir(projectRoot, slug);
  const { text } = await readConfinedText(design, posixPath);
  const stored = await readStoredDesign(design);
  return {
    path: posixPath,
    content: text,
    updatedAt: stored.document.updatedAt,
  };
}

export async function writeDesignFile(
  projectRoot: string,
  slug: string,
  path: string,
  content: string
): Promise<DesignFileWriteResult> {
  const posixPath = allowedDesignFile(path);
  if (typeof content !== "string") {
    fail("invalid", posixPath, "El contenido debe ser texto.");
  }
  const bytes = Buffer.byteLength(content, "utf8");
  if (bytes > MAX_TEXT_BYTES) {
    fail("too_large", posixPath, "El archivo supera el límite de 2 MB.");
  }
  const design = await resolveDesignDir(projectRoot, slug);
  const now = new Date().toISOString();
  const target = await resolveWriteTarget(design, posixPath);

  if (posixPath === "design.json") {
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      fail("invalid", "design.json", "design.json debe ser JSON válido.");
    }
    if (!isRecord(parsed)) {
      fail("invalid", "design.json", "design.json debe ser un objeto JSON.");
    }
    if (parsed.html === true) {
      const parsedTitle = typeof parsed.title === "string" ? parsed.title.trim() : "";
      if (parsedTitle === "") {
        fail("invalid", "design.json", "design.json html debe tener title string.");
      }
      const existing = await readStoredDesign(design).catch(() => null);
      const document: DesignDocument = {
        name: parsedTitle,
        designSystem:
          typeof parsed.designSystem === "string"
            ? parsed.designSystem
            : existing?.document.designSystem ?? null,
        createdAt:
          typeof parsed.createdAt === "string"
            ? parsed.createdAt
            : existing?.document.createdAt ?? now,
        updatedAt: now,
        blocks: [],
        html: true,
      };
      await writeFile(
        target,
        `${JSON.stringify(htmlDesignPayload(document), null, 2)}\n`,
        "utf8"
      );
      return { ok: true, bytes, updatedAt: now };
    }
    if (typeof parsed.name !== "string") {
      fail("invalid", "design.json", "design.json debe tener name string.");
    }
    if (!Array.isArray(parsed.blocks)) {
      fail("invalid", "design.json", "design.json debe tener blocks array.");
    }
    const existing = await readStoredDesign(design).catch(() => null);
    const screens = normalizeStoredScreens(parsed.screens);
    const activeScreenId =
      typeof parsed.activeScreenId === "string" && parsed.activeScreenId.trim() !== ""
        ? parsed.activeScreenId
        : undefined;
    const document: DesignDocument = {
      name: parsed.name,
      designSystem:
        typeof parsed.designSystem === "string"
          ? parsed.designSystem
          : existing?.document.designSystem ?? null,
      createdAt:
        typeof parsed.createdAt === "string"
          ? parsed.createdAt
          : existing?.document.createdAt ?? now,
      updatedAt: now,
      blocks: parsed.blocks as BlockNode[],
    };
    if (screens !== undefined) document.screens = screens;
    if (activeScreenId !== undefined) document.activeScreenId = activeScreenId;
    await writeFile(target, `${JSON.stringify(document, null, 2)}\n`, "utf8");
    return { ok: true, bytes, updatedAt: now };
  }

  await writeFile(target, content, "utf8");
  await touchDesignUpdatedAt(design, now);
  return { ok: true, bytes, updatedAt: now };
}

function decodeBase64(data: string): Buffer {
  if (typeof data !== "string" || data.trim() === "") {
    fail("invalid", "dataBase64", "Falta el contenido base64 del asset.");
  }
  let raw = data.trim();
  const dataUrl = /^data:[^;]+;base64,([\s\S]+)$/i.exec(raw);
  if (dataUrl) raw = dataUrl[1] ?? "";
  const compact = raw.replace(/\s+/g, "");
  if (
    compact === "" ||
    compact.length % 4 === 1 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(compact)
  ) {
    fail("invalid", "dataBase64", "El contenido base64 del asset es inválido.");
  }
  return Buffer.from(compact, "base64");
}

function hasMagicBytes(bytes: Uint8Array, mime: string): boolean {
  if (mime === "image/png") {
    return (
      bytes.length >= 4 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (mime === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === "image/webp") {
    if (bytes.length < 12) return false;
    const riff = String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!);
    const webp = String.fromCharCode(bytes[8]!, bytes[9]!, bytes[10]!, bytes[11]!);
    return riff === "RIFF" && webp === "WEBP";
  }
  if (mime === "image/gif") {
    if (bytes.length < 6) return false;
    const header = String.fromCharCode(
      bytes[0]!,
      bytes[1]!,
      bytes[2]!,
      bytes[3]!,
      bytes[4]!,
      bytes[5]!
    );
    return header === "GIF87a" || header === "GIF89a";
  }
  return false;
}

function sanitizeAssetStem(name: unknown): string {
  if (typeof name !== "string") return "asset";
  const base = name.replace(/\\/g, "/").split("/").pop() ?? "";
  const withoutExtension = base.replace(/\.[^.]*$/, "");
  const cleaned = withoutExtension
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^[-._]+|[-._]+$/g, "")
    .slice(0, 60)
    .replace(/[-._]+$/g, "");
  return cleaned === "" ? "asset" : cleaned;
}

async function resolveAssetsDir(design: ResolvedDesign, create: boolean): Promise<string> {
  const assetsDir = resolve(design.dir, "assets");
  if (!isInside(design.dir, assetsDir)) {
    fail("outside", "assets", "La carpeta assets resuelve fuera del diseño.");
  }
  const existing = await lstatOrNull(assetsDir);
  if (existing === null) {
    if (!create) fail("missing", "assets", "El diseño no tiene carpeta assets/.");
    await mkdir(assetsDir);
    return assetsDir;
  }
  if (existing.isSymbolicLink()) {
    fail("outside", "assets", "assets/ no puede ser un symlink.");
  }
  if (!existing.isDirectory()) {
    fail("unsupported", "assets", "assets no es un directorio.");
  }
  const real = await realpathOrNull(assetsDir);
  if (real === null || !isInside(design.real, real)) {
    fail("outside", "assets", "assets/ resuelve fuera del diseño.");
  }
  return assetsDir;
}

export async function uploadDesignAsset(
  projectRoot: string,
  input: UploadDesignAssetInput
): Promise<DesignAssetUpload> {
  const design = await resolveDesignDir(projectRoot, input?.slug);
  const mime = typeof input?.mime === "string" ? input.mime.trim().toLowerCase() : "";
  const extension = MIME_EXTENSIONS[mime];
  if (!extension) {
    fail(
      "unsupported",
      String(input?.mime),
      "Solo se permiten imágenes png, jpeg, webp o gif."
    );
  }
  const rawBase =
    typeof input?.name === "string"
      ? input.name.replace(/\\/g, "/").split("/").pop() ?? ""
      : "";
  const requestedExtension = extname(rawBase).toLowerCase();
  const allowedExtensions = MIME_ALLOWED_EXTENSIONS[mime] ?? [extension];
  const chosenExtension = allowedExtensions.includes(requestedExtension)
    ? requestedExtension
    : extension;
  const bytes = decodeBase64(input?.dataBase64);
  if (bytes.byteLength > MAX_ASSET_BYTES) {
    fail("too_large", String(input?.name), "El asset supera el límite de 5 MB.");
  }
  if (!hasMagicBytes(bytes, mime)) {
    fail("invalid", String(input?.name), "El contenido no coincide con el tipo de imagen.");
  }

  const assetsDir = await resolveAssetsDir(design, true);
  const stem = sanitizeAssetStem(input?.name);
  let fileName = "";
  let target = "";
  for (let attempt = 1; attempt <= 10000; attempt += 1) {
    const candidate =
      attempt === 1
        ? `${stem}${chosenExtension}`
        : `${stem}-${attempt}${chosenExtension}`;
    const candidatePath = resolve(assetsDir, candidate);
    if (!isInside(assetsDir, candidatePath)) {
      fail("outside", candidate, "El nombre del asset resuelve fuera de assets/.");
    }
    try {
      await writeFile(candidatePath, bytes, { flag: "wx" });
      fileName = candidate;
      target = candidatePath;
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") continue;
      throw error;
    }
  }
  if (fileName === "" || target === "") {
    fail("invalid", stem, "No se pudo generar un nombre único para el asset.");
  }
  const assetPath = `assets/${fileName}`;
  const slug = assertSlug(input.slug);
  return {
    path: assetPath,
    url: `/api/designs/asset?slug=${encodeURIComponent(slug)}&path=${encodeURIComponent(assetPath)}`,
  };
}

export async function readDesignAsset(
  projectRoot: string,
  slug: string,
  path: string
): Promise<DesignAsset> {
  const design = await resolveDesignDir(projectRoot, slug);
  const file = await readConfinedFile(design, path, { requireAssets: true });
  const extension = extname(file.real).toLowerCase();
  const contentType = ASSET_EXTENSION_MIME[extension];
  if (!contentType) {
    fail(
      "unsupported",
      file.posixPath,
      "Solo se permiten imágenes png, jpeg, webp o gif."
    );
  }
  const data = await readFile(file.real).catch(() => null);
  if (data === null) {
    fail("missing", file.posixPath, `No se pudo leer ${file.posixPath}.`);
  }
  return {
    path: file.posixPath,
    contentType,
    bytes: file.info.size,
    modified: file.info.mtime.toISOString(),
    data,
  };
}

export async function deleteDesignAsset(
  projectRoot: string,
  slug: string,
  path: string
): Promise<void> {
  const design = await resolveDesignDir(projectRoot, slug);
  const file = await readConfinedFile(design, path, { requireAssets: true });
  const link = await lstatOrNull(file.logical);
  if (link?.isSymbolicLink()) {
    fail("outside", file.posixPath, "No se puede borrar un symlink como asset.");
  }
  await rm(file.logical);
}

async function listDesignAssetsInternal(
  design: ResolvedDesign
): Promise<Array<{ path: string; bytes: number }>> {
  const assetsDir = resolve(design.dir, "assets");
  const existing = await lstatOrNull(assetsDir);
  if (existing === null) return [];
  if (existing.isSymbolicLink()) {
    fail("outside", "assets", "assets/ no puede ser un symlink.");
  }
  if (!existing.isDirectory()) return [];
  const realAssets = await realpathOrNull(assetsDir);
  if (realAssets === null || !isInside(design.real, realAssets)) {
    fail("outside", "assets", "assets/ resuelve fuera del diseño.");
  }
  let entries;
  try {
    entries = await readdir(realAssets, { withFileTypes: true });
  } catch {
    return [];
  }
  const assets: Array<{ path: string; bytes: number }> = [];
  for (const entry of entries) {
    if (!entry.isFile() || entry.isSymbolicLink()) continue;
    const info = await stat(join(realAssets, entry.name)).catch(() => null);
    if (info === null || !info.isFile()) continue;
    assets.push({ path: `assets/${entry.name}`, bytes: info.size });
  }
  assets.sort((a, b) => a.path.localeCompare(b.path));
  return assets;
}

export async function readDesignDocument(
  projectRoot: string,
  slug: string
): Promise<DesignDocumentContext> {
  const design = await resolveDesignDir(projectRoot, slug);
  const stored = await readStoredDesign(design);
  let stylesCss = "";
  try {
    stylesCss = (await readConfinedText(design, "styles.css")).text;
  } catch (error) {
    if (error instanceof DesignError && error.code === "missing") {
      stylesCss = "";
    } else {
      throw error;
    }
  }
  const assets = await listDesignAssetsInternal(design);
  return {
    meta: { slug: design.slug, ...stored.document },
    designJson: stored.raw,
    stylesCss,
    assets,
  };
}

export async function readDesignPreviewFile(
  projectRoot: string,
  slug: string,
  relativePath: string
): Promise<DesignPreviewFile> {
  const design = await resolveDesignDir(projectRoot, slug);
  const file = await readConfinedFile(design, relativePath);
  const extension = extname(file.real).toLowerCase();
  const descriptor = PREVIEW_EXTENSIONS[extension];
  if (!descriptor) {
    fail(
      "unsupported",
      file.posixPath,
      `Extensión no soportada (${extension || "sin extensión"}).`
    );
  }
  const data = await readFile(file.real).catch(() => null);
  if (data === null) {
    fail("missing", file.posixPath, `No se pudo leer ${file.posixPath}.`);
  }
  return { contentType: descriptor.contentType, html: descriptor.html, data };
}
