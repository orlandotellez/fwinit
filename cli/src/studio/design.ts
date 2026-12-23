/** Design-system catalog, template repo cache and validated gallery reader for the read-only studio. */
import { readFile, readdir, realpath, stat } from "node:fs/promises";
import { extname, join, relative, resolve, sep } from "node:path";
import { cleanup, downloadAndExtractRepo } from "../downloader.js";
import { DASHBOARD_APPS, getDesignSystemTemplates } from "../templates.js";
import type { DashboardApp, Template } from "../templates.js";
import { resolveResourcesRoot } from "./resources.js";
import type {
  DesignReport,
  DesignSystemEntry,
  ProjectDesignDashboard,
  ProjectDesignReport,
  ProjectDesignSystem,
} from "./types.js";

const SLUG_PATTERN = /^[a-z0-9-]+$/;

export type DesignGalleryErrorCode = "invalid" | "missing";

export class DesignGalleryError extends Error {
  readonly code: DesignGalleryErrorCode;
  readonly system: string;

  constructor(code: DesignGalleryErrorCode, system: string, message: string) {
    super(message);
    this.name = "DesignGalleryError";
    this.code = code;
    this.system = system;
  }
}

export interface DesignRepoResolution {
  repoRoot: string | null;
  reason: string | null;
}

export interface DesignRepoHandle {
  resolve: () => Promise<DesignRepoResolution>;
  close: () => Promise<void>;
}

export function createDesignRepo(resourcesRoot?: string): DesignRepoHandle {
  let pending: Promise<DesignRepoResolution> | null = null;
  let tempDir: string | null = null;
  let closing: Promise<void> | null = null;

  async function load(): Promise<DesignRepoResolution> {
    const localRoot = resolveResourcesRoot(resourcesRoot);
    if (localRoot !== null) {
      return { repoRoot: localRoot, reason: null };
    }
    try {
      const downloaded = await downloadAndExtractRepo();
      tempDir = downloaded.tempDir;
      return { repoRoot: downloaded.repoRoot, reason: null };
    } catch (error) {
      return {
        repoRoot: null,
        reason: error instanceof Error ? error.message : String(error),
      };
    }
  }

  return {
    resolve() {
      if (!pending) pending = load();
      return pending;
    },
    close() {
      if (!closing) {
        closing = (async () => {
          if (pending) await pending.catch(() => undefined);
          const dir = tempDir;
          tempDir = null;
          if (dir !== null) await cleanup(dir).catch(() => undefined);
        })();
      }
      return closing;
    },
  };
}

function normalizeSlug(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

async function readTemplateDescription(
  repoRoot: string,
  template: Template
): Promise<string> {
  const file = join(repoRoot, "templates", template.folder, "template.json");
  try {
    const parsed = JSON.parse(await readFile(file, "utf8")) as { description?: unknown };
    if (typeof parsed.description === "string" && parsed.description.trim() !== "") {
      return parsed.description.trim();
    }
  } catch {
    return template.description;
  }
  return template.description;
}

interface GalleryDescriptor {
  title?: string;
  brief?: string;
  file?: string;
}

interface GalleryLocation {
  json: GalleryDescriptor | null;
  absolutePath: string | null;
  relativePath: string | null;
}

function isGalleryFile(value: string): boolean {
  const file = value.trim();
  if (file === "" || file !== value) return false;
  if (!file.toLowerCase().endsWith(".html")) return false;
  if (file === "." || file === "..") return false;
  return !file.includes("/") && !file.includes("\\") && !file.includes("\0");
}

async function readGalleryJson(dir: string): Promise<GalleryDescriptor | null> {
  try {
    const parsed = JSON.parse(await readFile(join(dir, "design.json"), "utf8")) as Record<
      string,
      unknown
    >;
    const descriptor: GalleryDescriptor = {};
    if (typeof parsed.title === "string" && parsed.title.trim() !== "") {
      descriptor.title = parsed.title.trim();
    }
    if (typeof parsed.brief === "string" && parsed.brief.trim() !== "") {
      descriptor.brief = parsed.brief.trim();
    }
    const artboards = Array.isArray(parsed.artboards) ? parsed.artboards : [];
    const first = artboards[0] as Record<string, unknown> | undefined;
    if (first && typeof first.file === "string" && isGalleryFile(first.file)) {
      descriptor.file = first.file;
    }
    return descriptor;
  } catch {
    return null;
  }
}

async function resolvePublicGallery(
  repoRoot: string,
  systemId: string,
  json: GalleryDescriptor | null
): Promise<GalleryLocation> {
  const publicPath = join(
    repoRoot,
    "landing-page",
    "public",
    "sistemas",
    systemId,
    "index.html"
  );
  const inside = relative(repoRoot, publicPath);
  if (inside.startsWith("..")) {
    return { json, absolutePath: null, relativePath: null };
  }
  try {
    const info = await stat(publicPath);
    if (!info.isFile()) {
      return { json, absolutePath: null, relativePath: null };
    }
  } catch {
    return { json, absolutePath: null, relativePath: null };
  }
  return {
    json,
    absolutePath: publicPath,
    relativePath: inside.split(sep).join("/"),
  };
}

async function resolveGalleryDir(
  repoRoot: string,
  dir: string,
  json: GalleryDescriptor | null
): Promise<GalleryLocation | null> {
  let file: string | null = json?.file ?? null;

  if (file === null) {
    try {
      const entries = await readdir(dir, { withFileTypes: true });
      const htmlFiles = entries
        .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".html"))
        .map((entry) => entry.name)
        .sort();
      if (htmlFiles.length === 1) {
        file = htmlFiles[0] ?? null;
      } else {
        const galleryFiles = htmlFiles.filter((name) => /^01-galeria-.*\.html$/i.test(name));
        if (galleryFiles.length === 1) file = galleryFiles[0] ?? null;
      }
    } catch {
      return null;
    }
  }

  if (file === null || !isGalleryFile(file)) return null;

  const absolutePath = join(dir, file);
  const inside = relative(dir, absolutePath);
  if (inside.startsWith("..") || inside.includes(sep)) return null;
  try {
    const info = await stat(absolutePath);
    if (!info.isFile()) return null;
  } catch {
    return null;
  }

  const repoRelative = relative(repoRoot, absolutePath);
  if (repoRelative.startsWith("..")) return null;

  return {
    json,
    absolutePath,
    relativePath: repoRelative.split(sep).join("/"),
  };
}

