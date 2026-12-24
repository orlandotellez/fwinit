/**
 * Desktop sidecar entry and launcher: starts the studio on loopback with a
 * session token and prints one FWINIT_STUDIO_READY line for the Tauri shell.
 */
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolveProjectsConfigPath } from "./projects.js";
import { startStudio } from "./server.js";

export interface DesktopStudioOptions {
  port?: number;
  token?: string;
  projectsConfigPath?: string;
  resourcesRoot?: string;
  projectRoot?: string;
  home?: string;
  version?: string;
}

function resolveDesktopToken(input?: string): string {
  const trimmed = input?.trim();
  if (trimmed !== undefined && trimmed !== "" && trimmed.toLowerCase() !== "auto") {
    return trimmed;
  }
  return randomBytes(24).toString("hex");
}

export const FAREWELL_MESSAGES: readonly string[] = [
  "¡Hasta la próxima! Que el código te acompañe.",
  "fwinit Studio cerrado. Nos vemos en el próximo diseño.",
  "¡Listo! Buen trabajo. Seguimos cuando quieras.",
  "Cerrando fwinit Studio… hasta pronto.",
  "¡Chau! Que tengas un lindo día de desarrollo.",
  "Studio cerrado. Un placer, como siempre.",
  "Nos vemos. Ojalá el próximo diseño salga todavía mejor.",
  "¡Hasta luego! fwinit se despide hasta la próxima.",
  "Cerrado con éxito. Que descanses (o sigas codeando).",
];

export function pickFarewellMessage(randomValue: number = Math.random()): string {
  const index = Math.min(
    FAREWELL_MESSAGES.length - 1,
    Math.max(0, Math.floor(randomValue * FAREWELL_MESSAGES.length))
  );
  return FAREWELL_MESSAGES[index];
}

function readSidecarVersion(): string {
  for (const candidate of ["../../package.json", "../package.json"]) {
    try {
      const parsed = JSON.parse(
        readFileSync(new URL(candidate, import.meta.url), "utf8")
      ) as { version?: unknown };
      if (typeof parsed.version === "string" && parsed.version !== "") {
        return parsed.version;
      }
    } catch {}
  }
  return "0.0.0";
}

export async function runDesktopStudio(options: DesktopStudioOptions = {}): Promise<void> {
  const token = resolveDesktopToken(options.token);
  const projectsConfig = resolveProjectsConfigPath(options.projectsConfigPath);
  const studio = await startStudio({
    port: options.port ?? 0,
    projectRoot: options.projectRoot ?? process.cwd(),
    home: options.home,
    version: options.version ?? readSidecarVersion(),
    open: false,
    token,
    projectsConfigPath: projectsConfig,
    resourcesRoot: options.resourcesRoot,
    projectScoped: options.projectRoot !== undefined,
  });
  const ready = {
    url: studio.address.url,
    token,
    port: studio.address.port,
    projectsConfig,
  };
  if (process.stdout.isTTY === true) {
    process.stdout.write(
      `\n  fwinit Studio listo\n  ${ready.url}/?token=${encodeURIComponent(ready.token)}\n\n`
    );
  } else {
    process.stdout.write(`FWINIT_STUDIO_READY ${JSON.stringify(ready)}\n`);
  }

  let closing = false;
  const shutdown = (): void => {
    if (closing) return;
    closing = true;
    process.stdout.write(`\n${pickFarewellMessage()}\n`);
    void studio.close().finally(() => process.exit(0));
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
  process.stdin.resume();
  process.stdin.once("end", shutdown);
  process.stdin.once("close", shutdown);
  await new Promise<void>(() => {});
}

function parsePort(value: string | undefined): number {
  if (value === undefined) return 0;
  const trimmed = value.trim();
  const port = trimmed === "" ? NaN : Number(trimmed);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Puerto inválido: ${value}`);
  }
  return port;
}

export function parseSidecarArgs(argv: string[]): DesktopStudioOptions {
  const options: DesktopStudioOptions = { version: readSidecarVersion() };
  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index] ?? "";
    const equals = raw.indexOf("=");
    const flag = equals === -1 ? raw : raw.slice(0, equals);
    const inlineValue = equals === -1 ? undefined : raw.slice(equals + 1);
    const readValue = (): string | undefined => {
      if (inlineValue !== undefined) return inlineValue;
      if (index + 1 >= argv.length) return undefined;
      index += 1;
      return argv[index];
    };
    if (flag === "--desktop") continue;
    if (flag === "--port") {
      options.port = parsePort(readValue());
      continue;
    }
    if (flag === "--token") {
      options.token = readValue();
      continue;
    }
    if (flag === "--projects-config") {
      options.projectsConfigPath = readValue();
      continue;
    }
    if (flag === "--resources") {
      options.resourcesRoot = readValue();
      continue;
    }
    if (flag === "--project") {
      options.projectRoot = readValue();
      continue;
    }
  }
  return options;
}

if ((import.meta as ImportMeta & { main?: boolean }).main === true) {
  const options = parseSidecarArgs(process.argv.slice(2));
  runDesktopStudio(options).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`fwinit studio sidecar: ${message}\n`);
    process.exit(1);
  });
}
