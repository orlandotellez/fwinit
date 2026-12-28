/** End-to-end stdio JSON-RPC tests for the studio MCP server tools. */
import { afterEach, describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough, Writable } from "node:stream";
import { renderStudioInstructions } from "./connect.js";
import { createDesign } from "./designs.js";
import { readStudioMcpStatus } from "./mcp-status.js";
import { runStudioMcp } from "./mcp.js";

const cleaned: string[] = [];
const REPO_ROOT = join(import.meta.dir, "..", "..", "..");
const REAL_GALLERIES: Array<{ id: string; breakpointPx: number }> = [
  { id: "md3", breakpointPx: 900 },
  { id: "hig", breakpointPx: 860 },
  { id: "skillset", breakpointPx: 768 },
  { id: "skeleton", breakpointPx: 760 },
  { id: "pastel", breakpointPx: 820 },
  { id: "console", breakpointPx: 820 },
  { id: "fluent", breakpointPx: 860 },
  { id: "cajora", breakpointPx: 960 },
];

function gallerySourcePath(id: string): string {
  const dir = join(REPO_ROOT, "galleries", `${id}-gallery`);
  const file = readdirSync(dir).find((name) => /^01-galeria-.*\.html$/.test(name));
  if (!file) throw new Error(`missing gallery html for ${id}`);
  return join(dir, file);
}

async function installGallerySystem(
  root: string,
  id: string,
  includeReferences = true
): Promise<void> {
  const source = join(REPO_ROOT, "galleries", `${id}-gallery`);
  const target = join(root, "design", "design-system", id);
  await mkdir(target, { recursive: true });
  const html = readdirSync(source).find((name) => /^01-galeria-.*\.html$/.test(name));
  if (!html) throw new Error(`missing gallery html for ${id}`);
  await copyFile(join(source, html), join(target, "index.html"));
  try {
    await copyFile(join(source, "design.json"), join(target, "design.json"));
  } catch {}
  if (!includeReferences) return;
  await mkdir(join(target, "reference"), { recursive: true });
  for (const file of ["desktop-shell.png", "mobile-shell.png"]) {
    await copyFile(join(source, "reference", file), join(target, "reference", file));
  }
}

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

interface ToolCall {
  id: number;
  name: string;
  args: unknown;
}

interface ToolCallContent {
  type: string;
  text?: string;
  data?: string;
  mimeType?: string;
}

interface ToolCallOutcome {
  response: JsonRpcResponse;
  payload: Record<string, unknown> | null;
  text: string;
  content: ToolCallContent[];
}

async function callTools(projectRoot: string, calls: ToolCall[]): Promise<ToolCallOutcome[]> {
  const responses = await runSession(
    projectRoot,
    calls.map((call) => callToolLine(call.id, call.name, call.args))
  );
  return responses.map((response) => {
    const result = response.result as
      | { content?: ToolCallContent[]; isError?: boolean }
      | undefined;
    const content = result?.content ?? [];
    const text = content[0]?.text ?? "";
    let payload: Record<string, unknown> | null = null;
    if (result && !result.isError && content[0]?.type === "text") {
      try {
        payload = JSON.parse(text) as Record<string, unknown>;
      } catch {
        payload = null;
      }
    }
    return { response, payload, text, content };
  });
}

async function callTool(
  projectRoot: string,
  name: string,
  args: unknown
): Promise<ToolCallOutcome> {
  const [outcome] = await callTools(projectRoot, [{ id: 1, name, args }]);
  return outcome;
}

