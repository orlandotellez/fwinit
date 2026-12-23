/**
 * Shared step descriptors and serialized-answer validation for the project
 * creation flow, used by the studio API and derived from the CLI prompt builders.
 */
import {
  FLUTTER_ORG_DEFAULT,
  checkOrg,
  normalizeOrg,
} from "../flutter-naming.js";
import {
  answerFor,
  FLOW_STEP_ORDER,
  planSteps,
  PROJECT_SKILL_TARGETS,
  type FlowAnswers,
  type FlowStepId,
  type MenuAction,
  type ProjectSkillTarget,
} from "../flow.js";
import { localRepoRoot } from "../downloader.js";
import { MAIN_MENU_OPTIONS } from "../main-menu.js";
import type { PackageManager } from "../utils.js";
import { readDesignPreview } from "../design-preview.js";
import {
  buildDashboardAppChoices,
  buildDesignDashboardChoices,
  buildPackageManagerChoices,
  buildProjectDesignSystemChoices,
  buildProjectSkillTargetChoices,
  buildScopeChoices,
  buildTemplateChoices,
  dashboardAppTitle,
  designDashboardTitle,
  FLUTTER_ORG_MESSAGE,
  GIT_MESSAGE,
  GLOBAL_SKILLS_MESSAGE,
  layerLayoutMessage,
  PACKAGE_MANAGER_TITLE,
  PROJECT_DESIGN_SYSTEM_TITLE,
  PROJECT_NAME_MESSAGE,
  PROJECT_SKILL_TARGETS_TITLE,
  PROJECT_SKILLS_MESSAGE,
  SCOPE_PROMPT_TITLE,
  SUMMARY_MESSAGE,
  templatePromptTitle,
  type ProjectScope,
} from "../prompts.js";
import {
  findDashboardApp,
  findTemplate,
  getDesignSystemTemplates,
  isDashboardTemplate,
  type Template,
} from "../templates.js";
import { resolveResourcesRoot } from "./resources.js";

export type FlowStepKind = "list" | "confirm" | "input" | "checkbox";

export interface FlowStepChoice {
  value: string;
  label: string;
  hint?: string;
}

export interface FlowStepDescriptor {
  id: FlowStepId;
  kind: FlowStepKind;
  message: string;
  help?: string;
  placeholder?: string;
  choices?: FlowStepChoice[];
  default?: unknown;
  canGoBack: boolean;
}

export interface CreationStepResult {
  step: FlowStepDescriptor | null;
  ready: boolean;
  plan: FlowStepId[];
  answers: Record<string, unknown>;
}

export class FlowAnswersError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FlowAnswersError";
  }
}

const ANSI = /\u001b\[[0-9:;]*m/g;
const SCOPE_VALUES: readonly ProjectScope[] = ["fullstack", "backend", "frontend"];
const PACKAGE_MANAGERS: readonly PackageManager[] = ["npm", "pnpm", "bun"];

function stripAnsi(text: string): string {
  return text.replace(ANSI, "");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function slugOf(template: Template): string {
  return template.folder.toLowerCase();
}

function parseTemplateField(
  raw: unknown,
  field: string,
  expectedLayer?: "backend" | "frontend"
): Template | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string" || raw.trim() === "") {
    throw new FlowAnswersError(`El campo ${field} debe ser un template válido.`);
  }
  const template = findTemplate(raw);
  if (template === undefined) {
    throw new FlowAnswersError(`Template inválido: ${raw}`);
  }
  if (expectedLayer !== undefined && template.layer !== expectedLayer) {
    throw new FlowAnswersError(
      `El template "${slugOf(template)}" no es de ${expectedLayer}.`
    );
  }
  if (field === "frontendTemplate" && isDashboardTemplate(template)) {
    throw new FlowAnswersError(
      `Frontend "${slugOf(template)}" no está disponible para fullstack.`
    );
  }
  return template;
}

function parseBooleanField(raw: unknown, message: string): boolean | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "boolean") throw new FlowAnswersError(message);
  return raw;
}

function parseSkillTargets(raw: unknown): ProjectSkillTarget[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) {
    throw new FlowAnswersError("Los destinos de skills deben ser una lista.");
  }
  const selected = new Set<ProjectSkillTarget>();
  for (const entry of raw) {
    if (
      typeof entry !== "string" ||
      !PROJECT_SKILL_TARGETS.includes(entry as ProjectSkillTarget)
    ) {
      throw new FlowAnswersError(`Destino de skills inválido: ${String(entry)}`);
    }
    selected.add(entry as ProjectSkillTarget);
  }
  return PROJECT_SKILL_TARGETS.filter((target) => selected.has(target));
}

