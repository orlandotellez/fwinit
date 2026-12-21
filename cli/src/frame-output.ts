/**
 * Captured output buffer for fullscreen activity frames.
 *
 * Collects log lines and live spinner updates without touching the terminal
 * stream, and composes them into row-clipped frame bodies.
 */
import chalk from "chalk";
import type { ScreenSize } from "./screen.js";

export interface FrameSpinner {
  text: string;
  succeed(message?: string): void;
  fail(message?: string): void;
  stop(): void;
}

export interface FrameCapture {
  log(text?: string): void;
  error(text?: string): void;
  spinner(text: string): FrameSpinner;
  lines(): readonly string[];
  history(): readonly string[];
  text(): string;
  clear(): void;
}

export interface FrameCaptureOptions {
  color?: boolean;
  onChange?: (capture: FrameCapture) => void;
}

export interface ComposeFrameOptions {
  header?: readonly string[];
  leading?: readonly string[];
  reserveLastRow?: boolean;
}

export function fitFrameLines(
  lines: readonly string[],
  size: ScreenSize,
  options: { reserveLastRow?: boolean } = {}
): string[] {
  const rows = Math.max(0, Math.trunc(size.rows));
  const limit = options.reserveLastRow === true ? Math.max(0, rows - 1) : rows;
  const clipped = lines.slice(0, limit);
  if (options.reserveLastRow === true) clipped.push("");
  return clipped;
}

export function composeCaptureFrame(
  capture: Pick<FrameCapture, "lines">,
  size: ScreenSize,
  options: ComposeFrameOptions = {}
): string[] {
  const lines: string[] = [];
  const header = options.header ?? [];
  const leading = options.leading ?? [];
  if (header.length > 0) lines.push(...header);
  if (leading.length > 0) {
    if (lines.length > 0) lines.push("");
    lines.push(...leading);
  }
  const body = capture.lines();
  if (body.length > 0) {
    if (lines.length > 0) lines.push("");
    lines.push(...body);
  }
  return fitFrameLines(lines, size, {
    reserveLastRow: options.reserveLastRow === true,
  });
}

export function createFrameCapture(
  options: FrameCaptureOptions = {}
): FrameCapture {
  const color = options.color ?? chalk.level > 0;
  const paint = (style: (text: string) => string, text: string): string =>
    color ? style(text) : text;
  const history: string[] = [];
  let status: string | undefined;
  let activeSpinner = 0;

  const pushLog = (text?: string): void => {
    if (text === undefined) {
      history.push("");
      return;
    }
    history.push(...String(text).split("\n"));
  };

  const capture: FrameCapture = {
    log(text?: string) {
      pushLog(text);
      options.onChange?.(capture);
    },
    error(text?: string) {
      pushLog(text);
      options.onChange?.(capture);
    },
    spinner(text: string): FrameSpinner {
      const id = ++activeSpinner;
      let current = text;
      status = current;
      options.onChange?.(capture);
      return {
        get text() {
          return current;
        },
        set text(value: string) {
          current = value;
          if (activeSpinner === id) {
            status = value;
            options.onChange?.(capture);
          }
        },
        succeed(message?: string) {
          if (activeSpinner === id) {
            activeSpinner = 0;
            status = undefined;
          }
          if (message !== undefined) {
            pushLog(`${paint((value) => chalk.green(value), "✔")} ${message}`);
          }
          options.onChange?.(capture);
        },
        fail(message?: string) {
          if (activeSpinner === id) {
            activeSpinner = 0;
            status = undefined;
          }
          if (message !== undefined) {
            pushLog(`${paint((value) => chalk.red(value), "✖")} ${message}`);
          }
          options.onChange?.(capture);
        },
        stop() {
          if (activeSpinner === id) {
            activeSpinner = 0;
            status = undefined;
            options.onChange?.(capture);
          }
        },
      };
    },
    lines() {
      return status === undefined ? [...history] : [...history, status];
    },
    history() {
      return [...history];
    },
    text() {
      return history.length === 0 ? "" : `${history.join("\n")}\n`;
    },
    clear() {
      history.length = 0;
      status = undefined;
      activeSpinner += 1;
      options.onChange?.(capture);
    },
  };

  return capture;
}
