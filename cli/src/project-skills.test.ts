/** CLI contract tests for --project-skills and project skill destination filters. */
import { afterEach, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CLI_ENTRY = join(import.meta.dir, "index.ts");
const tempDirs: string[] = [];

function tempWorkspace(): string {
  const dir = mkdtempSync(join(tmpdir(), "fwinit-project-skills-test-"));
  tempDirs.push(dir);
  return dir;
}

function runCli(args: string[], cwd: string) {
  return spawnSync(process.execPath, [CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NO_COLOR: "1" },
  });
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("--project-skills", () => {
  test("non-interactive single project defaults to all three destinations", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "default-skills",
        "--pm",
        "pnpm",
        "--design-system",
        "none",
        "--no-git",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);
    const project = join(cwd, "default-skills");
    expect(existsSync(join(project, ".opencode", "skills"))).toBe(true);
    expect(existsSync(join(project, ".pi", "skills"))).toBe(true);
    expect(existsSync(join(project, ".agents", "skills"))).toBe(true);
  });

  test("opencode,pi installs only those destinations", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "subset-skills",
        "--pm",
        "pnpm",
        "--design-system",
        "none",
        "--no-git",
        "--project-skills",
        "opencode,pi",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);
    const project = join(cwd, "subset-skills");
    expect(existsSync(join(project, ".opencode", "skills"))).toBe(true);
    expect(existsSync(join(project, ".pi", "skills"))).toBe(true);
    expect(existsSync(join(project, ".agents"))).toBe(false);
  });

  test("none installs no skill directory", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "no-skills",
        "--pm",
        "pnpm",
        "--design-system",
        "none",
        "--no-git",
        "--project-skills",
        "none",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);
    const project = join(cwd, "no-skills");
    expect(existsSync(join(project, ".opencode"))).toBe(false);
    expect(existsSync(join(project, ".pi"))).toBe(false);
    expect(existsSync(join(project, ".agents"))).toBe(false);
    expect(`${result.stdout}${result.stderr}`).not.toContain("Skills:");
  });

  test("an invalid value exits 1 listing the valid values and creates nothing", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "invalid-skills",
        "--pm",
        "pnpm",
        "--design-system",
        "none",
        "--no-git",
        "--project-skills",
        "opencode,fantasma",
      ],
      cwd
    );
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    expect(output).toContain("fantasma");
    for (const value of ["all", "none", "opencode", "pi", "gentle-shell"]) {
      expect(output).toContain(value);
    }
    expect(existsSync(join(cwd, "invalid-skills"))).toBe(false);
  });

  test("fullstack honors the requested destination subset", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "fullstack",
        "fullstack-skills",
        "-b",
        "fastify",
        "-f",
        "astro",
        "--pm",
        "pnpm",
        "--design-system",
        "none",
        "--no-git",
        "--project-skills",
        "pi",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);
    const project = join(cwd, "fullstack-skills");
    expect(existsSync(join(project, ".pi", "skills"))).toBe(true);
    expect(existsSync(join(project, ".opencode"))).toBe(false);
    expect(existsSync(join(project, ".agents"))).toBe(false);
  });
});
