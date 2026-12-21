/** CLI contract tests for --no-fullscreen and non-TTY fallback output. */
import { afterEach, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CLI_ENTRY = join(import.meta.dir, "index.ts");
const tempDirs: string[] = [];

function tempWorkspace(): string {
  const dir = mkdtempSync(join(tmpdir(), "fwinit-fullscreen-test-"));
  tempDirs.push(dir);
  return dir;
}

function runCli(args: string[], cwd: string, env: Record<string, string> = {}) {
  return spawnSync(process.execPath, [CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NO_COLOR: "1", ...env },
  });
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("--no-fullscreen option", () => {
  test("is listed in root help", () => {
    const cwd = tempWorkspace();
    const result = runCli(["--help"], cwd);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("--no-fullscreen");
    expect(result.stdout).toContain("No usar pantalla completa");
  });

  test("non-TTY runs emit no alternate-screen or cursor-hide sequences", () => {
    const cwd = tempWorkspace();
    const help = runCli([], cwd);
    expect(help.status).toBe(0);
    expect(help.stdout).not.toContain("\u001b[?1049h");
    expect(help.stdout).not.toContain("\u001b[?25l");

    const list = runCli(["list"], cwd);
    expect(list.status).toBe(0);
    expect(list.stdout).not.toContain("\u001b[?1049h");

    const created = runCli(["md3", "barberia", "mi-panel", "--no-git"], cwd);
    expect(created.status, created.stderr).toBe(0);
    expect(existsSync(join(cwd, "mi-panel", "index.html"))).toBe(true);
    const output = `${created.stdout}${created.stderr}`;
    expect(output).not.toContain("\u001b[?1049h");
    expect(output).not.toContain("\u001b[?1049l");
  });

  test("FWINIT_NO_FULLSCREEN non-TTY runs stay linear and emit no alt screen", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      ["md3", "barberia", "mi-panel-2", "--no-git"],
      cwd,
      { FWINIT_NO_FULLSCREEN: "1" }
    );
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).not.toContain("\u001b[?1049h");
  });

  test("flag-driven skills runs stay linear and emit no alt screen", () => {
    const cwd = tempWorkspace();
    const home = tempWorkspace();
    const result = runCli(
      ["skills", "--global", "agents", "--only", "create-specs"],
      cwd,
      { HOME: home }
    );
    expect(result.status, result.stderr).toBe(0);
    const output = `${result.stdout}${result.stderr}`;
    expect(output).not.toContain("\u001b[?1049h");
    expect(output).not.toContain("\u001b[?1049l");
    expect(result.stdout).toContain("Skills disponibles:");
    expect(output).toContain("Skills globales instaladas");
    expect(result.stdout).toContain("Agent Skills global");
  });
});
