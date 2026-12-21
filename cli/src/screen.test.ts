/** Unit tests for alternate-screen lifecycle, frame clipping and safety hooks. */
import { describe, expect, test } from "bun:test";
import {
  ENTER_SEQUENCE,
  LEAVE_SEQUENCE,
  createScreen,
  renderFrame,
  terminalSize,
} from "./screen.js";
import {
  composeCaptureFrame,
  createFrameCapture,
  fitFrameLines,
} from "./frame-output.js";
import { createFullscreenSession } from "./session.js";

interface FakeStream {
  chunks: string[];
  write(chunk: string): boolean;
  isTTY?: boolean;
  columns?: number;
  rows?: number;
}

function fakeStream(options: { isTTY?: boolean; columns?: number; rows?: number } = {}): FakeStream {
  const chunks: string[] = [];
  return {
    chunks,
    write(chunk: string) {
      chunks.push(chunk);
      return true;
    },
    ...options,
  };
}

type Listener = (...args: unknown[]) => void;

function fakeProcess() {
  const listeners = new Map<string, Array<{ fn: Listener; once: boolean }>>();
  let exitCode: number | undefined;
  const add = (event: string, fn: Listener, once: boolean) => {
    const entries = listeners.get(event) ?? [];
    entries.push({ fn, once });
    listeners.set(event, entries);
  };
  const remove = (event: string, fn: Listener) => {
    const entries = listeners.get(event) ?? [];
    listeners.set(
      event,
      entries.filter((entry) => entry.fn !== fn)
    );
  };
  return {
    once(event: string, fn: Listener) {
      add(event, fn, true);
    },
    on(event: string, fn: Listener) {
      add(event, fn, false);
    },
    removeListener(event: string, fn: Listener) {
      remove(event, fn);
    },
    off(event: string, fn: Listener) {
      remove(event, fn);
    },
    exit(code?: number) {
      exitCode = code;
    },
    emit(event: string, ...args: unknown[]) {
      const entries = [...(listeners.get(event) ?? [])];
      listeners.set(
        event,
        (listeners.get(event) ?? []).filter((entry) => !entry.once)
      );
      for (const entry of entries) entry.fn(...args);
    },
    listenerCount(event: string) {
      return (listeners.get(event) ?? []).length;
    },
    exitCode() {
      return exitCode;
    },
  };
}

describe("screen lifecycle", () => {
  test("enter and leave write the exact sequences and are idempotent", () => {
    const stream = fakeStream({ isTTY: true });
    const screen = createScreen(stream, {
      stdin: { isTTY: true },
      env: {},
      hooks: false,
    });
    expect(screen.fullscreenEnabled()).toBe(true);
    expect(screen.active).toBe(false);

    screen.leave();
    expect(stream.chunks).toEqual([]);

    screen.enter();
    screen.enter();
    expect(stream.chunks).toEqual([ENTER_SEQUENCE]);
    expect(ENTER_SEQUENCE).toBe("\u001b[?1049h\u001b[?25l\u001b[2J\u001b[H");
    expect(screen.active).toBe(true);

    screen.leave();
    screen.leave();
    expect(stream.chunks).toEqual([ENTER_SEQUENCE, LEAVE_SEQUENCE]);
    expect(LEAVE_SEQUENCE).toBe("\u001b[?25h\u001b[?1049l");
    expect(screen.active).toBe(false);
  });

  test("render only writes while active and uses the current size", () => {
    const stream = fakeStream({ isTTY: true, columns: 10, rows: 4 });
    const screen = createScreen(stream, {
      stdin: { isTTY: true },
      env: {},
      hooks: false,
    });

    screen.render(["ignored"]);
    expect(stream.chunks).toEqual([]);

    screen.enter();
    screen.render(["hello world", "second"]);
    expect(stream.chunks[1]).toBe(
      "\u001b[2J\u001b[Hhello worl\nsecond\u001b[0J"
    );

    screen.leave();
    screen.render(["after"]);
    expect(stream.chunks).toHaveLength(3);
  });
});

describe("renderFrame", () => {
  test("clears, draws lines and erases below", () => {
    expect(renderFrame(["a", "b"], { columns: 10, rows: 5 })).toBe(
      "\u001b[2J\u001b[H" + "a\nb" + "\u001b[0J"
    );
  });

  test("clips long lines to columns", () => {
    expect(renderFrame(["abcdefghij"], { columns: 4, rows: 5 })).toBe(
      "\u001b[2J\u001b[H" + "abcd" + "\u001b[0J"
    );
  });

  test("clips color-aware lines without cutting escape sequences", () => {
    const line = "\u001b[31mabcdef\u001b[39m";
    const frame = renderFrame([line], { columns: 3, rows: 5 });
    expect(frame).toBe("\u001b[2J\u001b[H" + "\u001b[31mabc\u001b[39m" + "\u001b[0J");
  });

  test("caps the frame to rows lines", () => {
    expect(renderFrame(["1", "2", "3"], { columns: 10, rows: 2 })).toBe(
      "\u001b[2J\u001b[H" + "1\n2" + "\u001b[0J"
    );
  });
});

