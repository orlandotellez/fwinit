/**
 * Compact stepper, breadcrumb and live-selection renderer for interactive
 * prompts, driven by the real flow plan and the answers already collected.
 */
import chalk from "chalk";
import { FLOW_STEP_ORDER, type FlowAnswers, type FlowStepId, type MenuAction } from "./flow.js";
import { findDashboardApp, findTemplate } from "./templates.js";

const STEP_LABELS: Record<FlowStepId, string> = {
  menu: "Menú",
  scope: "Alcance",
  "backend-template": "Backend",
  "frontend-template": "Frontend",
  "design-system": "Diseño",
  "design-dashboard": "Dashboard",
  "dashboard-app": "App",
  "project-name": "Nombre",
  "package-manager": "Package manager",
  "layer-layout": "Layout",
  "flutter-org": "Organización",
  git: "Git",
  summary: "Resumen",
  "global-skills": "Skills globales",
};

const ACTION_LABELS: Record<MenuAction, string> = {
  project: "Crear proyecto",
  design: "Instalar Sistema de diseño",
  skills: "Instalar Skills",
  studio: "Abrir Studio",
};

const SCOPE_LABELS: Record<string, string> = {
  fullstack: "Full stack",
  backend: "Solo backend",
  frontend: "Solo frontend",
};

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

function trailSegments(
  answers: Readonly<FlowAnswers>,
  currentStep: FlowStepId
): string[] {
  if (currentStep === "menu") return [];
  const segments: string[] = [];
  if (answers.action !== undefined) {
    segments.push(ACTION_LABELS[answers.action]);
  }
  if (answers.scope !== undefined && currentStep !== "scope") {
    segments.push(SCOPE_LABELS[answers.scope] ?? answers.scope);
  }
  if (
    answers.backendTemplate !== undefined &&
    currentStep !== "backend-template"
  ) {
    segments.push(answers.backendTemplate.name);
  }
  if (
    answers.frontendTemplate !== undefined &&
    currentStep !== "frontend-template"
  ) {
    segments.push(answers.frontendTemplate.name);
  }
  if (answers.template !== undefined && currentStep !== "frontend-template" && currentStep !== "backend-template") {
    segments.push(answers.template.name);
  }
  if (answers.designSystem !== undefined && currentStep !== "design-system") {
    segments.push(
      answers.designSystem === "none"
        ? "Ninguno"
        : designSystemLabel(answers.designSystem)
    );
  }
  if (
    answers.designDashboard !== undefined &&
    currentStep !== "design-dashboard"
  ) {
    segments.push(
      answers.designDashboard === "none"
        ? "Sin dashboard"
        : dashboardLabel(answers.designDashboard, answers.designSystem)
    );
  }
  if (answers.dashboardApp !== undefined && currentStep !== "dashboard-app") {
    segments.push(
      dashboardLabel(answers.dashboardApp, answers.template?.folder.toLowerCase())
    );
  }
  if (answers.projectName !== undefined && currentStep !== "project-name") {
    segments.push(answers.projectName);
  }
  if (answers.packageManager !== undefined && currentStep !== "package-manager") {
    segments.push(answers.packageManager);
  }
  if (answers.layerLayout !== undefined && currentStep !== "layer-layout") {
    segments.push(answers.layerLayout ? "carpeta de capa" : "raíz");
  }
  if (answers.org !== undefined && currentStep !== "flutter-org") {
    segments.push(answers.org);
  }
  if (answers.git !== undefined && currentStep !== "git") {
    segments.push(answers.git ? "git" : "sin git");
  }
  if (answers.globalSkills !== undefined && currentStep !== "global-skills") {
    segments.push(answers.globalSkills ? "skills globales" : "sin skills globales");
  }
  return segments;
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
  plan: readonly FlowStepId[];
  answers: Readonly<FlowAnswers>;
  color?: boolean;
}

export function renderFlowChrome(input: FlowChromeInput): string {
  const color = input.color ?? chalk.level > 0;
  const accent = (text: string): string =>
    color && chalk.level > 0 ? chalk.hex("#FFAFA5")(text) : text;
  const dim = (text: string): string =>
    color && chalk.level > 0 ? chalk.dim(text) : text;

  const basePlan = input.plan.length > 0 ? input.plan : [input.step];
  const plan = basePlan.includes(input.step)
    ? basePlan
    : [...basePlan, input.step].sort(
        (a, b) => FLOW_STEP_ORDER.indexOf(a) - FLOW_STEP_ORDER.indexOf(b)
      );
  const index = Math.max(0, plan.indexOf(input.step));
  const dots = plan
    .map((_, position) => {
      if (position === index) return accent("●");
      if (position < index) return "●";
      return "○";
    })
    .join(dim(" ─ "));
  const progress = `(${index + 1}/${plan.length})`;

  const segments = trailSegments(input.answers, input.step);
  const currentLabel = STEP_LABELS[input.step] ?? input.step;
  if (segments[segments.length - 1] !== currentLabel) {
    segments.push(currentLabel);
  }
  const breadcrumb = segments.join(" › ");
  const lines = [`  ${dots}  ${progress} · ${breadcrumb}`];
  const live = liveSelectionLine(input.answers, color);
  if (live !== null) lines.push(`  ${live}`);
  return lines.join("\n");
}