async function resolveGalleryLocation(
  repoRoot: string,
  systemId: string
): Promise<GalleryLocation> {
  const candidates = [join(repoRoot, "galleries", `${systemId}-gallery`)];
  let descriptor: GalleryDescriptor | null = null;

  for (const dir of candidates) {
    const json = await readGalleryJson(dir);
    if (descriptor === null && json !== null) descriptor = json;
    const resolved = await resolveGalleryDir(repoRoot, dir, json);
    if (resolved !== null) return resolved;
  }

  return resolvePublicGallery(repoRoot, systemId, descriptor);
}

function extractHtmlTitle(html: string): string | null {
  const match = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (!match) return null;
  const title = match[1]
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
  return title === "" ? null : title;
}

async function isRegularFile(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isFile();
  } catch {
    return false;
  }
}

async function readProjectDashboards(
  dir: string,
  id: string,
  apps: readonly DashboardApp[]
): Promise<ProjectDesignDashboard[]> {
  const dashboardDir = join(dir, "dashboard");
  let dashboardFolders: string[] = [];
  try {
    const dashboardEntries = await readdir(dashboardDir, { withFileTypes: true });
    dashboardFolders = dashboardEntries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    dashboardFolders = [];
  }

  const dashboards: ProjectDesignDashboard[] = [];
  for (const app of apps) {
    const matched = dashboardFolders.find(
      (name) => name.toLowerCase().trim() === app.slug
    );
    if (!matched) continue;
    dashboards.push({
      slug: app.slug,
      label: app.label,
      path: `design-system/${id}/dashboard/${app.slug}/index.html`,
      hasIndex: await isRegularFile(join(dashboardDir, matched, "index.html")),
    });
  }
  return dashboards;
}