describe("terminalSize", () => {
  test("reads the stream size first", () => {
    expect(terminalSize({ columns: 120, rows: 40 }, {})).toEqual({
      columns: 120,
      rows: 40,
    });
  });

  test("falls back to COLUMNS and LINES", () => {
    expect(
      terminalSize({ columns: undefined, rows: 0 }, { COLUMNS: "100", LINES: "30" })
    ).toEqual({ columns: 100, rows: 30 });
  });

  test("falls back to 80x24", () => {
    expect(terminalSize({}, { COLUMNS: "0", LINES: "nope" })).toEqual({
      columns: 80,
      rows: 24,
    });
  });
});

describe("disabled fullscreen conditions", () => {
  const cases = [
    {
      name: "stdin is not a TTY",
      stdin: { isTTY: false },
      stream: { isTTY: true },
      options: {},
      env: {},
    },
    {
      name: "stdout is not a TTY",
      stdin: { isTTY: true },
      stream: { isTTY: false },
      options: {},
      env: {},
    },
    {
      name: "--no-fullscreen",
      stdin: { isTTY: true },
      stream: { isTTY: true },
      options: { fullscreen: false },
      env: {},
    },
    {
      name: "FWINIT_NO_FULLSCREEN=1",
      stdin: { isTTY: true },
      stream: { isTTY: true },
      options: {},
      env: { FWINIT_NO_FULLSCREEN: "1" },
    },
    {
      name: "FWINIT_NO_FULLSCREEN=true",
      stdin: { isTTY: true },
      stream: { isTTY: true },
      options: {},
      env: { FWINIT_NO_FULLSCREEN: "true" },
    },
  ];

  for (const entry of cases) {
    test(`${entry.name} emits no escape sequences`, () => {
      const stream = fakeStream(entry.stream);
      const screen = createScreen(stream, {
        stdin: entry.stdin,
        env: entry.env,
        hooks: false,
        ...entry.options,
      });
      expect(screen.fullscreenEnabled()).toBe(false);
      screen.enter();
      screen.render(["frame"]);
      screen.redraw();
      screen.leave();
      expect(screen.active).toBe(false);
      expect(stream.chunks).toEqual([]);
    });
  }

  test("FWINIT_NO_FULLSCREEN=0 keeps fullscreen enabled", () => {
    const stream = fakeStream({ isTTY: true });
    const screen = createScreen(stream, {
      stdin: { isTTY: true },
      env: { FWINIT_NO_FULLSCREEN: "0" },
      hooks: false,
    });
    expect(screen.fullscreenEnabled()).toBe(true);
  });
});

describe("safety hooks", () => {
  test("exit restores the terminal and leave removes the hooks", () => {
    const stream = fakeStream({ isTTY: true });
    const proc = fakeProcess();
    const screen = createScreen(stream, {
      stdin: { isTTY: true },
      env: {},
      process: proc,
    });

    screen.enter();
    expect(proc.listenerCount("exit")).toBe(1);
    proc.emit("exit");
    expect(stream.chunks).toEqual([ENTER_SEQUENCE, LEAVE_SEQUENCE]);
    expect(screen.active).toBe(false);
    expect(proc.listenerCount("exit")).toBe(0);

    screen.enter();
    screen.leave();
    expect(proc.listenerCount("exit")).toBe(0);
    expect(proc.listenerCount("SIGINT")).toBe(0);
    expect(proc.listenerCount("SIGWINCH")).toBe(0);
    proc.emit("exit");
    expect(stream.chunks).toEqual([ENTER_SEQUENCE, LEAVE_SEQUENCE, ENTER_SEQUENCE, LEAVE_SEQUENCE]);
  });

  test("SIGINT restores, exits with 130 and does not leave hooks behind", () => {
    const stream = fakeStream({ isTTY: true });
    const proc = fakeProcess();
    const screen = createScreen(stream, {
      stdin: { isTTY: true },
      env: {},
      process: proc,
    });

    screen.enter();
    proc.emit("SIGINT");
    expect(stream.chunks).toEqual([ENTER_SEQUENCE, LEAVE_SEQUENCE]);
    expect(proc.exitCode()).toBe(130);
    expect(screen.active).toBe(false);
    expect(proc.listenerCount("SIGINT")).toBe(0);
  });

  test("SIGWINCH redraws the last frame with the new size", () => {
    const stream = fakeStream({ isTTY: true, columns: 10, rows: 5 });
    const proc = fakeProcess();
    const screen = createScreen(stream, {
      stdin: { isTTY: true },
      env: {},
      process: proc,
    });

    screen.enter();
    screen.render(["abcdefghijkl"]);
    stream.columns = 4;
    proc.emit("SIGWINCH");
    expect(stream.chunks[2]).toBe(
      "\u001b[2J\u001b[H" + "abcd" + "\u001b[0J"
    );
  });
});


