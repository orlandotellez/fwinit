/** Projected tree and summary/success cards: real selection to rendered output. */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { join } from "node:path";
import { findTemplate } from "./templates.js";
import { projectedTree, type ProjectTreeSelection } from "./project-tree.js";
import {
  renderProjectSummaryCard,
  renderSuccessCard,
} from "./summary-card.js";

const REPO_ROOT = join(import.meta.dir, "..", "..");
const ANSI = /\u001b\[[0-9;]*m/;
const savedLevel = chalk.level;

afterEach(() => {
  chalk.level = savedLevel;
});

const FASTIFY = findTemplate("fastify")!;
const ASTRO = findTemplate("astro")!;
const MD3 = findTemplate("md3")!;

describe("projectedTree", () => {
  test("fullstack lists both layers, root files, skills and optional git", () => {
    const base: ProjectTreeSelection = {
      projectName: "mi-app",
      fullStack: true,
      backendTpl: FASTIFY,
      frontendTpl: ASTRO,
      useLayerLayout: false,
      wantsGit: false,
    };
    expect(projectedTree(base, { repoRoot: REPO_ROOT })).toEqual([
      "mi-app/",
      "├── backend/",
      "├── frontend/",
      "├── README.md",
      "├── .gitignore",
      "├── .opencode/",
      "├── .pi/",
      "└── .agents/",
    ]);
    const withGit = projectedTree(
      { ...base, wantsGit: true },
      { repoRoot: REPO_ROOT }
    );
    expect(withGit[withGit.length - 1]).toBe("└── .git/");
  });

  test("fullstack with design system and example dashboard adds root entries", () => {
    const tree = projectedTree(
      {
        projectName: "mi-app",
        fullStack: true,
        backendTpl: FASTIFY,
        frontendTpl: ASTRO,
        designSystem: "md3",
        designDashboard: "pos",
        useLayerLayout: false,
        wantsGit: true,
      },
      { repoRoot: REPO_ROOT }
    );
    expect(tree).toContain("├── design/design-system/md3/index.html");
    expect(tree).toContain("├── design/design-system/md3/design.json");
    expect(tree).toContain("├── design/design-system/md3/dashboard/pos/");
    expect(tree[tree.length - 1]).toBe("└── .git/");
  });

  test("single frontend with layer layout uses frontend/ and root gitignore", () => {
    const tree = projectedTree(
      {
        projectName: "mi-landing",
        template: ASTRO,
        useLayerLayout: true,
        wantsGit: false,
      },
      { repoRoot: REPO_ROOT }
    );
    expect(tree).toEqual([
      "mi-landing/",
      "├── frontend/",
      "├── .gitignore",
      "├── .opencode/",
      "├── .pi/",
      "└── .agents/",
    ]);
  });

  test("single frontend without layer layout keeps code at root", () => {
    const tree = projectedTree(
      {
        projectName: "mi-landing",
        template: ASTRO,
        useLayerLayout: false,
        wantsGit: false,
      },
      { repoRoot: REPO_ROOT }
    );
    expect(tree).toEqual([
      "mi-landing/",
      "├── ./ (código de Astro)",
      "├── .opencode/",
      "├── .pi/",
      "└── .agents/",
    ]);
  });

  test("design flow lists the eight app dirs, template.json and skills", () => {
    const tree = projectedTree(
      {
        projectName: "mi-design",
        mode: "design",
        template: MD3,
        wantsGit: false,
      },
      { repoRoot: REPO_ROOT }
    );
    expect(tree[0]).toBe("mi-design/");
    for (const app of [
      "barberia",
      "inventario",
      "pos",
      "agenda",
      "restaurante",
      "finanzas",
      "rrhh",
      "crm",
    ]) {
      expect(tree).toContain(`├── ${app}/`);
    }
    expect(tree).toContain("├── template.json");
    expect(tree).toContain("├── .opencode/");
    expect(tree).toContain("├── .pi/");
    expect(tree).toContain("└── .agents/");
  });

  test("shows only the selected project skill destinations", () => {
    const base: ProjectTreeSelection = {
      projectName: "mi-app",
      template: FASTIFY,
      useLayerLayout: false,
      wantsGit: false,
    };
    const subset = projectedTree(
      { ...base, projectSkillTargets: ["opencode", "pi"] },
      { repoRoot: REPO_ROOT }
    );
    expect(subset).toContain("├── .opencode/");
    expect(subset).toContain("└── .pi/");
    expect(subset.some((line) => line.includes(".agents/"))).toBe(false);

    const gentle = projectedTree(
      { ...base, projectSkillTargets: ["gentle-shell"] },
      { repoRoot: REPO_ROOT }
    );
    expect(gentle).toContain("└── .agents/");
    expect(gentle.some((line) => line.includes(".opencode/"))).toBe(false);
    expect(gentle.some((line) => line.includes(".pi/"))).toBe(false);
  });

  test("omits every skill directory when no target is selected", () => {
    const tree = projectedTree(
      {
        projectName: "mi-app",
        template: FASTIFY,
        useLayerLayout: true,
        wantsGit: false,
        projectSkillTargets: [],
      },
      { repoRoot: REPO_ROOT }
    );
    expect(tree).toEqual(["mi-app/", "├── backend/", "└── .gitignore"]);
  });

  test("dashboard app flow reads the real app folder subpages", () => {
    const tree = projectedTree(
      {
        projectName: "mi-panel",
        template: MD3,
        dashboardApp: "pos",
        useLayerLayout: false,
        wantsGit: false,
      },
      { repoRoot: REPO_ROOT }
    );
    expect(tree).toEqual([
      "mi-panel/",
      "├── index.html",
      "├── ajustes.html",
      "├── caja.html",
      "├── ventas.html",
      "├── assets/",
      "├── .opencode/",
      "├── .pi/",
      "└── .agents/",
    ]);
  });
});

describe("project cards", () => {
  test("summary card shows project, stack badges, design, dashboard, layout, git and tree", () => {
    chalk.level = 0;
    const selection: ProjectTreeSelection = {
      projectName: "mi-app",
      fullStack: true,
      backendTpl: FASTIFY,
      frontendTpl: ASTRO,
      designSystem: "md3",
      designDashboard: "pos",
      useLayerLayout: false,
      wantsGit: true,
    };
    const out = renderProjectSummaryCard({
      selection,
      repoRoot: REPO_ROOT,
      color: false,
    });
    expect(out).not.toMatch(ANSI);
    expect(out).toContain("mi-app");
    expect(out).toContain("Fastify");
    expect(out).toContain("Astro");
    expect(out).toContain("MD3");
    expect(out).toContain("Punto de venta");
    expect(out).toContain("backend/ +");
    expect(out).toContain("frontend/");
    expect(out).toContain("sí");
    expect(out).toContain("./mi-app");
    expect(out).toContain("├── backend/");
  });

  test("summary shows the selected project skill destinations", () => {
    chalk.level = 0;
    const base = {
      projectName: "api",
      template: FASTIFY,
      useLayerLayout: true,
      wantsGit: false,
    };
    const all = renderProjectSummaryCard({
      selection: base,
      repoRoot: REPO_ROOT,
      color: false,
      columns: 140,
    });
    expect(all).toContain("Skills");
    expect(all).toContain("OpenCode · Pi · Gentle Shell");

    const subset = renderProjectSummaryCard({
      selection: { ...base, projectSkillTargets: ["opencode", "gentle-shell"] },
      repoRoot: REPO_ROOT,
      color: false,
      columns: 140,
    });
    expect(subset).toContain("OpenCode · Gentle Shell");
    expect(subset).not.toContain("OpenCode · Pi · Gentle Shell");

    const none = renderProjectSummaryCard({
      selection: { ...base, projectSkillTargets: [] },
      repoRoot: REPO_ROOT,
      color: false,
      columns: 140,
    });
    expect(none).toContain("Skills");
    expect(none).toContain("ninguna");
    expect(none.split("\n").filter((line) => line.includes(".opencode/"))).toEqual([]);
  });

  test("summary shows ninguno for missing design system and dashboard", () => {
    chalk.level = 0;
    const out = renderProjectSummaryCard({
      selection: {
        projectName: "api",
        template: FASTIFY,
        useLayerLayout: true,
        wantsGit: false,
      },
      repoRoot: REPO_ROOT,
      color: false,
    });
    expect(out).toContain("ninguno");
    expect(out).toContain("no");
  });

  test("fullstack success card keeps destination, tree, pm-aware commands and studio hint", () => {
    chalk.level = 0;
    const out = renderSuccessCard({
      selection: {
        projectName: "mi-app",
        fullStack: true,
        backendTpl: FASTIFY,
        frontendTpl: ASTRO,
        useLayerLayout: false,
        wantsGit: false,
      },
      repoRoot: REPO_ROOT,
      pm: "pnpm",
      layers: [
        { label: "backend", postInit: { install: "bun install", dev: "bun run dev" } },
        { label: "frontend", postInit: { install: "npm install", dev: "npm run dev" } },
      ],
      color: false,
    });
    expect(out).not.toMatch(ANSI);
    expect(out).toContain("Proyecto creado en ./mi-app");
    expect(out).toContain("Fastify");
    expect(out).toContain("Astro");
    expect(out).toContain("├── backend/");
    expect(out).toContain("cd mi-app/backend");
    expect(out).toContain("pnpm install");
    expect(out).toContain("pnpm run dev");
    expect(out).toContain("cd mi-app/frontend");
    expect(out).toContain("fwinit studio");
    expect(out).toContain("tab Design");
  });

  test("single success card uses the code dir and postInit commands when present", () => {
    chalk.level = 0;
    const out = renderSuccessCard({
      selection: {
        projectName: "mi-landing",
        template: ASTRO,
        useLayerLayout: true,
        wantsGit: false,
      },
      repoRoot: REPO_ROOT,
      pm: "bun",
      postInit: { install: "bun install", dev: "bun --hot src/server.ts" },
      color: false,
    });
    expect(out).toContain("Proyecto creado en ./mi-landing");
    expect(out).toContain("cd mi-landing/frontend");
    expect(out).toContain("bun install");
    expect(out).toContain("bun --hot src/server.ts");
  });
});
