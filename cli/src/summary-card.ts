/**
 * Pure renderers for the interactive summary step and the post-creation
 * success card, shared by the project, design and dashboard flows.
 */
import chalk from "chalk";
import { appBadge, formatBadge, templateBadge } from "./badges.js";
import {
  renderDesignPreviewCard,
  type DesignPreview,
} from "./design-preview.js";
import {
  formatProjectTree,
  projectedTree,
  type ProjectTreeSelection,
} from "./project-tree.js";
import { findDashboardApp, findTemplate } from "./templates.js";
import { resolveCommand, type PackageManager } from "./utils.js";

export interface ProjectSummaryInput {
  selection: ProjectTreeSelection;
  repoRoot?: string;
  preview?: DesignPreview;
  color?: boolean;
  columns?: number;
}

export interface SuccessCardLayer {
  label: string;
  postInit?: { install?: string; dev?: string };
}

export interface SuccessCardInput {
  selection: ProjectTreeSelection;
  repoRoot?: string;
  pm: PackageManager;
  layers?: SuccessCardLayer[];
  postInit?: { install?: string; dev?: string };
  color?: boolean;
  columns?: number;
}

function paint(
  color: boolean,
  style: (text: string) => string,
  text: string
): string {
  return color && chalk.level > 0 ? style(text) : text;
}

function designSystemLabel(selection: ProjectTreeSelection): string {
  if (selection.mode === "design" && selection.template !== undefined) {
    return selection.template.name;
  }
  const id = selection.designSystem;
  if (id === undefined || id === "none") return "ninguno";
  const template = findTemplate(id);
  return template?.name ?? id.toUpperCase();
}

function designDashboardLabel(selection: ProjectTreeSelection): string {
  const app = selection.designDashboard;
  if (app === undefined || app === "none") return "ninguno";
  const system =
    selection.designSystem !== undefined
      ? findTemplate(selection.designSystem)
      : undefined;
  if (system !== undefined) {
    return findDashboardApp(system, app)?.label ?? app;
  }
  return app;
}

function layoutLabel(selection: ProjectTreeSelection): string {
  if (selection.mode === "design") return "raíz (8 apps)";
  if (selection.fullStack === true) return "backend/ + frontend/";
  if (
    selection.template !== undefined &&
    (selection.template.apps?.length ?? 0) > 0
  ) {
    return "raíz";
  }
  if (selection.useLayerLayout === true) {
    return `${selection.template?.layer ?? "capa"}/`;
  }
  return "raíz";
}

function stackLabel(
  selection: ProjectTreeSelection,
  color: boolean
): string {
  if (selection.mode === "design" && selection.template !== undefined) {
    return formatBadge(templateBadge(selection.template), { color });
  }
  if (selection.fullStack === true) {
    const parts: string[] = [];
    if (selection.backendTpl !== undefined) {
      parts.push(formatBadge(templateBadge(selection.backendTpl), { color }));
    }
    if (selection.frontendTpl !== undefined) {
      parts.push(formatBadge(templateBadge(selection.frontendTpl), { color }));
    }
    return parts.length > 0 ? parts.join(" + ") : "—";
  }
  if (selection.template !== undefined) {
    const base = formatBadge(templateBadge(selection.template), { color });
    if (selection.dashboardApp !== undefined) {
      const app = appBadge(selection.dashboardApp);
      return `${base} · ${formatBadge(app, { color })}`;
    }
    return base;
  }
  return "—";
}

export function renderProjectSummaryCard(input: ProjectSummaryInput): string {
  const { selection } = input;
  const color = input.color ?? chalk.level > 0;
  const columns = input.columns ?? 80;
  const bold = (text: string): string => paint(color, (x) => chalk.bold(x), text);
  const dim = (text: string): string => paint(color, (x) => chalk.dim(x), text);

  const rows: Array<[string, string]> = [
    ["Nombre", selection.projectName],
    ["Stack", stackLabel(selection, color)],
    ["Diseño", designSystemLabel(selection)],
    ["Dashboard", designDashboardLabel(selection)],
    ["Layout", layoutLabel(selection)],
    ["Git", selection.wantsGit === true ? "sí" : "no"],
    ["Destino", `./${selection.projectName}`],
  ];
  const lines: string[] = [bold("Resumen del proyecto"), ""];
  for (const [label, value] of rows) {
    lines.push(`  ${dim(label.padEnd(10))} ${value}`);
  }
  lines.push("");
  lines.push(...formatProjectTree(projectedTree(selection, { repoRoot: input.repoRoot })));
  if (
    input.preview !== undefined &&
    selection.designSystem !== undefined &&
    selection.designSystem !== "none"
  ) {
    lines.push("");
    lines.push(
      renderDesignPreviewCard(input.preview, {
        columns,
        color,
        prefix: "  ",
      })
    );
  }
  return lines.join("\n");
}

function commandBlock(
  target: string,
  postInit: { install?: string; dev?: string } | undefined,
  pm: PackageManager
): string[] {
  const installCmd = postInit?.install
    ? resolveCommand(postInit.install, pm)
    : `${pm} install`;
  const devCmd = postInit?.dev
    ? resolveCommand(postInit.dev, pm)
    : `${pm} run dev`;
  return [`  cd ${target}`, `  ${installCmd}`, `  ${devCmd}`];
}

export function renderSuccessCard(input: SuccessCardInput): string {
  const { selection, pm } = input;
  const color = input.color ?? chalk.level > 0;
  const bold = (text: string): string => paint(color, (x) => chalk.bold(x), text);
  const dim = (text: string): string => paint(color, (x) => chalk.dim(x), text);
  const ok = (text: string): string =>
    paint(color, (x) => chalk.green(x), text);

  const lines: string[] = [];
  lines.push(ok(`✔ ${stackLabel(selection, color)}`));
  lines.push(ok(`✔ Proyecto creado en ./${selection.projectName}`));
  lines.push("");
  lines.push(...formatProjectTree(projectedTree(selection, { repoRoot: input.repoRoot })));
  lines.push("");
  lines.push(bold("Próximos pasos:"));
  lines.push("");

  if (selection.fullStack === true && input.layers !== undefined) {
    const blocks = input.layers.map((layer) =>
      commandBlock(
        `${selection.projectName}/${layer.label}`,
        layer.postInit,
        pm
      )
    );
    blocks.forEach((block, index) => {
      if (index > 0) lines.push("");
      lines.push(...block);
    });
  } else {
    const target =
      selection.mode !== "design" &&
      selection.useLayerLayout === true &&
      selection.template !== undefined
        ? `${selection.projectName}/${selection.template.layer}`
        : selection.projectName;
    lines.push(...commandBlock(target, input.postInit, pm));
  }

  lines.push("");
  lines.push(
    `  ${dim("fwinit studio")}  →  ${dim("tab Design")}`
  );
  return lines.join("\n");
}
