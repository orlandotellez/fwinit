/** Project-local MCP connection setup for OpenCode and Gentle Shell/Pi. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

export type StudioAgentTarget = "gentle-shell" | "opencode" | "both";

export interface StudioMcpLaunch {
  command: string;
  args: string[];
}

export interface ConnectStudioOptions {
  projectRoot: string;
  agent?: string;
  command?: string;
  cliEntry?: string;
  home?: string;
  gentleShellHome?: string;
}

export interface ConnectStudioResult {
  targets: Array<"gentle-shell" | "opencode">;
  files: string[];
  agentsFile: string;
  globalFile: string | null;
  launch: StudioMcpLaunch;
}

const STUDIO_INSTRUCTIONS_START = "<!-- fwinit-studio:start -->";
const STUDIO_INSTRUCTIONS_END = "<!-- fwinit-studio:end -->";

export function renderStudioInstructions(): string {
  return [
    STUDIO_INSTRUCTIONS_START,
    "## Diseño con fwinit Studio",
    "",
    "Cuando el pedido sea crear, revisar o modificar un diseño del editor de fwinit Studio:",
    "",
    "1. Usá el MCP `fwinit-studio`. Antes de tocar archivos llamá a `studio_context` para ver los diseños disponibles, los sistemas instalados en el proyecto (`projectSystems` e `installedInProject`), el sistema recomendado (`recommendedSystem`), sus reglas de composición/responsive, `design/system.md` del proyecto y las imágenes de referencia del shell (sidebar de escritorio y navegación móvil) que ya devuelve como bloques `image` para el sistema recomendado/activo: miralas en esa primera llamada, porque verlas ahí cuenta como leídas en la sesión. Si hay un slug, llamá a `read_design` (y a `read_design_file` / `read_design_system_file` si necesitás más detalle).",
    "2. Si el proyecto tiene un sistema de diseño instalado (`design/design-system/<id>/index.html`, `projectSystems` no vacío), usá ese sistema (`recommendedSystem` o uno de `projectSystems`): nunca elijas el sistema de diseño por criterio estético ni uses uno que no esté instalado en el proyecto.",
    "3. Leé la galería completa del sistema de diseño activo con `read_design_system_gallery` (`design/design-system/<id>/index.html`, HTML íntegro sin truncar). Es obligatorio: `write_design` rechaza el guardado si el diseño usa un sistema no instalado cuando el proyecto tiene alguno instalado, y hasta que esta sesión lea la galería entera del sistema (con `read_design_system_gallery` o `read_design_system_file` con `index.html`).",
    "4. Mirá las imágenes de referencia del shell del sistema de diseño activo (sidebar de escritorio y navegación móvil): `studio_context` ya las devuelve y alcanza con verlas ahí; `read_design_system_reference` sirve para volver a leerlas (`reference/desktop-shell.png` y `reference/mobile-shell.png`). Es obligatorio: `write_design` rechaza el guardado hasta que esta sesión las haya visto todas (cuando el proyecto las tiene), y verlas en la respuesta de `studio_context` cuenta como vistas.",
    "5. El slug debe existir: si el usuario no tiene el diseño creado, pedile que lo cree en Studio con Nuevo diseño y elija el sistema de diseño (si el proyecto tiene un sistema instalado, que elija ese).",
    "6. Usá únicamente la paleta/tokens y la tipografía del sistema de diseño que devuelve el MCP. En `style` escribí colores con `var(--token)`; no inventes valores ni reemplaces el sistema de diseño.",
    "7. Construí siempre mobile-first y verificá el diseño a 390, 820 y 1440 px.",
    "8. Editá el documento de bloques (`section`, `container`, `heading`, `text`, `button`, `input`, `card`, `image`, `divider`) y sus pantallas (`screens` / `activeScreenId`). Mantené ids únicos.",
    "9. Cuando el contrato de la galería necesita `@media` o JS reales (sidebar sticky, menú hamburguesa con `dialog`, bottom nav + FAB) los bloques no alcanzan: nunca sustituyas el contrato en silencio; guardá el diseño como HTML autocontenido con `document.html` (CSS/JS inline) y `write_design` lo escribe tal cual en `design/<slug>/index.html` con un `design.json` mínimo `{ title, html: true }`.",
    "10. Guardá siempre con `write_design` (valida `design.json` y regenera `styles.css` e `index.html`, salvo en diseños HTML que se guardan verbatim); no escribas esos archivos a mano.",
    "11. Al terminar, respondé breve qué cambiaste y el slug; el Studio abierto recarga el diseño al volver el foco.",
    STUDIO_INSTRUCTIONS_END,
  ].join("\n");
}

export async function ensureStudioAgentInstructions(
  projectRoot: string
): Promise<string> {
  const root = resolve(projectRoot);
  const path = join(root, "AGENTS.md");
  let existing = "";
  try {
    existing = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const block = renderStudioInstructions();
  const start = existing.indexOf(STUDIO_INSTRUCTIONS_START);
  const end = existing.indexOf(STUDIO_INSTRUCTIONS_END);
  let next: string;
  if (start !== -1 || end !== -1) {
    if (start === -1 || end === -1 || end < start) {
      throw new Error(
        `${path} tiene marcadores de fwinit Studio incompletos; no se modificó.`
      );
    }
    const before = existing.slice(0, start).replace(/\s+$/, "");
    const after = existing
      .slice(end + STUDIO_INSTRUCTIONS_END.length)
      .replace(/^\s+/, "");
    next = `${[before, block, after].filter((part) => part !== "").join("\n\n")}\n`;
  } else if (existing.trim() !== "") {
    next = `${existing.replace(/\s+$/, "")}\n\n${block}\n`;
  } else {
    next = `${block}\n`;
  }
  await writeFile(path, next, "utf8");
  return path;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseTarget(agent: string | undefined): StudioAgentTarget {
  const value = (agent ?? "both").trim().toLowerCase();
  if (value === "gentle-shell" || value === "opencode" || value === "both") return value;
  throw new Error(
    `Agente inválido: ${agent ?? ""}. Usá gentle-shell, opencode o both.`
  );
}

async function readConfigObject(
  path: string
): Promise<Record<string, unknown>> {
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`${path} no es JSON válido; no se modificó.`);
  }
  if (!isRecord(parsed)) {
    throw new Error(`${path} debe contener un objeto JSON; no se modificó.`);
  }
  return parsed;
}

function requireObject(
  record: Record<string, unknown>,
  key: string,
  path: string
): Record<string, unknown> {
  const existing = record[key];
  if (existing === undefined) return {};
  if (!isRecord(existing)) {
    throw new Error(`${path}: "${key}" debe ser un objeto; no se modificó.`);
  }
  return existing;
}

async function writeConfigObject(
  path: string,
  value: Record<string, unknown>
): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function buildMcpLaunch(
  options: {
    command?: string;
    cliEntry?: string;
  },
  mcpArgs: string[]
): StudioMcpLaunch {
  if (typeof options.command === "string" && options.command.trim() !== "") {
    return { command: options.command.trim(), args: mcpArgs };
  }
  const rawEntry = options.cliEntry ?? process.argv[1];
  if (typeof rawEntry === "string" && rawEntry.trim() !== "") {
    const entry = resolve(rawEntry);
    if (/\.[cm]?[jt]sx?$/i.test(entry)) {
      return { command: process.execPath, args: [entry, ...mcpArgs] };
    }
  }
  return { command: "fwinit", args: mcpArgs };
}

export function buildStudioMcpLaunch(options: {
  projectRoot: string;
  command?: string;
  cliEntry?: string;
}): StudioMcpLaunch {
  return buildMcpLaunch(options, [
    "studio",
    "mcp",
    "--project",
    resolve(options.projectRoot),
  ]);
}

export function buildGlobalStudioMcpLaunch(options: {
  command?: string;
  cliEntry?: string;
}): StudioMcpLaunch {
  return buildMcpLaunch(options, ["studio", "mcp"]);
}

export function resolveGentleShellAgentHome(
  options: Pick<ConnectStudioOptions, "home" | "gentleShellHome">
): string | null {
  if (typeof options.gentleShellHome === "string" && options.gentleShellHome.trim() !== "") {
    return resolve(options.gentleShellHome.trim());
  }
  if (typeof options.home === "string" && options.home.trim() !== "") {
    return join(resolve(options.home.trim()), ".gentle-shell", "agent");
  }
  return null;
}

export async function connectStudioAgents(
  options: ConnectStudioOptions
): Promise<ConnectStudioResult> {
  const projectRoot = resolve(options.projectRoot);
  const target = parseTarget(options.agent);
  const launch = buildStudioMcpLaunch({
    projectRoot,
    command: options.command,
    cliEntry: options.cliEntry,
  });
  const targets: Array<"gentle-shell" | "opencode"> = [];
  const files: string[] = [];
  let globalFile: string | null = null;

  if (target === "gentle-shell" || target === "both") {
    const path = join(projectRoot, ".pi", "mcp.json");
    const config = await readConfigObject(path);
    const servers = requireObject(config, "mcpServers", path);
    servers["fwinit-studio"] = {
      command: launch.command,
      args: launch.args,
      description:
        "Studio local: sistemas de diseño, tokens, diseños y edición validada de design/.",
    };
    config.mcpServers = servers;
    await writeConfigObject(path, config);
    targets.push("gentle-shell");
    files.push(path);

    const agentHome = resolveGentleShellAgentHome(options);
    if (agentHome !== null) {
      const globalPath = join(agentHome, "mcp.json");
      const globalLaunch = buildGlobalStudioMcpLaunch({
        command: options.command,
        cliEntry: options.cliEntry,
      });
      const globalConfig = await readConfigObject(globalPath);
      const globalServers = requireObject(globalConfig, "mcpServers", globalPath);
      globalServers["fwinit-studio"] = {
        command: globalLaunch.command,
        args: globalLaunch.args,
        cwd: ".",
        description:
          "Studio local: sistemas de diseño, tokens, diseños y edición validada de design/.",
      };
      globalConfig.mcpServers = globalServers;
      await writeConfigObject(globalPath, globalConfig);
      globalFile = globalPath;
    }
  }

  if (target === "opencode" || target === "both") {
    const path = join(projectRoot, "opencode.json");
    const config = await readConfigObject(path);
    const mcp = requireObject(config, "mcp", path);
    const servers = requireObject(mcp, "servers", path);
    servers["fwinit-studio"] = {
      type: "local",
      command: [launch.command, ...launch.args],
    };
    mcp.servers = servers;
    config.mcp = mcp;
    await writeConfigObject(path, config);
    targets.push("opencode");
    files.push(path);
  }

  const agentsFile = await ensureStudioAgentInstructions(projectRoot);

  return { targets, files, agentsFile, globalFile, launch };
}
