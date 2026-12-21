/** Progress dots and live-selection line for interactive flow prompts. */
import chalk from "chalk";
import type { FlowAnswers, FlowStepId } from "./flow.js";
import { findDashboardApp, findTemplate } from "./templates.js";

const CREATE_STAGE: Record<FlowStepId, number> = {
  menu: 0,
  scope: 0,
  "backend-template": 1,
  "frontend-template": 1,
  "dashboard-app": 1,
  "design-system": 2,
  "design-dashboard": 2,
  "project-name": 3,
  "package-manager": 3,
  "layer-layout": 3,
  "flutter-org": 3,
  git: 3,
  "project-skills": 4,
  "project-skill-targets": 4,
  summary: 4,
  "global-skills": 4,
};

const CREATE_STAGES = 5;

function designSystemLabel(id: string): string {
  const template = findTemplate(id);
  return template?.name ?? id.toUpperCase();
}

function dashboardLabel(id: string, designSystem?: string): string {
  const system =
    designSystem !== undefined && designSystem !== "none"
      ? findTemplate(designSystem)
      : undefined;
  if (system !== undefined) {
    return findDashboardApp(system, id)?.label ?? id;
  }
  return id;
}

export function progressDots(
  total: number,
  index: number,
  color = chalk.level > 0
): string {
  const accent = color ? chalk.hex("#FFAFA5") : (text: string): string => text;
  const dim = color ? chalk.dim : (text: string): string => text;
  return Array.from({ length: Math.max(1, total) }, (_, position) => {
    if (position < index) return "●";
    if (position === index) return accent("●");
    return "○";
  }).join(dim(" ─ "));
}

export function liveSelectionLine(
  answers: Readonly<FlowAnswers>,
  color = chalk.level > 0
): string | null {
  const parts: string[] = [];
  if (answers.projectName !== undefined) {
    parts.push(`proyecto: ${answers.projectName}`);
  }
  if (answers.backendTemplate !== undefined) {
    parts.push(`backend: ${answers.backendTemplate.name}`);
  }
  if (answers.frontendTemplate !== undefined) {
    parts.push(`frontend: ${answers.frontendTemplate.name}`);
  }
  if (answers.template !== undefined) {
    parts.push(`template: ${answers.template.name}`);
  }
  if (answers.designSystem !== undefined && answers.designSystem !== "none") {
    parts.push(`diseño: ${designSystemLabel(answers.designSystem)}`);
  }
  if (answers.designDashboard !== undefined && answers.designDashboard !== "none") {
    parts.push(
      `dashboard: ${dashboardLabel(answers.designDashboard, answers.designSystem)}`
    );
  }
  if (answers.dashboardApp !== undefined) {
    parts.push(
      `app: ${dashboardLabel(answers.dashboardApp, answers.template?.folder.toLowerCase())}`
    );
  }
  if (answers.packageManager !== undefined) {
    parts.push(`pm: ${answers.packageManager}`);
  }
  if (parts.length === 0) return null;
  const text = parts.join(" · ");
  return color && chalk.level > 0 ? chalk.dim(text) : text;
}

export interface FlowChromeInput {
  step: FlowStepId;
  answers: Readonly<FlowAnswers>;
  color?: boolean;
}

export function renderFlowChrome(input: FlowChromeInput): string {
  const color = input.color ?? chalk.level > 0;
  if (input.answers.action === undefined) return "";
  if (input.step === "menu" || input.step === "scope") {
    return `  ${progressDots(CREATE_STAGES, 0, color)}`;
  }
  const stage = CREATE_STAGE[input.step] ?? 0;
  const lines = [`  ${progressDots(CREATE_STAGES, stage, color)}`];
  const live = liveSelectionLine(input.answers, color);
  if (live !== null) lines.push(`  ${live}`);
  return lines.join("\n");
}