function parseScope(raw: unknown): ProjectScope | undefined {
  if (raw === undefined) return undefined;
  if (
    typeof raw !== "string" ||
    !SCOPE_VALUES.includes(raw as ProjectScope)
  ) {
    throw new FlowAnswersError(
      `Scope inválido: ${String(raw)}. Usá: fullstack, backend o frontend.`
    );
  }
  return raw as ProjectScope;
}

function parsePackageManager(raw: unknown): PackageManager | undefined {
  if (raw === undefined) return undefined;
  if (
    typeof raw !== "string" ||
    !PACKAGE_MANAGERS.includes(raw as PackageManager)
  ) {
    throw new FlowAnswersError(
      `Package manager inválido: ${String(raw)}. Usá: npm, pnpm o bun.`
    );
  }
  return raw as PackageManager;
}

function parseProjectName(raw: unknown): string | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string") {
    throw new FlowAnswersError("El nombre del proyecto debe ser texto.");
  }
  const name = raw.trim();
  if (name === "") throw new FlowAnswersError("El nombre no puede estar vacío");
  if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
    throw new FlowAnswersError(
      "Solo letras, números, guiones y guiones bajos"
    );
  }
  return name;
}

function pickField(raw: Record<string, unknown>, keys: readonly string[]): unknown {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(raw, key) && raw[key] !== undefined) {
      return raw[key];
    }
  }
  return undefined;
}

