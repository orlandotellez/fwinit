/** Contract of the project-local MCP connection setup for OpenCode and Gentle Shell/Pi. */
import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildGlobalStudioMcpLaunch, buildStudioMcpLaunch, connectStudioAgents } from "./connect.js";

async function tempProject(): Promise<string> {
  return mkdtemp(join(tmpdir(), "fwinit-studio-connect-"));
}

async function tempHome(): Promise<string> {
  return mkdtemp(join(tmpdir(), "fwinit-studio-home-"));
}

describe("studio MCP connection config", () => {
  test("writes Gentle Shell/Pi and OpenCode project configs preserving existing settings", async () => {
    const root = await tempProject();
    const home = await tempHome();
    try {
      await mkdir(join(root, ".pi"), { recursive: true });
      await mkdir(join(home, ".gentle-shell", "agent"), { recursive: true });
      await writeFile(
        join(home, ".gentle-shell", "agent", "mcp.json"),
        JSON.stringify({ mcpServers: { context7: { command: "npx", args: ["context7"] } } }),
        "utf8"
      );
      await writeFile(
        join(root, ".pi", "mcp.json"),
        JSON.stringify({ mcpServers: { other: { command: "other-mcp", args: [] } }, extra: true }),
        "utf8"
      );
      await writeFile(
        join(root, "opencode.json"),
        JSON.stringify({ theme: "dark", mcp: { servers: { other: { type: "local", command: ["other"] } } } }),
        "utf8"
      );

      await writeFile(join(root, "AGENTS.md"), "# Proyecto\n\nRegla existente.\n", "utf8");

      const result = await connectStudioAgents({ projectRoot: root, command: "fwinit", home });
      expect(result.targets).toEqual(["gentle-shell", "opencode"]);
      expect(result.files).toEqual([join(root, ".pi", "mcp.json"), join(root, "opencode.json")]);
      expect(result.agentsFile).toBe(join(root, "AGENTS.md"));
      expect(result.globalFile).toBe(join(home, ".gentle-shell", "agent", "mcp.json"));
      expect(result.launch).toEqual({
        command: "fwinit",
        args: ["studio", "mcp", "--project", root],
      });

      const agents = await readFile(join(root, "AGENTS.md"), "utf8");
      expect(agents).toContain("Regla existente.");
      expect(agents).toContain("<!-- fwinit-studio:start -->");
      expect(agents).toContain("studio_context");
      expect(agents).toContain("write_design");
      expect(agents).toContain("read_design_system_gallery");
      expect(agents).toContain("read_design_system_reference");
      expect(agents).toContain("read_design_system_file");
      expect(agents).toContain("ya devuelve");
      expect(agents).toContain("cuenta como vistas");
      expect(agents).toContain("obligatorio");
      expect(agents).toContain("mobile-first");
      expect(agents).toContain("390, 820 y 1440");
      expect(agents).toContain("projectSystems");
      expect(agents).toContain("recommendedSystem");
      expect(agents).toContain("installedInProject");
      expect(agents).toContain("criterio estético");
      expect(agents).toContain("design/design-system/<id>/index.html");
      expect(agents).toContain("Nuevo diseño");
      expect((agents.match(/fwinit-studio:start/g) || []).length).toBe(1);

      const pi = JSON.parse(await readFile(join(root, ".pi", "mcp.json"), "utf8"));
      expect(pi.extra).toBe(true);
      expect(pi.mcpServers.other).toEqual({ command: "other-mcp", args: [] });
      expect(pi.mcpServers["fwinit-studio"]).toMatchObject({
        command: "fwinit",
        args: ["studio", "mcp", "--project", root],
      });
      expect(typeof pi.mcpServers["fwinit-studio"].description).toBe("string");

      const opencode = JSON.parse(await readFile(join(root, "opencode.json"), "utf8"));
      expect(opencode.theme).toBe("dark");
      expect(opencode.mcp.servers.other).toEqual({ type: "local", command: ["other"] });
      expect(opencode.mcp.servers["fwinit-studio"]).toEqual({
        type: "local",
        command: ["fwinit", "studio", "mcp", "--project", root],
      });

      const globalConfig = JSON.parse(
        await readFile(join(home, ".gentle-shell", "agent", "mcp.json"), "utf8")
      );
      expect(globalConfig.mcpServers.context7).toEqual({ command: "npx", args: ["context7"] });
      expect(globalConfig.mcpServers["fwinit-studio"]).toMatchObject({
        command: "fwinit",
        args: ["studio", "mcp"],
        cwd: ".",
      });

      await connectStudioAgents({ projectRoot: root, command: "fwinit", home });
      const opencodeAgain = JSON.parse(await readFile(join(root, "opencode.json"), "utf8"));
      expect(Object.keys(opencodeAgain.mcp.servers).sort()).toEqual(["fwinit-studio", "other"]);
      expect(await readFile(join(root, "AGENTS.md"), "utf8")).toBe(agents);
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(home, { recursive: true, force: true });
    }
  });

  test("supports connecting only one agent at a time", async () => {
    const root = await tempProject();
    const home = await tempHome();
    try {
      const onlyOpenCode = await connectStudioAgents({
        projectRoot: root,
        agent: "opencode",
        command: "fwinit",
        home,
      });
      expect(onlyOpenCode.targets).toEqual(["opencode"]);
      expect(JSON.parse(await readFile(join(root, "opencode.json"), "utf8")).mcp.servers["fwinit-studio"]).toBeTruthy();
      await expect(readFile(join(root, ".pi", "mcp.json"), "utf8")).rejects.toThrow();

      await expect(
        readFile(join(home, ".gentle-shell", "agent", "mcp.json"), "utf8")
      ).rejects.toThrow();

      const onlyPi = await connectStudioAgents({
        projectRoot: root,
        agent: "gentle-shell",
        command: "fwinit",
        home,
      });
      expect(onlyPi.targets).toEqual(["gentle-shell"]);
      expect(JSON.parse(await readFile(join(root, ".pi", "mcp.json"), "utf8")).mcpServers["fwinit-studio"]).toBeTruthy();
      expect(
        JSON.parse(await readFile(join(home, ".gentle-shell", "agent", "mcp.json"), "utf8"))
          .mcpServers["fwinit-studio"]
      ).toBeTruthy();
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(home, { recursive: true, force: true });
    }
  });

  test("refuses to overwrite invalid config files and rejects unknown agents", async () => {
    const root = await tempProject();
    try {
      await writeFile(join(root, "opencode.json"), "{ invalid", "utf8");
      await expect(
        connectStudioAgents({ projectRoot: root, agent: "opencode", command: "fwinit" })
      ).rejects.toThrow("no es JSON válido");
      expect(await readFile(join(root, "opencode.json"), "utf8")).toBe("{ invalid");
      await expect(
        connectStudioAgents({ projectRoot: root, agent: "nope", command: "fwinit" })
      ).rejects.toThrow("Agente inválido");
      await rm(join(root, "opencode.json"));
      await writeFile(
        join(root, "AGENTS.md"),
        "<!-- fwinit-studio:start -->\nincompleto\n",
        "utf8"
      );
      await expect(
        connectStudioAgents({ projectRoot: root, agent: "opencode", command: "fwinit" })
      ).rejects.toThrow("marcadores de fwinit Studio incompletos");
      expect(await readFile(join(root, "AGENTS.md"), "utf8")).toBe(
        "<!-- fwinit-studio:start -->\nincompleto\n"
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  test("launches the current CLI entry when no explicit command is given", () => {
    const root = "/tmp/fwinit-project";
    const launch = buildStudioMcpLaunch({ projectRoot: root, cliEntry: "/opt/fwinit/dist/index.js" });
    expect(launch).toEqual({
      command: process.execPath,
      args: ["/opt/fwinit/dist/index.js", "studio", "mcp", "--project", root],
    });
    const fallback = buildStudioMcpLaunch({ projectRoot: root, cliEntry: "" });
    expect(fallback).toEqual({
      command: "fwinit",
      args: ["studio", "mcp", "--project", root],
    });
    expect(buildGlobalStudioMcpLaunch({ cliEntry: "/opt/fwinit/dist/index.js" })).toEqual({
      command: process.execPath,
      args: ["/opt/fwinit/dist/index.js", "studio", "mcp"],
    });
  });
});
