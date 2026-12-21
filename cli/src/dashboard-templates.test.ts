/** Dashboard templates: registry, manifests and CLI scaffold contracts. */
import { afterEach, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  TEMPLATES,
  findDashboardApp,
  findTemplate,
  getFullStackFrontendTemplates,
  getTemplatesByLayer,
  isDashboardTemplate,
} from "./templates.js";
import { applyAnswer, planSteps } from "./flow.js";

const REPO_ROOT = join(import.meta.dir, "..", "..");
const CLI_ENTRY = join(import.meta.dir, "index.ts");
const DASHBOARD_SYSTEMS = [
  "md3",
  "hig",
  "skillset",
  "skeleton",
  "pastel",
  "console",
  "fluent",
  "cajora",
] as const;
const DASHBOARD_APPS = [
  "barberia",
  "inventario",
  "pos",
  "agenda",
  "restaurante",
  "finanzas",
  "rrhh",
  "crm",
] as const;
const APP_LABELS = [
  "Barbería",
  "Inventario",
  "Punto de venta",
  "Agenda",
  "Restaurante + KDS",
  "Finanzas",
  "RRHH",
  "CRM",
];

const tempDirs: string[] = [];

function tempWorkspace(): string {
  const dir = mkdtempSync(join(tmpdir(), "fwinit-dashboard-test-"));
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

describe("dashboard registry", () => {
  test("registers the eight systems with aliases, runtime and layer", () => {
    for (const slug of DASHBOARD_SYSTEMS) {
      const tpl = findTemplate(slug);
      expect(tpl, `template ${slug}`).toBeDefined();
      expect(findTemplate(slug.toUpperCase())).toBe(tpl!);
      expect(tpl!.alias).toContain(slug);
      expect(tpl!.folder).toBe(slug.toUpperCase());
      expect(tpl!.runtime).toBe("node");
      expect(tpl!.layer).toBe("frontend");
      expect(isDashboardTemplate(tpl!)).toBe(true);
    }
    expect(TEMPLATES.length).toBe(16);
  });

  test("each system carries the eight apps with labels from material-web", () => {
    for (const slug of DASHBOARD_SYSTEMS) {
      const tpl = findTemplate(slug)!;
      expect(tpl.apps?.map((app) => app.slug)).toEqual([...DASHBOARD_APPS]);
      expect(tpl.apps?.map((app) => app.label)).toEqual(APP_LABELS);
    }
    const md3 = findTemplate("md3")!;
    expect(findDashboardApp(md3, "barberia")?.label).toBe("Barbería");
    expect(findDashboardApp(md3, "POS")?.slug).toBe("pos");
    expect(findDashboardApp(md3, "fantasma")).toBeUndefined();
  });

  test("dashboards stay out of fullstack frontend choices", () => {
    const fullstackFrontends = getFullStackFrontendTemplates();
    expect(fullstackFrontends.map((tpl) => tpl.folder.toLowerCase())).toEqual([
      "astro",
      "tauri",
      "react-native",
      "flutter",
    ]);
    for (const slug of DASHBOARD_SYSTEMS) {
      expect(fullstackFrontends.map((tpl) => tpl.folder.toLowerCase())).not.toContain(
        slug
      );
    }
    expect(
      getTemplatesByLayer("frontend").map((tpl) => tpl.folder.toLowerCase())
    ).toContain("md3");
  });
});

describe("dashboard manifests and bundled apps", () => {
  test("every system has a template.json resolvable by name and honest about being static", () => {
    for (const slug of DASHBOARD_SYSTEMS) {
      const tpl = findTemplate(slug)!;
      const dir = join(REPO_ROOT, "templates", tpl.folder);
      const manifest = JSON.parse(
        readFileSync(join(dir, "template.json"), "utf-8")
      ) as {
        name: string;
        description: string;
        runtime: string;
        layer: string;
        postInit?: { install?: string; dev?: string };
      };
      expect(manifest.runtime).toBe("node");
      expect(manifest.layer).toBe("frontend");
      expect(manifest.postInit?.install?.length).toBeGreaterThan(0);
      expect(manifest.postInit?.dev?.length).toBeGreaterThan(0);
      expect(manifest.description).toContain("sin build");
      expect(findTemplate(manifest.name)).toBe(tpl);
    }
  });

  test("every system bundles the eight app folders with index.html and assets", () => {
    for (const slug of DASHBOARD_SYSTEMS) {
      const tpl = findTemplate(slug)!;
      for (const app of DASHBOARD_APPS) {
        const appDir = join(REPO_ROOT, "templates", tpl.folder, app);
        expect(existsSync(join(appDir, "index.html")), `${slug}/${app}`).toBe(
          true
        );
        expect(existsSync(join(appDir, "assets")), `${slug}/${app}/assets`).toBe(
          true
        );
      }
    }
  });
});

describe("dashboard flow", () => {
  test("asks for the app and skips package manager and layout for static dashboards", () => {
    const md3 = findTemplate("md3")!;
    expect(
      planSteps({
        action: "project",
        scope: "frontend",
        isFullStack: false,
        template: md3,
        flags: {},
      })
    ).toEqual([
      "dashboard-app",
      "project-name",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);

    expect(
      planSteps({
        action: "project",
        scope: "frontend",
        isFullStack: false,
        template: md3,
        projectName: "mi-panel",
        flags: { app: "barberia", git: true },
      })
    ).toEqual([]);
  });

  test("stores the chosen app and clears it when the template changes", () => {
    const md3 = findTemplate("md3")!;
    const astro = findTemplate("astro")!;
    const chosen = applyAnswer(
      { scope: "frontend", template: md3 },
      "dashboard-app",
      "barberia"
    );
    expect(chosen.dashboardApp).toBe("barberia");
    const changed = applyAnswer(chosen, "frontend-template", astro);
    expect(changed.dashboardApp).toBeUndefined();
  });
});

describe("fwinit dashboard CLI", () => {
  test("fwinit <sistema> <app> <nombre> copies only the chosen app into the project root", () => {
    const cwd = tempWorkspace();
    const result = runCli(["md3", "barberia", "mi-panel"], cwd);
    expect(result.status, result.stderr).toBe(0);

    const project = join(cwd, "mi-panel");
    expect(existsSync(join(project, "index.html"))).toBe(true);
    expect(existsSync(join(project, "caja.html"))).toBe(true);
    expect(existsSync(join(project, "clientes.html"))).toBe(true);
    expect(existsSync(join(project, "assets", "app.js"))).toBe(true);
    expect(existsSync(join(project, "assets", "styles.css"))).toBe(true);
    expect(existsSync(join(project, "assets", "sprite.html"))).toBe(true);
    expect(existsSync(join(project, "inventario"))).toBe(false);
    expect(existsSync(join(project, "template.json"))).toBe(false);
  });

  test("--app selects the app when two positional arguments are used", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      ["hig", "mi-panel", "--app", "barberia", "--no-git", "--no-color"],
      cwd
    );
    expect(result.status, result.stderr).toBe(0);

    const project = join(cwd, "mi-panel");
    expect(existsSync(join(project, "index.html"))).toBe(true);
    expect(existsSync(join(project, "assets", "hig.css"))).toBe(true);
    expect(existsSync(join(project, "inventario"))).toBe(false);
  });

  test("without TTY and without app it exits 1 listing the valid apps", () => {
    const cwd = tempWorkspace();
    const result = runCli(["md3", "mi-panel", "--no-color"], cwd);
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    for (const app of DASHBOARD_APPS) {
      expect(output).toContain(app);
    }
    expect(existsSync(join(cwd, "mi-panel"))).toBe(false);
  });

  test("an invalid app exits 1 naming the valid apps", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      ["md3", "fantasma", "mi-panel", "--no-color"],
      cwd
    );
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    expect(output).toContain("fantasma");
    for (const app of DASHBOARD_APPS) {
      expect(output).toContain(app);
    }
    expect(existsSync(join(cwd, "mi-panel"))).toBe(false);
  });

  test("an invalid system exits 1 naming the valid systems", () => {
    const cwd = tempWorkspace();
    const result = runCli(["fantasma", "mi-panel", "--no-color"], cwd);
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    for (const slug of DASHBOARD_SYSTEMS) {
      expect(output).toContain(slug);
    }
    expect(existsSync(join(cwd, "mi-panel"))).toBe(false);
  });

  test("fullstack rejects a dashboard as frontend choice", () => {
    const cwd = tempWorkspace();
    const result = runCli(
      [
        "fullstack",
        "demo",
        "-b",
        "fastify",
        "-f",
        "md3",
        "--pm",
        "bun",
        "--git",
        "--no-color",
      ],
      cwd
    );
    expect(result.status).toBe(1);
    const output = `${result.stdout}${result.stderr}`;
    expect(output).toContain("md3");
    expect(output).toContain("astro");
    expect(existsSync(join(cwd, "demo"))).toBe(false);
  });

  test("list shows all templates including the eight dashboard systems", () => {
    const cwd = tempWorkspace();
    const result = runCli(["list", "--no-color"], cwd);
    expect(result.status).toBe(0);
    for (const slug of [
      "aspnet",
      "express",
      "fastify",
      "nodejs-vanilla",
      "astro",
      "tauri",
      "react-native",
      "flutter",
      ...DASHBOARD_SYSTEMS,
    ]) {
      expect(result.stdout).toContain(slug);
    }
  });
});
