import inquirer from "inquirer";
import chalk from "chalk";
import {
  getDesignSystemTemplates,
  getFullStackFrontendTemplates,
  getTemplatesByLayer,
  type Template,
  type TemplateLayer,
} from "./templates.js";
import type { PackageManager } from "./utils.js";
import type { GlobalTarget } from "./global-skills.js";
import type { MenuAction, StepResult } from "./flow.js";
import {
  FLUTTER_ORG_DEFAULT,
  checkOrg,
  normalizeOrg,
} from "./flutter-naming.js";
import {
  brandTheme,
  describeChoice,
  selectionTheme,
  shortenHomePath,
  twoLineChoice,
  withEscHint,
} from "./menu.js";
import { appBadge, formatBadge, templateBadge } from "./badges.js";
import {
  dashboardAppPurpose,
  formatDesignChoiceDescription,
  readDesignPreview,
} from "./design-preview.js";
import { localRepoRoot } from "./downloader.js";

export type ProjectScope =
  | "fullstack"
  | "backend"
  | "frontend"
  | "design"
  | "skills"
  | "studio";

// ---------------------------------------------------------------------------
// Volver con Esc (S9)
//
// Cada paso del flujo interactivo es reversible: Esc no es una respuesta para
// inquirer, así que la tecla es nuestra. Escuchamos `keypress` en stdin y
// abortamos el AbortSignal que `createPromptModule` acepta (opción documentada
// de inquirer 12, no un interno): el prompt se rechaza con AbortPromptError y
// corre la misma limpieza que una respuesta normal (cursor restaurado, raw
// mode apagado), sin stack trace. No se importa `@inquirer/core` en src/: es un
// transitivo que ninguna dependencia declarada garantiza, así que el error se
// reconoce por nombre (igual que ExitPromptError en index.ts).
// ---------------------------------------------------------------------------

/** Opciones que comparten los prompts del flujo de creación. */
export interface PromptOptions<T> {
  /**
   * Respuesta dada antes: vuelve seleccionada (list) o como default
   * (input/confirm) cuando el runner re-entra al paso.
   */
  defaultValue?: T;
  /** False en el primer paso, donde Esc cancela en vez de volver. */
  canGoBack?: boolean;
  repoRoot?: string;
}

/** inquirer 12 rechaza un prompt abortado con este error (se mira el nombre). */
function isAbortPromptError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortPromptError";
}

type RawPromptModule = (
  questions: unknown
) => Promise<Record<string, unknown>>;

/**
 * Corre un prompt y traduce Esc a `{ kind: "back" }`. Funciona igual para
 * list, confirm e input: los tres comparten el `createPrompt` de inquirer, así
 * que ninguno necesita un fallback de último choice.
 */
async function promptWithBack<T>(
  config: Record<string, unknown> & { name: string }
): Promise<StepResult<T>> {
  const controller = new AbortController();
  const promptModule = inquirer.createPromptModule({
    signal: controller.signal,
  }) as unknown as RawPromptModule;
  const onKeypress = (_input: string, key: { name?: string }): void => {
    if (key?.name === "escape") controller.abort();
  };
  process.stdin.on("keypress", onKeypress);
  try {
    const promptConfig =
      config.type === "list" && Array.isArray(config.choices)
        ? {
            ...config,
            pageSize: config.choices.reduce((sum: number, choice: unknown) => {
              const name =
                typeof choice === "object" && choice !== null && "name" in choice
                  ? (choice as { name?: unknown }).name
                  : undefined;
              return (
                sum +
                (typeof name === "string" ? name.split("\n").length : 1)
              );
            }, 0),
          }
        : config;
    const answers = await promptModule([promptConfig]);
    return { kind: "value", value: answers[config.name] as T };
  } catch (error) {
    if (isAbortPromptError(error)) return { kind: "back" };
    throw error;
  } finally {
    process.stdin.removeListener("keypress", onKeypress);
  }
}

