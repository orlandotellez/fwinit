/**
 * Reusable two-column choice panel: pure renderer and raw-key prompt driver
 * for single and multi-select lists, used by every interactive selector.
 */
import chalk from "chalk";
import { emitKeypressEvents } from "node:readline";
import { createQuitError } from "./quit.js";
import type { StepResult } from "./flow.js";
import { MENU_ACCENT, visibleLength, wrapText } from "./menu.js";

export const CHOICE_TWO_COLUMN_MIN_COLUMNS = 78;
export const CHOICE_LEFT_MIN_WIDTH = 24;
export const CHOICE_LEFT_MAX_WIDTH = 42;
export const CHOICE_LEFT_WIDTH = CHOICE_LEFT_MIN_WIDTH;

const COLUMN_GAP = 2;
const DETAIL_MIN_WIDTH = 12;
const LEFT_MAX_SHARE = 0.45;
const ANSI_PATTERN = /\u001b\[[0-9:;]*m/g;

export interface ChoiceItem<T = unknown> {
  value: T;
  label: string;
  detail: readonly string[];
  heading?: string;
}

export interface ChoicePanelRenderOptions<T = unknown> {
  title: string;
  items: readonly ChoiceItem<T>[];
  selectedIndex: number;
  selectedValues?: readonly T[];
  multi?: boolean;
  columns: number;
  rows: number;
  color: boolean;
  canGoBack?: boolean;
}

export interface ChoicePromptOptions<T = unknown> {
  title: string;
  items: readonly ChoiceItem<T>[];
  defaultValue?: T;
  defaultSelectedValues?: readonly T[];
  multi?: boolean;
  canGoBack?: boolean;
  color?: boolean;
  size?: () => { columns: number; rows: number };
  renderFrame?: (lines: readonly string[]) => void;
  escape?: "back" | "ignore";
}

function stripAnsi(text: string): string {
  return text.replace(ANSI_PATTERN, "");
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
  const words = stripAnsi(text).split(/\s+/).filter(Boolean);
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

function normalizeIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  const rounded = Math.trunc(index);
  return ((rounded % length) + length) % length;
}

function headingLines(title: string, width: number, color: boolean): string[] {
  const plainTitle = color ? title : stripAnsi(title);
  const full = `? ${plainTitle}`;
  const wrapped =
    visibleLength(full) <= width ? [full] : wrapToWidth(full, width);
  return wrapped.map((line, index) => {
    if (index === 0 && line.startsWith("? ")) {
      return `${accent("?", color)} ${bold(line.slice(2), color)}`;
    }
    if (index === 0 && line === "?") return accent("?", color);
    return bold(line, color);
  });
}

function itemPrefix(
  active: boolean,
  checked: boolean,
  multi: boolean
): string {
  if (!multi) return active ? "❯ " : "  ";
  return `${active ? "❯" : " "} ${checked ? "◉" : "○"} `;
}

function itemLines<T>(
  items: readonly ChoiceItem<T>[],
  selectedIndex: number,
  selectedValues: readonly T[],
  multi: boolean,
  width: number,
  color: boolean
): string[] {
  const lines: string[] = [];
  items.forEach((item, index) => {
    if (item.heading !== undefined) {
      const headingText = color ? item.heading : stripAnsi(item.heading);
      for (const headingLine of wrapToWidth(headingText, width)) {
        lines.push(dim(headingLine, color));
      }
    }
    const active = index === selectedIndex;
    const checked =
      multi && selectedValues.some((value) => Object.is(value, item.value));
    const prefix = itemPrefix(active, checked, multi);
    const prefixWidth = visibleLength(prefix);
    const textWidth = Math.max(1, width - prefixWidth);
    const continuationIndent = " ".repeat(prefixWidth);
    const rawLabel = active || !color ? stripAnsi(item.label) : item.label;
    const wrapped = wrapToWidth(rawLabel, textWidth);
    wrapped.forEach((labelLine, lineIndex) => {
      const content =
        lineIndex === 0
          ? `${prefix}${labelLine}`
          : `${continuationIndent}${labelLine}`;
      lines.push(active ? accent(content, color) : content);
    });
  });
  return lines;
}

function leftColumnWidth<T>(
  items: readonly ChoiceItem<T>[],
  multi: boolean,
  usable: number
): number {
  const prefixWidth = multi ? 4 : 2;
  const longestLabel = items.reduce(
    (longest, item) => Math.max(longest, visibleLength(item.label)),
    0
  );
  const longestHeading = items.reduce(
    (longest, item) =>
      item.heading === undefined
        ? longest
        : Math.max(longest, visibleLength(item.heading)),
    0
  );
  const minWidth = Math.min(CHOICE_LEFT_MIN_WIDTH, usable);
  const maxWidth = Math.max(
    minWidth,
    Math.min(
      CHOICE_LEFT_MAX_WIDTH,
      Math.floor(usable * LEFT_MAX_SHARE),
      usable - COLUMN_GAP - DETAIL_MIN_WIDTH
    )
  );
  const desired = Math.max(longestLabel + prefixWidth, longestHeading);
  return Math.max(minWidth, Math.min(desired, maxWidth));
}

function detailContentLines(
  detail: readonly string[],
  inner: number,
  color: boolean
): string[] {
  const lines: string[] = [];
  for (const rawLine of detail) {
    const text = color ? rawLine : stripAnsi(rawLine);
    if (text.trim() === "") {
      lines.push("");
      continue;
    }
    const bullet = /^(\s*)[•-]\s+(.*)$/.exec(text);
    if (bullet !== null) {
      const leading = bullet[1];
      const continuation = " ".repeat(leading.length + 2);
      const wrapped = wrapToWidth(bullet[2], inner, continuation);
      wrapped.forEach((line, index) => {
        const rest = line.startsWith(continuation)
          ? line.slice(continuation.length)
          : line;
        lines.push(index === 0 ? `${leading}• ${rest}` : line);
      });
      continue;
    }
    const indentMatch = /^(\s+)/.exec(text);
    if (indentMatch !== null) {
      const indent = indentMatch[1];
      lines.push(...wrapToWidth(text.slice(indent.length), inner, indent));
      continue;
    }
    lines.push(...wrapToWidth(text, inner));
  }
  return lines.length > 0 ? lines : [""];
}

function detailBox(
  detail: readonly string[],
  width: number,
  color: boolean
): string[] {
  const w = Math.max(4, Math.trunc(width));
  const inner = Math.max(1, w - 4);
  const content = detailContentLines(detail, inner, color);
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

function helpLine(multi: boolean, canGoBack: boolean | undefined): string {
  const esc = canGoBack === true ? "esc para volver" : "esc para cancelar";
  if (multi) {
    return `↑↓/j/k mover · espacio marcar · a todas · enter confirmar · ${esc} · q salir`;
  }
  return `↑↓/j/k mover · ⏎ seleccionar · ${esc} · q salir`;
}

export function renderChoicePanel<T>(
  options: ChoicePanelRenderOptions<T>
): string[] {
  const items = options.items;
  const columns = Math.max(1, Math.trunc(options.columns));
  const rows = Math.max(0, Math.trunc(options.rows));
  const usable = columns > 1 ? columns - 1 : columns;
  const selectedIndex = normalizeIndex(options.selectedIndex, items.length);
  const current = items.length > 0 ? items[selectedIndex] : undefined;
  const multi = options.multi === true;
  const selectedValues = options.selectedValues ?? [];
  const color = options.color;

  let lines: string[];
  const heading = headingLines(options.title, usable, color);
  const twoColumns =
    columns >= CHOICE_TWO_COLUMN_MIN_COLUMNS &&
    usable >= CHOICE_LEFT_MIN_WIDTH + COLUMN_GAP + DETAIL_MIN_WIDTH;

  if (twoColumns) {
    const leftWidth = leftColumnWidth(items, multi, usable);
    const rightWidth = usable - leftWidth - COLUMN_GAP;
    const left = itemLines(
      items,
      selectedIndex,
      selectedValues,
      multi,
      leftWidth,
      color
    );
    const right = detailBox(current?.detail ?? [], rightWidth, color);
    const height = Math.max(left.length, right.length);
    const columnsLines: string[] = [];
    for (let row = 0; row < height; row += 1) {
      const leftText = left[row] ?? "";
      const rightText = right[row] ?? "";
      const leftPadded = padTo(leftText, leftWidth);
      if (rightText === "") {
        columnsLines.push(leftPadded.trimEnd());
      } else {
        columnsLines.push(`${leftPadded}${" ".repeat(COLUMN_GAP)}${rightText}`);
      }
    }
    lines = [...heading, "", ...columnsLines];
  } else {
    lines = [
      ...heading,
      "",
      ...itemLines(
        items,
        selectedIndex,
        selectedValues,
        multi,
        usable,
        color
      ),
      "",
      ...detailBox(current?.detail ?? [], usable, color),
    ];
  }

  lines.push("");
  for (const line of wrapToWidth(
    helpLine(multi, options.canGoBack),
    usable
  )) {
    lines.push(dim(line, color));
  }

  return lines.slice(0, rows);
}

function exitPromptError(): Error {
  const error = new Error("User force closed the prompt");
  error.name = "ExitPromptError";
  return error;
}

function indexOfValue<T>(items: readonly ChoiceItem<T>[], value: unknown): number {
  if (value === undefined) return 0;
  const found = items.findIndex((item) => Object.is(item.value, value));
  return found >= 0 ? found : 0;
}

async function runChoicePrompt<T>(
  options: ChoicePromptOptions<T>
): Promise<StepResult<T | T[]>> {
  const stdin = process.stdin;
  const stdout = process.stdout;
  const color = options.color ?? chalk.level > 0;
  const multi = options.multi === true;
  const items = options.items;
  const escape = options.escape ?? "back";
  let selectedIndex = indexOfValue(items, options.defaultValue);
  const defaults =
    options.defaultSelectedValues ??
    (options.defaultValue !== undefined ? [options.defaultValue] : []);
  let selectedValues: T[] = multi
    ? items
        .filter((item) => defaults.some((value) => Object.is(value, item.value)))
        .map((item) => item.value)
    : [];
  let settled = false;
  let renderedLines = 0;
  let resolvePrompt!: (result: StepResult<T | T[]>) => void;
  let rejectPrompt!: (error: unknown) => void;

  const completion = new Promise<StepResult<T | T[]>>((resolve, reject) => {
    resolvePrompt = resolve;
    rejectPrompt = reject;
  });

  const draw = (): void => {
    const size = options.size?.() ?? {
      columns: stdout.columns ?? 80,
      rows: Math.max(1, (stdout.rows ?? 24) - 1),
    };
    const lines = renderChoicePanel<T>({
      title: options.title,
      items,
      selectedIndex,
      selectedValues: multi ? selectedValues : undefined,
      multi,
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
    if (!ctrl && (input === "q" || input === "Q")) {
      settled = true;
      rejectPrompt(createQuitError());
      return;
    }
    if (items.length === 0) return;
    const down = name === "down" || (!ctrl && (name === "j" || input === "j"));
    const up = name === "up" || (!ctrl && (name === "k" || input === "k"));
    if (down) {
      selectedIndex = (selectedIndex + 1) % items.length;
      draw();
      return;
    }
    if (up) {
      selectedIndex = (selectedIndex - 1 + items.length) % items.length;
      draw();
      return;
    }
    if (multi && (name === "space" || (!ctrl && input === " "))) {
      const value = items[selectedIndex].value;
      if (selectedValues.some((entry) => Object.is(entry, value))) {
        selectedValues = selectedValues.filter(
          (entry) => !Object.is(entry, value)
        );
      } else {
        selectedValues = [...selectedValues, value];
      }
      draw();
      return;
    }
    if (multi && !ctrl && input === "a") {
      const allSelected = items.every((item) =>
        selectedValues.some((entry) => Object.is(entry, item.value))
      );
      selectedValues = allSelected ? [] : items.map((item) => item.value);
      draw();
      return;
    }
    if (name === "return" || name === "enter") {
      settled = true;
      if (multi) {
        resolvePrompt({
          kind: "value",
          value: items
            .filter((item) =>
              selectedValues.some((value) => Object.is(value, item.value))
            )
            .map((item) => item.value),
        });
      } else {
        resolvePrompt({ kind: "value", value: items[selectedIndex].value });
      }
      return;
    }
    if (name === "escape") {
      if (escape === "back") {
        settled = true;
        resolvePrompt({ kind: "back" });
      }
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

export async function promptChoice<T>(
  options: ChoicePromptOptions<T>
): Promise<StepResult<T>> {
  const result = await runChoicePrompt<T>({
    ...options,
    multi: false,
    escape: "back",
  });
  if (result.kind === "back") return result;
  return { kind: "value", value: result.value as T };
}

export async function promptChoiceValue<T>(
  options: ChoicePromptOptions<T>
): Promise<T> {
  const result = await runChoicePrompt<T>({
    ...options,
    multi: false,
    escape: "ignore",
  });
  return result.kind === "value" ? (result.value as T) : (undefined as T);
}

export async function promptMultiChoice<T>(
  options: ChoicePromptOptions<T>
): Promise<T[]> {
  const result = await runChoicePrompt<T>({
    ...options,
    multi: true,
    escape: "ignore",
  });
  return result.kind === "value" ? (result.value as T[]) : [];
}

export async function promptMultiChoiceStep<T>(
  options: ChoicePromptOptions<T>
): Promise<StepResult<T[]>> {
  const result = await runChoicePrompt<T>({
    ...options,
    multi: true,
    escape: "back",
  });
  if (result.kind === "back") return result;
  return { kind: "value", value: result.value as T[] };
}