describe("frame capture", () => {
  test("collects logs and spinner updates without writing to a stream", () => {
    const snapshots: string[][] = [];
    const capture = createFrameCapture({
      color: false,
      onChange: (current) => snapshots.push([...current.lines()]),
    });

    capture.log("primera");
    capture.log("linea 1\nlinea 2");
    capture.log();
    const spinner = capture.spinner("Creando proyecto...");
    expect(capture.lines()).toEqual([
      "primera",
      "linea 1",
      "linea 2",
      "",
      "Creando proyecto...",
    ]);
    expect(snapshots[snapshots.length - 1]).toContain("Creando proyecto...");

    spinner.text = "Copiando archivos...";
    expect(capture.lines()[capture.lines().length - 1]).toBe(
      "Copiando archivos..."
    );

    spinner.succeed("Template descargado");
    expect(capture.lines()).toContain("✔ Template descargado");
    expect(capture.lines()).not.toContain("Copiando archivos...");
    expect(capture.history()).not.toContain("Copiando archivos...");
    expect(capture.text().endsWith("\n")).toBe(true);
    expect(snapshots.length).toBeGreaterThan(3);
  });

  test("spinner stop and fail clear the live line and record results", () => {
    const capture = createFrameCapture({ color: false });
    const stopped = capture.spinner("Descargando...");
    stopped.text = "Descargando repo...";
    stopped.stop();
    expect(capture.lines()).not.toContain("Descargando repo...");

    const failed = capture.spinner("Instalando...");
    failed.fail("No se pudo instalar");
    expect(capture.lines()).toEqual(["✖ No se pudo instalar"]);
    capture.clear();
    expect(capture.lines()).toEqual([]);
    expect(capture.text()).toBe("");
  });

  test("composes captured output with header and leading lines clipped to rows", () => {
    const capture = createFrameCapture({ color: false });
    capture.log("uno");
    capture.log("dos");
    capture.log("tres");
    capture.spinner("Creando proyecto...");

    const frame = composeCaptureFrame(
      capture,
      { columns: 40, rows: 6 },
      { header: ["header"], leading: ["dots"], reserveLastRow: true }
    );
    expect(frame).toEqual([
      "header",
      "",
      "dots",
      "",
      "uno",
      "",
    ]);
    expect(frame.length).toBe(6);
  });

  test("fitFrameLines never exceeds the row budget", () => {
    expect(fitFrameLines(["1", "2", "3"], { columns: 10, rows: 2 })).toEqual([
      "1",
      "2",
    ]);
    expect(
      fitFrameLines(["1", "2", "3"], { columns: 10, rows: 3 }, { reserveLastRow: true })
    ).toEqual(["1", "2", ""]);
    expect(fitFrameLines(["1"], { columns: 10, rows: 0 })).toEqual([]);
  });
});

describe("fullscreen session lifecycle", () => {
  test("enters once, keeps frames in the session and leaves only at the end", () => {
    const stream = fakeStream({ isTTY: true, columns: 40, rows: 12 });
    const screen = createScreen(stream, {
      stdin: { isTTY: true },
      env: {},
      hooks: false,
    });
    const session = createFullscreenSession(screen);

    expect(session.active).toBe(false);
    expect(session.ended).toBe(false);

    const capture = createFrameCapture({
      color: false,
      onChange: (current) => session.frame(current.lines()),
    });
    session.begin();
    capture.log("creando");
    capture.spinner("Creando proyecto...").succeed("Listo");
    session.frame(["pregunta global"]);
    screen.redraw();

    expect(session.active).toBe(true);
    expect(stream.chunks.filter((chunk) => chunk === ENTER_SEQUENCE)).toHaveLength(1);
    expect(stream.chunks.filter((chunk) => chunk === LEAVE_SEQUENCE)).toHaveLength(0);
    const beforeLeave = stream.chunks.join("");
    expect(beforeLeave).toContain("Creando proyecto...");
    expect(beforeLeave).not.toContain(LEAVE_SEQUENCE);

    session.end();
    session.end();
    session.frame(["despues"]);
    expect(session.ended).toBe(true);
    expect(session.active).toBe(false);
    expect(stream.chunks.filter((chunk) => chunk === LEAVE_SEQUENCE)).toHaveLength(1);
    expect(stream.chunks[stream.chunks.length - 1]).toBe(LEAVE_SEQUENCE);
  });

  test("reuses an existing screen without re-entering", () => {
    const stream = fakeStream({ isTTY: true, columns: 40, rows: 12 });
    const screen = createScreen(stream, {
      stdin: { isTTY: true },
      env: {},
      hooks: false,
    });
    screen.enter();
    const session = createFullscreenSession(screen);
    session.begin();
    session.frame(["skills"]);
    expect(stream.chunks.filter((chunk) => chunk === ENTER_SEQUENCE)).toHaveLength(1);
    session.end();
    expect(stream.chunks.filter((chunk) => chunk === LEAVE_SEQUENCE)).toHaveLength(1);
  });

  test("disabled fullscreen writes nothing through the session", () => {
    const stream = fakeStream({ isTTY: false });
    const screen = createScreen(stream, {
      stdin: { isTTY: false },
      env: {},
      hooks: false,
    });
    const session = createFullscreenSession(screen);
    session.begin();
    session.frame(["frame"]);
    session.end();
    expect(session.ended).toBe(true);
    expect(stream.chunks).toEqual([]);
  });
});