export function parseFlowAnswers(
  raw: unknown,
  resourcesRoot?: string
): FlowAnswers {
  if (!isRecord(raw)) {
    throw new FlowAnswersError("Las respuestas deben ser un objeto.");
  }
  const answers: FlowAnswers = {};
  const actionRaw = pickField(raw, ["action"]);
  if (actionRaw !== undefined) {
    if (actionRaw !== "project") {
      throw new FlowAnswersError(
        `Acción inválida para crear un proyecto: ${String(actionRaw)}`
      );
    }
    answers.action = actionRaw as MenuAction;
  }
  const scope = parseScope(pickField(raw, ["scope"]));
  answers.scope = scope;
  let templateRaw = pickField(raw, ["template"]);
  let backendRaw = pickField(raw, ["backendTemplate"]);
  let frontendRaw = pickField(raw, ["frontendTemplate"]);
  if (scope === "fullstack") {
    if (backendRaw === undefined) backendRaw = pickField(raw, ["backend-template"]);
    if (frontendRaw === undefined) frontendRaw = pickField(raw, ["frontend-template"]);
  } else {
    const singleBackend = pickField(raw, ["backend-template"]);
    const singleFrontend = pickField(raw, ["frontend-template"]);
    if (templateRaw === undefined) {
      if (singleBackend !== undefined) templateRaw = singleBackend;
      else if (singleFrontend !== undefined) templateRaw = singleFrontend;
    }
  }
  if (templateRaw !== undefined) {
    answers.template = parseTemplateField(templateRaw, "template");
  }
  if (backendRaw !== undefined) {
    answers.backendTemplate = parseTemplateField(
      backendRaw,
      "backendTemplate",
      "backend"
    );
  }
  if (frontendRaw !== undefined) {
    answers.frontendTemplate = parseTemplateField(
      frontendRaw,
      "frontendTemplate",
      "frontend"
    );
  }
  if (
    answers.scope !== undefined &&
    answers.template !== undefined &&
    answers.scope !== "fullstack" &&
    answers.template.layer !== answers.scope
  ) {
    throw new FlowAnswersError(
      `El template "${slugOf(answers.template)}" no corresponde al alcance "${answers.scope}".`
    );
  }
  const designSystemRaw = pickField(raw, ["designSystem", "design-system"]);
  if (designSystemRaw !== undefined) {
    if (typeof designSystemRaw !== "string" || designSystemRaw.trim() === "") {
      throw new FlowAnswersError("El sistema de diseño debe ser texto.");
    }
    const normalized = designSystemRaw.trim().toLowerCase();
    if (normalized === "none") {
      answers.designSystem = "none";
    } else {
      const template = findTemplate(normalized);
      if (template === undefined || !isDashboardTemplate(template)) {
        throw new FlowAnswersError(
          `Sistema de diseño inválido: ${designSystemRaw}`
        );
      }
      answers.designSystem = slugOf(template);
    }
  }
  const designDashboardRaw = pickField(raw, ["designDashboard", "design-dashboard"]);
  if (designDashboardRaw !== undefined) {
    if (
      typeof designDashboardRaw !== "string" ||
      designDashboardRaw.trim() === ""
    ) {
      throw new FlowAnswersError("El dashboard de ejemplo debe ser texto.");
    }
    const normalized = designDashboardRaw.trim().toLowerCase();
    if (normalized === "none") {
      answers.designDashboard = "none";
    } else {
      const system =
        answers.designSystem !== undefined && answers.designSystem !== "none"
          ? findTemplate(answers.designSystem)
          : undefined;
      if (system === undefined || !isDashboardTemplate(system)) {
        throw new FlowAnswersError(
          "Un dashboard de ejemplo necesita un sistema de diseño."
        );
      }
      const app = findDashboardApp(system, normalized);
      if (app === undefined) {
        throw new FlowAnswersError(
          `Dashboard inválido para ${answers.designSystem}: ${designDashboardRaw}`
        );
      }
      answers.designDashboard = app.slug;
    }
  }
  const dashboardAppRaw = pickField(raw, ["dashboardApp", "dashboard-app"]);
  if (dashboardAppRaw !== undefined) {
    if (
      typeof dashboardAppRaw !== "string" ||
      dashboardAppRaw.trim() === ""
    ) {
      throw new FlowAnswersError("La app de dashboard debe ser texto.");
    }
    const template = answers.template;
    if (template === undefined || !isDashboardTemplate(template)) {
      throw new FlowAnswersError(
        "La app de dashboard requiere un template de dashboard."
      );
    }
    const app = findDashboardApp(template, dashboardAppRaw.trim().toLowerCase());
    if (app === undefined) {
      throw new FlowAnswersError(
        `App de dashboard inválida: ${dashboardAppRaw}`
      );
    }
    answers.dashboardApp = app.slug;
  }
  answers.projectName = parseProjectName(
    pickField(raw, ["projectName", "project-name", "name"])
  );
  answers.packageManager = parsePackageManager(
    pickField(raw, ["packageManager", "package-manager"])
  );
  answers.layerLayout = parseBooleanField(
    pickField(raw, ["layerLayout", "layer-layout"]),
    "El layout de capa debe ser booleano."
  );
  const orgRaw = pickField(raw, ["org", "flutter-org"]);
  if (orgRaw !== undefined) {
    if (typeof orgRaw !== "string" || orgRaw.trim() === "") {
      throw new FlowAnswersError("La organización debe ser texto.");
    }
    const check = checkOrg(orgRaw);
    if (check !== true) throw new FlowAnswersError(check);
    answers.org = normalizeOrg(orgRaw);
  }
  answers.git = parseBooleanField(
    pickField(raw, ["git"]),
    "La opción de git debe ser booleana."
  );
  answers.projectSkills = parseBooleanField(
    pickField(raw, ["projectSkills", "project-skills"]),
    "La opción de skills debe ser booleana."
  );
  answers.projectSkillTargets = parseSkillTargets(
    pickField(raw, ["projectSkillTargets", "project-skill-targets"])
  );
  answers.globalSkills = parseBooleanField(
    pickField(raw, ["globalSkills", "global-skills"]),
    "La opción de skills globales debe ser booleana."
  );
  return answers;
}

export function serializeFlowAnswers(
  answers: Readonly<FlowAnswers>
): Record<string, unknown> {
  const serialized: Record<string, unknown> = {};
  if (answers.action !== undefined) serialized.action = answers.action;
  if (answers.scope !== undefined) serialized.scope = answers.scope;
  if (answers.template !== undefined) serialized.template = slugOf(answers.template);
  if (answers.backendTemplate !== undefined) {
    serialized.backendTemplate = slugOf(answers.backendTemplate);
  }
  if (answers.frontendTemplate !== undefined) {
    serialized.frontendTemplate = slugOf(answers.frontendTemplate);
  }
  if (answers.designSystem !== undefined) serialized.designSystem = answers.designSystem;
  if (answers.designDashboard !== undefined) {
    serialized.designDashboard = answers.designDashboard;
  }
  if (answers.dashboardApp !== undefined) serialized.dashboardApp = answers.dashboardApp;
  if (answers.projectName !== undefined) serialized.projectName = answers.projectName;
  if (answers.packageManager !== undefined) {
    serialized.packageManager = answers.packageManager;
  }
  if (answers.layerLayout !== undefined) serialized.layerLayout = answers.layerLayout;
  if (answers.org !== undefined) serialized.org = answers.org;
  if (answers.git !== undefined) serialized.git = answers.git;
  if (answers.projectSkills !== undefined) serialized.projectSkills = answers.projectSkills;
  if (answers.projectSkillTargets !== undefined) {
    serialized.projectSkillTargets = [...answers.projectSkillTargets];
  }
  if (answers.globalSkills !== undefined) serialized.globalSkills = answers.globalSkills;
  return serialized;
}

