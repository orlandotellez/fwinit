/** Design-system templates: registry order, flow plan and `fwinit design` CLI contracts. */
import { afterEach, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getDesignSystemTemplates } from "./templates.js";
import { planSteps } from "./flow.js";

const CLI_ENTRY = join(import.meta.dir, "index.ts");
const DESIGN_SYSTEMS = [
  "md3",
  "hig",
  "skillset",
  "skeleton",
  "pastel",
  "console",
  "fluent",
] as const;
const DESIGN_APPS = [
  "barberia",
  "inventario",
  "pos",
  "agenda",
  "restaurante",
  "finanzas",
  "rrhh",
  "crm",
] as const;

const tempDirs: string[] = [];

function tempWorkspace(): string {
  const dir = mkdtempSync(join(tmpdir(), "fwinit-design-test-"));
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

describe("design system registry", () => {
  test("returns the seven systems in registry order", () => {
    expect(
      getDesignSystemTemplates().map((tpl) => tpl.folder.toLowerCase())
    ).toEqual([...DESIGN_SYSTEMS]);
  });
});

describe("design system flow", () => {
  test("scope design plans no steps", () => {
    expect(
      planSteps({ scope: "design", isFullStack: false, flags: {} })
    ).toEqual([]);
  });
});

describe("project design system flow", () => {
  test("--design-system md3 copies its gallery into design-system/md3", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "mi-app",
        "--design-system",
        "md3",
        "--pm",
        "pnpm",
        "--no-git",
        "--no-color",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);

    const project = join(cwd, "mi-app");
    const htmlPath = join(project, "design-system", "md3", "index.html");
    const jsonPath = join(project, "design-system", "md3", "design.json");
    expect(existsSync(htmlPath)).toBe(true);
    expect(existsSync(jsonPath)).toBe(true);
    expect(readFileSync(htmlPath, "utf-8")).toContain(
      "Material Design 3 · Galería de componentes"
    );
    expect(`${result.stdout}${result.stderr}`).toContain(
      "Sistema de diseño: MD3 → design-system/md3/index.html"
    );
  });

  test("--design-system none creates no design-system directory", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "mi-app",
        "--design-system",
        "none",
        "--pm",
        "pnpm",
        "--no-git",
        "--no-color",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);
    expect(existsSync(join(cwd, "mi-app"))).toBe(true);
    expect(existsSync(join(cwd, "mi-app", "design-system"))).toBe(false);
  });

  test("--design-system fantasma exits 1 listing none and the seven systems and creates nothing", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "mi-app",
        "--design-system",
        "fantasma",
        "--pm",
        "pnpm",
        "--no-git",
        "--no-color",
      ],
      cwd
    );
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    expect(output).toContain("fantasma");
    expect(output).toContain("none");
    for (const slug of DESIGN_SYSTEMS) {
      expect(output).toContain(slug);
    }
    expect(existsSync(join(cwd, "mi-app"))).toBe(false);
  });

  test("fullstack with --design-system hig copies the gallery into design-system/hig", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "fullstack",
        "mi-app",
        "-b",
        "fastify",
        "-f",
        "astro",
        "--design-system",
        "hig",
        "--pm",
        "pnpm",
        "--no-git",
        "--no-color",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);
    expect(
      existsSync(join(cwd, "mi-app", "design-system", "hig", "index.html"))
    ).toBe(true);
    expect(
      existsSync(join(cwd, "mi-app", "design-system", "hig", "design.json"))
    ).toBe(false);
  });
});

describe("fwinit design", () => {
  test("fwinit design md3 mi-design copies the complete system to the project root", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      ["design", "md3", "mi-design", "--no-git", "--no-color"],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);

    const project = join(cwd, "mi-design");
    expect(existsSync(join(project, "template.json"))).toBe(true);
    for (const app of DESIGN_APPS) {
      expect(existsSync(join(project, app, "index.html")), `${app}/index.html`).toBe(
        true
      );
      expect(existsSync(join(project, app, "assets")), `${app}/assets`).toBe(
        true
      );
    }
    expect(existsSync(join(project, "frontend"))).toBe(false);
  });

  test("without TTY and without args exits 1 listing the seven systems and creates nothing", () => {
    const cwd = tempWorkspace();
    const result = runCli(["design", "--no-color"], cwd);
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    for (const slug of DESIGN_SYSTEMS) {
      expect(output).toContain(slug);
    }
    expect(existsSync(join(cwd, "mi-design"))).toBe(false);
  });

  test("an unknown system exits 1 listing the seven valid systems", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      ["design", "fantasma", "mi-design", "--no-color"],
      cwd
    );
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    expect(output).toContain("fantasma");
    for (const slug of DESIGN_SYSTEMS) {
      expect(output).toContain(slug);
    }
    expect(existsSync(join(cwd, "mi-design"))).toBe(false);
  });

  test("a non design-system template exits 1 listing the seven valid systems", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      ["design", "astro", "mi-design", "--no-color"],
      cwd
    );
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    expect(output).toContain("astro");
    for (const slug of DESIGN_SYSTEMS) {
      expect(output).toContain(slug);
    }
    expect(existsSync(join(cwd, "mi-design"))).toBe(false);
  });

  test("without TTY and without a name exits 1 listing the seven systems and creates nothing", () => {
    const cwd = tempWorkspace();
    const result = runCli(["design", "md3", "--no-color"], cwd);
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    for (const slug of DESIGN_SYSTEMS) {
      expect(output).toContain(slug);
    }
    expect(existsSync(join(cwd, "md3"))).toBe(false);
    expect(existsSync(join(cwd, "mi-design"))).toBe(false);
  });

  test("existing dashboard behavior stays green", () => {
    const cwd = tempWorkspace();
    const result = runCli(["md3", "barberia", "mi-panel"], cwd);
    expect(result.status, result.stderr).toBe(0);

    const project = join(cwd, "mi-panel");
    expect(existsSync(join(project, "index.html"))).toBe(true);
    expect(existsSync(join(project, "assets", "app.js"))).toBe(true);
    expect(existsSync(join(project, "inventario"))).toBe(false);
    expect(existsSync(join(project, "template.json"))).toBe(false);
  });
});
