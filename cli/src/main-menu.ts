/**
 * Two-column main menu: pure frame renderer and raw-key prompt driver.
 *
 * Left column lists the four actions by name; the right detail box describes
 * the highlighted action and updates on every cursor move, stacking below the
 * list on narrow terminals. The prompt restores raw mode and listeners on exit.
 */
import chalk from "chalk";
import { emitKeypressEvents } from "node:readline";
import type { MenuAction, StepResult } from "./flow.js";
import { MENU_ACCENT, visibleLength, wrapText } from "./menu.js";

export const MENU_TWO_COLUMN_MIN_COLUMNS = 78;
export const MENU_LEFT_WIDTH = 28;

const COLUMN_GAP = 2;
const HEADING = "? ¿Qué querés hacer?";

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

function accent(text: string, color: boolean): string {
  return color && chalk.level > 0 ? chalk.hex(MENU_ACCENT)(text) : text;
}

function bold(text: string, color: boolean): string {
  return color && chalk.level > 0 ? chalk.bold(text) : text;
}

function dim(text: string, color: boolean): string {
  return color && chalk.level > 0 ? chalk.dim(text) : text;
}

function wrapToWidth(text: string, width: number, indent = ""): string[] {
  if (width - visibleLength(indent) >= 8) {
    return wrapText(text, width, indent);
  }
  const limit = Math.max(1, width - visibleLength(indent));
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [indent];
  const lines: string[] = [];
  let current = "";
  const flush = (): void => {
    if (current !== "") {
      lines.push(indent + current);
      current = "";
    }
  };
  for (const word of words) {
    const candidate = current === "" ? word : `${current} ${word}`;
    if ([...candidate].length <= limit) {
      current = candidate;
      continue;
    }
    flush();
    if ([...word].length <= limit) {
      current = word;
      continue;
    }
    let chunk = "";
    for (const char of word) {
      if ([...chunk + char].length > limit) {
        lines.push(indent + chunk);
        chunk = char;
      } else {
        chunk += char;
      }
    }
    current = chunk;
  }
  flush();
  return lines.length > 0 ? lines : [indent];
}

function padTo(text: string, width: number): string {
  const deficit = width - visibleLength(text);
  return deficit > 0 ? `${text}${" ".repeat(deficit)}` : text;
}

function headingLines(width: number, color: boolean): string[] {
  if (width >= [...HEADING].length) {
    return [`${accent("?", color)} ${bold("¿Qué querés hacer?", color)}`];
  }
  return wrapToWidth(HEADING, width).map((line) => bold(line, color));
}

function optionLines(
  selectedIndex: number,
  width: number,
  color: boolean
): string[] {
  const lines: string[] = [];
  MAIN_MENU_OPTIONS.forEach((option, index) => {
    const active = index === selectedIndex;
    const prefix = active ? "❯ " : "  ";
    const raw = `${prefix}${option.name}`;
    if (visibleLength(raw) <= width) {
      lines.push(active ? accent(raw, color) : raw);
      return;
    }
    wrapToWidth(option.name, width, prefix).forEach((line) => {
      lines.push(active ? accent(line, color) : line);
    });
  });
  return lines;
}

function detailContentLines(
  option: MainMenuOption,
  inner: number,
  color: boolean
): string[] {
  const lines: string[] = [];
  for (const line of wrapToWidth(option.name, inner)) {
    lines.push(bold(line, color));
  }
  lines.push("");
  lines.push(...wrapToWidth(option.description, inner));
  lines.push("");
  for (const bullet of option.bullets) {
    const wrapped = wrapToWidth(bullet, inner, "  ");
    wrapped.forEach((line, index) => {
      const rest = line.startsWith("  ") ? line.slice(2) : line;
      lines.push(index === 0 ? `• ${rest}` : line);
    });
  }
  return lines;
}

function detailBox(option: MainMenuOption, width: number, color: boolean): string[] {
  const w = Math.max(4, Math.trunc(width));
  const inner = Math.max(1, w - 4);
  const content = detailContentLines(option, inner, color);
  const label = "─ Detalle ";
  const top =
    w >= label.length + 3
      ? `┌${label}${"─".repeat(w - 2 - label.length)}┐`
      : `┌${"─".repeat(Math.max(0, w - 2))}┐`;
  const bottom = `└${"─".repeat(Math.max(0, w - 2))}┘`;
  const lines = [top];
  for (const line of content) {
    lines.push(`│ ${padTo(line, inner)} │`);
  }
  lines.push(bottom);
  return lines;
}

function helpLine(canGoBack: boolean | undefined): string {
  const esc = canGoBack === true ? "esc para volver" : "esc para cancelar";
  return `↑↓/j/k mover · ⏎ seleccionar · ${esc}`;
}

function normalizeIndex(index: number, length: number): number {
  if (!Number.isFinite(index)) return 0;
  const rounded = Math.trunc(index);
  return ((rounded % length) + length) % length;
}

