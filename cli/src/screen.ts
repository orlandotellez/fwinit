/**
 * Alternate-screen lifecycle and frame renderer for the interactive CLI.
 *
 * Owns entering/leaving the terminal alternate screen, clipping each frame to
 * the visible terminal size, and guaranteeing the terminal is restored on
 * exit, signals and resize.
 */
import { visibleLength } from "./menu.js";

export interface ScreenSize {
  columns: number;
  rows: number;
}

export interface ScreenStream {
  write(chunk: string): unknown;
  columns?: number;
  rows?: number;
  isTTY?: boolean;
}

export interface ScreenStdin {
  isTTY?: boolean;
}

export interface ScreenProcess {
  once(event: string, listener: (...args: unknown[]) => void): unknown;
  on?(event: string, listener: (...args: unknown[]) => void): unknown;
  removeListener?(event: string, listener: (...args: unknown[]) => void): unknown;
  off?(event: string, listener: (...args: unknown[]) => void): unknown;
  exit?(code?: number): void;
}

export interface ScreenOptions {
  stdin?: ScreenStdin;
  env?: NodeJS.ProcessEnv;
  fullscreen?: boolean;
  process?: ScreenProcess;
  hooks?: boolean;
}

export interface ScreenController {
  readonly active: boolean;
  fullscreenEnabled(): boolean;
  enter(): void;
  leave(): void;
  render(lines: readonly string[]): void;
  redraw(): void;
  size(): ScreenSize;
}

export const ENTER_SEQUENCE = "\u001b[?1049h\u001b[?25l\u001b[2J\u001b[H";
export const LEAVE_SEQUENCE = "\u001b[?25h\u001b[?1049l";
const CLEAR_HOME = "\u001b[2J\u001b[H";
const ERASE_BELOW = "\u001b[0J";
const SGR_PATTERN = /\u001b\[[0-9;]*m/g;

const SIGNAL_EXIT_CODES: Record<string, number> = {
  SIGINT: 130,
  SIGTERM: 143,
  SIGHUP: 129,
};

function positiveInteger(value: unknown): number | undefined {
  const parsed =
    typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) return undefined;
  const rounded = Math.trunc(parsed);
  return rounded > 0 ? rounded : undefined;
}

export function terminalSize(
  stream: Pick<ScreenStream, "columns" | "rows"> = process.stdout,
  env: NodeJS.ProcessEnv = process.env
): ScreenSize {
  const columns =
    positiveInteger(stream.columns) ??
    positiveInteger(env.COLUMNS) ??
    80;
  const rows =
    positiveInteger(stream.rows) ??
    positiveInteger(env.LINES) ??
    24;
  return { columns, rows };
}

function clipAnsi(line: string, width: number): string {
  if (width <= 0) return "";
  if (visibleLength(line) <= width) return line;
  let output = "";
  let visible = 0;
  let cursor = 0;
  SGR_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = SGR_PATTERN.exec(line)) !== null) {
    const chunk = line.slice(cursor, match.index);
    for (const char of chunk) {
      if (visible >= width) break;
      output += char;
      visible += 1;
    }
    output += match[0];
    cursor = match.index + match[0].length;
    if (visible >= width) {
      for (let rest = SGR_PATTERN.exec(line); rest !== null; rest = SGR_PATTERN.exec(line)) {
        output += rest[0];
      }
      break;
    }
  }
  if (cursor < line.length && visible < width) {
    for (const char of line.slice(cursor)) {
      if (visible >= width) break;
      output += char;
      visible += 1;
    }
  }
  return output;
}

export function renderFrame(
  lines: readonly string[],
  size: ScreenSize = terminalSize()
): string {
  const columns = Math.max(0, Math.trunc(size.columns));
  const rows = Math.max(0, Math.trunc(size.rows));
  const clipped = lines
    .slice(0, rows)
    .map((line) => clipAnsi(line, columns));
  return `${CLEAR_HOME}${clipped.join("\n")}${ERASE_BELOW}`;
}

function isTruthyFlag(value: string | undefined): boolean {
  if (value === undefined) return false;
  const normalized = value.trim().toLowerCase();
  return normalized !== "" && normalized !== "0" && normalized !== "false" && normalized !== "no";
}

export function createScreen(
  stream: ScreenStream = process.stdout,
  options: ScreenOptions = {}
): ScreenController {
  const stdin = options.stdin ?? process.stdin;
  const env = options.env ?? process.env;
  const proc = options.process ?? (process as unknown as ScreenProcess);
  const hooksEnabled = options.hooks !== false;
  const enabled =
    options.fullscreen !== false &&
    !isTruthyFlag(env.FWINIT_NO_FULLSCREEN) &&
    stdin.isTTY === true &&
    stream.isTTY === true;

  let active = false;
  let lastLines: string[] = [];
  let hooksInstalled = false;
  const listeners: Array<{ event: string; listener: (...args: unknown[]) => void }> = [];

  const removeHook = (event: string, listener: (...args: unknown[]) => void): void => {
    if (typeof proc.removeListener === "function") {
      proc.removeListener(event, listener);
    } else if (typeof proc.off === "function") {
      proc.off(event, listener);
    }
  };

  const removeHooks = (): void => {
    for (const entry of listeners.splice(0)) {
      removeHook(entry.event, entry.listener);
    }
    hooksInstalled = false;
  };

  const installHooks = (): void => {
    if (!hooksEnabled || hooksInstalled) return;
    const onExit = (): void => {
      screen.leave();
    };
    listeners.push({ event: "exit", listener: onExit });
    proc.once("exit", onExit);

    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
      const handler = (): void => {
        screen.leave();
        proc.exit?.(SIGNAL_EXIT_CODES[signal] ?? 130);
      };
      listeners.push({ event: signal, listener: handler });
      proc.once(signal, handler);
    }

    const onResize = (): void => {
      if (active) screen.redraw();
    };
    listeners.push({ event: "SIGWINCH", listener: onResize });
    if (typeof proc.on === "function") proc.on("SIGWINCH", onResize);
    else proc.once("SIGWINCH", onResize);

    hooksInstalled = true;
  };

  const screen: ScreenController = {
    get active() {
      return active;
    },
    fullscreenEnabled() {
      return enabled;
    },
    enter() {
      if (!enabled || active) return;
      stream.write(ENTER_SEQUENCE);
      active = true;
      installHooks();
    },
    leave() {
      if (!active) return;
      stream.write(LEAVE_SEQUENCE);
      active = false;
      removeHooks();
    },
    render(lines: readonly string[]) {
      if (!active) return;
      lastLines = [...lines];
      stream.write(renderFrame(lastLines, terminalSize(stream, env)));
    },
    redraw() {
      if (!active) return;
      stream.write(renderFrame(lastLines, terminalSize(stream, env)));
    },
    size() {
      return terminalSize(stream, env);
    },
  };

  return screen;
}
