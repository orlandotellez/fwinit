/**
 * Two-column main menu built on the shared choice panel renderer: keeps the
 * four actions, their detail text and the raw-key prompt contract.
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

export interface MainMenuOption {
  name: string;
  action: MenuAction;
  description: string;
  bullets: readonly string[];
}

export const MAIN_MENU_OPTIONS: readonly MainMenuOption[] = [
  {
    name: "Crear proyecto",
    action: "project",
    description: "Crea un proyecto nuevo con el stack que elijas.",
    bullets: [
      "Alcance: full stack, solo backend o solo frontend.",
      "Luego: template de cada capa, sistema de diseño opcional y dashboard de ejemplo opcional.",
      "Al final: resumen con árbol del proyecto y confirmación.",
    ],
  },
  {
    name: "Instalar Sistema de diseño",
    action: "design",
    description: "Descarga un sistema de diseño completo en un proyecto nuevo.",
    bullets: [
      "8 sistemas disponibles: MD3, HIG, SKILLSET, SKELETON, PASTEL, CONSOLE, FLUENT y CAJORA.",
      "Copia la galería + design.json, las 8 apps y template.json en un proyecto nuevo.",
    ],
  },
  {
    name: "Instalar Skills",
    action: "skills",
    description: "Instala el bundle global de skills en los destinos elegidos.",
    bullets: [
      "Bundle: create-specs, create-specs-from-code, create-prompt, create-design-system y la biblioteca de diseño.",
      "Destinos globales: OpenCode, Pi, Gentle Shell y Agent Skills.",
    ],
  },
  {
    name: "Abrir Studio",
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

function mainMenuItems(color: boolean): ChoiceItem<MenuAction>[] {
  return MAIN_MENU_OPTIONS.map((option) => ({
    value: option.action,
    label: option.name,
    detail: [
      color && chalk.level > 0 ? chalk.bold(option.name) : option.name,
      "",
      option.description,
      "",
      ...option.bullets.map((bullet) => `• ${bullet}`),
    ],
  }));
}

export function renderMainMenu(options: MainMenuRenderOptions): string[] {
  return renderChoicePanel<MenuAction>({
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
  return promptChoice<MenuAction>({
    title: "¿Qué querés hacer?",
    items: mainMenuItems(color),
    defaultValue: options.defaultValue,
    canGoBack: options.canGoBack,
    color,
    size: options.size,
    renderFrame: options.renderFrame,
  });
}