async function seedProject(prefix = "fwinit-mcp-project-"): Promise<string> {
  const root = await makeDir(prefix);
  await mkdir(join(root, "design", "design-system", "mi-marca", "assets"), {
    recursive: true,
  });
  await writeFile(
    join(root, "design", "design-system", "mi-marca", "index.html"),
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
    join(root, "design", "design-system", "mi-marca", "design.json"),
    JSON.stringify({ title: "Mi Marca", brief: "Sistema propio de Mi Marca" }),
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "mi-marca", "assets", "app.js"),
    "console.log('mi-marca');\n",
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "mi-marca", "assets", "logo.png"),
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
    expect(init.instructions).toContain("studio_context already returns");
    expect(init.instructions).toContain("image blocks");

    expect(responses[1]).toMatchObject({ jsonrpc: "2.0", id: 2, result: {} });

    const list = responses[2].result as { tools: Array<{ name: string; inputSchema: unknown }> };
    const names = list.tools.map((tool) => tool.name).sort();
    expect(names).toEqual([
      "read_design",
      "read_design_file",
      "read_design_system_file",
      "read_design_system_gallery",
      "read_design_system_reference",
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
        responsive: {
          breakpointPx: number | null;
          desktop: string;
          mobile: string;
          source: string;
        } | null;
        gallery: { path: string | null; bytes: number | null };
        installedInProject: boolean;
      }>;
      projectSystems: string[];
      recommendedSystem: string | null;
    };
    expect(payload.projectRoot).toBe(root);
    expect(payload.projectSystems).toEqual(["mi-marca"]);
    expect(payload.recommendedSystem).toBe("mi-marca");
    expect(payload.projectDesignSystemDoc?.path).toBe("design/system.md");
    expect(payload.projectDesignSystemDoc?.content).toContain("tokens semánticos");
    expect(payload.designs.map((entry) => entry.slug)).toContain(created.slug);

    const custom = payload.designSystems.find((entry) => entry.id === "mi-marca");
    expect(custom).toBeTruthy();
    expect(custom?.source).toBe("project");
    expect(custom?.installedInProject).toBe(true);
    expect(custom?.title).toBe("Mi Marca");
    expect(custom?.brief).toBe("Sistema propio de Mi Marca");
    expect(custom?.palette).toContainEqual({ token: "--primary", hex: "#0F766E" });
    expect(custom?.palette).toContainEqual({ token: "--surface", hex: "#F8FAFC" });
    expect(custom?.fontFamily).toContain("Inter");

    expect(custom?.responsive).toBeNull();
    expect(custom?.gallery.path).toBe("design/design-system/mi-marca/index.html");
    expect(custom?.gallery.bytes).toBeGreaterThan(0);

    const embedded = payload.designSystems.find((entry) => entry.id === "md3");
    expect(embedded?.source).toBe("embedded");
    expect(embedded?.installedInProject).toBe(false);
    expect(embedded?.palette.length).toBeGreaterThan(0);
    expect(embedded?.responsive).toBeNull();
    expect(embedded?.gallery).toEqual({ path: null, bytes: null });

    const withSlug = await callTool(root, "studio_context", { slug: created.slug });
    const slugPayload = withSlug.payload as {
      design: { slug: string; name: string; designSystem: string | null };
      recommendedSystem: string | null;
      designSystem: {
        id: string;
        palette: Array<{ token: string; hex: string }>;
        fontFamily: string | null;
        files: string[];
      };
    };
    expect(slugPayload.recommendedSystem).toBe("mi-marca");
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

  test("studio_context reports no installed project systems and a null recommendation when none exist", async () => {
    const root = await makeDir("fwinit-mcp-no-systems-");
    const context = await callTool(root, "studio_context", {});
    const payload = context.payload as {
      projectSystems: string[];
      recommendedSystem: string | null;
      designSystems: Array<{ id: string; installedInProject: boolean }>;
    };
    expect(payload.projectSystems).toEqual([]);
    expect(payload.recommendedSystem).toBeNull();
    const embedded = payload.designSystems.find((entry) => entry.id === "md3");
    expect(embedded?.installedInProject).toBe(false);
  });

  test("studio_context reads a legacy root design-system and reports legacy paths", async () => {
    const root = await makeDir("fwinit-mcp-legacy-system-");
    await mkdir(join(root, "design-system", "md3", "reference"), { recursive: true });
    await copyFile(gallerySourcePath("md3"), join(root, "design-system", "md3", "index.html"));
    for (const file of ["desktop-shell.png", "mobile-shell.png"]) {
      await copyFile(
        join(REPO_ROOT, "galleries", "md3-gallery", "reference", file),
        join(root, "design-system", "md3", "reference", file)
      );
    }

    const context = await callTool(root, "studio_context", {});
    const payload = context.payload as {
      projectSystems: string[];
      recommendedSystem: string | null;
      designSystems: Array<{
        id: string;
        installedInProject: boolean;
        responsive: { source: string } | null;
        gallery: { path: string | null; bytes: number | null };
        reference: { desktop: string | null; mobile: string | null };
      }>;
    };
    expect(payload.projectSystems).toEqual(["md3"]);
    expect(payload.recommendedSystem).toBe("md3");
    const md3 = payload.designSystems.find((entry) => entry.id === "md3");
    expect(md3?.installedInProject).toBe(true);
    expect(md3?.gallery.path).toBe("design-system/md3/index.html");
    expect(md3?.responsive?.source).toBe("design-system/md3/index.html");
    expect(md3?.reference).toEqual({
      desktop: "design-system/md3/reference/desktop-shell.png",
      mobile: "design-system/md3/reference/mobile-shell.png",
    });

    const gallery = await callTool(root, "read_design_system_gallery", { system: "md3" });
    expect((gallery.payload as { galleryPath: string }).galleryPath).toBe(
      "design-system/md3/index.html"
    );
    const file = await callTool(root, "read_design_system_file", {
      system: "md3",
      path: "index.html",
    });
    expect((file.payload as { content: string }).content).toContain("Material Design 3");
  });

  test("MCP prefers design/design-system over the legacy root on collisions", async () => {
    const root = await makeDir("fwinit-mcp-priority-");
    await mkdir(join(root, "design", "design-system", "md3"), { recursive: true });
    await mkdir(join(root, "design-system", "md3"), { recursive: true });
    await writeFile(
      join(root, "design", "design-system", "md3", "index.html"),
      "<!doctype html><html><head><title>MD3 nueva</title></head><body>nueva</body></html>",
      "utf8"
    );
    await writeFile(
      join(root, "design-system", "md3", "index.html"),
      "<!doctype html><html><head><title>MD3 vieja</title></head><body>vieja</body></html>",
      "utf8"
    );

    const context = await callTool(root, "studio_context", {});
    const payload = context.payload as {
      projectSystems: string[];
      designSystems: Array<{
        id: string;
        installedInProject: boolean;
        gallery: { path: string | null; bytes: number | null };
      }>;
    };
    expect(payload.projectSystems).toEqual(["md3"]);
    const md3 = payload.designSystems.find((entry) => entry.id === "md3");
    expect(md3?.installedInProject).toBe(true);
    expect(md3?.gallery.path).toBe("design/design-system/md3/index.html");

    const gallery = await callTool(root, "read_design_system_gallery", { system: "md3" });
    const galleryPayload = gallery.payload as { galleryPath: string; content: string };
    expect(galleryPayload.galleryPath).toBe("design/design-system/md3/index.html");
    expect(galleryPayload.content).toContain("MD3 nueva");
    expect(galleryPayload.content).not.toContain("MD3 vieja");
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

    const session = await callTools(root, [
      { id: 1, name: "read_design_system_gallery", args: { system: "mi-marca" } },
      { id: 2, name: "write_design", args: { slug: created.slug, document } },
      { id: 3, name: "write_design", args: { slug: created.slug, document: { blocks: [] } } },
      { id: 4, name: "write_design", args: { slug: created.slug, document: { name: "Sin bloques" } } },
    ]);
    const written = session[1];
    const invalidName = session[2];
    const invalidBlocks = session[3];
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
    expect(html).not.toContain('class="pv-sidebar"');
    expect(html).not.toContain("pv-top");
    expect(html).not.toContain("data-pv-mode");
    expect(html).toContain('data-pv-screen="detalle"');
    expect(html).toContain('data-fw-screen="detalle"');
    expect(html).toContain("window.fwPreviewShowScreen = showScreen;");
    expect(html).toContain("Hola mundo");
    expect(html).toContain("Contenido de detalle");
    expect(html).toContain("Administración");
    expect(html).not.toContain("max-width:960px");
    expect(html).toContain(".pv-frame{width:100%;max-width:none;");

    const beforeJson = await readFile(join(dir, "design.json"), "utf8");
    const beforeHtml = await readFile(join(dir, "index.html"), "utf8");
    const beforeCss = await readFile(join(dir, "styles.css"), "utf8");

    expect((invalidName.response.result as { isError?: boolean }).isError).toBe(true);
    expect((invalidBlocks.response.result as { isError?: boolean }).isError).toBe(true);

    expect(await readFile(join(dir, "design.json"), "utf8")).toBe(beforeJson);
    expect(await readFile(join(dir, "index.html"), "utf8")).toBe(beforeHtml);
    expect(await readFile(join(dir, "styles.css"), "utf8")).toBe(beforeCss);
  });

  test("studio_context parses responsive rules and the gallery pointer from all eight real galleries", async () => {
    const root = await makeDir("fwinit-mcp-galleries-");
    for (const { id } of REAL_GALLERIES) {
      await mkdir(join(root, "design", "design-system", id), { recursive: true });
      await copyFile(
        gallerySourcePath(id),
        join(root, "design", "design-system", id, "index.html")
      );
    }
    const context = await callTool(root, "studio_context", {});
    const payload = context.payload as {
      designSystems: Array<{
        id: string;
        source: string;
        responsive: {
          breakpointPx: number | null;
          desktop: string;
          mobile: string;
          source: string;
        } | null;
        gallery: { path: string | null; bytes: number | null };
      }>;
    };
    for (const { id, breakpointPx } of REAL_GALLERIES) {
      const entry = payload.designSystems.find((item) => item.id === id);
      expect(entry?.source, id).toBe("project");
      expect(entry?.responsive?.breakpointPx, id).toBe(breakpointPx);
      expect(entry?.responsive?.source, id).toBe(`design/design-system/${id}/index.html`);
      expect(entry?.responsive?.desktop.toLowerCase() ?? "", id).toContain("barra lateral");
      expect(entry?.responsive?.mobile.toLowerCase() ?? "", id).toContain("hamburguesa");
      const fileBytes = (
        await readFile(join(root, "design", "design-system", id, "index.html"))
      ).byteLength;
      expect(entry?.gallery.path, id).toBe(`design/design-system/${id}/index.html`);
      expect(entry?.gallery.bytes, id).toBe(fileBytes);
    }

    const created = await createDesign(root, { name: "Landing MD3", designSystem: "md3" });
    const read = await callTool(root, "read_design", { slug: created.slug });
    const readPayload = read.payload as {
      designSystem: {
        responsive: { breakpointPx: number | null; desktop: string; mobile: string } | null;
        gallery: { path: string | null; bytes: number | null };
      };
    };
    expect(readPayload.designSystem.responsive?.breakpointPx).toBe(900);
    expect(readPayload.designSystem.responsive?.mobile.toLowerCase()).toContain("hamburguesa");
    expect(readPayload.designSystem.gallery.path).toBe("design/design-system/md3/index.html");
  });

  test("write_design rejects until the session reads the gallery and succeeds after read_design_system_gallery", async () => {
    const root = await seedProject();
    const created = await createDesign(root, { name: "Landing", designSystem: "mi-marca" });
    const document = {
      name: "Landing con galería",
      designSystem: "mi-marca",
      blocks: [{ id: "blk-1", type: "heading", text: "Hola" }],
    };
    const before = await readFile(join(root, "design", created.slug, "design.json"), "utf8");
    const blockedSession = await callTool(root, "write_design", { slug: created.slug, document });
    const blocked = blockedSession.response.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    expect(blocked.isError).toBe(true);
    expect(blocked.content[0].text).toContain("mi-marca");
    expect(blocked.content[0].text).toContain("studio_context");
    expect(blocked.content[0].text).toContain("read_design_system_gallery");
    expect(await readFile(join(root, "design", created.slug, "design.json"), "utf8")).toBe(before);

    const session = await callTools(root, [
      { id: 1, name: "read_design_system_gallery", args: { system: "mi-marca" } },
      { id: 2, name: "write_design", args: { slug: created.slug, document } },
    ]);
    const gallery = session[0].payload as {
      system: string;
      galleryPath: string;
      bytes: number;
      content: string;
    };
    expect(gallery.system).toBe("mi-marca");
    expect(gallery.galleryPath).toBe("design/design-system/mi-marca/index.html");
    const galleryBytes = (
      await readFile(join(root, "design", "design-system", "mi-marca", "index.html"))
    ).byteLength;
    expect(gallery.bytes).toBe(galleryBytes);
    expect(gallery.content).toContain("--primary: #0f766e");
    expect(gallery.content).toContain("</html>");

    const written = session[1].payload as { slug: string; files: string[] };
    expect(written.slug).toBe(created.slug);
    expect(written.files).toEqual(["design.json", "index.html", "styles.css"]);

    const freshSession = await callTool(root, "write_design", {
      slug: created.slug,
      document: { ...document, name: "Otra sesión" },
    });
    expect((freshSession.response.result as { isError?: boolean }).isError).toBe(true);
  });

  test("read_design_system_file with index.html also satisfies the gallery gate", async () => {
    const root = await seedProject();
    const created = await createDesign(root, { name: "Landing", designSystem: "mi-marca" });
    const document = { name: "Landing archivo", designSystem: "mi-marca", blocks: [] };
    const session = await callTools(root, [
      { id: 1, name: "read_design_system_file", args: { system: "mi-marca", path: "index.html" } },
      { id: 2, name: "write_design", args: { slug: created.slug, document } },
    ]);
    const written = session[1].payload as { slug: string; files: string[] };
    expect(written.slug).toBe(created.slug);
    expect(written.files).toEqual(["design.json", "index.html", "styles.css"]);

    const otherRead = await callTool(root, "read_design_system_file", {
      system: "mi-marca",
      path: "design.json",
    });
    expect(otherRead.payload).not.toBeNull();
    const bySlug = await callTool(root, "read_design_system_gallery", { slug: created.slug });
    expect((bySlug.payload as { system: string }).system).toBe("mi-marca");
  });

  test("write_design rejects a design whose system is not installed in the project without touching the file", async () => {
    const root = await makeDir("fwinit-mcp-installed-project-");
    await mkdir(join(root, "design", "design-system", "md3"), { recursive: true });
    await writeFile(
      join(root, "design", "design-system", "md3", "index.html"),
      "<!doctype html><html><head><title>MD3</title></head><body>galería md3</body></html>",
      "utf8"
    );
    const created = await createDesign(root, { name: "Landing Cajora", designSystem: "cajora" });
    const designPath = join(root, "design", created.slug, "design.json");
    const before = await readFile(designPath, "utf8");
    const rejected = await callTool(root, "write_design", {
      slug: created.slug,
      document: { name: "Landing Cajora", designSystem: "cajora", blocks: [] },
    });
    const result = rejected.response.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("cajora");
    expect(result.content[0].text).toContain("md3");
    expect(result.content[0].text).toContain("design/design-system/md3/index.html");
    expect(result.content[0].text).toContain("sistema del proyecto");
    expect(await readFile(designPath, "utf8")).toBe(before);

    const withoutSystem = await createDesign(root, { name: "Landing sin sistema", designSystem: null });
    const withoutSystemPath = join(root, "design", withoutSystem.slug, "design.json");
    const withoutSystemBefore = await readFile(withoutSystemPath, "utf8");
    const rejectedWithout = await callTool(root, "write_design", {
      slug: withoutSystem.slug,
      document: { name: "Landing sin sistema", designSystem: null, blocks: [] },
    });
    const withoutResult = rejectedWithout.response.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    expect(withoutResult.isError).toBe(true);
    expect(withoutResult.content[0].text).toContain("md3");
    expect(withoutResult.content[0].text).toContain("sistema del proyecto");
    expect(withoutResult.content[0].text).toContain("Nuevo diseño");
    expect(await readFile(withoutSystemPath, "utf8")).toBe(withoutSystemBefore);
  });

  test("write_design with an installed md3 design still requires the full gallery read first", async () => {
    const root = await makeDir("fwinit-mcp-md3-project-");
    await mkdir(join(root, "design", "design-system", "md3"), { recursive: true });
    await writeFile(
      join(root, "design", "design-system", "md3", "index.html"),
      "<!doctype html><html><head><title>MD3</title></head><body>galería md3 completa</body></html>",
      "utf8"
    );
    const created = await createDesign(root, { name: "Landing MD3", designSystem: "md3" });
    const designPath = join(root, "design", created.slug, "design.json");
    const before = await readFile(designPath, "utf8");
    const document = {
      name: "Landing MD3",
      designSystem: "md3",
      blocks: [{ id: "blk-1", type: "heading", text: "Hola" }],
    };
    const blocked = await callTool(root, "write_design", { slug: created.slug, document });
    const blockedResult = blocked.response.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    expect(blockedResult.isError).toBe(true);
    expect(blockedResult.content[0].text).toContain("md3");
    expect(blockedResult.content[0].text).toContain("read_design_system_gallery");
    expect(await readFile(designPath, "utf8")).toBe(before);

    const session = await callTools(root, [
      { id: 1, name: "read_design_system_gallery", args: { system: "md3" } },
      { id: 2, name: "write_design", args: { slug: created.slug, document } },
    ]);
    expect((session[0].payload as { content: string }).content).toContain("galería md3 completa");
    expect((session[1].payload as { files: string[] }).files).toEqual([
      "design.json",
      "index.html",
      "styles.css",
    ]);
  });

  test("a system without a gallery file in the project is not blocked and reports no responsive rules", async () => {
    const root = await makeDir("fwinit-mcp-no-gallery-");
    await mkdir(join(root, "design", "design-system", "sin-galeria"), { recursive: true });
    await writeFile(
      join(root, "design", "design-system", "sin-galeria", "design.json"),
      JSON.stringify({ title: "Sin Galería" }),
      "utf8"
    );
    await writeFile(
      join(root, "design", "design-system", "sin-galeria", "styles.css"),
      ":root { --primary: #112233; }\n",
      "utf8"
    );
    const created = await createDesign(root, { name: "Landing sin galería", designSystem: "sin-galeria" });
    const context = await callTool(root, "studio_context", {});
    const payload = context.payload as {
      designSystems: Array<{
        id: string;
        responsive: unknown;
        gallery: { path: string | null; bytes: number | null };
      }>;
    };
    const entry = payload.designSystems.find((item) => item.id === "sin-galeria");
    expect(entry?.responsive).toBeNull();
    expect(entry?.gallery).toEqual({ path: null, bytes: null });

    const written = await callTool(root, "write_design", {
      slug: created.slug,
      document: { name: "Landing sin galería", designSystem: "sin-galeria", blocks: [] },
    });
    expect((written.payload as { files: string[] }).files).toEqual([
      "design.json",
      "index.html",
      "styles.css",
    ]);

    const missingGallery = await callTool(root, "read_design_system_gallery", { system: "sin-galeria" });
    expect((missingGallery.response.result as { isError?: boolean }).isError).toBe(true);
  });

  test("studio_context and read_design expose reference shell image paths for project and repo galleries", async () => {
    const root = await makeDir("fwinit-mcp-references-");
    await installGallerySystem(root, "md3");
    const created = await createDesign(root, { name: "Landing MD3", designSystem: "md3" });

    const context = await callTool(root, "studio_context", {});
    const payload = context.payload as {
      designSystems: Array<{
        id: string;
        reference: { desktop: string | null; mobile: string | null };
      }>;
    };
    const md3 = payload.designSystems.find((entry) => entry.id === "md3");
    expect(md3?.reference).toEqual({
      desktop: "design/design-system/md3/reference/desktop-shell.png",
      mobile: "design/design-system/md3/reference/mobile-shell.png",
    });
    const hig = payload.designSystems.find((entry) => entry.id === "hig");
    expect(hig?.reference).toEqual({
      desktop: "galleries/hig-gallery/reference/desktop-shell.png",
      mobile: "galleries/hig-gallery/reference/mobile-shell.png",
    });

    const read = await callTool(root, "read_design", { slug: created.slug });
    const readPayload = read.payload as {
      designSystem: { reference: { desktop: string | null; mobile: string | null } };
    };
    expect(readPayload.designSystem.reference).toEqual({
      desktop: "design/design-system/md3/reference/desktop-shell.png",
      mobile: "design/design-system/md3/reference/mobile-shell.png",
    });
  });

  test("read_design_system_reference returns captions and PNG image blocks for desktop and mobile", async () => {
    const root = await makeDir("fwinit-mcp-reference-images-");
    await installGallerySystem(root, "md3");

    const result = await callTool(root, "read_design_system_reference", { system: "md3" });
    expect(result.response.error).toBeUndefined();
    const resultPayload = result.response.result as {
      isError?: boolean;
      content: ToolCallContent[];
    };
    expect(resultPayload.isError).toBeUndefined();
    const images = result.content.filter((block) => block.type === "image");
    expect(images).toHaveLength(2);
    for (const image of images) {
      expect(image.mimeType).toBe("image/png");
      const bytes = Buffer.from(image.data ?? "", "base64");
      expect(Array.from(bytes.subarray(0, 8))).toEqual([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      ]);
    }
    const text = result.content
      .filter((block) => block.type === "text")
      .map((block) => block.text ?? "")
      .join(" ");
    expect(text).toContain("Sidebar de escritorio");
    expect(text).toContain("Navegación móvil");
    const desktop = await readFile(
      join(root, "design", "design-system", "md3", "reference", "desktop-shell.png")
    );
    const mobile = await readFile(
      join(root, "design", "design-system", "md3", "reference", "mobile-shell.png")
    );
    expect(images[0].data).toBe(desktop.toString("base64"));
    expect(images[1].data).toBe(mobile.toString("base64"));
  });

  test("read_design_system_reference reports a clear error when a requested image is missing", async () => {
    const root = await makeDir("fwinit-mcp-reference-missing-");
    await installGallerySystem(root, "md3");
    await rm(join(root, "design", "design-system", "md3", "reference", "mobile-shell.png"));

    const onlyDesktop = await callTool(root, "read_design_system_reference", {
      system: "md3",
      which: "desktop",
    });
    expect(onlyDesktop.content.filter((block) => block.type === "image")).toHaveLength(1);

    const missing = await callTool(root, "read_design_system_reference", {
      system: "md3",
      which: "mobile",
    });
    const missingResult = missing.response.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    expect(missingResult.isError).toBe(true);
    expect(missingResult.content[0].text).toContain("mobile-shell.png");

    const noSystem = await callTool(root, "read_design_system_reference", { system: "mi-marca" });
    const noSystemResult = noSystem.response.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    expect(noSystemResult.isError).toBe(true);
    expect(noSystemResult.content[0].text).toContain("mi-marca");
  });

  test("studio_context includes shell reference image blocks and satisfies the reference gate", async () => {
    const root = await makeDir("fwinit-mcp-context-references-");
    await installGallerySystem(root, "md3");
    const created = await createDesign(root, { name: "Landing MD3", designSystem: "md3" });
    const document = {
      name: "Landing MD3",
      designSystem: "md3",
      blocks: [{ id: "blk-1", type: "heading", text: "Hola" }],
    };
    const session = await callTools(root, [
      { id: 1, name: "studio_context", args: {} },
      { id: 2, name: "read_design_system_gallery", args: { system: "md3" } },
      { id: 3, name: "write_design", args: { slug: created.slug, document } },
    ]);
    const context = session[0];
    expect(context.response.error).toBeUndefined();
    expect(context.content[0]?.type).toBe("text");
    const payload = JSON.parse(context.content[0]?.text ?? "") as {
      recommendedSystem: string | null;
    };
    expect(payload.recommendedSystem).toBe("md3");
    const images = context.content.filter((block) => block.type === "image");
    expect(images).toHaveLength(2);
    for (const image of images) {
      expect(image.mimeType).toBe("image/png");
      const bytes = Buffer.from(image.data ?? "", "base64");
      expect(Array.from(bytes.subarray(0, 8))).toEqual([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      ]);
    }
    const desktop = await readFile(
      join(root, "design", "design-system", "md3", "reference", "desktop-shell.png")
    );
    const mobile = await readFile(
      join(root, "design", "design-system", "md3", "reference", "mobile-shell.png")
    );
    expect(images[0]?.data).toBe(desktop.toString("base64"));
    expect(images[1]?.data).toBe(mobile.toString("base64"));
    const captions = context.content
      .filter((block) => block.type === "text")
      .slice(1)
      .map((block) => block.text ?? "")
      .join(" ");
    expect(captions).toContain("Sidebar de escritorio");
    expect(captions).toContain("Navegación móvil");
    expect(session[2].response.error).toBeUndefined();
    const written = session[2].payload as { slug: string; files: string[] };
    expect(written.slug).toBe(created.slug);
    expect(written.files).toEqual(["design.json", "index.html", "styles.css"]);
  });

  test("studio_context returns only the JSON text block when the project has no reference images", async () => {
    const root = await seedProject();
    const context = await callTool(root, "studio_context", {});
    expect(context.response.error).toBeUndefined();
    expect(context.content).toHaveLength(1);
    expect(context.content[0]?.type).toBe("text");
    expect((context.payload as { recommendedSystem: string | null }).recommendedSystem).toBe(
      "mi-marca"
    );
    expect(context.content.some((block) => block.type === "image")).toBe(false);
  });

  test("studio_context with slug includes the active design system references when several systems are installed", async () => {
    const root = await makeDir("fwinit-mcp-context-slug-references-");
    await installGallerySystem(root, "md3");
    await installGallerySystem(root, "hig");
    const created = await createDesign(root, { name: "Landing HIG", designSystem: "hig" });
    const noSlug = await callTool(root, "studio_context", {});
    expect(noSlug.content).toHaveLength(1);
    expect((noSlug.payload as { recommendedSystem: string | null }).recommendedSystem).toBeNull();
    const withSlug = await callTool(root, "studio_context", { slug: created.slug });
    const payload = JSON.parse(withSlug.content[0]?.text ?? "") as {
      recommendedSystem: string | null;
    };
    expect(payload.recommendedSystem).toBe("hig");
    const images = withSlug.content.filter((block) => block.type === "image");
    expect(images).toHaveLength(2);
    const desktop = await readFile(
      join(root, "design", "design-system", "hig", "reference", "desktop-shell.png")
    );
    const mobile = await readFile(
      join(root, "design", "design-system", "hig", "reference", "mobile-shell.png")
    );
    expect(images[0]?.data).toBe(desktop.toString("base64"));
    expect(images[1]?.data).toBe(mobile.toString("base64"));
  });

  test("write_design rejects until the session views all reference images and succeeds after", async () => {
    const root = await makeDir("fwinit-mcp-reference-gate-");
    await installGallerySystem(root, "md3");
    const created = await createDesign(root, { name: "Landing MD3", designSystem: "md3" });
    const document = {
      name: "Landing MD3",
      designSystem: "md3",
      blocks: [{ id: "blk-1", type: "heading", text: "Hola" }],
    };
    const designPath = join(root, "design", created.slug, "design.json");
    const before = await readFile(designPath, "utf8");

    const galleryOnly = await callTools(root, [
      { id: 1, name: "read_design_system_gallery", args: { system: "md3" } },
      { id: 2, name: "write_design", args: { slug: created.slug, document } },
    ]);
    const blocked = galleryOnly[1].response.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    expect(blocked.isError).toBe(true);
    expect(blocked.content[0].text).toContain("md3");
    expect(blocked.content[0].text).toContain("read_design_system_reference");
    expect(await readFile(designPath, "utf8")).toBe(before);

    const desktopOnly = await callTools(root, [
      { id: 1, name: "read_design_system_gallery", args: { system: "md3" } },
      { id: 2, name: "read_design_system_reference", args: { system: "md3", which: "desktop" } },
      { id: 3, name: "write_design", args: { slug: created.slug, document } },
    ]);
    expect(desktopOnly[1].content.filter((block) => block.type === "image")).toHaveLength(1);
    const stillBlocked = desktopOnly[2].response.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    expect(stillBlocked.isError).toBe(true);
    expect(stillBlocked.content[0].text).toContain("read_design_system_reference");
    expect(await readFile(designPath, "utf8")).toBe(before);

    const complete = await callTools(root, [
      { id: 1, name: "read_design_system_gallery", args: { system: "md3" } },
      { id: 2, name: "read_design_system_reference", args: { system: "md3" } },
      { id: 3, name: "write_design", args: { slug: created.slug, document } },
    ]);
    expect(complete[1].content.filter((block) => block.type === "image")).toHaveLength(2);
    const written = complete[2].payload as { slug: string; files: string[] };
    expect(written.slug).toBe(created.slug);
    expect(written.files).toEqual(["design.json", "index.html", "styles.css"]);
  });

  test("write_design is not blocked when the project system has no reference images", async () => {
    const root = await makeDir("fwinit-mcp-no-references-");
    await installGallerySystem(root, "md3", false);
    const created = await createDesign(root, {
      name: "Landing MD3 sin referencias",
      designSystem: "md3",
    });
    const document = {
      name: "Landing MD3 sin referencias",
      designSystem: "md3",
      blocks: [],
    };
    const session = await callTools(root, [
      { id: 1, name: "read_design_system_gallery", args: { system: "md3" } },
      { id: 2, name: "write_design", args: { slug: created.slug, document } },
    ]);
    const written = session[1].payload as { slug: string; files: string[] };
    expect(written.slug).toBe(created.slug);
    expect(written.files).toEqual(["design.json", "index.html", "styles.css"]);
  });

  test("write_design saves an HTML-authored design verbatim with a minimal design.json", async () => {
    const root = await seedProject();
    const created = await createDesign(root, { name: "Panel HTML", designSystem: "mi-marca" });
    const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Panel HTML</title>
<style>
:root { --primary: #0F766E; --surface: #F8FAFC; }
@media (max-width: 860px) { .sidebar { transform: translateX(-100%); } }
</style>
</head>
<body>
<aside class="sidebar">Sidebar</aside>
<dialog id="menu">Menú</dialog>
<button type="button" onclick="document.getElementById('menu').showModal()">Menú</button>
<script>window.__htmlDesign = true;</script>
</body>
</html>
`;
    const document = {
      title: "Panel HTML",
      designSystem: "mi-marca",
      html,
      blocks: [{ id: "ignored", type: "heading", text: "No debería renderizarse" }],
    };
    const session = await callTools(root, [
      { id: 1, name: "read_design_system_gallery", args: { system: "mi-marca" } },
      { id: 2, name: "write_design", args: { slug: created.slug, document } },
      { id: 3, name: "read_design", args: { slug: created.slug } },
      { id: 4, name: "read_design_file", args: { slug: created.slug, path: "index.html" } },
      {
        id: 5,
        name: "write_design",
        args: { slug: created.slug, document: { title: "Panel HTML", designSystem: "mi-marca", html: "" } },
      },
      {
        id: 6,
        name: "write_design",
        args: { slug: created.slug, document: { title: "Panel HTML", designSystem: "mi-marca", html: "   " } },
      },
    ]);
    const written = session[1];
    expect(written.response.error).toBeUndefined();
    const payload = written.payload as { slug: string; files: string[]; updatedAt: string };
    expect(payload.slug).toBe(created.slug);
    expect(payload.files).toEqual(["design.json", "index.html"]);
    expect(payload.updatedAt).toBeString();

    const dir = join(root, "design", created.slug);
    expect(await readFile(join(dir, "index.html"), "utf8")).toBe(html);
    const saved = JSON.parse(await readFile(join(dir, "design.json"), "utf8")) as Record<string, unknown>;
    expect(saved.html).toBe(true);
    expect(saved.title).toBe("Panel HTML");
    expect(saved.blocks).toBeUndefined();
    expect(saved.name).toBeUndefined();

    const read = session[2].payload as { document: { html?: boolean; blocks?: unknown[] } };
    expect(read.document.html).toBe(true);
    expect(read.document.blocks).toEqual([]);
    const file = session[3].payload as { content: string };
    expect(file.content).toBe(html);

    for (const invalid of [session[4], session[5]]) {
      expect((invalid.response.result as { isError?: boolean }).isError).toBe(true);
    }
    expect(await readFile(join(dir, "index.html"), "utf8")).toBe(html);
    const afterInvalid = JSON.parse(await readFile(join(dir, "design.json"), "utf8")) as Record<string, unknown>;
    expect(afterInvalid.html).toBe(true);
  });

  test("write_design applies the installed-system, gallery and reference gates to HTML designs", async () => {
    const root = await makeDir("fwinit-mcp-html-gates-");
    await installGallerySystem(root, "md3", true);
    const created = await createDesign(root, { name: "Panel MD3", designSystem: "md3" });
    const html = "<!doctype html><html lang=\"es\"><body><h1>Panel MD3</h1></body></html>";
    const document = { title: "Panel MD3", designSystem: "md3", html };
    const gated = await callTool(root, "write_design", { slug: created.slug, document });
    expect((gated.response.result as { isError?: boolean }).isError).toBe(true);
    const dir = join(root, "design", created.slug);
    const beforeHtml = await readFile(join(dir, "index.html"), "utf8");
    const beforeJson = await readFile(join(dir, "design.json"), "utf8");
    expect(beforeHtml).not.toBe(html);

    const galleryOnly = await callTools(root, [
      { id: 1, name: "read_design_system_gallery", args: { system: "md3" } },
      { id: 2, name: "write_design", args: { slug: created.slug, document } },
    ]);
    expect((galleryOnly[1].response.result as { isError?: boolean }).isError).toBe(true);
    expect(await readFile(join(dir, "index.html"), "utf8")).toBe(beforeHtml);
    expect(await readFile(join(dir, "design.json"), "utf8")).toBe(beforeJson);

    const full = await callTools(root, [
      { id: 1, name: "studio_context", args: { slug: created.slug } },
      { id: 2, name: "read_design_system_gallery", args: { system: "md3" } },
      { id: 3, name: "write_design", args: { slug: created.slug, document } },
    ]);
    expect((full[2].response.result as { isError?: boolean }).isError).toBeUndefined();
    expect(await readFile(join(dir, "index.html"), "utf8")).toBe(html);

    const wrongSystem = await callTool(root, "write_design", {
      slug: created.slug,
      document: { title: "Panel HIG", designSystem: "hig", html },
    });
    expect((wrongSystem.response.result as { isError?: boolean }).isError).toBe(true);
    expect(await readFile(join(dir, "index.html"), "utf8")).toBe(html);
  });

  test("MCP instructions and the connect AGENTS block state the mandatory gallery read rule", async () => {
    const root = await seedProject();
    const responses = await runSession(root, [request(1, "initialize", {})]);
    const instructions = (responses[0].result as { instructions: string }).instructions;
    for (const needle of [
      "studio_context",
      "read_design_system_gallery",
      "read_design_system_reference",
      "390",
      "820",
      "1440",
      "mobile-first",
      "projectSystems",
      "recommendedSystem",
      "document.html",
    ]) {
      expect(instructions).toContain(needle);
    }
    const agents = renderStudioInstructions();
    for (const needle of [
      "studio_context",
      "read_design_system_gallery",
      "read_design_system_reference",
      "read_design_system_file",
      "ya devuelve",
      "cuenta como vistas",
      "obligatorio",
      "mobile-first",
      "390",
      "820",
      "1440",
      "projectSystems",
      "recommendedSystem",
      "installedInProject",
      "criterio estético",
      "Nuevo diseño",
      "document.html",
    ]) {
      expect(agents).toContain(needle);
    }
  });
});
