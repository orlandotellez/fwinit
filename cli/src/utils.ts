import { existsSync } from "fs";
import { resolve } from "path";
import chalk from "chalk";

export type PackageManager = "npm" | "pnpm" | "bun";

const PM_RUNNER: Record<PackageManager, string> = {
  npm: "npm",
  pnpm: "pnpm",
  bun: "bun",
};

// npx y bunx ejecutan binarios desde node_modules (o descargan si faltan)
const PM_EXEC: Record<PackageManager, string> = {
  npm: "npx",
  pnpm: "pnpm exec",
  bun: "bunx",
};

// Subcomandos de bun que NO llevan "run" ("bun install", "bun add"...)
const BUN_SUBCOMMANDS = new Set([
  "install",
  "add",
  "remove",
  "update",
  "upgrade",
  "run",
  "x",
  "link",
  "unlink",
  "init",
  "create",
  "pm",
  "outdated",
  "why",
  "publish",
  "prune",
  "rebuild",
]);

export function getProjectPath(name: string): string {
  return resolve(process.cwd(), name);
}

export function projectExists(name: string): boolean {
  return existsSync(getProjectPath(name));
}

// Convierte el runner del comando al package manager elegido.
// Ej: "bun run dev" + pnpm → "pnpm run dev"; "npx expo start" + bun → "bunx expo start"
export function resolveCommand(
  cmd: string,
  pm: PackageManager
): string {
  const tokens = cmd.trim().split(/\s+/);
  const [runner, ...rest] = tokens;

  switch (runner) {
    case "pnpm":
      return [PM_RUNNER[pm], ...rest].join(" ");
    case "npm":
      // "npm install" → "pnpm install"; "npm run dev" → "bun run dev"
      return [PM_RUNNER[pm], ...rest].join(" ");
    case "bun": {
      if (pm === "bun") return cmd;
      // "bun dev" (shorthand) → "npm run dev" / "pnpm run dev"
      const sub = rest[0];
      if (sub && !BUN_SUBCOMMANDS.has(sub)) {
        return [PM_RUNNER[pm], "run", ...rest].join(" ");
      }
      // "bun install" → "npm install"; "bun run dev" → "npm run dev"
      return [PM_RUNNER[pm], ...rest].join(" ");
    }
    case "npx":
    case "bunx":
      // "npx expo start" + bun → "bunx expo start"; + pnpm → "pnpm exec expo start"
      return [PM_EXEC[pm], ...rest].join(" ");
    default:
      return cmd;
  }
}

export function printSuccess(
  projectName: string,
  templateName: string,
  pm: PackageManager,
  postInit?: { install?: string; dev?: string },
  codeDir?: string
): void {
  const installCmd = postInit?.install
    ? resolveCommand(postInit.install, pm)
    : `${pm} install`;
  const devCmd = postInit?.dev
    ? resolveCommand(postInit.dev, pm)
    : `${pm} run dev`;
  const target = codeDir ? `${projectName}/${codeDir}` : projectName;
  const ok = chalk.green("\u2714");

  console.log(`
${ok} Template descargado
${ok} Proyecto creado en ./${target}

${chalk.bold("Próximos pasos:")}

  ${chalk.cyan(`cd ${target}`)}
  ${chalk.cyan(installCmd)}
  ${chalk.cyan(devCmd)}

  ${chalk.dim("fwinit studio")}  →  ${chalk.dim("tab Design")}
`);
}

export interface LayerInfo {
  label: string;
  postInit?: { install?: string; dev?: string };
}

// Mensaje final del modo fullstack: un bloque de "próximos pasos" por
// carpeta (backend/ y frontend/), con los comandos de cada template.
export function printSuccessFullStack(
  projectName: string,
  layers: LayerInfo[],
  pm: PackageManager
): void {
  const ok = chalk.green("\u2714");
  const blocks = layers
    .map((l) => {
      const installCmd = l.postInit?.install
        ? resolveCommand(l.postInit.install, pm)
        : `${pm} install`;
      const devCmd = l.postInit?.dev
        ? resolveCommand(l.postInit.dev, pm)
        : `${pm} run dev`;
      return `  ${chalk.cyan(`cd ${projectName}/${l.label}`)}\n  ${chalk.cyan(installCmd)}\n  ${chalk.cyan(devCmd)}`;
    })
    .join("\n\n");

  console.log(`
${ok} Template descargado
${ok} Proyecto creado en ./${projectName}

${chalk.bold("Próximos pasos:")}

${blocks}

  ${chalk.dim("fwinit studio")}  →  ${chalk.dim("tab Design")}
`);
}

// Adapta un script de package.json de bun a su equivalente de node
// ("bun --hot src/server.ts" → "tsx watch src/server.ts", "bunx prisma ..." → "prisma ...")
function adaptScriptToNode(script: string): string {
  let s = script.trim();
  if (/^bun test\b/.test(s)) {
    s = s.replace(/^bun test\b/, "vitest run");
  }
  s = s
    .replace(/^bun --hot /, "tsx watch ")
    .replace(/^bunx /, "") // bunx ejecuta binarios locales: "bunx prisma" → "prisma"
    .replace(/^bun /, "tsx "); // "bun src/server.ts" → "tsx src/server.ts"
  return s;
}

