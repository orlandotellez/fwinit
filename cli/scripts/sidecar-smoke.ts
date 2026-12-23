/**
 * Compiles the studio sidecar and smoke-tests its desktop READY handshake,
 * token auth, projects API, template UI and clean shutdown.
 */
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const cliDir = resolve(import.meta.dir, "..");
const repoRoot = resolve(cliDir, "..");
const binaryPath = join(
  cliDir,
  "dist-sidecar",
  process.platform === "win32" ? "fwinit-studio.exe" : "fwinit-studio"
);

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`smoke failed: ${message}`);
}

function buildSidecar(): void {
  const build = Bun.spawnSync(
    [process.execPath, "run", "build:sidecar"],
    {
      cwd: cliDir,
      stdout: "inherit",
      stderr: "inherit",
    }
  );
  assert(build.exitCode === 0, `build:sidecar exited with ${build.exitCode}`);
  assert(existsSync(binaryPath), `missing sidecar binary at ${binaryPath}`);
}

async function waitForReady(
  stream: ReadableStream<Uint8Array>,
  timeoutMs: number
): Promise<{ line: string; continueReading: () => void }> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const deadline = Date.now() + timeoutMs;
  let continueReading: (() => void) | null = null;

  while (true) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      await reader.cancel().catch(() => undefined);
      throw new Error("timed out waiting for FWINIT_STUDIO_READY");
    }
    const chunk = await Promise.race([
      reader.read(),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("timed out waiting for sidecar stdout")), remaining);
      }),
    ]);
    if (chunk.done) {
      throw new Error(`sidecar closed stdout before READY: ${buffer}`);
    }
    buffer += decoder.decode(chunk.value, { stream: true });
    const newline = buffer.indexOf("\n");
    if (newline === -1) continue;
    const line = buffer.slice(0, newline).replace(/\r$/, "");
    assert(line.startsWith("FWINIT_STUDIO_READY "), `unexpected first line: ${line}`);
    continueReading = () => {
      void (async () => {
        try {
          for (;;) {
            const next = await reader.read();
            if (next.done) break;
          }
        } catch {}
      })();
    };
    return { line, continueReading };
  }
}