export function renderMainMenu(options: MainMenuRenderOptions): string[] {
  const columns = Math.max(1, Math.trunc(options.columns));
  const rows = Math.max(0, Math.trunc(options.rows));
  const usable = columns > 1 ? columns - 1 : columns;
  const selectedIndex = normalizeIndex(options.selectedIndex, MAIN_MENU_OPTIONS.length);
  const option = MAIN_MENU_OPTIONS[selectedIndex];
  const color = options.color;

  let lines: string[];
  const twoColumns =
    columns >= MENU_TWO_COLUMN_MIN_COLUMNS &&
    usable >= MENU_LEFT_WIDTH + COLUMN_GAP + 12;

  if (twoColumns) {
    const leftWidth = MENU_LEFT_WIDTH;
    const rightWidth = usable - leftWidth - COLUMN_GAP;
    const left = [
      ...headingLines(leftWidth, color),
      "",
      ...optionLines(selectedIndex, leftWidth, color),
    ];
    const right = detailBox(option, rightWidth, color);
    const height = Math.max(left.length, right.length);
    lines = [];
    for (let row = 0; row < height; row += 1) {
      const leftText = left[row] ?? "";
      const rightText = right[row] ?? "";
      const leftPadded = padTo(leftText, leftWidth);
      if (rightText === "") {
        lines.push(leftPadded.trimEnd());
      } else {
        lines.push(`${leftPadded}${" ".repeat(COLUMN_GAP)}${rightText}`);
      }
    }
  } else {
    lines = [
      ...headingLines(usable, color),
      "",
      ...optionLines(selectedIndex, usable, color),
      "",
      ...detailBox(option, usable, color),
    ];
  }

  lines.push("");
  for (const line of wrapToWidth(helpLine(options.canGoBack), usable)) {
    lines.push(dim(line, color));
  }

  return lines.slice(0, rows);
}

function exitPromptError(): Error {
  const error = new Error("User force closed the prompt");
  error.name = "ExitPromptError";
  return error;
}

export async function promptMainMenu(
  options: MainMenuPromptOptions = {}
): Promise<StepResult<MenuAction>> {
  const stdin = process.stdin;
  const stdout = process.stdout;
  const color = options.color ?? chalk.level > 0;
  let selectedIndex = MAIN_MENU_OPTIONS.findIndex(
    (option) => option.action === options.defaultValue
  );
  if (selectedIndex < 0) selectedIndex = 0;
  let settled = false;
  let renderedLines = 0;
  let resolvePrompt!: (result: StepResult<MenuAction>) => void;
  let rejectPrompt!: (error: unknown) => void;

  const completion = new Promise<StepResult<MenuAction>>((resolve, reject) => {
    resolvePrompt = resolve;
    rejectPrompt = reject;
  });

  const draw = (): void => {
    const size = options.size?.() ?? {
      columns: stdout.columns ?? 80,
      rows: Math.max(1, (stdout.rows ?? 24) - 1),
    };
    const lines = renderMainMenu({
      selectedIndex,
      columns: size.columns,
      rows: size.rows,
      color,
      canGoBack: options.canGoBack,
    });
    if (options.renderFrame !== undefined) {
      options.renderFrame(lines);
      renderedLines = lines.length;
      return;
    }
    const body = lines.join("\n");
    if (renderedLines > 0) {
      const up = renderedLines > 1 ? `\u001b[${renderedLines - 1}A` : "";
      stdout.write(`\r${up}\u001b[0J${body}`);
    } else {
      stdout.write(body);
    }
    renderedLines = lines.length;
  };

  const onKeypress = (
    input: string,
    key?: { name?: string; ctrl?: boolean }
  ): void => {
    if (settled) return;
    const name = key?.name;
    const ctrl = key?.ctrl === true;
    if ((ctrl && (name === "c" || input === "c")) || input === "\u0003") {
      settled = true;
      rejectPrompt(exitPromptError());
      return;
    }
    const down = name === "down" || (!ctrl && (name === "j" || input === "j"));
    const up = name === "up" || (!ctrl && (name === "k" || input === "k"));
    if (down) {
      selectedIndex = (selectedIndex + 1) % MAIN_MENU_OPTIONS.length;
      draw();
      return;
    }
    if (up) {
      selectedIndex =
        (selectedIndex - 1 + MAIN_MENU_OPTIONS.length) %
        MAIN_MENU_OPTIONS.length;
      draw();
      return;
    }
    if (name === "return" || name === "enter") {
      settled = true;
      resolvePrompt({
        kind: "value",
        value: MAIN_MENU_OPTIONS[selectedIndex].action,
      });
      return;
    }
    if (name === "escape") {
      settled = true;
      resolvePrompt({ kind: "back" });
    }
  };

  try {
    emitKeypressEvents(stdin);
    if (typeof stdin.setRawMode === "function") stdin.setRawMode(true);
    stdin.resume();
    stdin.on("keypress", onKeypress);
    draw();
    return await completion;
  } finally {
    stdin.removeListener("keypress", onKeypress);
    if (typeof stdin.setRawMode === "function") stdin.setRawMode(false);
    stdin.pause();
    if (options.renderFrame === undefined && renderedLines > 0) {
      stdout.write("\n");
    }
  }
}
