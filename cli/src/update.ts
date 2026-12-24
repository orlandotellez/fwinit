/**
 * Comando `fwinit update`: detecta el package manager que instaló la CLI y
 * ejecuta la actualización global a la última versión publicada en npm.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { PackageManager } from "./utils.js";

export const REGISTRY_URL = "https://registry.npmjs.org/fwinit/latest";
export const PACKAGE_NAME = "fwinit";
export const PACKAGE_SPEC = "fwinit@latest";

export type UpdateStatus = "updated" | "up-to-date" | "failed" | "unknown-pm";

export interface UpdateResult {
  status: UpdateStatus;
  exitCode: number;
  pm?: PackageManager;
  version?: string;
}

export type UpdateRunner = (
  command: string,
  args: string[],
  options: { stdio: "inherit" }
) => number | null;

export interface UpdateOptions {
  requestedPm?: PackageManager;
  argvPath?: string;
  currentVersion: string;
  homeDir?: string;
  platform?: NodeJS.Platform;
  fetchLatest?: () => Promise<string | undefined>;
  run?: UpdateRunner;
  log?: (line: string) => void;
}

function pathLooksBun(value: string): boolean {
  const normalized = value.replaceAll("\\", "/").toLowerCase();
  return (
    normalized.includes("/.bun/") ||
    normalized.includes("/bun/install/") ||
    normalized.includes("/install/global/node_modules/fwinit/")
  );
}

function pathLooksPnpm(value: string): boolean {
  const normalized = value.replaceAll("\\", "/").toLowerCase();
  return (
    normalized.includes("/pnpm/") ||
    normalized.includes("/.pnpm/") ||
    normalized.includes("pnpm/global")
  );
}

function pathLooksNpm(value: string): boolean {
  const normalized = value.replaceAll("\\", "/").toLowerCase();
  return (
    normalized.includes("/node_modules/fwinit/") ||
    normalized.endsWith("/node_modules/fwinit") ||
    normalized.includes("/lib/node_modules/fwinit/")
  );
}

function hasPnpmGlobalInstall(homeDir: string, platform: NodeJS.Platform): boolean {
  const roots =
    platform === "win32"
      ? [join(homeDir, "AppData", "Local", "pnpm", "global")]
      : platform === "darwin"
        ? [
            join(homeDir, "Library", "pnpm", "global"),
            join(homeDir, ".local", "share", "pnpm", "global"),
          ]
        : [join(homeDir, ".local", "share", "pnpm", "global")];

  for (const root of roots) {
    if (!existsSync(root)) continue;
    try {
      for (const entry of readdirSync(root, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        if (existsSync(join(root, entry.name, "node_modules", "fwinit"))) {
          return true;
        }
      }
    } catch {
      // Ignorar directorios ilegibles y seguir con el siguiente candidato.
    }
  }
  return false;
}

export function detectPackageManager(
  argvPath: string | undefined,
  homeDir: string = homedir(),
  platform: NodeJS.Platform = process.platform
): PackageManager | undefined {
  const candidates: string[] = [];
  if (argvPath !== undefined && argvPath !== "") {
    candidates.push(argvPath);
    try {
      const resolved = realpathSync(argvPath);
      if (resolved !== argvPath) candidates.push(resolved);
    } catch {
      // argvPath puede no existir en tests o en binarios empaquetados.
    }
  }

  for (const candidate of candidates) {
    if (pathLooksBun(candidate)) return "bun";
    if (pathLooksPnpm(candidate)) return "pnpm";
    if (pathLooksNpm(candidate)) return "npm";
  }

  if (existsSync(join(homeDir, ".bun", "install", "global", "node_modules", "fwinit"))) {
    return "bun";
  }
  if (hasPnpmGlobalInstall(homeDir, platform)) {
    return "pnpm";
  }

  const npmCandidates = [
    join(homeDir, ".npm-global", "lib", "node_modules", "fwinit"),
    "/usr/local/lib/node_modules/fwinit",
    "/usr/lib/node_modules/fwinit",
  ];
  if (npmCandidates.some((candidate) => existsSync(candidate))) {
    return "npm";
  }

  return undefined;
}

export function updateCommandArgs(pm: PackageManager): string[] {
  switch (pm) {
    case "npm":
      return ["install", "-g", PACKAGE_SPEC];
    case "pnpm":
      return ["add", "-g", PACKAGE_SPEC];
    case "bun":
      return ["add", "-g", PACKAGE_SPEC];
  }
}

function versionParts(version: string): number[] {
  return version
    .replace(/^v/i, "")
    .split(/[-+]/)[0]
    .split(".")
    .map((part) => {
      const value = Number.parseInt(part, 10);
      return Number.isFinite(value) ? value : 0;
    });
}

export function isNewerVersion(candidate: string, current: string): boolean {
  const next = versionParts(candidate);
  const actual = versionParts(current);
  for (let index = 0; index < 3; index += 1) {
    const left = next[index] ?? 0;
    const right = actual[index] ?? 0;
    if (left > right) return true;
    if (left < right) return false;
  }
  return false;
}

export async function fetchLatestVersion(
  fetchImpl: typeof fetch = fetch
): Promise<string | undefined> {
  try {
    const response = await fetchImpl(REGISTRY_URL, {
      headers: { accept: "application/json" },
    });
    if (!response.ok) return undefined;
    const payload = (await response.json()) as { version?: unknown };
    if (typeof payload.version !== "string" || payload.version.trim() === "") {
      return undefined;
    }
    return payload.version.trim();
  } catch {
    return undefined;
  }
}

function defaultRunner(
  command: string,
  args: string[],
  options: { stdio: "inherit" }
): number | null {
  const result = spawnSync(command, args, {
    stdio: options.stdio,
    shell: process.platform === "win32",
  });
  return result.status;
}

export async function runUpdate(options: UpdateOptions): Promise<UpdateResult> {
  const log = options.log ?? ((line: string) => console.log(line));
  const pm =
    options.requestedPm ??
    detectPackageManager(
      options.argvPath ?? process.argv[1],
      options.homeDir,
      options.platform
    );

  if (pm === undefined) {
    log("No se pudo detectar con qué package manager se instaló fwinit.");
    log("Usá: fwinit update --pm npm|pnpm|bun");
    return { status: "unknown-pm", exitCode: 1 };
  }

  const fetchLatest = options.fetchLatest ?? (() => fetchLatestVersion());
  const latest = await fetchLatest();
  if (latest !== undefined && !isNewerVersion(latest, options.currentVersion)) {
    log(`fwinit ya está actualizado (v${options.currentVersion}).`);
    return {
      status: "up-to-date",
      exitCode: 0,
      pm,
      version: options.currentVersion,
    };
  }

  log(
    latest !== undefined
      ? `Actualizando fwinit de v${options.currentVersion} a v${latest} con ${pm}...`
      : `Actualizando fwinit a la última versión con ${pm}...`
  );

  const run = options.run ?? defaultRunner;
  const exitStatus = run(pm, updateCommandArgs(pm), { stdio: "inherit" });
  if (exitStatus !== 0) {
    log(`No se pudo actualizar fwinit (código de salida: ${exitStatus ?? "desconocido"}).`);
    return { status: "failed", exitCode: exitStatus ?? 1, pm };
  }

  log("fwinit actualizado. Volvé a ejecutar el comando para usar la nueva versión.");
  return {
    status: "updated",
    exitCode: 0,
    pm,
    version: latest ?? "latest",
  };
}
