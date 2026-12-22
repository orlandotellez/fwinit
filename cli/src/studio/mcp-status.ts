/** Detects configured and live MCP connections for the studio summary status line. */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export interface McpAgentStatus {
  configured: boolean;
  connected: boolean;
}

export interface StudioMcpStatus {
  opencode: McpAgentStatus;
  gentleShell: McpAgentStatus;
  unknownConnected: boolean;
}

const SERVER_NAME = "fwinit-studio";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function defaultMcpStateRoot(home?: string): string {
  const base = typeof home === "string" && home.trim() !== "" ? home : tmpdir();
  return join(base, ".local", "state", "fwinit", "mcp");
}

export function mcpProjectStateDir(stateRoot: string, projectRoot: string): string {
  const normalized = resolve(projectRoot);
  const hash = createHash("sha256")
    .update(normalized)
    .digest("hex")
    .slice(0, 16);
  return join(stateRoot, hash);
}

export function mcpSessionStatusPath(
  stateRoot: string,
  projectRoot: string,
  pid: number
): string {
  return join(mcpProjectStateDir(stateRoot, projectRoot), `${pid}.json`);
}

async function readJson(path: string): Promise<unknown | null> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as unknown;
  } catch {
    return null;
  }
}

async function hasConfiguredServer(
  path: string,
  locate: (root: Record<string, unknown>) => unknown
): Promise<boolean> {
  const parsed = await readJson(path);
  if (!isRecord(parsed)) return false;
  const servers = locate(parsed);
  if (!isRecord(servers)) return false;
  return isRecord(servers[SERVER_NAME]);
}

function isPidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

function clientKind(name: string): "opencode" | "gentleShell" | "unknown" {
  const value = name.trim().toLowerCase();
  if (value.includes("opencode")) return "opencode";
  if (value.includes("gentle") || value === "pi" || value.startsWith("pi")) {
    return "gentleShell";
  }
  return "unknown";
}

export async function readStudioMcpStatus(options: {
  projectRoot: string;
  home?: string;
  gentleShellHome?: string;
  stateRoot?: string;
}): Promise<StudioMcpStatus> {
  const projectRoot = resolve(options.projectRoot);
  const stateRoot = options.stateRoot ?? defaultMcpStateRoot(options.home);
  const gentleShellAgentHome =
    typeof options.gentleShellHome === "string" && options.gentleShellHome.trim() !== ""
      ? resolve(options.gentleShellHome.trim())
      : typeof options.home === "string" && options.home.trim() !== ""
        ? join(resolve(options.home.trim()), ".gentle-shell", "agent")
        : null;
  const projectGentleShellConfigured = await hasConfiguredServer(
    join(projectRoot, ".pi", "mcp.json"),
    (root) => root.mcpServers
  );
  const globalGentleShellConfigured =
    gentleShellAgentHome !== null
      ? await hasConfiguredServer(
          join(gentleShellAgentHome, "mcp.json"),
          (root) => root.mcpServers
        )
      : false;
  const status: StudioMcpStatus = {
    opencode: {
      configured: await hasConfiguredServer(
        join(projectRoot, "opencode.json"),
        (root) => (isRecord(root.mcp) ? root.mcp.servers : null)
      ),
      connected: false,
    },
    gentleShell: {
      configured: projectGentleShellConfigured || globalGentleShellConfigured,
      connected: false,
    },
    unknownConnected: false,
  };
  let files: string[] = [];
  try {
    files = (await readdir(mcpProjectStateDir(stateRoot, projectRoot))).filter((file) =>
      file.endsWith(".json")
    );
  } catch {
    return status;
  }
  for (const file of files) {
    const entry = await readJson(join(mcpProjectStateDir(stateRoot, projectRoot), file));
    if (!isRecord(entry)) continue;
    if (typeof entry.projectRoot !== "string" || resolve(entry.projectRoot) !== projectRoot) {
      continue;
    }
    const pid = typeof entry.pid === "number" ? entry.pid : 0;
    if (!isPidAlive(pid)) continue;
    const name = typeof entry.clientName === "string" ? entry.clientName : "";
    const kind = clientKind(name);
    if (kind === "opencode") status.opencode.connected = true;
    else if (kind === "gentleShell") status.gentleShell.connected = true;
    else status.unknownConnected = true;
  }
  return status;
}

function agentLabel(status: McpAgentStatus): string {
  if (status.connected) return "conectado";
  if (status.configured) return "configurado";
  return "sin conectar";
}

export function shouldOfferMcpConnect(status: StudioMcpStatus): boolean {
  const anyConnected =
    status.opencode.connected || status.gentleShell.connected || status.unknownConnected;
  const allConfigured = status.opencode.configured && status.gentleShell.configured;
  return !anyConnected || !allConfigured;
}

export function formatStudioMcpStatus(status: StudioMcpStatus): string {
  const opencode = agentLabel(status.opencode);
  const gentleShell = agentLabel(status.gentleShell);
  const anyConfigured = status.opencode.configured || status.gentleShell.configured;
  const anyConnected =
    status.opencode.connected || status.gentleShell.connected || status.unknownConnected;
  if (!anyConfigured && !anyConnected) {
    return "sin conectar — usá fwinit studio connect";
  }
  const parts = [`OpenCode ${opencode}`, `Gentle Shell/Pi ${gentleShell}`];
  if (status.unknownConnected && !status.opencode.connected && !status.gentleShell.connected) {
    parts.push("sesión MCP activa");
  }
  return parts.join(" · ");
}
