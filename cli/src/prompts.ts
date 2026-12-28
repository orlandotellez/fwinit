/**
 * Interactive prompts for the CLI: choice panel data builders, panel-backed
 * selection prompts and the inquirer confirm/input prompts kept as they were.
 */
import inquirer from "inquirer";
import {
  getDesignSystemTemplates,
  getFullStackFrontendTemplates,
  getTemplatesByLayer,
  type Template,
  type TemplateLayer,
} from "./templates.js";
import type { PackageManager } from "./utils.js";
import type { GlobalTarget } from "./global-skills.js";
import {
  PROJECT_SKILL_TARGETS,
  type MenuAction,
  type ProjectSkillTarget,
  type StepResult,
} from "./flow.js";
import { promptMainMenu } from "./main-menu.js";
import { createQuitError, promptKeyAction } from "./quit.js";
import {
  FLUTTER_ORG_DEFAULT,
  checkOrg,
  normalizeOrg,
} from "./flutter-naming.js";
import { brandTheme } from "./menu.js";
import { appBadge, formatBadge, templateBadge } from "./badges.js";
import {
  dashboardAppPurpose,
  designPreviewDetailLines,
  readDesignPreview,
  type DesignPreview,
} from "./design-preview.js";
import { localRepoRoot } from "./downloader.js";
import {
  promptChoice,
  promptMultiChoiceStep,
  type ChoiceItem,
} from "./choice-menu.js";

export const SCOPE_PROMPT_TITLE = "¿Qué tipo de proyecto querés crear?";

export function templatePromptTitle(layer: TemplateLayer): string {
  return layer === "backend"
    ? "¿Qué backend querés usar?"
    : "¿Qué frontend querés usar?";
}

export const PROJECT_DESIGN_SYSTEM_TITLE = "¿Qué sistema de diseño querés usar?";

export function designDashboardTitle(template: Template): string {
  return `¿Querés descargar un dashboard de ejemplo de ${template.name}?`;
}

export function dashboardAppTitle(template: Template): string {
  return `¿Qué app de ${template.name} querés crear?`;
}

export const PROJECT_NAME_MESSAGE = "Nombre del proyecto:";
export const ADOPT_PATH_MESSAGE =
  "Ruta del proyecto a integrar (Enter usa la ruta actual):";
export const PACKAGE_MANAGER_TITLE = "¿Qué package manager querés usar?";

export function layerLayoutMessage(layer: TemplateLayer): string {
  return layer === "backend"
    ? "¿Empaquetar el código del template en una carpeta backend/?"
    : "¿Empaquetar el código del template en una carpeta frontend/?";
}

export const FLUTTER_ORG_MESSAGE =
  "Organización para el bundle id (reverse-domain, ej. com.example):";
export const GIT_MESSAGE = "¿Inicializar un repositorio git?";
export const PROJECT_SKILLS_MESSAGE = "¿Querés que el proyecto incluya las Skills?";
export const PROJECT_SKILL_TARGETS_TITLE =
  "¿Para qué agentes querés incluir las Skills en el proyecto?";
export const SUMMARY_MESSAGE = "¿Crear el proyecto?";
export const GLOBAL_SKILLS_MESSAGE =
  "¿Instalar las skills también globalmente (OpenCode/Pi/Gentle Shell/Agent Skills)?";

export type ProjectScope =
  | "fullstack"
  | "backend"
  | "frontend"
  | "design"
  | "skills"
  | "studio";

export interface PanelPromptOptions {
  color?: boolean;
  size?: () => { columns: number; rows: number };
  renderFrame?: (lines: readonly string[]) => void;
}

export interface PromptOptions<T> extends PanelPromptOptions {
  defaultValue?: T;
  canGoBack?: boolean;
  repoRoot?: string;
}

function isAbortPromptError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortPromptError";
}

type RawPromptModule = (
  questions: unknown
) => Promise<Record<string, unknown>>;