// Porta un proyecto generado de runtime bun a runtime node (npm/pnpm):
// reescribe scripts, agrega tsx/vitest, migra tests de bun:test a vitest
// y limpia bun-types del tsconfig.
export async function adaptToNodeRuntime(projectPath: string): Promise<void> {
  const { readFile, writeFile, readdir } = await import("fs/promises");
  const { join } = await import("path");

  const pkgPath = join(projectPath, "package.json");
  const pkg = JSON.parse(await readFile(pkgPath, "utf-8"));
  for (const key of Object.keys(pkg.scripts ?? {})) {
    pkg.scripts[key] = adaptScriptToNode(pkg.scripts[key]);
  }
  pkg.devDependencies ??= {};
  pkg.devDependencies.tsx = "^4.0.0";
  pkg.devDependencies.vitest = "^3.0.0";
  delete pkg.devDependencies["bun-types"];
  await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

  async function walk(dir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "node_modules") await walk(full);
      } else if (entry.name.endsWith(".test.ts")) {
        const content = await readFile(full, "utf-8");
        if (content.includes("bun:test")) {
          await writeFile(full, content.replaceAll('from "bun:test"', 'from "vitest"'));
        }
      }
    }
  }
  const srcDir = join(projectPath, "src");
  try {
    await walk(srcDir);
  } catch { }

  const tsconfigPath = join(projectPath, "tsconfig.json");
  try {
    const tsconfig = JSON.parse(await readFile(tsconfigPath, "utf-8"));
    if (tsconfig.compilerOptions?.types?.includes("bun-types")) {
      delete tsconfig.compilerOptions.types;
      await writeFile(tsconfigPath, JSON.stringify(tsconfig, null, 2) + "\n");
    }
  } catch { }
}

// .gitignore raíz de los proyectos con layout de capa: ignora solo el estado
// local de AI (.atl/ y odd) que vive fuera de la carpeta del template.
// .opencode/, .pi/ y .agents/ NO se ignoran: los bundles de skills se
// versionan con el proyecto para que el equipo los comparta. Solo si no
// existe — no pisa lo que ya haya creado el usuario.
export async function writeRootGitignore(projectPath: string): Promise<void> {
  const { writeFile, access } = await import("fs/promises");
  const { join } = await import("path");

  const gitignorePath = join(projectPath, ".gitignore");
  try {
    await access(gitignorePath);
  } catch {
    await writeFile(
      gitignorePath,
      "# Local AI runtime state\n.atl/\nodd\n"
    );
  }
}

// Inicializa un repositorio git en el directorio del proyecto.
// Devuelve false si git no está disponible o falla (no corta el scaffold).
export async function gitInit(projectPath: string): Promise<boolean> {
  const { execFile } = await import("node:child_process");
  try {
    await new Promise<void>((resolve, reject) => {
      execFile("git", ["init"], { cwd: projectPath }, (err) =>
        err ? reject(err) : resolve()
      );
    });
    return true;
  } catch {
    return false;
  }
}

export interface RootProjectInfo {
  projectName: string;
  backend: LayerInfo & { description: string };
  frontend: LayerInfo & { description: string };
  pm: PackageManager;
}

// Archivos raíz del modo fullstack: .gitignore (ignora el estado local de
// AI: .atl/ y odd) y README.md del monorepo. Solo si no existen — no pisa
// lo que ya haya creado el usuario.
export async function writeRootFiles(info: RootProjectInfo): Promise<void> {
  const { writeFile } = await import("fs/promises");
  const { join } = await import("path");
  const projectPath = resolve(process.cwd(), info.projectName);

  await writeRootGitignore(projectPath);

  const installB = info.backend.postInit?.install
    ? resolveCommand(info.backend.postInit.install, info.pm)
    : `${info.pm} install`;
  const devB = info.backend.postInit?.dev
    ? resolveCommand(info.backend.postInit.dev, info.pm)
    : `${info.pm} run dev`;
  const installF = info.frontend.postInit?.install
    ? resolveCommand(info.frontend.postInit.install, info.pm)
    : `${info.pm} install`;
  const devF = info.frontend.postInit?.dev
    ? resolveCommand(info.frontend.postInit.dev, info.pm)
    : `${info.pm} run dev`;

  const readme = [
    `# ${info.projectName}`,
    "",
    "Proyecto full stack generado con [fwinit](https://github.com/orlandotellez/fwinit).",
    "",
    "## Estructura",
    "",
    `- \`backend/\` — ${info.backend.description}`,
    `- \`frontend/\` — ${info.frontend.description}`,
    "- `.opencode/`, `.pi/` y `.agents/` — skills de agentes: `/create-prompt` para detallar tu idea, `/create-specs` para generar las specs, `/create-specs-from-code` para documentar un proyecto que ya existe, + biblioteca de diseño con `/design` (estilos dark-luxury, docs-starship, minimal-dashboard, minimal-light, neo-brutalist, glassmorphism) y el catálogo search-driven `/design-ui-ux-pro-max` (requiere Python 3). Mismo bundle en las 3 ubicaciones: OpenCode lee `.opencode/`; Pi y Gentle Shell leen `.pi/` (skills + prompt templates); los agentes Agent Skills leen `.agents/`",
    "- `specs/` — especificaciones del proyecto",
    "",
    "## Backend",
    "",
    "```bash",
    "cd backend",
    installB,
    devB,
    "```",
    "",
    "## Frontend",
    "",
    "```bash",
    "cd frontend",
    installF,
    devF,
    "```",
    "",
  ].join("\n");

  await writeFile(join(projectPath, "README.md"), readme);
}
