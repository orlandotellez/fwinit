/** Design-system templates: registry order, flow plan and `fwinit design` CLI contracts. */
import { afterEach, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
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
  "cajora",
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
  test("returns the eight systems in registry order", () => {
    expect(
      getDesignSystemTemplates().map((tpl) => tpl.folder.toLowerCase())
    ).toEqual([...DESIGN_SYSTEMS]);
  });
});

describe("design system flow", () => {
  test("action design plans no steps", () => {
    expect(
      planSteps({ action: "design", isFullStack: false, flags: {} })
    ).toEqual([]);
  });
});

describe("project design system flow", () => {
  test("--design-system md3 copies its gallery into design/design-system/md3", () => {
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
    const htmlPath = join(project, "design", "design-system", "md3", "index.html");
    const jsonPath = join(project, "design", "design-system", "md3", "design.json");
    expect(existsSync(htmlPath)).toBe(true);
    expect(existsSync(jsonPath)).toBe(true);
    expect(readFileSync(htmlPath, "utf-8")).toContain(
      "Material Design 3 · Galería de componentes"
    );
    expect(`${result.stdout}${result.stderr}`).toContain(
      "Sistema de diseño: MD3 → design/design-system/md3/index.html"
    );
    expect(existsSync(join(project, "design", "design-system", "md3", "dashboard"))).toBe(
      false
    );
    expect(existsSync(join(project, "design-system"))).toBe(false);
    const repoRoot = join(import.meta.dir, "..", "..");
    for (const file of ["desktop-shell.png", "mobile-shell.png"]) {
      const copied = join(project, "design", "design-system", "md3", "reference", file);
      expect(existsSync(copied)).toBe(true);
      expect(readFileSync(copied).equals(
        readFileSync(join(repoRoot, "galleries", "md3-gallery", "reference", file))
      )).toBe(true);
    }
  });

  test("--dashboard pos copies the POS example dashboard inside design/design-system/md3/dashboard/pos", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "mi-app",
        "--design-system",
        "md3",
        "--dashboard",
        "pos",
        "--pm",
        "pnpm",
        "--no-git",
        "--no-color",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);

    const project = join(cwd, "mi-app");
    const dashboardDir = join(
      project,
      "design",
      "design-system",
      "md3",
      "dashboard",
      "pos"
    );
    expect(existsSync(join(dashboardDir, "index.html"))).toBe(true);
    expect(readFileSync(join(dashboardDir, "index.html"), "utf-8")).toContain(
      "Punto de venta"
    );
    expect(existsSync(join(dashboardDir, "ventas.html"))).toBe(true);
    expect(existsSync(join(dashboardDir, "assets", "pos.js"))).toBe(true);
    expect(existsSync(join(dashboardDir, "assets", "styles.css"))).toBe(true);
    expect(existsSync(join(dashboardDir, "template.json"))).toBe(false);
    expect(
      existsSync(join(project, "design", "design-system", "md3", "index.html"))
    ).toBe(true);
    expect(`${result.stdout}${result.stderr}`).toContain(
      "Dashboard de ejemplo: Punto de venta → design/design-system/md3/dashboard/pos/"
    );
  });

  test("--dashboard none creates no dashboard folder", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "mi-app",
        "--design-system",
        "md3",
        "--dashboard",
        "none",
        "--pm",
        "pnpm",
        "--no-git",
        "--no-color",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);

    const project = join(cwd, "mi-app");
    expect(
      existsSync(join(project, "design", "design-system", "md3", "index.html"))
    ).toBe(true);
    expect(existsSync(join(project, "design", "design-system", "md3", "dashboard"))).toBe(
      false
    );
  });

  test("--dashboard fantasma exits 1 listing none and the eight apps and creates nothing", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "mi-app",
        "--design-system",
        "md3",
        "--dashboard",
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
    for (const app of DESIGN_APPS) {
      expect(output).toContain(app);
    }
    expect(existsSync(join(cwd, "mi-app"))).toBe(false);
  });

  test("--dashboard pos without a real design system exits 1 listing the eight systems", () => {
    for (const extra of [["--design-system", "none"], []]) {
      const cwd = tempWorkspace();
      const result = runCli(
        [
          "astro",
          "mi-app",
          "--dashboard",
          "pos",
          ...extra,
          "--pm",
          "pnpm",
          "--no-git",
          "--no-color",
        ],
        cwd
      );
      expect(result.status).toBe(1);
      const output = `${result.stdout}${result.stderr}`;
      expect(output).toContain("sistema de diseño");
      expect(output).toContain("--design-system");
      for (const slug of DESIGN_SYSTEMS) {
        expect(output).toContain(slug);
      }
      expect(existsSync(join(cwd, "mi-app"))).toBe(false);
    }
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
    expect(existsSync(join(cwd, "mi-app", "design", "design-system"))).toBe(false);
    expect(existsSync(join(cwd, "mi-app", "design-system"))).toBe(false);
  });

  test("--design-system fantasma exits 1 listing none and the eight systems and creates nothing", () => {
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

  test("fullstack with --design-system hig copies the gallery into design/design-system/hig", () => {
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
      existsSync(join(cwd, "mi-app", "design", "design-system", "hig", "index.html"))
    ).toBe(true);
    expect(
      existsSync(join(cwd, "mi-app", "design", "design-system", "hig", "design.json"))
    ).toBe(false);
    const repoRoot = join(import.meta.dir, "..", "..");
    for (const file of ["desktop-shell.png", "mobile-shell.png"]) {
      const copied = join(cwd, "mi-app", "design", "design-system", "hig", "reference", file);
      expect(existsSync(copied)).toBe(true);
      expect(readFileSync(copied).equals(
        readFileSync(join(repoRoot, "galleries", "hig-gallery", "reference", file))
      )).toBe(true);
    }
  });

  test("fullstack with --design-system hig --dashboard crm copies the CRM example dashboard", () => {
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
        "--dashboard",
        "crm",
        "--pm",
        "pnpm",
        "--no-git",
        "--no-color",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);
    expect(
      existsSync(
        join(cwd, "mi-app", "design", "design-system", "hig", "dashboard", "crm", "index.html")
      )
    ).toBe(true);
    expect(
      existsSync(join(cwd, "mi-app", "design", "design-system", "hig", "index.html"))
    ).toBe(true);
    expect(`${result.stdout}${result.stderr}`).toContain(
      "Dashboard de ejemplo: CRM → design/design-system/hig/dashboard/crm/"
    );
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

  test("without TTY and without args exits 1 listing the eight systems and creates nothing", () => {
    const cwd = tempWorkspace();
    const result = runCli(["design", "--no-color"], cwd);
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    for (const slug of DESIGN_SYSTEMS) {
      expect(output).toContain(slug);
    }
    expect(existsSync(join(cwd, "mi-design"))).toBe(false);
  });

  test("an unknown system exits 1 listing the eight valid systems", () => {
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

  test("a non design-system template exits 1 listing the eight valid systems", () => {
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

  test("without TTY and without a name exits 1 listing the eight systems and creates nothing", () => {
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

  test("--design-system cajora --dashboard pos copies the gallery and dashboard", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "astro",
        "mi-app",
        "--design-system",
        "cajora",
        "--dashboard",
        "pos",
        "--pm",
        "pnpm",
        "--no-git",
        "--no-color",
      ],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);

    const project = join(cwd, "mi-app");
    const htmlPath = join(project, "design", "design-system", "cajora", "index.html");
    expect(existsSync(htmlPath)).toBe(true);
    expect(
      existsSync(join(project, "design", "design-system", "cajora", "design.json"))
    ).toBe(true);
    expect(readFileSync(htmlPath, "utf-8")).toContain(
      "Cajora · Galería de componentes"
    );
    const dashboardDir = join(
      project,
      "design",
      "design-system",
      "cajora",
      "dashboard",
      "pos"
    );
    expect(existsSync(join(dashboardDir, "index.html"))).toBe(true);
    expect(readFileSync(join(dashboardDir, "index.html"), "utf-8")).toContain(
      "Punto de venta"
    );
    expect(existsSync(join(dashboardDir, "assets", "cajora.css"))).toBe(true);
    expect(existsSync(join(dashboardDir, "assets", "app.js"))).toBe(true);
    const repoRoot = join(import.meta.dir, "..", "..");
    for (const file of ["desktop-shell.png", "mobile-shell.png"]) {
      const copied = join(project, "design", "design-system", "cajora", "reference", file);
      expect(existsSync(copied)).toBe(true);
      expect(readFileSync(copied).equals(
        readFileSync(join(repoRoot, "galleries", "cajora-gallery", "reference", file))
      )).toBe(true);
    }
  });

  test("fwinit design cajora mi-design copies the complete system to the project root", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      ["design", "cajora", "mi-design", "--no-git", "--no-color"],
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

describe("design system gallery fallback", () => {
  test("copies the landing public gallery when galleries is absent from the repo zip", () => {
    const repoRoot = join(import.meta.dir, "..", "..");
    const fakeRepo = tempWorkspace();
    symlinkSync(join(repoRoot, "templates"), join(fakeRepo, "templates"));
    symlinkSync(join(repoRoot, "skills"), join(fakeRepo, "skills"));
    mkdirSync(join(fakeRepo, "landing-page", "public", "sistemas"), {
      recursive: true,
    });
    symlinkSync(
      join(repoRoot, "landing-page", "public", "sistemas", "md3"),
      join(fakeRepo, "landing-page", "public", "sistemas", "md3")
    );
    mkdirSync(join(fakeRepo, "cli"), { recursive: true });
    cpSync(join(repoRoot, "cli", "src"), join(fakeRepo, "cli", "src"), {
      recursive: true,
    });
    cpSync(join(repoRoot, "cli", "package.json"), join(fakeRepo, "cli", "package.json"));
    symlinkSync(join(repoRoot, "cli", "node_modules"), join(fakeRepo, "cli", "node_modules"));

    const cwd = tempWorkspace();
    const result = spawnSync(
      process.execPath,
      [
        join(fakeRepo, "cli", "src", "index.ts"),
        "astro",
        "mi-app",
        "--design-system",
        "md3",
        "--pm",
        "pnpm",
        "--no-git",
        "--no-color",
      ],
      {
        cwd,
        encoding: "utf-8",
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env, NO_COLOR: "1" },
      }
    );
    expect(result.status, result.stderr).toBe(0);
    const gallery = join(cwd, "mi-app", "design", "design-system", "md3", "index.html");
    expect(existsSync(gallery)).toBe(true);
    expect(readFileSync(gallery, "utf-8")).toContain(
      "Material Design 3 · Galería de componentes"
    );
    expect(existsSync(join(cwd, "mi-app", "design", "design-system", "md3", "design.json"))).toBe(false);
    expect(existsSync(join(cwd, "mi-app", "design", "design-system", "md3", "reference"))).toBe(false);
  });
});
