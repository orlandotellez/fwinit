/*
 * Compila el sidecar de fwinit Studio cuando hace falta y lo copia a
 * src-tauri/binaries con el target triple que Tauri espera para externalBin.
 */

import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const studioDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cliDir = resolve(studioDir, "..", "cli");

function hostTriple() {
  try {
    const output = execFileSync("rustc", ["-vV"], { encoding: "utf8" });
    const match = output.match(/^host:\s*(.+)$/m);
    return match ? match[1].trim() : null;
  } catch {
    return null;
  }
}

function newestMtime(dir) {
  let latest = 0;
  let entries = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return latest;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === "dist-sidecar") {
      continue;
    }
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = newestMtime(full);
      if (nested > latest) latest = nested;
      continue;
    }
    try {
      const time = statSync(full).mtimeMs;
      if (time > latest) latest = time;
    } catch {}
  }
  return latest;
}

const triple = hostTriple();
if (!triple) {
  console.error("No se pudo obtener el target triple: instalá Rust (rustc) y probá de nuevo.");
  process.exit(1);
}

const isWindows = process.platform === "win32";
const exeName = isWindows ? "fwinit-studio.exe" : "fwinit-studio";
const explicit = process.env.FWINIT_STUDIO_SIDECAR
  ? resolve(process.env.FWINIT_STUDIO_SIDECAR)
  : null;
const source = explicit ?? resolve(cliDir, "dist-sidecar", exeName);

if (!explicit) {
  const sourcesTime = Math.max(
    newestMtime(join(cliDir, "src")),
    statSync(join(cliDir, "package.json")).mtimeMs
  );
  const builtTime = existsSync(source) ? statSync(source).mtimeMs : 0;
  if (builtTime < sourcesTime) {
    console.log("Compilando el sidecar de fwinit Studio (bun run build:sidecar)…");
    const result = spawnSync("bun", ["run", "build:sidecar"], {
      cwd: cliDir,
      stdio: "inherit",
    });
    if (result.error || result.status !== 0) {
      console.error("No se pudo compilar el sidecar: necesitás Bun instalado (https://bun.sh).");
      process.exit(1);
    }
  }
}

if (!existsSync(source)) {
  console.error(`No se encontró el sidecar en ${source}.`);
  console.error("Compilalo con: cd ../cli && bun run build:sidecar");
  process.exit(1);
}

const destination = resolve(
  studioDir,
  "src-tauri",
  "binaries",
  `fwinit-studio-${triple}${isWindows ? ".exe" : ""}`
);
mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);
if (!isWindows) chmodSync(destination, 0o755);
console.log(`Sidecar preparado en ${destination}`);