async function run(): Promise<void> {
  buildSidecar();
  const scratch = await mkdtemp(join(tmpdir(), "fwinit-sidecar-smoke-"));
  const configPath = join(scratch, "projects.json");
  const projectDir = join(scratch, "existing-project");
  await mkdir(join(projectDir, "specs"), { recursive: true });
  await writeFile(join(projectDir, "specs", "seed.md"), "# seed\n", "utf8");

  const child = Bun.spawn(
    [
      binaryPath,
      "--desktop",
      "--port",
      "0",
      "--projects-config",
      configPath,
    ],
    {
      cwd: repoRoot,
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
    }
  );

  let stderrText = "";
  const stderrReader = child.stderr.getReader();
  const decoder = new TextDecoder();
  const stderrDrain = (async () => {
    try {
      for (;;) {
        const chunk = await stderrReader.read();
        if (chunk.done) break;
        stderrText += decoder.decode(chunk.value, { stream: true });
      }
    } catch {}
  })();

  try {
    const { line, continueReading } = await waitForReady(child.stdout, 30000);
    const ready = JSON.parse(line.slice("FWINIT_STUDIO_READY ".length)) as {
      url: string;
      token: string;
      port: number;
      projectsConfig: string;
    };
    continueReading();
    assert(typeof ready.url === "string" && ready.url.startsWith("http://127.0.0.1:"), "invalid url");
    assert(typeof ready.token === "string" && ready.token.length >= 16, "invalid token");
    assert(Number.isInteger(ready.port) && ready.port > 0, "invalid port");
    assert(ready.projectsConfig === resolve(configPath), "invalid projectsConfig");

    const base = ready.url;
    const auth = { authorization: `Bearer ${ready.token}` };

    const unauthorizedHealth = await fetch(`${base}/api/health`);
    assert(unauthorizedHealth.status === 401, `health without token was ${unauthorizedHealth.status}`);
    const unauthorizedBody = (await unauthorizedHealth.json()) as { error?: string };
    assert(typeof unauthorizedBody.error === "string", "401 without error message");

    const health = await fetch(`${base}/api/health`, { headers: auth });
    assert(health.status === 200, `health with token was ${health.status}`);
    const healthBody = (await health.json()) as {
      ok: boolean;
      resources: { root: string | null; templates: string | null };
      projects: string;
    };
    assert(healthBody.ok === true, "health.ok is not true");
    assert(typeof healthBody.resources.root === "string", "resources.root missing");
    assert(typeof healthBody.resources.templates === "string", "resources.templates missing");
    assert(healthBody.projects === resolve(configPath), "health.projects mismatch");

    const templatesResponse = await fetch(`${base}/api/templates`, { headers: auth });
    assert(templatesResponse.status === 200, `templates was ${templatesResponse.status}`);
    const templatesBody = (await templatesResponse.json()) as {
      templates: Array<{ slug: string }>;
    };
    assert(templatesBody.templates.length > 0, "templates list is empty");

    const emptyProjects = await fetch(`${base}/api/projects`, { headers: auth });
    assert(emptyProjects.status === 200, `projects list was ${emptyProjects.status}`);
    assert(
      JSON.stringify(await emptyProjects.json()) === JSON.stringify({ projects: [], current: null }),
      "initial projects payload mismatch"
    );

    const registerResponse = await fetch(`${base}/api/projects`, {
      method: "POST",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ path: projectDir }),
    });
    assert(registerResponse.status === 201, `register was ${registerResponse.status}`);
    const registered = (await registerResponse.json()) as {
      project: { id: string; path: string };
    };
    assert(registered.project.id.length > 0, "registered project has no id");

    const listed = (await (await fetch(`${base}/api/projects`, { headers: auth })).json()) as {
      projects: Array<{ id: string }>;
      current: null;
    };
    assert(listed.projects.length === 1, `expected 1 project, got ${listed.projects.length}`);
    assert(listed.current === null, "current must be null");

    const deleteResponse = await fetch(`${base}/api/projects/${registered.project.id}`, {
      method: "DELETE",
      headers: auth,
    });
    assert(deleteResponse.status === 200, `delete was ${deleteResponse.status}`);
    assert(JSON.stringify(await deleteResponse.json()) === JSON.stringify({ ok: true }), "delete payload mismatch");

    const afterDelete = (await (await fetch(`${base}/api/projects`, { headers: auth })).json()) as {
      projects: Array<{ id: string }>;
    };
    assert(afterDelete.projects.length === 0, "project was not removed");

    const rootWithToken = await fetch(`${base}/?token=${encodeURIComponent(ready.token)}`);
    const rootHtml = await rootWithToken.text();
    const setCookie = rootWithToken.headers.get("set-cookie") ?? "";
    assert(rootWithToken.status === 200, `root with token was ${rootWithToken.status}`);
    assert(
      (rootWithToken.headers.get("content-type") ?? "").includes("text/html"),
      "root is not HTML"
    );
    assert(rootHtml.includes("fwinit"), "root HTML does not contain fwinit");
    assert(setCookie.includes(`fwinit_studio=${ready.token}`), "cookie missing token");
    assert(setCookie.includes("HttpOnly") && setCookie.includes("SameSite=Strict"), "cookie flags missing");

    child.kill("SIGTERM");
    const exited = await Promise.race([
      child.exited,
      new Promise<"timeout">((done) => setTimeout(() => done("timeout"), 10000)),
    ]);
    assert(exited !== "timeout", "sidecar did not exit on SIGTERM");
    console.log(
      `sidecar smoke ok: url=${base} port=${ready.port} exit=${String(exited)}`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`${message}${stderrText ? `\nstderr:\n${stderrText}` : ""}`);
  } finally {
    try {
      child.kill("SIGTERM");
    } catch {}
    await Promise.race([
      child.exited.catch(() => undefined),
      new Promise((done) => setTimeout(done, 3000)),
    ]);
    await stderrDrain.catch(() => undefined);
    await rm(scratch, { recursive: true, force: true });
  }
}

await run();
