/**
 * Persistent registry of fwinit Studio projects stored in projects.json with
 * idempotent registration, atomic writes and serialized updates.
 */
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, open, readFile, realpath, rename, stat, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";

export interface ProjectRecord {
  id: string;
  name: string;
  path: string;
  addedAt: string;
  lastOpenedAt: string;
  fwinit: boolean;
}

interface RegistryFile {
  projects: ProjectRecord[];
}

export class ProjectRegistryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectRegistryError";
  }
}

const queues = new Map<string, Promise<void>>();

function defaultConfigDir(): string {
  if (process.platform === "win32") {
    const appData = process.env.APPDATA?.trim();
    if (appData) return join(appData, "fwinit-studio");
    return join(homedir(), "AppData", "Roaming", "fwinit-studio");
  }
  const xdg = process.env.XDG_CONFIG_HOME?.trim();
  const base = xdg && xdg !== "" ? xdg : join(homedir(), ".config");
  return join(base, "fwinit-studio");
}

export function resolveProjectsConfigPath(explicit?: string): string {
  if (typeof explicit === "string" && explicit.trim() !== "") {
    return resolve(explicit.trim());
  }
  const env = process.env.FWINIT_PROJECTS_FILE;
  if (typeof env === "string" && env.trim() !== "") {
    return resolve(env.trim());
  }
  return join(defaultConfigDir(), "projects.json");
}

function slugify(value: string): string {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug === "" ? "project" : slug;
}

export function detectFwinitProject(path: string): boolean {
  const markers = [
    "specs",
    "design",
    "design/design-system",
    "design-system",
    ".opencode",
    "template.json",
  ];
  return markers.some((marker) => existsSync(join(path, marker)));
}

function isValidRecord(value: unknown): value is ProjectRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.name === "string" &&
    typeof record.path === "string" &&
    typeof record.addedAt === "string" &&
    typeof record.lastOpenedAt === "string" &&
    typeof record.fwinit === "boolean"
  );
}

async function readRegistry(file: string): Promise<RegistryFile> {
  let raw: string;
  try {
    raw = await readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { projects: [] };
    throw error;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      const projects = (parsed as Record<string, unknown>).projects;
      if (Array.isArray(projects)) {
        return { projects: projects.filter(isValidRecord).map((record) => ({ ...record })) };
      }
    }
  } catch {}
  return { projects: [] };
}

async function writeRegistry(file: string, registry: RegistryFile): Promise<void> {
  await mkdir(dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
  try {
    await writeFile(temp, `${JSON.stringify({ projects: registry.projects }, null, 2)}\n`, "utf8");
    await rename(temp, file);
  } catch (error) {
    await unlink(temp).catch(() => undefined);
    throw error;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((done) => setTimeout(done, ms));
}

async function acquireLock(file: string): Promise<() => Promise<void>> {
  await mkdir(dirname(file), { recursive: true });
  const lockPath = `${file}.lock`;
  for (let attempt = 0; attempt < 250; attempt += 1) {
    try {
      const handle = await open(lockPath, "wx");
      return async () => {
        await handle.close().catch(() => undefined);
        await unlink(lockPath).catch(() => undefined);
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      await delay(10);
    }
  }
  throw new ProjectRegistryError(`No se pudo bloquear el registro: ${file}`);
}

function enqueue<T>(file: string, task: () => Promise<T>): Promise<T> {
  const previous = queues.get(file) ?? Promise.resolve();
  const run = previous.then(task, task);
  const settled = run.then(
    () => undefined,
    () => undefined
  );
  queues.set(file, settled);
  return run.finally(() => {
    if (queues.get(file) === settled) queues.delete(file);
  });
}

async function mutate<T>(
  file: string,
  task: (registry: RegistryFile) => Promise<{ result: T; changed: boolean }>
): Promise<T> {
  return enqueue(file, async () => {
    const release = await acquireLock(file);
    try {
      const registry = await readRegistry(file);
      const { result, changed } = await task(registry);
      if (changed) await writeRegistry(file, registry);
      return result;
    } finally {
      await release();
    }
  });
}

async function normalizeProjectPath(input: string): Promise<string> {
  if (typeof input !== "string" || input.trim() === "") {
    throw new ProjectRegistryError("La ruta del proyecto es obligatoria.");
  }
  if (!isAbsolute(input)) {
    throw new ProjectRegistryError("La ruta del proyecto debe ser absoluta.");
  }
  let real: string;
  try {
    real = await realpath(input);
  } catch {
    throw new ProjectRegistryError(`La ruta del proyecto no existe: ${input}`);
  }
  const info = await stat(real).catch(() => null);
  if (info === null || !info.isDirectory()) {
    throw new ProjectRegistryError(`La ruta del proyecto no es un directorio: ${input}`);
  }
  return real;
}

export async function listProjects(configPath?: string): Promise<ProjectRecord[]> {
  const file = resolveProjectsConfigPath(configPath);
  const registry = await readRegistry(file);
  return registry.projects;
}

export async function registerProject(
  inputPath: string,
  configPath?: string
): Promise<ProjectRecord> {
  const realPath = await normalizeProjectPath(inputPath);
  const file = resolveProjectsConfigPath(configPath);
  return mutate(file, async (registry) => {
    const existing = registry.projects.find((entry) => entry.path === realPath);
    const fwinit = detectFwinitProject(realPath);
    if (existing !== undefined) {
      if (existing.fwinit !== fwinit) {
        existing.fwinit = fwinit;
        return { result: { ...existing }, changed: true };
      }
      return { result: { ...existing }, changed: false };
    }
    const now = new Date().toISOString();
    const record: ProjectRecord = {
      id: `${slugify(basename(realPath))}-${createHash("sha256")
        .update(realPath)
        .digest("hex")
        .slice(0, 8)}`,
      name: basename(realPath),
      path: realPath,
      addedAt: now,
      lastOpenedAt: now,
      fwinit,
    };
    registry.projects.push(record);
    return { result: { ...record }, changed: true };
  });
}

export async function removeProject(id: string, configPath?: string): Promise<boolean> {
  const file = resolveProjectsConfigPath(configPath);
  return mutate(file, async (registry) => {
    const index = registry.projects.findIndex((entry) => entry.id === id);
    if (index === -1) return { result: false, changed: false };
    registry.projects.splice(index, 1);
    return { result: true, changed: true };
  });
}

export async function updateLastOpened(
  id: string,
  configPath?: string
): Promise<ProjectRecord | null> {
  const file = resolveProjectsConfigPath(configPath);
  return mutate(file, async (registry) => {
    const existing = registry.projects.find((entry) => entry.id === id);
    if (existing === undefined) return { result: null, changed: false };
    existing.lastOpenedAt = new Date().toISOString();
    existing.fwinit = detectFwinitProject(existing.path);
    return { result: { ...existing }, changed: true };
  });
}
