/** Design-system catalog, template repo cache and validated gallery reader for the read-only studio. */
import { readFile, readdir, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { cleanup, downloadAndExtractRepo } from "../downloader.js";
import { getDesignSystemTemplates } from "../templates.js";
import type { Template } from "../templates.js";
import type { DesignReport, DesignSystemEntry } from "./types.js";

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

export function createDesignRepo(): DesignRepoHandle {
  let pending: Promise<DesignRepoResolution> | null = null;
  let tempDir: string | null = null;
  let closing: Promise<void> | null = null;

  async function load(): Promise<DesignRepoResolution> {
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

async function resolveGalleryLocation(
  repoRoot: string,
  systemId: string
): Promise<GalleryLocation> {
  const dir = join(repoRoot, "material-web", "design", `${systemId}-gallery`);
  const json = await readGalleryJson(dir);
  let file: string | null = json?.file ?? null;

  if (file === null) {
    try {
      const entries = await readdir(dir, { withFileTypes: true });
      const htmlFiles = entries
        .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".html"))
        .map((entry) => entry.name)
        .sort();
      if (htmlFiles.length === 1) file = htmlFiles[0] ?? null;
    } catch {
      return resolvePublicGallery(repoRoot, systemId, json);
    }
  }

  if (file === null || !isGalleryFile(file)) {
    return resolvePublicGallery(repoRoot, systemId, json);
  }

  const absolutePath = join(dir, file);
  const inside = relative(dir, absolutePath);
  if (inside.startsWith("..") || inside.includes(sep)) {
    return resolvePublicGallery(repoRoot, systemId, json);
  }
  try {
    const info = await stat(absolutePath);
    if (!info.isFile()) {
      return resolvePublicGallery(repoRoot, systemId, json);
    }
  } catch {
    return resolvePublicGallery(repoRoot, systemId, json);
  }

  return {
    json,
    absolutePath,
    relativePath: relative(repoRoot, absolutePath).split(sep).join("/"),
  };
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

export async function buildDesignReport(
  repoRoot: string | null,
  reason?: string
): Promise<DesignReport> {
  const generatedAt = new Date().toISOString();
  if (repoRoot === null) {
    return {
      available: false,
      reason: reason ?? "No se pudo resolver el repositorio de templates.",
      repoRoot: null,
      systems: [],
      generatedAt,
    };
  }

  const systems: DesignSystemEntry[] = [];
  for (const template of getDesignSystemTemplates()) {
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
    generatedAt,
  };
}

export async function readDesignGallery(
  repoRoot: string,
  system: string
): Promise<string> {
  const systemId = normalizeSlug(system);

  if (!SLUG_PATTERN.test(systemId)) {
    throw new DesignGalleryError("invalid", system, "Sistema de diseño inválido.");
  }
  const template = getDesignSystemTemplates().find(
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
