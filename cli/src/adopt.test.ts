/** Integration of an existing project directory into the fwinit registry and Studio agents. */
import { afterEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import {
  adoptExistingProject,
  expandHomePath,
  renderAdoptSummary,
} from "./adopt.js";
import { listProjects } from "./studio/projects.js";

const tempDirs: string[] = [];

async function tempDir(prefix = "fwinit-adopt-"): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir !== undefined) await rm(dir, { recursive: true, force: true });
  }
});

describe("adoptExistingProject", () => {
  test("registers an existing project with specs/ and connects its agents", async () => {
    const workspace = await tempDir();
    const projectRoot = join(workspace, "mi-api");
    const home = await tempDir();
    const configPath = join(workspace, "projects.json");
    await mkdir(join(projectRoot, "specs"), { recursive: true });

    const outcome = await adoptExistingProject(projectRoot, {
      configPath,
      home,
    });

    expect(outcome.record.path).toBe(projectRoot);
    expect(outcome.record.fwinit).toBe(true);
    expect(outcome.connect.status).toBe("connected");
    const projects = await listProjects(configPath);
    expect(projects.map((entry) => entry.path)).toEqual([projectRoot]);
    const agents = await readFile(join(projectRoot, "AGENTS.md"), "utf8");
    expect(agents).toContain("<!-- fwinit-studio:start -->");
    expect(existsSync(join(projectRoot, ".pi", "mcp.json"))).toBe(true);
    expect(existsSync(join(projectRoot, "opencode.json"))).toBe(true);
    expect(
      existsSync(join(home, ".gentle-shell", "agent", "mcp.json"))
    ).toBe(true);
  });

  test("re-adopting the same directory keeps one registry record", async () => {
    const workspace = await tempDir();
    const projectRoot = join(workspace, "mi-api");
    const home = await tempDir();
    const configPath = join(workspace, "projects.json");
    await mkdir(join(projectRoot, "specs"), { recursive: true });

    const first = await adoptExistingProject(projectRoot, {
      configPath,
      home,
    });
    const second = await adoptExistingProject(projectRoot, {
      configPath,
      home,
    });

    expect(second.record.id).toBe(first.record.id);
    expect(second.record.addedAt).toBe(first.record.addedAt);
    const projects = await listProjects(configPath);
    expect(projects.length).toBe(1);
  });

  test("rejects a missing directory without touching the registry", async () => {
    const workspace = await tempDir();
    const home = await tempDir();
    const configPath = join(workspace, "projects.json");

    await expect(
      adoptExistingProject(join(workspace, "no-existe"), {
        configPath,
        home,
      })
    ).rejects.toThrow(/no existe/i);
    expect(existsSync(configPath)).toBe(false);
    expect(await listProjects(configPath)).toEqual([]);
  });

  test("keeps the registration when connecting agents fails", async () => {
    const workspace = await tempDir();
    const projectRoot = join(workspace, "mi-api");
    const home = await tempDir();
    const configPath = join(workspace, "projects.json");
    await mkdir(join(projectRoot, "specs"), { recursive: true });
    await writeFile(join(projectRoot, "opencode.json"), "{ no es json", "utf8");

    const outcome = await adoptExistingProject(projectRoot, {
      configPath,
      home,
    });

    expect(outcome.connect.status).toBe("failed");
    if (outcome.connect.status === "failed") {
      expect(outcome.connect.error).toContain("opencode.json");
    }
    const projects = await listProjects(configPath);
    expect(projects.map((entry) => entry.path)).toEqual([projectRoot]);
    const summary = renderAdoptSummary(outcome).join("\n");
    expect(summary).toContain("mi-api");
    expect(summary).toContain("opencode.json");
  });
});

describe("renderAdoptSummary", () => {
  test("lists the registration and the written agent files", async () => {
    const workspace = await tempDir();
    const projectRoot = join(workspace, "mi-api");
    const home = await tempDir();
    const configPath = join(workspace, "projects.json");
    await mkdir(join(projectRoot, "specs"), { recursive: true });

    const outcome = await adoptExistingProject(projectRoot, {
      configPath,
      home,
    });
    const summary = renderAdoptSummary(outcome).join("\n");

    expect(summary).toContain(projectRoot);
    expect(summary).toContain("design/design-system/");
    expect(summary).toContain("AGENTS.md");
    expect(summary).toContain(join(projectRoot, ".pi", "mcp.json"));
    expect(summary).toContain("opencode.json");
  });

  test("warns when the directory has no fwinit markers", async () => {
    const workspace = await tempDir();
    const projectRoot = join(workspace, "carpeta-vacia");
    const home = await tempDir();
    const configPath = join(workspace, "projects.json");
    await mkdir(projectRoot, { recursive: true });

    const outcome = await adoptExistingProject(projectRoot, {
      configPath,
      home,
    });
    const summary = renderAdoptSummary(outcome).join("\n");

    expect(outcome.record.fwinit).toBe(false);
    expect(summary).toContain("sin marcadores");
  });
});

describe("expandHomePath", () => {
  test("expands ~ and resolves relative paths against cwd", () => {
    expect(expandHomePath("~/proyecto")).toBe(join(homedir(), "proyecto"));
    expect(expandHomePath("~")).toBe(homedir());
    expect(expandHomePath(".")).toBe(process.cwd());
  });
});