export async function readProjectDesignSystems(
  projectRoot: string,
  resourcesRoot?: string
): Promise<ProjectDesignReport> {
  const empty: ProjectDesignReport = { found: false, systems: [] };
  const designRoot = join(projectRoot, "design-system");
  let rootInfo;
  try {
    rootInfo = await stat(designRoot);
  } catch {
    return empty;
  }
  if (!rootInfo.isDirectory()) return empty;

  let entries;
  try {
    entries = await readdir(designRoot, { withFileTypes: true });
  } catch {
    return empty;
  }
  const folders = new Set(
    entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  );

  const templates = getDesignSystemTemplates(resourcesRoot);
  const registryIds = new Set(
    templates.map((template) => template.folder.toLowerCase())
  );
  const systems: ProjectDesignSystem[] = [];

  for (const template of templates) {
    const id = template.folder.toLowerCase();
    if (!folders.has(id)) continue;
    const dir = join(designRoot, id);
    const indexPath = join(dir, "index.html");
    const hasGallery = await isRegularFile(indexPath);
    const json = await readGalleryJson(dir);
    let title = json?.title ?? null;
    if (title === null && hasGallery) {
      try {
        title = extractHtmlTitle(await readFile(indexPath, "utf8"));
      } catch {
        title = null;
      }
    }
    systems.push({
      id,
      name: template.name,
      title: title ?? template.name,
      hasGallery,
      galleryPath: `design-system/${id}/index.html`,
      dashboards: await readProjectDashboards(dir, id, template.apps ?? []),
    });
  }

  const customIds = Array.from(folders)
    .filter((name) => SLUG_PATTERN.test(name) && !registryIds.has(name))
    .sort();
  for (const id of customIds) {
    const dir = join(designRoot, id);
    const indexPath = join(dir, "index.html");
    if (!(await isRegularFile(indexPath))) continue;
    const json = await readGalleryJson(dir);
    let htmlTitle: string | null = null;
    try {
      htmlTitle = extractHtmlTitle(await readFile(indexPath, "utf8"));
    } catch {
      htmlTitle = null;
    }
    const title = json?.title ?? htmlTitle ?? id;
    systems.push({
      id,
      name: id,
      title,
      brief: json?.brief ?? htmlTitle ?? id,
      hasGallery: true,
      galleryPath: `design-system/${id}/index.html`,
      dashboards: await readProjectDashboards(dir, id, DASHBOARD_APPS),
    });
  }

  return { found: true, systems };
}

