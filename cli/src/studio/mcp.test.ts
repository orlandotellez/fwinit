/** End-to-end stdio JSON-RPC tests for the studio MCP server tools. */
import { afterEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough, Writable } from "node:stream";
import { createDesign } from "./designs.js";
import { readStudioMcpStatus } from "./mcp-status.js";
import { runStudioMcp } from "./mcp.js";

const cleaned: string[] = [];

async function makeDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  cleaned.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(cleaned.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

interface JsonRpcResponse {
  jsonrpc: string;
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

async function runSession(projectRoot: string, lines: string[]): Promise<JsonRpcResponse[]> {
  const input = new PassThrough();
  const chunks: string[] = [];
  const output = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(String(chunk));
      callback();
    },
  });
  const running = runStudioMcp({
    projectRoot,
    version: "1.2.3",
    input,
    output,
    stateRoot: join(projectRoot, ".mcp-state"),
  });
  for (const line of lines) input.write(`${line}\n`);
  input.end();
  await running;
  const raw = chunks.join("");
  return raw
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line) as JsonRpcResponse);
}

function request(id: string | number, method: string, params?: unknown): string {
  const message: Record<string, unknown> = { jsonrpc: "2.0", id, method };
  if (params !== undefined) message.params = params;
  return JSON.stringify(message);
}

function callToolLine(id: number, name: string, args: unknown): string {
  return request(id, "tools/call", { name, arguments: args });
}

async function callTool(
  projectRoot: string,
  name: string,
  args: unknown
): Promise<{ response: JsonRpcResponse; payload: Record<string, unknown> | null; text: string }> {
  const responses = await runSession(projectRoot, [callToolLine(1, name, args)]);
  const response = responses[0];
  const result = response.result as
    | { content: Array<{ type: string; text: string }>; isError?: boolean }
    | undefined;
  const text = result?.content?.[0]?.text ?? "";
  let payload: Record<string, unknown> | null = null;
  if (result && !result.isError) {
    payload = JSON.parse(text) as Record<string, unknown>;
  }
  return { response, payload, text };
}

async function seedProject(prefix = "fwinit-mcp-project-"): Promise<string> {
  const root = await makeDir(prefix);
  await mkdir(join(root, "design-system", "mi-marca", "assets"), { recursive: true });
  await writeFile(
    join(root, "design-system", "mi-marca", "index.html"),
    `<!doctype html>
<html lang="es">
<head>
<title>Mi Marca · Galería</title>
<style>
:root {
  --primary: #0f766e;
  --surface: #f8fafc;
  --on-surface: #0f172a;
  --font: "Inter", system-ui, sans-serif;
}
body { margin: 0; }
</style>
</head>
<body><h1>Mi Marca</h1></body>
</html>
`,
    "utf8"
  );
  await writeFile(
    join(root, "design-system", "mi-marca", "design.json"),
    JSON.stringify({ title: "Mi Marca", brief: "Sistema propio de Mi Marca" }),
    "utf8"
  );
  await writeFile(
    join(root, "design-system", "mi-marca", "assets", "app.js"),
    "console.log('mi-marca');\n",
    "utf8"
  );
  await writeFile(
    join(root, "design-system", "mi-marca", "assets", "logo.png"),
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  );
  await writeFile(join(root, "secret.txt"), "fuera de design-system", "utf8");
  await mkdir(join(root, "design"), { recursive: true });
  await writeFile(
    join(root, "design", "system.md"),
    "# Sistema del proyecto\n\nUsar tokens semánticos y hairlines punteados.\n",
    "utf8"
  );
  return root;
}