export async function selectMenuAction(
  options: PromptOptions<MenuAction> = {}
): Promise<StepResult<MenuAction>> {
  return promptWithBack<MenuAction>({
    type: "list",
    name: "action",
    message: "¿Qué querés hacer?",
    theme: withEscHint(selectionTheme, options.canGoBack),
    default: options.defaultValue,
    choices: [
      {
        ...twoLineChoice(
          "Crear proyecto",
          "full stack, solo backend o solo frontend"
        ),
        value: "project",
      },
      {
        ...twoLineChoice(
          "Instalar Sistema de diseño",
          "descargar un sistema de diseño completo en un proyecto nuevo"
        ),
        value: "design",
      },
      {
        ...twoLineChoice(
          "Instalar Skills",
          "instalar o eliminar el bundle global"
        ),
        value: "skills",
      },
      {
        ...twoLineChoice(
          "Abrir Studio",
          "skills instaladas y specs en el navegador"
        ),
        value: "studio",
      },
    ],
  });
}

export async function selectScope(
  options: PromptOptions<ProjectScope> = {}
): Promise<StepResult<ProjectScope>> {
  return promptWithBack<ProjectScope>({
    type: "list",
    name: "scope",
    message: "¿Qué tipo de proyecto querés crear?",
    theme: withEscHint(selectionTheme, options.canGoBack),
    default: options.defaultValue,
    choices: [
      {
        ...twoLineChoice("Full stack", "backend + frontend", {
          short: "Full stack",
        }),
        value: "fullstack",
      },
      {
        ...twoLineChoice("Solo backend", "solo la API", {
          short: "Solo backend",
        }),
        value: "backend",
      },
      {
        ...twoLineChoice("Solo frontend", "solo la app", {
          short: "Solo frontend",
        }),
        value: "frontend",
      },
    ],
  });
}

// Lista los templates de una capa (backend/frontend). La capa es
// metadata (Template.layer), no estructura de carpetas: sumar un
// template nuevo = un folder + "layer" y aparece solo en su menú.
// El nombre va como label y la descripción del template va en su propia
// columna (inquirer), así el menú queda alineado.
export async function selectTemplateFromLayer(
  layer: TemplateLayer,
  options: PromptOptions<Template> = {}
): Promise<StepResult<Template>> {
  const templates =
    layer === "frontend"
      ? getFullStackFrontendTemplates()
      : getTemplatesByLayer(layer);
  return promptWithBack<Template>({
    type: "list",
    name: "template",
    message:
      layer === "backend"
        ? "¿Qué backend querés usar?"
        : "¿Qué frontend querés usar?",
    theme: withEscHint(selectionTheme, options.canGoBack),
    default: options.defaultValue,
    choices: templates.map((t) => ({
      ...twoLineChoice(formatBadge(templateBadge(t)), t.description, {
        short: t.name,
      }),
      value: t,
    })),
  });
}

export async function selectDesignSystem(
  options: PromptOptions<Template> = {}
): Promise<StepResult<Template>> {
  const repoRoot = options.repoRoot ?? localRepoRoot();
  const templates = getDesignSystemTemplates();
  const previews = await Promise.all(
    templates.map((template) => readDesignPreview(repoRoot, template))
  );
  return promptWithBack<Template>({
    type: "list",
    name: "designSystem",
    message: "¿Qué sistema de diseño querés descargar?",
    theme: withEscHint(selectionTheme, options.canGoBack),
    default: options.defaultValue,
    choices: templates.map((template, index) => ({
      ...twoLineChoice(
        formatBadge(templateBadge(template)),
        formatDesignChoiceDescription(
          previews[index],
          template.description
        ),
        { short: template.name }
      ),
      value: template,
    })),
  });
}

export async function selectProjectDesignSystem(
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  const repoRoot = options.repoRoot ?? localRepoRoot();
  const templates = getDesignSystemTemplates();
  const previews = await Promise.all(
    templates.map((template) => readDesignPreview(repoRoot, template))
  );
  return promptWithBack<string>({
    type: "list",
    name: "designSystem",
    message: "¿Qué sistema de diseño querés usar?",
    theme: withEscHint(selectionTheme, options.canGoBack),
    default: options.defaultValue,
    choices: [
      {
        ...twoLineChoice("Ninguno", "sin sistema de diseño"),
        value: "none",
      },
      ...templates.map((template, index) => ({
        ...twoLineChoice(
          formatBadge(templateBadge(template)),
          formatDesignChoiceDescription(
            previews[index],
            template.description
          ),
          { short: template.name }
        ),
        value: template.folder.toLowerCase(),
      })),
    ],
  });
}