async function promptWithBack<T>(
  config: Record<string, unknown> & { name: string }
): Promise<StepResult<T>> {
  const controller = new AbortController();
  const promptModule = inquirer.createPromptModule({
    signal: controller.signal,
  }) as unknown as RawPromptModule;
  let quitRequested = false;
  const acceptsLiteralLetters = config.type === "input" || config.type === "password" || config.type === "number";
  const onKeypress = (input: string, key?: { name?: string; ctrl?: boolean }): void => {
    const action = promptKeyAction(acceptsLiteralLetters, input, key);
    if (action === "escape") controller.abort();
    if (action === "quit") {
      quitRequested = true;
      controller.abort();
    }
  };
  process.stdin.on("keypress", onKeypress);
  try {
    const answers = await promptModule([config]);
    return { kind: "value", value: answers[config.name] as T };
  } catch (error) {
    if (isAbortPromptError(error)) {
      if (quitRequested) throw createQuitError();
      return { kind: "back" };
    }
    throw error;
  } finally {
    process.stdin.removeListener("keypress", onKeypress);
  }
}

export interface MenuPromptOptions extends PromptOptions<MenuAction> {}

export async function selectMenuAction(
  options: MenuPromptOptions = {}
): Promise<StepResult<MenuAction>> {
  return promptMainMenu({
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export function buildScopeChoices(): ChoiceItem<ProjectScope>[] {
  return [
    {
      value: "fullstack",
      label: "Full stack",
      detail: [
        "Crea un monorepo con backend/ + frontend/ en el mismo proyecto.",
        "",
        "Te pregunta primero el backend y después el frontend.",
        "Después: sistema de diseño del proyecto y dashboard de ejemplo opcionales.",
      ],
    },
    {
      value: "backend",
      label: "Solo backend",
      detail: [
        "Crea solo la API en backend/ (o en la raíz según el layout).",
        "",
        "Te pregunta el template backend, el nombre, el package manager y el layout.",
      ],
    },
    {
      value: "frontend",
      label: "Solo frontend",
      detail: [
        "Crea solo la app en frontend/ (o en la raíz según el layout).",
        "",
        "Te pregunta el template frontend y el nombre.",
        "Después: sistema de diseño del proyecto y dashboard de ejemplo opcionales.",
      ],
    },
  ];
}

export async function selectScope(
  options: PromptOptions<ProjectScope> = {}
): Promise<StepResult<ProjectScope>> {
  return promptChoice<ProjectScope>({
    title: SCOPE_PROMPT_TITLE,
    items: buildScopeChoices(),
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export function buildTemplateChoices(
  layer: TemplateLayer
): ChoiceItem<Template>[] {
  const templates =
    layer === "frontend"
      ? getFullStackFrontendTemplates()
      : getTemplatesByLayer(layer);
  return templates.map((template) => ({
    value: template,
    label: formatBadge(templateBadge(template)),
    detail: [
      template.description,
      "",
      `Runtime: ${template.runtime} · Capa: ${template.layer}`,
      "",
      layer === "backend"
        ? "Crea la API del proyecto."
        : "Después se pregunta el sistema de diseño del proyecto y un dashboard de ejemplo opcional.",
    ],
  }));
}

export async function selectTemplateFromLayer(
  layer: TemplateLayer,
  options: PromptOptions<Template> = {}
): Promise<StepResult<Template>> {
  return promptChoice<Template>({
    title: templatePromptTitle(layer),
    items: buildTemplateChoices(layer),
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export interface DesignSystemChoiceEntry {
  template: Template;
  preview: DesignPreview;
}

export function buildDesignSystemChoices(
  entries: readonly DesignSystemChoiceEntry[]
): ChoiceItem<Template>[] {
  return entries.map(({ template, preview }) => ({
    value: template,
    label: formatBadge(templateBadge(template)),
    detail: designPreviewDetailLines(preview),
  }));
}

export function buildProjectDesignSystemChoices(
  entries: readonly DesignSystemChoiceEntry[]
): ChoiceItem<string>[] {
  return [
    {
      value: "none",
      label: "Ninguno",
      detail: [
        "No copia ningún sistema de diseño al proyecto.",
        "El proyecto queda sin galería en design/design-system/.",
      ],
    },
    ...entries.map(({ template, preview }) => ({
      value: template.folder.toLowerCase(),
      label: formatBadge(templateBadge(template)),
      detail: designPreviewDetailLines(preview),
    })),
  ];
}

async function designSystemEntries(
  repoRoot: string | undefined
): Promise<DesignSystemChoiceEntry[]> {
  const templates = getDesignSystemTemplates();
  const previews = await Promise.all(
    templates.map((template) => readDesignPreview(repoRoot, template))
  );
  return templates.map((template, index) => ({
    template,
    preview: previews[index],
  }));
}

export async function selectDesignSystem(
  options: PromptOptions<Template> = {}
): Promise<StepResult<Template>> {
  const repoRoot = options.repoRoot ?? localRepoRoot();
  const entries = await designSystemEntries(repoRoot);
  return promptChoice<Template>({
    title: "¿Qué sistema de diseño querés descargar?",
    items: buildDesignSystemChoices(entries),
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export async function selectProjectDesignSystem(
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  const repoRoot = options.repoRoot ?? localRepoRoot();
  const entries = await designSystemEntries(repoRoot);
  return promptChoice<string>({
    title: PROJECT_DESIGN_SYSTEM_TITLE,
    items: buildProjectDesignSystemChoices(entries),
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export function buildDesignDashboardChoices(
  template: Template
): ChoiceItem<string>[] {
  const id = template.folder.toLowerCase();
  return [
    {
      value: "none",
      label: "Ninguno",
      detail: [
        "No copia ningún dashboard de ejemplo.",
        "Solo se instala la galería del sistema de diseño.",
      ],
    },
    ...(template.apps ?? []).map((app) => ({
      value: app.slug,
      label: formatBadge(appBadge(app.slug)),
      detail: [
        dashboardAppPurpose(app.slug),
        "",
        `Destino: design/design-system/${id}/dashboard/${app.slug}/`,
      ],
    })),
  ];
}

export function buildDashboardAppChoices(
  template: Template
): ChoiceItem<string>[] {
  return (template.apps ?? []).map((app) => ({
    value: app.slug,
    label: formatBadge(appBadge(app.slug)),
    detail: [
      dashboardAppPurpose(app.slug),
      "",
      "Destino: raíz del proyecto nuevo (HTML, CSS y JS, sin build).",
    ],
  }));
}

export async function selectDesignDashboard(
  template: Template,
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  return promptChoice<string>({
    title: designDashboardTitle(template),
    items: buildDesignDashboardChoices(template),
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export async function selectDashboardApp(
  template: Template,
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  return promptChoice<string>({
    title: dashboardAppTitle(template),
    items: buildDashboardAppChoices(template),
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export async function askGitInit(
  options: PromptOptions<boolean> = {}
): Promise<StepResult<boolean>> {
  return promptWithBack<boolean>({
    type: "confirm",
    name: "initGit",
    message: GIT_MESSAGE,
    default: options.defaultValue ?? true,
    theme: brandTheme,
  });
}

export function buildPackageManagerChoices(): ChoiceItem<PackageManager>[] {
  return [
    {
      value: "pnpm",
      label: "pnpm",
      detail: ["más rápido, lockfile determinista"],
    },
    {
      value: "npm",
      label: "npm",
      detail: ["el que viene con Node"],
    },
    {
      value: "bun",
      label: "bun",
      detail: ["instalación veloz y runner integrado"],
    },
  ];
}

export function buildProjectSkillTargetChoices(): ChoiceItem<ProjectSkillTarget>[] {
  return [
    {
      value: "opencode",
      label: "OpenCode",
      detail: [
        "Destino: .opencode/",
        "",
        "Skills: .opencode/skills/<name>/ (SKILL.md + extras).",
        "Comandos slash: .opencode/command/<name>.md.",
      ],
    },
    {
      value: "pi",
      label: "Pi",
      detail: [
        "Destino: .pi/",
        "",
        "Skills: .pi/skills/<name>/ (SKILL.md + extras).",
        "Comandos slash: .pi/commands/<name>.md.",
      ],
    },
    {
      value: "gentle-shell",
      label: "Gentle Shell",
      detail: [
        "Destino: .agents/",
        "",
        "Ubicación estándar Agent Skills que lee Gentle Shell y agentes compatibles.",
        "Skills: .agents/skills/<name>/ (SKILL.md + extras).",
        "Comandos slash: .agents/commands/<name>.md.",
      ],
    },
  ];
}

export async function askProjectSkills(
  options: PromptOptions<boolean> = {}
): Promise<StepResult<boolean>> {
  return promptWithBack<boolean>({
    type: "confirm",
    name: "projectSkills",
    message: PROJECT_SKILLS_MESSAGE,
    default: options.defaultValue ?? true,
    theme: brandTheme,
  });
}

export async function selectProjectSkillTargets(
  options: PromptOptions<readonly ProjectSkillTarget[]> = {}
): Promise<StepResult<ProjectSkillTarget[]>> {
  return promptMultiChoiceStep<ProjectSkillTarget>({
    title: PROJECT_SKILL_TARGETS_TITLE,
    items: buildProjectSkillTargetChoices(),
    defaultSelectedValues: options.defaultValue ?? PROJECT_SKILL_TARGETS,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export async function selectPackageManager(
  options: PromptOptions<PackageManager> = {}
): Promise<StepResult<PackageManager>> {
  return promptChoice<PackageManager>({
    title: PACKAGE_MANAGER_TITLE,
    items: buildPackageManagerChoices(),
    defaultValue: options.defaultValue ?? "pnpm",
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export async function askProjectName(
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  const result = await promptWithBack<string>({
    type: "input",
    name: "name",
    message: PROJECT_NAME_MESSAGE,
    theme: brandTheme,
    default: options.defaultValue,
    validate: (input: string) => {
      if (!input.trim()) return "El nombre no puede estar vacío";
      if (!/^[a-zA-Z0-9_-]+$/.test(input)) {
        return "Solo letras, números, guiones y guiones bajos";
      }
      return true;
    },
  });
  return result.kind === "back"
    ? result
    : { kind: "value", value: result.value.trim() };
}

export async function askLayerLayout(
  layer: TemplateLayer,
  options: PromptOptions<boolean> = {}
): Promise<StepResult<boolean>> {
  return promptWithBack<boolean>({
    type: "confirm",
    name: "layout",
    message: layerLayoutMessage(layer),
    default: options.defaultValue ?? true,
    theme: brandTheme,
  });
}

const TARGET_COMMANDS_DIR: Record<GlobalTarget, string | null> = {
  opencode: "command",
  pi: "prompts",
  "gentle-shell": "prompts",
  agents: null,
};

function targetShortLabel(choice: { name: string }): string {
  const explicit = /^(.+?)\s+global\s*\(/.exec(choice.name);
  if (explicit !== null) return explicit[1].trim();
  const withoutPath = /^(.+?)\s*\([^)]*\)\s*$/.exec(choice.name);
  if (withoutPath !== null) return withoutPath[1].trim();
  return choice.name.trim();
}

function targetPath(choice: { name: string }): string {
  const match = /\((.+)\)\s*$/.exec(choice.name);
  return match !== null ? match[1] : choice.name;
}

export function buildGlobalTargetChoices(
  choices: ReadonlyArray<{ name: string; value: GlobalTarget }>,
  action: "install" | "remove"
): ChoiceItem<GlobalTarget>[] {
  return choices.map((choice) => {
    const path = targetPath(choice);
    const commandsDir = TARGET_COMMANDS_DIR[choice.value] ?? null;
    const verb = action === "install" ? "Instala" : "Elimina";
    return {
      value: choice.value,
      label: targetShortLabel(choice),
      detail: [
        `Ruta: ${path}`,
        "",
        `${verb} las skills del bundle:`,
        "  skills/<name>/",
        commandsDir !== null
          ? `  ${commandsDir}/<name>.md`
          : "  sin commands (solo skills/)",
      ],
    };
  });
}

export interface GlobalTargetPromptOptions extends PanelPromptOptions {
  defaultSelectedValues?: readonly GlobalTarget[];
  canGoBack?: boolean;
}

export async function selectGlobalTargets(
  choices: Array<{ name: string; value: GlobalTarget }>,
  options: GlobalTargetPromptOptions = {}
): Promise<StepResult<GlobalTarget[]>> {
  return promptMultiChoiceStep<GlobalTarget>({
    title: "¿Dónde querés instalar las skills?",
    items: buildGlobalTargetChoices(choices, "install"),
    defaultSelectedValues: options.defaultSelectedValues,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export async function selectGlobalTargetsToRemove(
  choices: Array<{ name: string; value: GlobalTarget }>,
  options: GlobalTargetPromptOptions = {}
): Promise<StepResult<GlobalTarget[]>> {
  return promptMultiChoiceStep<GlobalTarget>({
    title: "¿De dónde querés eliminar las skills?",
    items: buildGlobalTargetChoices(choices, "remove"),
    defaultSelectedValues: options.defaultSelectedValues,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export type SkillsAction = "install" | "remove";

export function buildSkillsActionChoices(): ChoiceItem<SkillsAction>[] {
  return [
    {
      value: "install",
      label: "Instalar / actualizar",
      detail: [
        "Copia el bundle del repo en los destinos globales elegidos.",
        "Incluye skills, commands y la biblioteca de diseño.",
      ],
    },
    {
      value: "remove",
      label: "Eliminar",
      detail: [
        "Borra las skills globales instaladas en los destinos elegidos.",
        "No descarga el repo: usa el registro del bundle.",
      ],
    },
  ];
}

export interface SkillsActionPromptOptions extends PanelPromptOptions {
  defaultValue?: SkillsAction;
  canGoBack?: boolean;
}

export async function selectSkillsAction(
  options: SkillsActionPromptOptions = {}
): Promise<StepResult<SkillsAction>> {
  return promptChoice<SkillsAction>({
    title: "¿Qué querés hacer con las skills globales?",
    items: buildSkillsActionChoices(),
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export type StudioMenuAction = "reopen" | "connect-mcp" | "close";

export function buildStudioActionChoices(options: {
  showConnectMcp?: boolean;
} = {}): ChoiceItem<StudioMenuAction>[] {
  const choices: ChoiceItem<StudioMenuAction>[] = [
    {
      value: "reopen",
      label: "Abrir de nuevo en el navegador",
      detail: ["Vuelve a lanzar el navegador con la misma URL."],
    },
  ];
  if (options.showConnectMcp) {
    choices.push({
      value: "connect-mcp",
      label: "Conectar MCP",
      detail: [
        "Configura el MCP fwinit-studio en OpenCode (opencode.json) y Gentle Shell/Pi (.pi/mcp.json).",
        "",
        "Después abrí una sesión nueva del agente o recargá MCP para conectarlo.",
      ],
    });
  }
  choices.push({
    value: "close",
    label: "Cerrar el studio",
    detail: ["Libera el puerto del studio y sale."],
  });
  return choices;
}

export interface StudioActionPromptOptions extends PanelPromptOptions {
  defaultValue?: StudioMenuAction;
  canGoBack?: boolean;
  showConnectMcp?: boolean;
}

export async function selectStudioAction(
  url: string,
  options: StudioActionPromptOptions = {}
): Promise<StepResult<StudioMenuAction>> {
  return promptChoice<StudioMenuAction>({
    title: `Studio en ${url}`,
    items: buildStudioActionChoices({ showConnectMcp: options.showConnectMcp }),
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color: options.color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}

export async function askAdoptPath(
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  const result = await promptWithBack<string>({
    type: "input",
    name: "path",
    message: ADOPT_PATH_MESSAGE,
    theme: brandTheme,
    default: options.defaultValue,
    validate: (input: string) => {
      if (!input.trim()) return "La ruta no puede estar vacía";
      return true;
    },
  });
  return result.kind === "back"
    ? result
    : { kind: "value", value: result.value.trim() };
}

export async function askFlutterOrg(
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  const result = await promptWithBack<string>({
    type: "input",
    name: "org",
    message: FLUTTER_ORG_MESSAGE,
    default: options.defaultValue ?? FLUTTER_ORG_DEFAULT,
    validate: checkOrg,
    theme: brandTheme,
  });
  return result.kind === "back"
    ? result
    : { kind: "value", value: normalizeOrg(result.value) };
}

export async function askSummaryConfirm(
  options: PromptOptions<boolean> = {}
): Promise<StepResult<boolean>> {
  return promptWithBack<boolean>({
    type: "confirm",
    name: "createProject",
    message: SUMMARY_MESSAGE,
    default: options.defaultValue ?? true,
    theme: brandTheme,
  });
}

export async function askGlobalSkillsToo(
  options: PromptOptions<boolean> = {}
): Promise<StepResult<boolean>> {
  return promptWithBack<boolean>({
    type: "confirm",
    name: "global",
    message: GLOBAL_SKILLS_MESSAGE,
    default: options.defaultValue ?? false,
    theme: brandTheme,
  });
}
