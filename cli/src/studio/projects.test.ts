/**
 * Tests for the packaged-resources resolver and the studio projects registry.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import {
  resolveGalleriesRoot,
  resolveResourcesRoot,
  resolveSkillsRoot,
  resolveTemplatesRoot,
} from "./resources.js";
import {
  detectFwinitProject,
  listProjects,
  registerProject,
  removeProject,
  resolveProjectsConfigPath,
  updateLastOpened,
} from "./projects.js";

const cleaned: string[] = [];
const REPO_ROOT = resolve(import.meta.dir, "../../..");

async function makeDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  cleaned.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(cleaned.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("studio resources", () => {
  test("resolves explicit, env and repo roots with templates/galleries/skills helpers", async () => {
    const root = await makeDir("fwinit-resources-");
    for (const name of ["templates", "galleries", "skills"]) {
      await mkdir(join(root, name), { recursive: true });
    }
    const previous = process.env.FWINIT_RESOURCES_DIR;
    try {
      delete process.env.FWINIT_RESOURCES_DIR;
      expect(resolveResourcesRoot(root)).toBe(resolve(root));
      expect(resolveTemplatesRoot(root)).toBe(join(resolve(root), "templates"));
      expect(resolveGalleriesRoot(root)).toBe(join(resolve(root), "galleries"));
      expect(resolveSkillsRoot(root)).toBe(join(resolve(root), "skills"));

      const envRoot = await makeDir("fwinit-resources-env-");
      for (const name of ["templates", "galleries", "skills"]) {
        await mkdir(join(envRoot, name), { recursive: true });
      }
      process.env.FWINIT_RESOURCES_DIR = envRoot;
      expect(resolveResourcesRoot()).toBe(resolve(envRoot));
      expect(resolveResourcesRoot(root)).toBe(resolve(root));

      delete process.env.FWINIT_RESOURCES_DIR;
      const repo = resolveResourcesRoot();
      expect(repo).not.toBeNull();
      expect(existsSync(join(repo as string, "templates"))).toBe(true);
      expect(existsSync(join(repo as string, "galleries"))).toBe(true);
      expect(existsSync(join(repo as string, "skills"))).toBe(true);
      expect(repo).toBe(REPO_ROOT);
    } finally {
      if (previous === undefined) delete process.env.FWINIT_RESOURCES_DIR;
      else process.env.FWINIT_RESOURCES_DIR = previous;
    }
  });
});

describe("studio projects registry", () => {
  test("registers projects idempotently and derives slug-hash ids", async () => {
    const configDir = await makeDir("fwinit-projects-config-");
    const configPath = join(configDir, "projects.json");
    const projectDir = await makeDir("fwinit-projects-demo-");
    await mkdir(join(projectDir, "specs"), { recursive: true });

    expect(await listProjects(configPath)).toEqual([]);

    const record = await registerProject(projectDir, configPath);
    expect(record.id).toMatch(/^[a-z0-9-]+-[0-9a-f]{8}$/);
    expect(record.id.endsWith(`-${record.id.split("-").at(-1)}`)).toBe(true);
    expect(record.name).toBe(basename(projectDir));
    expect(record.path).toBe(await realpath(projectDir));
    expect(record.fwinit).toBe(true);
    expect(Number.isNaN(Date.parse(record.addedAt))).toBe(false);
    expect(Number.isNaN(Date.parse(record.lastOpenedAt))).toBe(false);

    const again = await registerProject(projectDir, configPath);
    expect(again.id).toBe(record.id);
    expect(again.addedAt).toBe(record.addedAt);
    expect(await listProjects(configPath)).toHaveLength(1);
  });

  test("rejects relative, missing and non-directory paths", async () => {
    const configDir = await makeDir("fwinit-projects-invalid-");
    const configPath = join(configDir, "projects.json");
    await expect(registerProject("relative/project", configPath)).rejects.toThrow();
    await expect(registerProject(join(configDir, "nope"), configPath)).rejects.toThrow();
    const file = join(configDir, "file.txt");
    await writeFile(file, "hola", "utf8");
    await expect(registerProject(file, configPath)).rejects.toThrow();
    expect(await listProjects(configPath)).toEqual([]);
  });

  test("detects fwinit project markers", async () => {
    const empty = await makeDir("fwinit-projects-empty-");
    expect(detectFwinitProject(empty)).toBe(false);
    const withSpecs = await makeDir("fwinit-projects-specs-");
    await mkdir(join(withSpecs, "specs"), { recursive: true });
    expect(detectFwinitProject(withSpecs)).toBe(true);
    const withTemplate = await makeDir("fwinit-projects-template-");
    await writeFile(join(withTemplate, "template.json"), "{}", "utf8");
    expect(detectFwinitProject(withTemplate)).toBe(true);
    const withDesign = await makeDir("fwinit-projects-design-");
    await mkdir(join(withDesign, "design"), { recursive: true });
    expect(detectFwinitProject(withDesign)).toBe(true);
    const withOpencode = await makeDir("fwinit-projects-opencode-");
    await mkdir(join(withOpencode, ".opencode"), { recursive: true });
    expect(detectFwinitProject(withOpencode)).toBe(true);
  });

  test("updates lastOpenedAt, removes projects and supports env config path", async () => {
    const configDir = await makeDir("fwinit-projects-update-");
    const configPath = join(configDir, "projects.json");
    const projectDir = await makeDir("fwinit-projects-updated-");
    const record = await registerProject(projectDir, configPath);
    const updated = await updateLastOpened(record.id, configPath);
    expect(updated?.lastOpenedAt).toBeString();
    expect(Number.isNaN(Date.parse(updated?.lastOpenedAt ?? ""))).toBe(false);

    const previous = process.env.FWINIT_PROJECTS_FILE;
    try {
      process.env.FWINIT_PROJECTS_FILE = configPath;
      expect(resolveProjectsConfigPath()).toBe(resolve(configPath));
      expect((await listProjects()).map((entry) => entry.id)).toEqual([record.id]);
    } finally {
      if (previous === undefined) delete process.env.FWINIT_PROJECTS_FILE;
      else process.env.FWINIT_PROJECTS_FILE = previous;
    }
    expect(resolveProjectsConfigPath(configPath)).toBe(resolve(configPath));

    expect(await removeProject(record.id, configPath)).toBe(true);
    expect(await removeProject(record.id, configPath)).toBe(false);
    expect(await listProjects(configPath)).toEqual([]);
  });

  test("serializes concurrent registrations without losing entries", async () => {
    const configDir = await makeDir("fwinit-projects-concurrent-");
    const configPath = join(configDir, "projects.json");
    const dirs = await Promise.all(
      Array.from({ length: 6 }, (_, index) => makeDir(`fwinit-projects-c${index}-`))
    );
    await Promise.all(dirs.map((dir) => registerProject(dir, configPath)));
    const projects = await listProjects(configPath);
    expect(projects).toHaveLength(dirs.length);
    expect(new Set(projects.map((entry) => entry.id)).size).toBe(dirs.length);
  });
});