describe("studio MCP stdio protocol", () => {
  test("handles initialize, ping, tools/list and notifications without output", async () => {
    const root = await seedProject();
    const responses = await runSession(root, [
      request(1, "initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1" } }),
      JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
      request(2, "ping"),
      request(3, "tools/list"),
    ]);

    expect(responses).toHaveLength(3);
    const init = responses[0].result as {
      protocolVersion: string;
      capabilities: { tools: Record<string, unknown> };
      serverInfo: { name: string; version: string };
      instructions: string;
    };
    expect(init.protocolVersion).toBe("2024-11-05");
    expect(init.capabilities.tools).toEqual({});
    expect(init.serverInfo).toEqual({ name: "fwinit-studio", version: "1.2.3" });
    expect(init.instructions).toContain("design system");
    expect(init.instructions).toContain("token");

    expect(responses[1]).toMatchObject({ jsonrpc: "2.0", id: 2, result: {} });

    const list = responses[2].result as { tools: Array<{ name: string; inputSchema: unknown }> };
    const names = list.tools.map((tool) => tool.name).sort();
    expect(names).toEqual([
      "read_design",
      "read_design_file",
      "read_design_system_file",
      "studio_context",
      "write_design",
    ]);
    for (const tool of list.tools) {
      expect((tool.inputSchema as { type?: string }).type).toBe("object");
    }

    const fallback = await runSession(root, [request(9, "initialize", {})]);
    expect((fallback[0].result as { protocolVersion: string }).protocolVersion).toBe("2025-06-18");
  });

  test("reports parse errors, unknown methods and tool failures instead of transport errors", async () => {
    const root = await seedProject();
    const responses = await runSession(root, [
      "{not json",
      request(1, "does/not/exist"),
      callToolLine(2, "missing_tool", {}),
    ]);

    expect(responses[0]).toMatchObject({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700 },
    });
    expect(responses[1]).toMatchObject({
      jsonrpc: "2.0",
      id: 1,
      error: { code: -32601 },
    });
    const toolResult = responses[2].result as {
      isError: boolean;
      content: Array<{ type: string; text: string }>;
    };
    expect(responses[2].error).toBeUndefined();
    expect(toolResult.isError).toBe(true);
    expect(toolResult.content[0].type).toBe("text");
    expect(toolResult.content[0].text).toContain("missing_tool");
  });

  test("ignores notifications even when their method is unknown", async () => {
    const root = await seedProject();
    const responses = await runSession(root, [
      JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
      JSON.stringify({ jsonrpc: "2.0", method: "custom/notify", params: {} }),
      request(7, "ping"),
    ]);
    expect(responses).toHaveLength(1);
    expect(responses[0].id).toBe(7);
  });
});

describe("studio MCP session status", () => {
  test("publishes an active session while running and removes it when closed", async () => {
    const root = await seedProject();
    const stateRoot = await makeDir("fwinit-mcp-status-");
    const input = new PassThrough();
    let notify: (() => void) | null = null;
    const output = new Writable({
      write(_chunk, _encoding, callback) {
        callback();
        if (notify) {
          const current = notify;
          notify = null;
          current();
        }
      },
    });
    const running = runStudioMcp({
      projectRoot: root,
      version: "1.2.3",
      input,
      output,
      stateRoot,
    });
    const received = new Promise<void>((resolve) => {
      notify = resolve;
    });
    input.write(
      `${request(1, "initialize", {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "opencode", version: "1.0" },
      })}\n`
    );
    await received;
    const active = await readStudioMcpStatus({ projectRoot: root, stateRoot });
    expect(active.opencode.connected).toBe(true);
    expect(active.gentleShell.connected).toBe(false);
    input.end();
    await running;
    const closed = await readStudioMcpStatus({ projectRoot: root, stateRoot });
    expect(closed.opencode.connected).toBe(false);
    expect(closed.unknownConnected).toBe(false);
  });
});

