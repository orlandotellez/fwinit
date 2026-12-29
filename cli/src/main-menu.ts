/**
 * Two-column main menu built on the shared choice panel renderer: keeps the
 * actions, their detail text and the raw-key prompt contract.
 */
import chalk from "chalk";
import type { MenuAction, StepResult } from "./flow.js";
import {
  CHOICE_LEFT_WIDTH,
  CHOICE_TWO_COLUMN_MIN_COLUMNS,
  promptChoice,
  renderChoicePanel,
  type ChoiceItem,
} from "./choice-menu.js";

export {
  CHOICE_LEFT_WIDTH,
  CHOICE_TWO_COLUMN_MIN_COLUMNS,
  promptChoice,
  renderChoicePanel,
} from "./choice-menu.js";
export type { ChoiceItem, ChoicePanelRenderOptions } from "./choice-menu.js";

export const MENU_TWO_COLUMN_MIN_COLUMNS = CHOICE_TWO_COLUMN_MIN_COLUMNS;
export const MENU_LEFT_WIDTH = CHOICE_LEFT_WIDTH;

export type MainMenuAction = MenuAction | "lobby";

export type MainMenuGroup = "proyectos" | "instalar" | "studio";

export const MAIN_MENU_GROUP_TITLES: Record<MainMenuGroup, string> = {
  proyectos: "PROYECTOS",
  instalar: "INSTALAR",
  studio: "STUDIO",
};

export interface MainMenuOption {
  name: string;
  group: MainMenuGroup;
  action: MainMenuAction;
  description: string;
  bullets: readonly string[];
}

export const MAIN_MENU_OPTIONS: readonly MainMenuOption[] = [
  {
    name: "Ver todos los proyectos",
    group: "proyectos",
    action: "lobby",
    description: "Abre el lobby de proyectos fwinit registrados en la terminal.",
    bullets: [
      "Muestra una card por proyecto con specs, diseños y sistema instalado.",
      "Enter abre el menú del proyecto elegido; c crea, a agrega, x quita y / filtra.",
    ],
  },
  {
    name: "Crear proyecto",
    group: "proyectos",
    action: "project",
    description: "Crea un proyecto nuevo con el stack que elijas.",
    bullets: [
      "Alcance: full stack, solo backend o solo frontend.",
      "Luego: template de cada capa, sistema de diseño opcional y dashboard de ejemplo opcional.",
      "Al final: resumen con árbol del proyecto y confirmación.",
    ],
  },
  {
    name: "Integrar proyecto existente",
    group: "proyectos",
    action: "adopt",
    description: "Registra en fwinit una carpeta que ya existe y conecta sus agentes.",
    bullets: [
      "La agrega al registro y al lobby para que aparezca en fwinit y en el Studio.",
      "Pide la ruta (Enter usa la actual) y escribe AGENTS.md + el MCP de Gentle Shell y OpenCode.",
      "No crea ni copia nada: sólo registra y conecta.",
    ],
  },
  {
    name: "Instalar Sistema de diseño",
    group: "instalar",
    action: "design",
    description: "Descarga un sistema de diseño completo en un proyecto nuevo.",
    bullets: [
      "8 sistemas disponibles: MD3, HIG, SKILLSET, SKELETON, PASTEL, CONSOLE, FLUENT y CAJORA.",
      "Copia la galería + design.json, las 8 apps y template.json en un proyecto nuevo.",
    ],
  },
  {
    name: "Instalar Skills",
    group: "instalar",
    action: "skills",
    description: "Instala el bundle global de skills en los destinos elegidos.",
    bullets: [
      "Bundle: create-specs, create-specs-from-code, create-prompt, create-design-system y unslop-ui.",
      "Destinos globales: OpenCode, Pi, Gentle Shell y Agent Skills.",
    ],
  },
  {
    name: "Abrir Studio",
    group: "studio",
    action: "studio",
    description: "Abre un visor local de solo lectura en el navegador.",
    bullets: [
      "Muestra las skills instaladas y specs/ del proyecto actual.",
      "Escucha sólo en 127.0.0.1 y no escribe nada.",
    ],
  },
];

export interface MainMenuRenderOptions {
  selectedIndex: number;
  columns: number;
  rows: number;
  color: boolean;
  canGoBack?: boolean;
}

export interface MainMenuPromptOptions {
  defaultValue?: MenuAction;
  canGoBack?: boolean;
  color?: boolean;
  size?: () => { columns: number; rows: number };
  renderFrame?: (lines: readonly string[]) => void;
}

function mainMenuItems(color: boolean): ChoiceItem<MainMenuAction>[] {
  const seenGroups = new Set<MainMenuGroup>();
  return MAIN_MENU_OPTIONS.map((option) => {
    const item: ChoiceItem<MainMenuAction> = {
      value: option.action,
      label: option.name,
      detail: [
        color && chalk.level > 0 ? chalk.bold(option.name) : option.name,
        "",
        option.description,
        "",
        ...option.bullets.map((bullet) => `• ${bullet}`),
      ],
    };
    if (!seenGroups.has(option.group)) {
      seenGroups.add(option.group);
      item.heading = MAIN_MENU_GROUP_TITLES[option.group];
    }
    return item;
  });
}

export function renderMainMenu(options: MainMenuRenderOptions): string[] {
  return renderChoicePanel<MainMenuAction>({
    title: "¿Qué querés hacer?",
    items: mainMenuItems(options.color),
    selectedIndex: options.selectedIndex,
    columns: options.columns,
    rows: options.rows,
    color: options.color,
    canGoBack: options.canGoBack,
  });
}

export async function promptMainMenu(
  options: MainMenuPromptOptions = {}
): Promise<StepResult<MenuAction>> {
  const color = options.color ?? chalk.level > 0;
  const result = await promptChoice<MainMenuAction>({
    title: "¿Qué querés hacer?",
    items: mainMenuItems(color),
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
  return result.kind === "back"
    ? result
    : { kind: "value", value: result.value as MenuAction };
}