export function planCreationSteps(answers: Readonly<FlowAnswers>): FlowStepId[] {
  const scope = answers.scope;
  const steps = planSteps({
    action: "project",
    scope,
    isFullStack: scope === "fullstack",
    template: answers.template,
    projectName: answers.projectName,
    projectSkills: answers.projectSkills,
    flags: {
      pm: answers.packageManager,
      layerLayout: answers.layerLayout,
      org: answers.org,
      backendTemplate: answers.backendTemplate?.folder.toLowerCase(),
      frontendTemplate: answers.frontendTemplate?.folder.toLowerCase(),
      designSystem: answers.designSystem,
      designDashboard: answers.designDashboard,
      app: answers.dashboardApp,
    },
  });
  return steps.filter((step) => {
    if (step === "menu" || step === "global-skills") return false;
    if (step === "summary") return true;
    return answerFor(step, answers) === undefined;
  });
}

function hasPreviousAnswer(
  step: FlowStepId,
  answers: Readonly<FlowAnswers>
): boolean {
  const index = FLOW_STEP_ORDER.indexOf(step);
  if (index <= 0) return false;
  return FLOW_STEP_ORDER.slice(0, index).some(
    (previous) => answerFor(previous, answers) !== undefined
  );
}

function serializeStepValue(step: FlowStepId, value: unknown): unknown {
  if (value === undefined) return undefined;
  if (
    step === "menu" ||
    step === "scope" ||
    step === "design-system" ||
    step === "design-dashboard" ||
    step === "dashboard-app" ||
    step === "project-name" ||
    step === "package-manager" ||
    step === "layer-layout" ||
    step === "flutter-org" ||
    step === "git" ||
    step === "project-skills" ||
    step === "global-skills"
  ) {
    return value;
  }
  if (
    step === "backend-template" ||
    step === "frontend-template"
  ) {
    if (typeof value === "object" && value !== null && "folder" in value) {
      return slugOf(value as Template);
    }
    return value;
  }
  if (step === "project-skill-targets") {
    return Array.isArray(value) ? [...value] : value;
  }
  return value;
}

function defaultForStep(step: FlowStepId, answers: Readonly<FlowAnswers>): unknown {
  const previous = serializeStepValue(step, answerFor(step, answers));
  if (previous !== undefined) return previous;
  switch (step) {
    case "package-manager":
      return "pnpm";
    case "layer-layout":
      return true;
    case "flutter-org":
      return FLUTTER_ORG_DEFAULT;
    case "git":
      return true;
    case "project-skills":
      return true;
    case "project-skill-targets":
      return [...PROJECT_SKILL_TARGETS];
    case "summary":
      return true;
    case "global-skills":
      return false;
    default:
      return undefined;
  }
}

function choicesFromItems(
  step: FlowStepId,
  items: ReadonlyArray<{ value: unknown; label: string; detail: readonly string[] }>
): FlowStepChoice[] {
  return items.map((item) => {
    const serialized = serializeStepValue(step, item.value);
    const choice: FlowStepChoice = {
      value: typeof serialized === "string" ? serialized : String(serialized),
      label: stripAnsi(item.label),
    };
    if (item.detail.length > 0) {
      choice.hint = stripAnsi(item.detail.join("\n"));
    }
    return choice;
  });
}