describe("studio MCP tools", () => {
  test("studio_context exposes custom project systems, embedded catalog fallback and slug context", async () => {
    const root = await seedProject();
    const created = await createDesign(root, { name: "Landing", designSystem: "mi-marca" });

    const context = await callTool(root, "studio_context", {});
    expect(context.response.error).toBeUndefined();
    const payload = context.payload as {
      projectRoot: string;
      projectDesignSystemDoc: { path: string; content: string } | null;
      designs: Array<{ slug: string; name: string }>;
      designSystems: Array<{
        id: string;
        name: string;
        title: string;
        brief: string;
        palette: Array<{ token: string; hex: string }>;
        fontFamily: string | null;
        source: string;
      }>;
    };
    expect(payload.projectRoot).toBe(root);
    expect(payload.projectDesignSystemDoc?.path).toBe("design/system.md");
    expect(payload.projectDesignSystemDoc?.content).toContain("tokens semánticos");
    expect(payload.designs.map((entry) => entry.slug)).toContain(created.slug);

    const custom = payload.designSystems.find((entry) => entry.id === "mi-marca");
    expect(custom).toBeTruthy();
    expect(custom?.source).toBe("project");
    expect(custom?.title).toBe("Mi Marca");
    expect(custom?.brief).toBe("Sistema propio de Mi Marca");
    expect(custom?.palette).toContainEqual({ token: "--primary", hex: "#0F766E" });
    expect(custom?.palette).toContainEqual({ token: "--surface", hex: "#F8FAFC" });
    expect(custom?.fontFamily).toContain("Inter");

    const embedded = payload.designSystems.find((entry) => entry.id === "md3");
    expect(embedded?.source).toBe("embedded");
    expect(embedded?.palette.length).toBeGreaterThan(0);

    const withSlug = await callTool(root, "studio_context", { slug: created.slug });
    const slugPayload = withSlug.payload as {
      design: { slug: string; name: string; designSystem: string | null };
      designSystem: {
        id: string;
        palette: Array<{ token: string; hex: string }>;
        fontFamily: string | null;
        files: string[];
      };
    };
    expect(slugPayload.design).toMatchObject({
      slug: created.slug,
      name: "Landing",
      designSystem: "mi-marca",
    });
    expect(slugPayload.designSystem.id).toBe("mi-marca");
    expect(slugPayload.designSystem.palette).toContainEqual({
      token: "--primary",
      hex: "#0F766E",
    });
    expect(slugPayload.designSystem.fontFamily).toContain("Inter");
    expect(slugPayload.designSystem.files).toContain("index.html");
    expect(slugPayload.designSystem.files).toContain("design.json");
  });

  test("read_design returns document files and the resolved design system context", async () => {
    const root = await seedProject();
    const created = await createDesign(root, { name: "Landing", designSystem: "mi-marca" });

    const result = await callTool(root, "read_design", { slug: created.slug });
    expect(result.response.error).toBeUndefined();
    const payload = result.payload as {
      slug: string;
      document: { name: string; designSystem: string | null };
      designJson: string;
      stylesCss: string;
      assets: Array<{ path: string; bytes: number }>;
      designSystem: {
        id: string;
        title: string;
        brief: string;
        palette: Array<{ token: string; hex: string }>;
        fontFamily: string | null;
        files: string[];
      };
    };
    expect(payload.slug).toBe(created.slug);
    expect(payload.document.name).toBe("Landing");
    expect(payload.document.designSystem).toBe("mi-marca");
    expect(JSON.parse(payload.designJson).name).toBe("Landing");
    expect(payload.stylesCss).toContain(":root");
    expect(Array.isArray(payload.assets)).toBe(true);
    expect(payload.designSystem.id).toBe("mi-marca");
    expect(payload.designSystem.title).toBe("Mi Marca");
    expect(payload.designSystem.brief).toBe("Sistema propio de Mi Marca");
    expect(payload.designSystem.palette).toContainEqual({
      token: "--primary",
      hex: "#0F766E",
    });
    expect(payload.designSystem.fontFamily).toContain("Inter");
    expect(payload.designSystem.files).toContain("index.html");
  });

  test("read_design_file reads allowed files and rejects traversal or other paths", async () => {
    const root = await seedProject();
    const created = await createDesign(root, { name: "Landing", designSystem: "mi-marca" });

    const ok = await callTool(root, "read_design_file", {
      slug: created.slug,
      path: "design.json",
    });
    const okPayload = ok.payload as { path: string; content: string };
    expect(okPayload.path).toBe("design.json");
    expect(JSON.parse(okPayload.content).name).toBe("Landing");

    const traversal = await callTool(root, "read_design_file", {
      slug: created.slug,
      path: "../secret.txt",
    });
    expect(traversal.response.error).toBeUndefined();
    expect((traversal.response.result as { isError?: boolean }).isError).toBe(true);

    const absolute = await callTool(root, "read_design_file", {
      slug: created.slug,
      path: "/etc/passwd",
    });
    expect((absolute.response.result as { isError?: boolean }).isError).toBe(true);

    const other = await callTool(root, "read_design_file", {
      slug: created.slug,
      path: "notes.md",
    });
    expect((other.response.result as { isError?: boolean }).isError).toBe(true);
  });

  test("read_design_system_file returns text files and rejects outside paths or images", async () => {
    const root = await seedProject();

    const html = await callTool(root, "read_design_system_file", {
      system: "mi-marca",
      path: "index.html",
    });
    const htmlPayload = html.payload as { system: string; path: string; content: string };
    expect(htmlPayload.system).toBe("mi-marca");
    expect(htmlPayload.content).toContain("--primary: #0f766e");

    const js = await callTool(root, "read_design_system_file", {
      system: "mi-marca",
      path: "assets/app.js",
    });
    expect((js.payload as { content: string }).content).toContain("mi-marca");

    const outside = await callTool(root, "read_design_system_file", {
      system: "mi-marca",
      path: "../secret.txt",
    });
    expect((outside.response.result as { isError?: boolean }).isError).toBe(true);

    const image = await callTool(root, "read_design_system_file", {
      system: "mi-marca",
      path: "assets/logo.png",
    });
    const imageResult = image.response.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    expect(imageResult.isError).toBe(true);
    expect(imageResult.content[0].text).toContain("binari");
  });

  test("write_design validates, regenerates multi-screen preview and styles, and leaves files intact on errors", async () => {
    const root = await seedProject();
    const created = await createDesign(root, { name: "Landing", designSystem: "mi-marca" });

    const document = {
      name: "Landing Mi Marca",
      designSystem: "mi-marca",
      createdAt: created.createdAt,
      updatedAt: "1999-01-01T00:00:00.000Z",
      blocks: [
        { id: "blk-1", type: "heading", text: "Hola mundo", style: { color: "var(--primary)", "font-size": "40px" } },
      ],
      screens: [
        {
          id: "inicio",
          name: "Inicio",
          group: "Público",
          blocks: [
            { id: "blk-1", type: "heading", text: "Hola mundo", style: { color: "var(--primary)", "font-size": "40px" } },
            { id: "blk-2", type: "button", text: "Ver detalle", screen: "detalle", style: { background: "var(--primary)" } },
          ],
        },
        {
          id: "detalle",
          name: "Detalle",
          group: "Público",
          blocks: [
            { id: "blk-3", type: "text", text: "Contenido de detalle", style: { color: "var(--on-surface)" } },
            { id: "blk-4", type: "button", text: "Volver", screen: "inicio" },
          ],
        },
        {
          id: "panel",
          name: "Panel",
          group: "Admin",
          blocks: [{ id: "blk-5", type: "heading", text: "Administración" }],
        },
      ],
      activeScreenId: "inicio",
    };

    const written = await callTool(root, "write_design", { slug: created.slug, document });
    expect(written.response.error).toBeUndefined();
    const payload = written.payload as { slug: string; files: string[]; updatedAt: string };
    expect(payload.slug).toBe(created.slug);
    expect(payload.files).toEqual(["design.json", "index.html", "styles.css"]);
    expect(payload.updatedAt).toBeString();

    const dir = join(root, "design", created.slug);
    const savedDocument = JSON.parse(await readFile(join(dir, "design.json"), "utf8")) as {
      name: string;
      designSystem: string | null;
      updatedAt: string;
      screens: Array<{ id: string }>;
    };
    expect(savedDocument.name).toBe("Landing Mi Marca");
    expect(savedDocument.designSystem).toBe("mi-marca");
    expect(savedDocument.screens.map((screen) => screen.id)).toEqual([
      "inicio",
      "detalle",
      "panel",
    ]);
    expect(savedDocument.updatedAt).toBe(payload.updatedAt);

    const css = await readFile(join(dir, "styles.css"), "utf8");
    expect(css).toContain(":root {");
    expect(css).toContain("--primary: #0F766E;");
    expect(css).toContain("--fw-font:");
    expect(css).toContain('color: var(--primary);');
    expect(css).toContain('background: var(--primary);');
    expect(css).toContain("color: var(--on-surface);");

    const html = await readFile(join(dir, "index.html"), "utf8");
    expect(html).toContain('<link rel="stylesheet" href="styles.css" />');
    expect(html).toContain('class="pv-sidebar"');
    expect(html).toContain('class="pv-group-title">Público</h2>');
    expect(html).toContain('class="pv-group-title">Admin</h2>');
    expect(html).toContain('data-pv-target="inicio"');
    expect(html).toContain('data-pv-target="detalle"');
    expect(html).toContain('data-pv-screen="detalle"');
    expect(html).toContain('data-fw-screen="detalle"');
    expect(html).toContain('data-pv-mode="design"');
    expect(html).toContain('data-pv-mode="app"');
    expect(html).toContain("Hola mundo");
    expect(html).toContain("Contenido de detalle");
    expect(html).toContain("Administración");
    expect(html).not.toContain("max-width:960px");
    expect(html).toContain(".pv-frame{width:100%;max-width:none;");

    const beforeJson = await readFile(join(dir, "design.json"), "utf8");
    const beforeHtml = await readFile(join(dir, "index.html"), "utf8");
    const beforeCss = await readFile(join(dir, "styles.css"), "utf8");

    const invalidName = await callTool(root, "write_design", {
      slug: created.slug,
      document: { blocks: [] },
    });
    expect((invalidName.response.result as { isError?: boolean }).isError).toBe(true);

    const invalidBlocks = await callTool(root, "write_design", {
      slug: created.slug,
      document: { name: "Sin bloques" },
    });
    expect((invalidBlocks.response.result as { isError?: boolean }).isError).toBe(true);

    expect(await readFile(join(dir, "design.json"), "utf8")).toBe(beforeJson);
    expect(await readFile(join(dir, "index.html"), "utf8")).toBe(beforeHtml);
    expect(await readFile(join(dir, "styles.css"), "utf8")).toBe(beforeCss);
  });
});
