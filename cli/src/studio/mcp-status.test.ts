/** Contract of the live and configured MCP status shown in the studio summary. */
import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  formatStudioMcpStatus,
  mcpSessionStatusPath,
  readStudioMcpStatus,
  shouldOfferMcpConnect,
} from "./mcp-status.js";

async function tempDir(prefix: string): Promise<string> {
  return mkdtemp(join(tmpdir(), prefix));
}

async function writeSession(
  stateRoot: string,
  projectRoot: string,
  entry: Record<string, unknown>
): Promise<void> {
  const path = mcpSessionStatusPath(stateRoot, projectRoot, Number(entry.pid));
  await mkdir(join(stateRoot, path.split("/").slice(-2, -1)[0] ?? ""), { recursive: true });
  await writeFile(path, JSON.stringify(entry), "utf8");
}

describe("studio MCP status", () => {
  test("reports configured agents without active sessions", async () => {
    const root = await tempDir("fwinit-status-project-");
    const stateRoot = await tempDir("fwinit-status-state-");
    try {
      await mkdir(join(root, ".pi"), { recursive: true });
      await writeFile(
        join(root, ".pi", "mcp.json"),
        JSON.stringify({ mcpServers: { "fwinit-studio": { command: "fwinit", args: ["studio", "mcp"] } } }),
        "utf8"
      );
      await writeFile(
        join(root, "opencode.json"),
        JSON.stringify({ mcp: { servers: { "fwinit-studio": { type: "local", command: ["fwinit", "studio", "mcp"] } } } }),
        "utf8"
      );
      const status = await readStudioMcpStatus({ projectRoot: root, stateRoot });
      expect(status.opencode).toEqual({ configured: true, connected: false });
      expect(status.gentleShell).toEqual({ configured: true, connected: false });
      expect(formatStudioMcpStatus(status)).toBe(
        "OpenCode configurado · Gentle Shell/Pi configurado"
      );
      expect(shouldOfferMcpConnect(status)).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(stateRoot, { recursive: true, force: true });
    }
  });

  test("counts the global Gentle Shell MCP config as configured", async () => {
    const root = await tempDir("fwinit-status-project-");
    const home = await tempDir("fwinit-status-home-");
    const stateRoot = await tempDir("fwinit-status-state-");
    try {
      await mkdir(join(home, ".gentle-shell", "agent"), { recursive: true });
      await writeFile(
        join(home, ".gentle-shell", "agent", "mcp.json"),
        JSON.stringify({ mcpServers: { "fwinit-studio": { command: "fwinit", args: ["studio", "mcp"], cwd: "." } } }),
        "utf8"
      );
      const status = await readStudioMcpStatus({ projectRoot: root, home, stateRoot });
      expect(status.gentleShell.configured).toBe(true);
      expect(status.opencode.configured).toBe(false);
      expect(formatStudioMcpStatus(status)).toBe(
        "OpenCode sin conectar · Gentle Shell/Pi configurado"
      );
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(home, { recursive: true, force: true });
      await rm(stateRoot, { recursive: true, force: true });
    }
  });

  test("marks live sessions by client name and ignores dead pids", async () => {
    const root = await tempDir("fwinit-status-project-");
    const stateRoot = await tempDir("fwinit-status-state-");
    try {
      await writeSession(stateRoot, root, {
        pid: process.pid,
        projectRoot: root,
        clientName: "opencode",
      });
      const openCode = await readStudioMcpStatus({ projectRoot: root, stateRoot });
      expect(openCode.opencode.connected).toBe(true);
      expect(formatStudioMcpStatus(openCode)).toBe(
        "OpenCode conectado · Gentle Shell/Pi sin conectar"
      );
      expect(shouldOfferMcpConnect(openCode)).toBe(true);

      await writeSession(stateRoot, root, {
        pid: 99999999,
        projectRoot: root,
        clientName: "gentle-shell",
      });
      const withDead = await readStudioMcpStatus({ projectRoot: root, stateRoot });
      expect(withDead.gentleShell.connected).toBe(false);
      expect(shouldOfferMcpConnect(withDead)).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(stateRoot, { recursive: true, force: true });
    }
  });

  test("distinguishes unknown clients and unconfigured projects", async () => {
    const root = await tempDir("fwinit-status-project-");
    const stateRoot = await tempDir("fwinit-status-state-");
    try {
      const empty = await readStudioMcpStatus({ projectRoot: root, stateRoot });
      expect(formatStudioMcpStatus(empty)).toBe(
        "sin conectar — usá fwinit studio connect"
      );

      await writeSession(stateRoot, root, {
        pid: process.pid,
        projectRoot: root,
        clientName: "otro-cliente",
      });
      const unknown = await readStudioMcpStatus({ projectRoot: root, stateRoot });
      expect(unknown.unknownConnected).toBe(true);
      expect(formatStudioMcpStatus(unknown)).toContain("sesión MCP activa");
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(stateRoot, { recursive: true, force: true });
    }
  });

  test("ignores invalid config files and sessions from another project", async () => {
    const root = await tempDir("fwinit-status-project-");
    const other = await tempDir("fwinit-status-other-");
    const stateRoot = await tempDir("fwinit-status-state-");
    try {
      await writeFile(join(root, "opencode.json"), "{ roto", "utf8");
      await writeSession(stateRoot, other, {
        pid: process.pid,
        projectRoot: other,
        clientName: "opencode",
      });
      await writeFile(
        mcpSessionStatusPath(stateRoot, root, process.pid),
        JSON.stringify({ pid: process.pid, projectRoot: root, clientName: "gentle-shell" }),
        "utf8"
      ).catch(async () => {
        await mkdir(join(root, ".tmp"), { recursive: true });
      });
      const status = await readStudioMcpStatus({ projectRoot: root, stateRoot });
      expect(status.opencode.configured).toBe(false);
      expect(status.opencode.connected).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(other, { recursive: true, force: true });
      await rm(stateRoot, { recursive: true, force: true });
    }
  });
});
