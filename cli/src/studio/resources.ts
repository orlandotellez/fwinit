/**
 * Resolves the directory that holds packaged templates/, galleries/ and skills/
 * for the CLI, the studio server and the compiled desktop sidecar.
 */
import { existsSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function hasRepoResources(path: string): boolean {
  return isDirectory(join(path, "templates")) && isDirectory(join(path, "galleries"));
}

function walkUp(start: string, matches: (candidate: string) => boolean): string | null {
  let current = resolve(start);
  for (;;) {
    if (matches(current)) return current;
    const parent = dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

function moduleDir(): string | null {
  try {
    return dirname(fileURLToPath(import.meta.url));
  } catch {
    return null;
  }
}

export function resolveResourcesRoot(explicit?: string): string | null {
  if (typeof explicit === "string" && explicit.trim() !== "") {
    const candidate = resolve(explicit.trim());
    if (isDirectory(candidate)) return candidate;
  }
  const env = process.env.FWINIT_RESOURCES_DIR;
  if (typeof env === "string" && env.trim() !== "") {
    const candidate = resolve(env.trim());
    if (isDirectory(candidate)) return candidate;
  }
  const executableResources = join(dirname(process.execPath), "resources");
  if (
    isDirectory(executableResources) &&
    (existsSync(join(executableResources, "templates")) ||
      existsSync(join(executableResources, "galleries")))
  ) {
    return executableResources;
  }
  const starts = [moduleDir(), dirname(process.execPath), process.cwd()].filter(
    (entry): entry is string => typeof entry === "string" && entry !== ""
  );
  for (const start of starts) {
    const found = walkUp(start, hasRepoResources);
    if (found !== null) return found;
  }
  return null;
}

export function resolveTemplatesRoot(explicit?: string): string | null {
  const root = resolveResourcesRoot(explicit);
  return root === null ? null : join(root, "templates");
}

export function resolveGalleriesRoot(explicit?: string): string | null {
  const root = resolveResourcesRoot(explicit);
  return root === null ? null : join(root, "galleries");
}

export function resolveSkillsRoot(explicit?: string): string | null {
  const root = resolveResourcesRoot(explicit);
  return root === null ? null : join(root, "skills");
}
