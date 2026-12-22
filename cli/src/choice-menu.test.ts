/** Generic two-column choice panel renderer (spec S1). */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { MENU_ACCENT, visibleLength } from "./menu.js";
import {
  CHOICE_LEFT_WIDTH,
  promptChoice,
  promptMultiChoice,
  promptMultiChoiceStep,
  renderChoicePanel,
  type ChoiceItem,
} from "./choice-menu.js";

const ANSI = /\u001b\[[0-9:;]*m/g;
const savedLevel = chalk.level;

afterEach(() => {
  chalk.level = savedLevel;
});

const strip = (text: string): string => text.replace(ANSI, "");

const ITEMS: ChoiceItem<string>[] = [
  {
    value: "alpha",
    label: "Alpha",
    detail: ["Primera opción del panel.", "", "Crea un monorepo backend + frontend."],
  },
  {
    value: "beta",
    label: "Beta",
    detail: [
      "Segunda opción con una descripción bastante larga que debe envolverse dentro del cuadro de detalle sin desbordar la terminal.",
      "",
      "Crea solo la API.",
    ],
  },
  {
    value: "gamma",
    label: "Gamma",
    detail: ["Tercera opción."],
  },
];

function render(
  selectedIndex: number,
  options: {
    columns?: number;
    rows?: number;
    color?: boolean;
    multi?: boolean;
    selectedValues?: readonly string[];
    items?: ChoiceItem<string>[];
    title?: string;
    canGoBack?: boolean;
  } = {}
): string[] {
  return renderChoicePanel({
    title: options.title ?? "¿Qué querés crear?",
    items: options.items ?? ITEMS,
    selectedIndex,
    selectedValues: options.selectedValues,
    multi: options.multi,
    columns: options.columns ?? 100,
    rows: options.rows ?? 40,
    color: options.color ?? false,
    canGoBack: options.canGoBack,
  });
}

async function driveMultiPrompt(
  keys: Array<{ input: string; key: { name: string } }>,
  defaultSelectedValues?: readonly string[]
): Promise<string[]> {
  const stdin = process.stdin;
  const stdout = process.stdout;
  const originalSetRawMode = stdin.setRawMode;
  const originalResume = stdin.resume;
  const originalPause = stdin.pause;
  const originalWrite = stdout.write;
  stdin.setRawMode = (() => stdin) as typeof stdin.setRawMode;
  stdin.resume = (() => stdin) as typeof stdin.resume;
  stdin.pause = (() => stdin) as typeof stdin.pause;
  stdout.write = (() => true) as typeof stdout.write;
  try {
    const pending = promptMultiChoice({
      title: "¿Qué querés crear?",
      items: ITEMS,
      defaultSelectedValues,
      color: false,
      size: () => ({ columns: 100, rows: 40 }),
    });
    for (const entry of keys) stdin.emit("keypress", entry.input, entry.key);
    return await pending;
  } finally {
    stdin.setRawMode = originalSetRawMode;
    stdin.resume = originalResume;
    stdin.pause = originalPause;
    stdout.write = originalWrite;
  }
}

async function drivePrompt<T>(
  start: () => Promise<T>,
  keys: Array<{ input: string; key: { name: string } }>
): Promise<T> {
  const stdin = process.stdin;
  const stdout = process.stdout;
  const originalSetRawMode = stdin.setRawMode;
  const originalResume = stdin.resume;
  const originalPause = stdin.pause;
  const originalWrite = stdout.write;
  stdin.setRawMode = (() => stdin) as typeof stdin.setRawMode;
  stdin.resume = (() => stdin) as typeof stdin.resume;
  stdin.pause = (() => stdin) as typeof stdin.pause;
  stdout.write = (() => true) as typeof stdout.write;
  try {
    const pending = start();
    for (const entry of keys) stdin.emit("keypress", entry.input, entry.key);
    return await pending;
  } finally {
    stdin.setRawMode = originalSetRawMode;
    stdin.resume = originalResume;
    stdin.pause = originalPause;
    stdout.write = originalWrite;
  }
}

describe("renderChoicePanel wide layout", () => {
  test("shows the title and only item labels in the left column", () => {
    const plain = render(0).map(strip);
    const left = plain
      .slice(0, 5)
      .map((line) => line.slice(0, CHOICE_LEFT_WIDTH).trim())
      .filter(Boolean);
    expect(left).toEqual([
      "? ¿Qué querés crear?",
      "❯ Alpha",
      "Beta",
      "Gamma",
    ]);
    const leftOnly = plain
      .map((line) => line.slice(0, CHOICE_LEFT_WIDTH))
      .join("\n");
    expect(leftOnly).not.toContain("Primera opción");
  });

  test("draws the detail box for the highlighted item and updates it", () => {
    const first = render(0).map(strip).join("\n");
    expect(first).toContain("┌─ Detalle ");
    expect(first).toContain("│");
    expect(first).toContain("└");
    expect(first).toContain("Crea un monorepo backend + frontend.");

    const second = render(1).map(strip).join("\n");
    expect(second).not.toBe(first);
    expect(second).toContain("Crea solo la API.");
    expect(second).toContain("Segunda opción con una descripción bastante larga");
  });

  test("wraps long detail lines inside the box and fits the columns", () => {
    for (const columns of [78, 80, 100, 140]) {
      const lines = render(1, { columns, color: false });
      for (const line of lines) {
        expect(visibleLength(line)).toBeLessThanOrEqual(columns);
      }
      const boxLines = lines.filter((line) => strip(line).includes("│"));
      expect(boxLines.length).toBeGreaterThan(2);
    }
  });

  test("paints the whole active row with the brand accent after stripping internal ANSI", () => {
    chalk.level = 3;
    const coloredLabel = chalk.hex("#5FA04E")("◉ Alpha");
    const items: ChoiceItem<string>[] = [
      { value: "alpha", label: coloredLabel, detail: ["d"] },
      { value: "beta", label: "Beta", detail: ["d"] },
    ];
    const lines = render(0, { color: true, items, columns: 100 });
    const active = lines.find((line) => strip(line).includes("❯ ◉ Alpha"));
    expect(active).toBeDefined();
    const expected = chalk.hex(MENU_ACCENT)("❯ ◉ Alpha");
    expect(active!.startsWith(expected)).toBe(true);
    expect(active).not.toContain(chalk.hex("#5FA04E")("◉ Alpha"));
    const inactive = lines.find((line) => strip(line).includes("Beta"));
    expect(inactive).not.toContain(chalk.hex(MENU_ACCENT)("Beta"));
  });
});

describe("renderChoicePanel narrow layout", () => {
  test("stacks the list above the detail box below 78 columns", () => {
    const plain = render(0, { columns: 60, rows: 30 }).map(strip);
    const lastItem = plain.findIndex((line) => line.includes("Gamma"));
    const boxTop = plain.findIndex((line) => line.includes("┌─ Detalle "));
    expect(lastItem).toBeGreaterThanOrEqual(0);
    expect(boxTop).toBeGreaterThan(lastItem);
    expect(plain.some((line) => line.includes("❯ Alpha"))).toBe(true);
    expect(plain.join("\n")).toContain("Crea un monorepo backend + frontend.");
  });
});

describe("renderChoicePanel multi-select", () => {
  test("marks checked and unchecked items and keeps the cursor", () => {
    const plain = render(1, {
      multi: true,
      selectedValues: ["alpha", "gamma"],
    })
      .map(strip)
      .join("\n");
    expect(plain).toContain("  ◉ Alpha");
    expect(plain).toContain("❯ ○ Beta");
    expect(plain).toContain("  ◉ Gamma");
    expect(plain).toContain("espacio marcar");
    expect(plain).toContain("a todas");
    expect(plain).toContain("enter confirmar");
  });

  test("space toggles the active row and enter confirms the selection", async () => {
    const result = await driveMultiPrompt([
      { input: " ", key: { name: "space" } },
      { input: "\r", key: { name: "return" } },
    ]);
    expect(result).toEqual(["alpha"]);
  });

  test("a selects every item when the selection is partial", async () => {
    const result = await driveMultiPrompt(
      [
        { input: "a", key: { name: "a" } },
        { input: "\r", key: { name: "return" } },
      ],
      ["alpha"]
    );
    expect(result).toEqual(["alpha", "beta", "gamma"]);
  });

  test("a clears every item when all are selected", async () => {
    const result = await driveMultiPrompt(
      [
        { input: "a", key: { name: "a" } },
        { input: "\r", key: { name: "return" } },
      ],
      ["alpha", "beta", "gamma"]
    );
    expect(result).toEqual([]);
  });

  test("accenting the active multi row strips internal ANSI from the whole row", () => {
    chalk.level = 3;
    const items: ChoiceItem<string>[] = [
      { value: "alpha", label: chalk.hex("#5FA04E")("Alpha"), detail: ["d"] },
      { value: "beta", label: "Beta", detail: ["d"] },
    ];
    const lines = render(0, {
      color: true,
      multi: true,
      selectedValues: ["alpha"],
      items,
    });
    const active = lines.find((line) => strip(line).includes("❯ ◉ Alpha"));
    expect(active!.startsWith(chalk.hex(MENU_ACCENT)("❯ ◉ Alpha"))).toBe(true);
  });
});

describe("renderChoicePanel bounds and NO_COLOR", () => {
  test("never exceeds the terminal columns or rows", () => {
    const manyItems: ChoiceItem<string>[] = Array.from({ length: 9 }, (_, i) => ({
      value: `item-${i}`,
      label: `Opción ${i + 1}`,
      detail: [
        `Detalle largo de la opción ${i + 1} con suficientes palabras para envolver en varias líneas dentro del cuadro derecho de la terminal.`,
      ],
    }));
    for (const columns of [40, 60, 77, 78, 80, 100, 140]) {
      for (let selectedIndex = 0; selectedIndex < manyItems.length; selectedIndex += 1) {
        const lines = render(selectedIndex, {
          columns,
          rows: 30,
          items: manyItems,
        });
        expect(lines.length).toBeLessThanOrEqual(30);
        for (const line of lines) {
          expect(visibleLength(line)).toBeLessThanOrEqual(columns);
        }
      }
    }
    expect(render(0, { columns: 60, rows: 8 }).length).toBeLessThanOrEqual(8);
  });

  test("produces deterministic plain output without ANSI when color is off", () => {
    chalk.level = 3;
    const items: ChoiceItem<string>[] = [
      { value: "alpha", label: chalk.hex("#FF5D01")("Alpha"), detail: ["Detalle"] },
    ];
    const first = render(0, { columns: 80, rows: 24, color: false, items });
    const second = render(0, { columns: 80, rows: 24, color: false, items });
    expect(first).toEqual(second);
    expect(first.join("\n")).not.toMatch(ANSI);
    expect(first.join("\n")).toContain("Alpha");
  });

  test("shows the back or cancel hint depending on canGoBack", () => {
    const cancel = render(0, { canGoBack: false }).map(strip).join("\n");
    expect(cancel).toContain("esc para cancelar");
    const back = render(0, { canGoBack: true }).map(strip).join("\n");
    expect(back).toContain("esc para volver");
  });
});

describe("prompt escape back sentinel", () => {
  const ESC = { input: "\u001b", key: { name: "escape" } };
  const ENTER = { input: "\r", key: { name: "return" } };

  test("single-choice prompt resolves back on Esc instead of throwing", async () => {
    const result = await drivePrompt(
      () =>
        promptChoice({
          title: "¿Qué querés hacer?",
          items: ITEMS,
          color: false,
          size: () => ({ columns: 100, rows: 40 }),
        }),
      [ESC, ENTER]
    );
    expect(result).toEqual({ kind: "back" });
  });

  test("multi-choice step prompt resolves back on Esc instead of throwing", async () => {
    const result = await drivePrompt(
      () =>
        promptMultiChoiceStep({
          title: "¿Qué querés crear?",
          items: ITEMS,
          color: false,
          size: () => ({ columns: 100, rows: 40 }),
        }),
      [ESC, ENTER]
    );
    expect(result).toEqual({ kind: "back" });
  });

  test("single-choice prompt still resolves the selected value on Enter", async () => {
    const result = await drivePrompt(
      () =>
        promptChoice({
          title: "¿Qué querés hacer?",
          items: ITEMS,
          defaultValue: "beta",
          color: false,
          size: () => ({ columns: 100, rows: 40 }),
        }),
      [ENTER]
    );
    expect(result).toEqual({ kind: "value", value: "beta" });
  });
});