export async function selectDesignDashboard(
  template: Template,
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  return promptWithBack<string>({
    type: "list",
    name: "dashboard",
    message: `¿Querés descargar un dashboard de ejemplo de ${template.name}?`,
    theme: withEscHint(selectionTheme, options.canGoBack),
    default: options.defaultValue,
    choices: [
      {
        ...describeChoice("Ninguno", "sin dashboard de ejemplo"),
        value: "none",
      },
      ...(template.apps ?? []).map((app) => ({
        ...twoLineChoice(
          formatBadge(appBadge(app.slug)),
          dashboardAppPurpose(app.slug),
          { short: app.label }
        ),
        value: app.slug,
      })),
    ],
  });
}

export async function selectDashboardApp(
  template: Template,
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  return promptWithBack<string>({
    type: "list",
    name: "app",
    message: `¿Qué app de ${template.name} querés crear?`,
    theme: withEscHint(selectionTheme, options.canGoBack),
    default: options.defaultValue,
    choices: (template.apps ?? []).map((app) => ({
      ...twoLineChoice(
        formatBadge(appBadge(app.slug)),
        dashboardAppPurpose(app.slug),
        { short: app.label }
      ),
      value: app.slug,
    })),
  });
}

// Al crear el proyecto, ¿inicializar un repositorio git? El git init
// corre en la raíz del proyecto (cubre backend/ + .opencode/ + .agents/ + specs/).
export async function askGitInit(
  options: PromptOptions<boolean> = {}
): Promise<StepResult<boolean>> {
  return promptWithBack<boolean>({
    type: "confirm",
    name: "initGit",
    message: "¿Inicializar un repositorio git?",
    default: options.defaultValue ?? true,
    theme: brandTheme,
  });
}

export async function selectPackageManager(
  options: PromptOptions<PackageManager> = {}
): Promise<StepResult<PackageManager>> {
  return promptWithBack<PackageManager>({
    type: "list",
    name: "pm",
    message: "¿Qué package manager querés usar?",
    theme: withEscHint(selectionTheme, options.canGoBack),
    choices: [
        {
          ...describeChoice("pnpm", "más rápido, lockfile determinista"),
          value: "pnpm",
        },
        {
          ...describeChoice("npm", "el que viene con Node"),
          value: "npm",
        },
        {
          ...describeChoice("bun", "instalación veloz y runner integrado"),
          value: "bun",
        },
      ],
    default: options.defaultValue ?? "pnpm",
  });
}

