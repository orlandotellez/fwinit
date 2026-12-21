/**
 * Pure renderers for the interactive summary step and the post-creation
 * success card, shared by the project, design and dashboard flows.
 */
import chalk from "chalk";
import { appBadge, formatBadge, templateBadge } from "./badges.js";
import { CHOICE_TWO_COLUMN_MIN_COLUMNS } from "./choice-menu.js";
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
import { formatProjectSkillTargets, PROJECT_SKILL_TARGETS } from "./flow.js";
import { resolveCommand, type PackageManager } from "./utils.js";

export interface ProjectSummaryInput {
  selection: ProjectTreeSelection;
  repoRoot?: string;
  preview?: DesignPreview;
  color?: boolean;
  columns?: number;
  rows?: number;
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

const SUMMARY_TREE_TITLE = "Árbol de directorios que se va a generar";
const SUMMARY_COLUMN_GAP = 2;
const SUMMARY_LEFT_MIN = 29;
const SUMMARY_TREE_MIN_WIDTH = SUMMARY_TREE_TITLE.length + 6;

function stripAnsi(text: string): string {
  return text.replace(/\u001b\[[0-9:;]*m/g, "");
}

function visibleLength(text: string): number {
  return [...stripAnsi(text)].length;
}

function tokensOf(text: string): string[] {
  return text.match(/\u001b\[[0-9:;]*m|[\s\S]/gu) ?? [];
}

function clipText(text: string, width: number): string {
  const limit = Math.max(0, Math.trunc(width));
  if (limit === 0) return "";
  if (visibleLength(text) <= limit) return text;
  if (limit === 1) return "…";
  let out = "";
  let count = 0;
  for (const token of tokensOf(text)) {
    if (token.startsWith("\u001b[")) {
      out += token;
      continue;
    }
    if (count >= limit - 1) break;
    out += token;
    count += 1;
  }
  return `${out}…`;
}

function wrapLine(text: string, width: number): string[] {
  const limit = Math.max(1, Math.trunc(width));
  if (visibleLength(text) <= limit) return [text];
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  const flush = (): void => {
    if (current !== "") {
      lines.push(current);
      current = "";
    }
  };
  for (const word of words) {
    const candidate = current === "" ? word : `${current} ${word}`;
    if (visibleLength(candidate) <= limit) {
      current = candidate;
      continue;
    }
    flush();
    if (visibleLength(word) <= limit) {
      current = word;
      continue;
    }
    let chunk = "";
    let chunkWidth = 0;
    let pendingAnsi = "";
    for (const token of tokensOf(word)) {
      if (token.startsWith("\u001b[")) {
        pendingAnsi += token;
        continue;
      }
      if (chunkWidth + 1 > limit) {
        lines.push(chunk);
        chunk = "";
        chunkWidth = 0;
      }
      chunk += pendingAnsi + token;
      pendingAnsi = "";
      chunkWidth += 1;
    }
    if (pendingAnsi !== "") chunk += pendingAnsi;
    current = chunk;
  }
  flush();
  return lines.length > 0 ? lines : [""];
}

function padToVisible(text: string, width: number): string {
  const deficit = width - visibleLength(text);
  return deficit > 0 ? `${text}${" ".repeat(deficit)}` : text;
}

function clipRows(
  lines: readonly string[],
  maxRows: number,
  width: number
): string[] {
  if (maxRows <= 0) return [];
  if (lines.length <= maxRows) return [...lines];
  if (maxRows === 1) return [clipText("…", width)];
  return [...lines.slice(0, maxRows - 1), clipText("…", width)];
}

function fieldLines(
  label: string,
  value: string,
  width: number,
  color: boolean,
  dim: (text: string) => string
): string[] {
  const prefixWidth = 13;
  if (width <= prefixWidth) {
    return wrapLine(`${label}: ${value}`, width);
  }
  const first = `  ${dim(label.padEnd(10))} `;
  const continuation = " ".repeat(prefixWidth);
  const chunks = wrapLine(value, width - prefixWidth);
  return chunks.map((chunk, index) =>
    index === 0 ? `${first}${chunk}` : `${continuation}${chunk}`
  );
}

function summaryLeftLines(
  selection: ProjectTreeSelection,
  preview: DesignPreview | undefined,
  width: number,
  color: boolean
): string[] {
  const bold = (text: string): string => paint(color, (x) => chalk.bold(x), text);
  const dim = (text: string): string => paint(color, (x) => chalk.dim(x), text);
  const rows: Array<[string, string]> = [
    ["Nombre", selection.projectName],
    ["Stack", stackLabel(selection, color)],
    ["Diseño", designSystemLabel(selection)],
    ["Dashboard", designDashboardLabel(selection)],
    ["Layout", layoutLabel(selection)],
    ["Git", selection.wantsGit === true ? "sí" : "no"],
    [
      "Skills",
      formatProjectSkillTargets(
        selection.projectSkillTargets ?? PROJECT_SKILL_TARGETS
      ),
    ],
    ["Destino", `./${selection.projectName}`],
  ];
  const lines: string[] = wrapLine("Resumen del proyecto", width).map(bold);
  lines.push("");
  for (const [label, value] of rows) {
    lines.push(...fieldLines(label, value, width, color, dim));
  }
  if (
    preview !== undefined &&
    selection.designSystem !== undefined &&
    selection.designSystem !== "none"
  ) {
    lines.push("");
    const card = renderDesignPreviewCard(preview, {
      columns: width,
      color,
      prefix: "  ",
    });
    for (const cardLine of card.split("\n")) {
      if (visibleLength(cardLine) <= width) {
        lines.push(cardLine);
      } else {
        lines.push(...wrapLine(cardLine, width));
      }
    }
  }
  return lines;
}

function renderTreeBox(
  treeLines: readonly string[],
  width: number,
  maxRows: number | undefined
): string[] {
  const w = Math.max(4, Math.trunc(width));
  const inner = Math.max(0, w - 4);
  const content: string[] = [];
  let top: string;
  if (w >= SUMMARY_TREE_MIN_WIDTH) {
    const fill = Math.max(0, w - SUMMARY_TREE_TITLE.length - 5);
    top = `┌─ ${SUMMARY_TREE_TITLE} ${"─".repeat(fill)}┐`;
  } else if (w >= 6) {
    const capacity = Math.max(1, w - 5);
    const chunks = wrapLine(SUMMARY_TREE_TITLE, capacity);
    const first = chunks[0] ?? "";
    const fill = Math.max(0, w - visibleLength(first) - 5);
    top = `┌─ ${first} ${"─".repeat(fill)}┐`;
    content.push(...chunks.slice(1));
  } else {
    top = `┌${"─".repeat(Math.max(0, w - 2))}┐`;
    content.push(...wrapLine(SUMMARY_TREE_TITLE, Math.max(1, inner)));
  }
  content.push(...treeLines);
  let rows = content;
  if (maxRows !== undefined) {
    const budget = Math.max(0, Math.trunc(maxRows));
    if (budget <= 0) return [];
    if (budget === 1) return [top];
    const maxContent = budget - 2;
    if (rows.length > maxContent) {
      if (maxContent <= 0) {
        rows = [];
      } else if (maxContent === 1) {
        rows = [clipText(`… (+${rows.length} más)`, inner)];
      } else {
        const keep = maxContent - 1;
        const remaining = rows.length - keep;
        rows = [
          ...rows.slice(0, keep),
          clipText(`… (+${remaining} más)`, inner),
        ];
      }
    }
  }
  const body = rows.map((line) => {
    const clipped = clipText(line, inner);
    return `│ ${padToVisible(clipped, inner)} │`;
  });
  const bottom = `└${"─".repeat(Math.max(0, w - 2))}┘`;
  return [top, ...body, bottom];
}

export function renderProjectSummaryCard(input: ProjectSummaryInput): string {
  const { selection } = input;
  const color = input.color ?? chalk.level > 0;
  const columns = Math.max(1, Math.trunc(input.columns ?? 80));
  const maxRows =
    input.rows === undefined ? undefined : Math.max(0, Math.trunc(input.rows));
  if (maxRows === 0) return "";
  const usable = Math.max(1, columns > 1 ? columns - 1 : columns);
  const treeLines = formatProjectTree(
    projectedTree(selection, { repoRoot: input.repoRoot })
  );
  const twoColumns =
    columns >= CHOICE_TWO_COLUMN_MIN_COLUMNS &&
    usable >= SUMMARY_LEFT_MIN + SUMMARY_COLUMN_GAP + SUMMARY_TREE_MIN_WIDTH;
  let lines: string[];
  if (twoColumns) {
    const ratioLeft = Math.floor(usable * 0.48);
    const maxLeft = usable - SUMMARY_COLUMN_GAP - SUMMARY_TREE_MIN_WIDTH;
    const leftWidth = Math.min(Math.max(ratioLeft, SUMMARY_LEFT_MIN), maxLeft);
    const rightWidth = usable - leftWidth - SUMMARY_COLUMN_GAP;
    let left = summaryLeftLines(selection, input.preview, leftWidth, color);
    if (maxRows !== undefined && left.length > maxRows) {
      left = clipRows(left, maxRows, leftWidth);
    }
    const box = renderTreeBox(treeLines, rightWidth, maxRows);
    const height = Math.max(left.length, box.length);
    const combined: string[] = [];
    for (let row = 0; row < height; row += 1) {
      const leftText = left[row] ?? "";
      const rightText = box[row] ?? "";
      if (rightText === "") {
        combined.push(leftText);
      } else {
        combined.push(
          `${padToVisible(leftText, leftWidth)}${" ".repeat(SUMMARY_COLUMN_GAP)}${rightText}`
        );
      }
    }
    lines = combined;
  } else {
    let left = summaryLeftLines(selection, input.preview, usable, color);
    let gap = left.length > 0 ? 1 : 0;
    let boxBudget = maxRows;
    if (maxRows !== undefined) {
      const minBox = Math.min(4, maxRows);
      const available = maxRows - minBox;
      if (left.length + gap > available) {
        gap = available >= 1 ? 1 : 0;
        const leftBudget = Math.max(0, available - gap);
        left = clipRows(left, leftBudget, usable);
      }
      boxBudget = Math.max(0, maxRows - left.length - gap);
      if (boxBudget === 0) gap = 0;
    }
    const box = renderTreeBox(treeLines, usable, boxBudget);
    lines = [
      ...left,
      ...(left.length > 0 && gap > 0 && box.length > 0 ? [""] : []),
      ...box,
    ];
  }
  return lines
    .slice(0, maxRows ?? lines.length)
    .map((line) => clipText(line, columns))
    .join("\n");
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