export async function describeFlowStep(
  step: FlowStepId,
  answers: Readonly<FlowAnswers>,
  options: { canGoBack?: boolean; resourcesRoot?: string } = {}
): Promise<FlowStepDescriptor> {
  const canGoBack =
    options.canGoBack ?? hasPreviousAnswer(step, answers);
  const defaultFor = defaultForStep(step, answers);
  const base = (
    kind: FlowStepKind,
    message: string,
    extra: Partial<FlowStepDescriptor> = {}
  ): FlowStepDescriptor => {
    const descriptor: FlowStepDescriptor = {
      id: step,
      kind,
      message,
      canGoBack,
    };
    if (extra.help !== undefined) descriptor.help = extra.help;
    if (extra.placeholder !== undefined) descriptor.placeholder = extra.placeholder;
    if (extra.choices !== undefined) descriptor.choices = extra.choices;
    if (defaultFor !== undefined) descriptor.default = defaultFor;
    return descriptor;
  };

  switch (step) {
    case "menu": {
      const choices: FlowStepChoice[] = MAIN_MENU_OPTIONS.map((option) => ({
        value: option.action,
        label: option.name,
        hint: [option.description, "", ...option.bullets].join("\n"),
      }));
      return base("list", "¿Qué querés hacer?", { choices });
    }
    case "scope":
      return base("list", SCOPE_PROMPT_TITLE, {
        choices: choicesFromItems("scope", buildScopeChoices()),
      });
    case "backend-template":
    case "frontend-template": {
      const layer = step === "backend-template" ? "backend" : "frontend";
      return base("list", templatePromptTitle(layer), {
        choices: choicesFromItems(step, buildTemplateChoices(layer)),
      });
    }
    case "design-system": {
      const repoRoot =
        options.resourcesRoot !== undefined
          ? resolveResourcesRoot(options.resourcesRoot) ?? undefined
          : localRepoRoot();
      const templates = getDesignSystemTemplates(options.resourcesRoot);
      const previews = await Promise.all(
        templates.map((template) => readDesignPreview(repoRoot, template))
      );
      const entries = templates.map((template, index) => ({
        template,
        preview: previews[index],
      }));
      return base("list", PROJECT_DESIGN_SYSTEM_TITLE, {
        choices: choicesFromItems(
          "design-system",
          buildProjectDesignSystemChoices(entries)
        ),
      });
    }
    case "design-dashboard": {
      const system =
        answers.designSystem !== undefined && answers.designSystem !== "none"
          ? findTemplate(answers.designSystem)
          : undefined;
      if (system === undefined || !isDashboardTemplate(system)) {
        throw new FlowAnswersError(
          "No hay un sistema de diseño seleccionado para el dashboard de ejemplo."
        );
      }
      return base("list", designDashboardTitle(system), {
        choices: choicesFromItems(
          "design-dashboard",
          buildDesignDashboardChoices(system)
        ),
      });
    }
    case "dashboard-app": {
      const template = answers.template;
      if (template === undefined || !isDashboardTemplate(template)) {
        throw new FlowAnswersError(
          "No hay un template de dashboard seleccionado."
        );
      }
      return base("list", dashboardAppTitle(template), {
        choices: choicesFromItems(
          "dashboard-app",
          buildDashboardAppChoices(template)
        ),
      });
    }
    case "project-name":
      return base("input", PROJECT_NAME_MESSAGE, { placeholder: "mi-proyecto" });
    case "package-manager":
      return base("list", PACKAGE_MANAGER_TITLE, {
        choices: choicesFromItems(
          "package-manager",
          buildPackageManagerChoices()
        ),
      });
    case "layer-layout": {
      const layer =
        answers.template?.layer ??
        (answers.scope === "frontend" ? "frontend" : "backend");
      return base("confirm", layerLayoutMessage(layer));
    }
    case "flutter-org":
      return base("input", FLUTTER_ORG_MESSAGE, {
        placeholder: FLUTTER_ORG_DEFAULT,
      });
    case "git":
      return base("confirm", GIT_MESSAGE);
    case "project-skills":
      return base("confirm", PROJECT_SKILLS_MESSAGE);
    case "project-skill-targets":
      return base("checkbox", PROJECT_SKILL_TARGETS_TITLE, {
        choices: choicesFromItems(
          "project-skill-targets",
          buildProjectSkillTargetChoices()
        ),
      });
    case "summary":
      return base("confirm", SUMMARY_MESSAGE);
    case "global-skills":
      return base("confirm", GLOBAL_SKILLS_MESSAGE);
  }
}

export async function nextCreationStep(
  answers: FlowAnswers,
  options: { resourcesRoot?: string } = {}
): Promise<CreationStepResult> {
  const plan = planCreationSteps(answers);
  const next = plan[0];
  const serialized = serializeFlowAnswers(answers);
  if (next === undefined || next === "summary") {
    return { step: null, ready: true, plan, answers: serialized };
  }
  const step = await describeFlowStep(next, answers, {
    canGoBack: hasPreviousAnswer(next, answers),
    resourcesRoot: options.resourcesRoot,
  });
  return { step, ready: false, plan, answers: serialized };
}
