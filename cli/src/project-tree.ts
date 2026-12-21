/**
 * Projected tree of a project selection, derived from the real templates and
 * dashboard app folders instead of a hardcoded listing.
 */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  PROJECT_SKILL_TARGETS,
  PROJECT_SKILL_TARGET_DIRS,
  type ProjectSkillTarget,
} from "./flow.js";
import {
  DASHBOARD_APPS,
  isDashboardTemplate,
  type Template,
} from "./templates.js";

export interface ProjectTreeSelection {
  projectName: string;
  mode?: "project" | "design";
  fullStack?: boolean;
  template?: Template;
  backendTpl?: Template;
  frontendTpl?: Template;
  dashboardApp?: string;
  designSystem?: string;
  designDashboard?: string;
  useLayerLayout?: boolean;
  wantsGit?: boolean;
  projectSkillTargets?: readonly ProjectSkillTarget[];
}

export interface ProjectTreeOptions {
  repoRoot?: string;
}

function hasDesignJson(repoRoot: string | undefined, id: string): boolean {
  if (repoRoot === undefined || repoRoot === "") return false;
  return (
    existsSync(join(repoRoot, "material-web", "design", `${id}-gallery`, "design.json")) ||
    existsSync(join(repoRoot, `${id}-gallery`, "design.json"))
  );
}

function readAppEntries(
  repoRoot: string | undefined,
  template: Template,
  appSlug: string
): string[] {
  if (repoRoot === undefined || repoRoot === "") return ["index.html", "assets/"];
  const dir = join(repoRoot, "templates", template.folder, appSlug);
  if (!existsSync(dir)) return ["index.html", "assets/"];
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return ["index.html", "assets/"];
  }
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort((a, b) => {
      if (a === "index.html") return -1;
      if (b === "index.html") return 1;
      return a.localeCompare(b);
    });
  const dirs = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => `${entry.name}/`)
    .sort();
  const all = [...files, ...dirs];
  return all.length === 0 ? ["index.html", "assets/"] : all;
}

function collectEntries(
  selection: ProjectTreeSelection,
  options: ProjectTreeOptions
): string[] {
  const entries: string[] = [];
  const repoRoot = options.repoRoot;

  if (selection.mode === "design") {
    const apps = selection.template?.apps ?? DASHBOARD_APPS;
    for (const app of apps) entries.push(`${app.slug}/`);
    entries.push("template.json");
  } else if (selection.fullStack === true) {
    entries.push("backend/", "frontend/", "README.md", ".gitignore");
  } else if (
    selection.template !== undefined &&
    isDashboardTemplate(selection.template) &&
    selection.dashboardApp !== undefined
  ) {
    entries.push(
      ...readAppEntries(repoRoot, selection.template, selection.dashboardApp)
    );
  } else if (selection.template !== undefined) {
    if (selection.useLayerLayout === true) {
      entries.push(`${selection.template.layer}/`);
      entries.push(".gitignore");
    } else {
      entries.push(`./ (código de ${selection.template.name})`);
    }
  }

  const skillTargets = selection.projectSkillTargets ?? PROJECT_SKILL_TARGETS;
  for (const target of PROJECT_SKILL_TARGETS) {
    if (skillTargets.includes(target)) {
      entries.push(`${PROJECT_SKILL_TARGET_DIRS[target]}/`);
    }
  }

  const designId = selection.designSystem;
  if (designId !== undefined && designId !== "none") {
    entries.push(`design-system/${designId}/index.html`);
    if (hasDesignJson(repoRoot, designId)) {
      entries.push(`design-system/${designId}/design.json`);
    }
    if (
      selection.designDashboard !== undefined &&
      selection.designDashboard !== "none"
    ) {
      entries.push(
        `design-system/${designId}/dashboard/${selection.designDashboard}/`
      );
    }
  }

  if (selection.wantsGit === true) entries.push(".git/");

  return entries;
}

export function projectedTree(
  selection: ProjectTreeSelection,
  options: ProjectTreeOptions = {}
): string[] {
  const entries = collectEntries(selection, options);
  const lines = [`${selection.projectName}/`];
  entries.forEach((entry, index) => {
    const connector = index === entries.length - 1 ? "└── " : "├── ";
    lines.push(`${connector}${entry}`);
  });
  return lines;
}

export function formatProjectTree(lines: readonly string[]): string[] {
  return lines.map((line) => `  ${line}`);
}