export async function askProjectName(
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  const result = await promptWithBack<string>({
    type: "input",
    name: "name",
    message: "Nombre del proyecto:",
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

// Estructura de monorepo liviano: el código del template va dentro de
// backend/ (o frontend/), y .opencode/, .agents/ (skills) + specs/ (creadas por
// create-specs) quedan al mismo nivel, en la raíz del proyecto.
export async function askLayerLayout(
  layer: TemplateLayer,
  options: PromptOptions<boolean> = {}
): Promise<StepResult<boolean>> {
  return promptWithBack<boolean>({
    type: "confirm",
    name: "layout",
    message:
      layer === "backend"
        ? "¿Empaquetar el código del template en una carpeta backend/?"
        : "¿Empaquetar el código del template en una carpeta frontend/?",
    default: options.defaultValue ?? true,
    theme: brandTheme,
  });
}

// Los destinos llegan como label ya armado por global-skills.ts
// ("OpenCode global (/home/x/.config/opencode)"): el menú muestra el nombre
// como label y la ruta corta (~/…) como descripción. Sin paréntesis, el
// label se muestra tal cual.
function destinationChoice(choice: { name: string; value: GlobalTarget }): {
  name: string;
  description?: string;
  value: GlobalTarget;
} {
  const match = /^(.*?)\s*\((.+)\)\s*$/.exec(choice.name);
  const base = match
    ? describeChoice(match[1], shortenHomePath(match[2]))
    : describeChoice(choice.name);
  return { ...base, value: choice.value };
}

// Checkboxes de destinos globales para fwinit skills. Devuelve vacío si el
// usuario no marca ninguno (el comando solo informa, no falla).
export async function selectGlobalTargets(
  choices: Array<{ name: string; value: GlobalTarget }>
): Promise<GlobalTarget[]> {
  const { targets } = await inquirer.prompt([
    {
      type: "checkbox",
      name: "targets",
      message: "¿Dónde querés instalar las skills?",
      theme: selectionTheme,
      choices: choices.map(destinationChoice),
    },
  ]);
  return targets;
}

// Checkboxes de destinos para eliminar (misma lista, otro mensaje).
export async function selectGlobalTargetsToRemove(
  choices: Array<{ name: string; value: GlobalTarget }>
): Promise<GlobalTarget[]> {
  const { targets } = await inquirer.prompt([
    {
      type: "checkbox",
      name: "targets",
      message: "¿De dónde querés eliminar las skills?",
      theme: selectionTheme,
      choices: choices.map(destinationChoice),
    },
  ]);
  return targets;
}

// Acción de fwinit skills en modo interactivo: instalar o eliminar.
export type SkillsAction = "install" | "remove";
export async function selectSkillsAction(): Promise<SkillsAction> {
  const { action } = await inquirer.prompt([
    {
      type: "list",
      name: "action",
      message: "¿Qué querés hacer con las skills globales?",
      theme: selectionTheme,
      choices: [
        {
          ...describeChoice(
            "Instalar / actualizar",
            "copia el bundle del repo en los destinos elegidos"
          ),
          value: "install",
        },
        {
          ...describeChoice(
            "Eliminar",
            "borra las skills globales instaladas"
          ),
          value: "remove",
        },
      ],
    },
  ]);
  return action;
}

// Control del studio abierto desde el menú: el servidor ya está escuchando y
// la URL va en el mensaje, así el prompt no repite el contexto. Cerrar es una
// acción explícita (no un Ctrl+C a ciegas) porque de eso depende liberar el
// puerto.
export type StudioMenuAction = "reopen" | "close";
export async function selectStudioAction(
  url: string
): Promise<StudioMenuAction> {
  const { action } = await inquirer.prompt([
    {
      type: "list",
      name: "action",
      message: `Studio en ${chalk.dim(url)}`,
      theme: selectionTheme,
      choices: [
        {
          ...describeChoice(
            "Abrir de nuevo en el navegador",
            "vuelve a lanzar el navegador"
          ),
          value: "reopen",
        },
        {
          ...describeChoice("Cerrar el studio", "libera el puerto y sale"),
          value: "close",
        },
      ],
    },
  ]);
  return action;
}

// Organización reverse-domain para el bundle id. Es el ÚNICO template que
// pregunta esto: Flutter/Dart deriva el bundle id y el package path de una
// identidad reverse-domain real (ej. ar.miempresa), mientras que el resto de
// los templates siguen convenciones de npm/dotnet que no llevan identidad de
// dominio propia. Normaliza antes de devolver: el caller siempre recibe un
// valor en minúsculas y sin espacios.
export async function askFlutterOrg(
  options: PromptOptions<string> = {}
): Promise<StepResult<string>> {
  const result = await promptWithBack<string>({
    type: "input",
    name: "org",
    message:
      "Organización para el bundle id (reverse-domain, ej. com.example):",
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
    message: "¿Crear el proyecto?",
    default: options.defaultValue ?? true,
    theme: brandTheme,
  });
}

// Post-creación: instalar el bundle también en los destinos globales.
// Default en "no": el bundle de proyecto ya viaja versionado con el repo,
// así que instalar en global es una decisión consciente, no el default.
export async function askGlobalSkillsToo(
  options: PromptOptions<boolean> = {}
): Promise<StepResult<boolean>> {
  return promptWithBack<boolean>({
    type: "confirm",
    name: "global",
    message:
      "¿Instalar las skills también globalmente (OpenCode/Pi/Gentle Shell/Agent Skills)?",
    default: options.defaultValue ?? false,
    theme: brandTheme,
  });
}