export async function listInstalledProjectSystems(projectRoot: string): Promise<string[]> {
  const designRoot = join(projectRoot, "design-system");
  let entries;
  try {
    entries = await readdir(designRoot, { withFileTypes: true });
  } catch {
    return [];
  }
  const candidates = entries
    .filter((entry) => entry.isDirectory() && SLUG_PATTERN.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  const installed: string[] = [];
  for (const id of candidates) {
    try {
      await readProjectDesignFile(projectRoot, id, "index.html");
      installed.push(id);
    } catch (error) {
      if (error instanceof ProjectDesignPathError) continue;
      throw error;
    }
  }
  return installed;
}

export async function buildDesignReport(
  repoRoot: string | null,
  reason?: string,
  projectRoot?: string
): Promise<DesignReport> {
  const generatedAt = new Date().toISOString();
  const project: ProjectDesignReport = projectRoot
    ? await readProjectDesignSystems(projectRoot, repoRoot ?? undefined)
    : { found: false, systems: [] };
  if (repoRoot === null) {
    return {
      available: false,
      reason: reason ?? "No se pudo resolver el repositorio de templates.",
      repoRoot: null,
      systems: [],
      project,
      generatedAt,
    };
  }

  const systems: DesignSystemEntry[] = [];
  for (const template of getDesignSystemTemplates(repoRoot)) {
    const id = template.folder.toLowerCase();
    const description = await readTemplateDescription(repoRoot, template);
    const location = await resolveGalleryLocation(repoRoot, id);
    let title = location.json?.title ?? null;
    if (title === null && location.absolutePath !== null) {
      try {
        title = extractHtmlTitle(await readFile(location.absolutePath, "utf8"));
      } catch {
        title = null;
      }
    }
    systems.push({
      id,
      name: template.name,
      description,
      title: title ?? template.name,
      brief: location.json?.brief ?? description,
      galleryAvailable: location.absolutePath !== null,
      galleryPath: location.relativePath,
      command: `fwinit design ${id} mi-proyecto`,
    });
  }

  return {
    available: true,
    reason: null,
    repoRoot,
    systems,
    project,
    generatedAt,
  };
}

export type ProjectDesignPathErrorCode = "invalid" | "outside" | "missing" | "unsupported";

export class ProjectDesignPathError extends Error {
  readonly code: ProjectDesignPathErrorCode;
  readonly path: string;

  constructor(code: ProjectDesignPathErrorCode, path: string, message: string) {
    super(message);
    this.name = "ProjectDesignPathError";
    this.code = code;
    this.path = path;
  }
}

export interface ProjectDesignFile {
  contentType: string;
  html: boolean;
  data: Uint8Array;
}

const PROJECT_DESIGN_EXTENSIONS: Record<string, { contentType: string; html: boolean }> = {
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
  ".xml": { contentType: "application/xml; charset=utf-8", html: false },
};

function isPathInside(root: string, candidate: string): boolean {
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

export async function readProjectDesignFile(
  projectRoot: string,
  system: string,
  relativePath: string
): Promise<ProjectDesignFile> {
  const systemId = system.trim();
  if (!SLUG_PATTERN.test(systemId)) {
    throw new ProjectDesignPathError("invalid", system, "Sistema de diseño inválido.");
  }
  const rest = relativePath;
  if (rest.trim() === "") {
    throw new ProjectDesignPathError("invalid", rest, "La ruta del archivo está vacía.");
  }
  if (rest.includes("\u0000")) {
    throw new ProjectDesignPathError("invalid", rest, "La ruta del archivo contiene un NUL.");
  }
  if (rest.startsWith("/") || rest.startsWith("\\") || /^[A-Za-z]:[\\/]/.test(rest)) {
    throw new ProjectDesignPathError(
      "invalid",
      rest,
      "La ruta del archivo debe ser relativa al sistema de diseño."
    );
  }
  const segments = rest.split(/[\\/]+/).filter((segment) => segment !== "" && segment !== ".");
  if (segments.length === 0) {
    throw new ProjectDesignPathError("invalid", rest, "La ruta del archivo está vacía.");
  }
  if (segments.includes("..")) {
    throw new ProjectDesignPathError(
      "outside",
      rest,
      "La ruta pedida está fuera del sistema de diseño."
    );
  }

  const logicalRoot = resolve(projectRoot, "design-system", systemId);
  const logical = resolve(logicalRoot, ...segments);
  if (!isPathInside(logicalRoot, logical)) {
    throw new ProjectDesignPathError(
      "outside",
      rest,
      "La ruta pedida está fuera del sistema de diseño."
    );
  }

  const realRoot = await realpathOrNull(logicalRoot);
  if (realRoot === null) {
    throw new ProjectDesignPathError("missing", rest, "El sistema de diseño no está en el proyecto.");
  }
  const rootInfo = await stat(realRoot).catch(() => null);
  if (rootInfo === null || !rootInfo.isDirectory()) {
    throw new ProjectDesignPathError("missing", rest, "El sistema de diseño no está en el proyecto.");
  }
  const realDesignRoot = await realpathOrNull(resolve(projectRoot, "design-system"));
  if (realDesignRoot === null || !isPathInside(realDesignRoot, realRoot)) {
    throw new ProjectDesignPathError(
      "outside",
      system,
      "El sistema de diseño resuelve fuera de design-system."
    );
  }
  const real = await realpathOrNull(logical);
  if (real === null) {
    throw new ProjectDesignPathError("missing", rest, `No existe el archivo ${rest}.`);
  }
  if (!isPathInside(realRoot, real)) {
    throw new ProjectDesignPathError(
      "outside",
      rest,
      "El archivo resuelve fuera del sistema de diseño."
    );
  }

  const info = await stat(real).catch(() => null);
  if (info === null) {
    throw new ProjectDesignPathError("missing", rest, `No existe el archivo ${rest}.`);
  }
  if (!info.isFile()) {
    throw new ProjectDesignPathError("unsupported", rest, "El recurso no es un archivo regular.");
  }
  const extension = extname(real).toLowerCase();
  const descriptor = PROJECT_DESIGN_EXTENSIONS[extension];
  if (!descriptor) {
    throw new ProjectDesignPathError(
      "unsupported",
      rest,
      `Extensión no soportada (${extension || "sin extensión"}).`
    );
  }
  const data = await readFile(real).catch(() => null);
  if (data === null) {
    throw new ProjectDesignPathError("missing", rest, `No se pudo leer ${rest}.`);
  }
  return { contentType: descriptor.contentType, html: descriptor.html, data };
}

export async function readDesignGallery(
  repoRoot: string,
  system: string
): Promise<string> {
  const systemId = normalizeSlug(system);

  if (!SLUG_PATTERN.test(systemId)) {
    throw new DesignGalleryError("invalid", system, "Sistema de diseño inválido.");
  }
  const template = getDesignSystemTemplates(repoRoot).find(
    (entry) => entry.folder.toLowerCase() === systemId
  );
  if (!template) {
    throw new DesignGalleryError("missing", system, "Sistema de diseño desconocido.");
  }
  const location = await resolveGalleryLocation(repoRoot, systemId);
  if (location.absolutePath === null) {
    throw new DesignGalleryError(
      "missing",
      system,
      "No existe la galería para ese sistema de diseño."
    );
  }
  try {
    return await readFile(location.absolutePath, "utf8");
  } catch {
    throw new DesignGalleryError(
      "missing",
      system,
      "No se pudo leer la galería de ese sistema de diseño."
    );
  }
}
