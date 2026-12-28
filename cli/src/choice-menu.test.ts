/** Generic two-column choice panel renderer (spec S1). */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { MENU_ACCENT, visibleLength } from "./menu.js";
import {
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
  test("renders the title above the columns and starts the detail box at the options", () => {
    const plain = render(0).map(strip);
    expect(plain[0]).toBe("? ¿Qué querés crear?");
    expect(plain.filter((line) => line.includes("? ¿Qué querés crear?")).length).toBe(1);
    expect(plain[1]).toBe("");
    const optionsRow = plain.findIndex((line) => line.includes("❯ Alpha"));
    const boxTop = plain.findIndex((line) => line.includes("┌─ Detalle "));
    expect(optionsRow).toBe(2);
    expect(boxTop).toBe(optionsRow);
    const boxCol = plain[boxTop].indexOf("┌─ Detalle ");
    const left = plain
      .slice(optionsRow, optionsRow + 3)
      .map((line) => line.slice(0, boxCol).trim())
      .filter(Boolean);
    expect(left).toEqual(["❯ Alpha", "Beta", "Gamma"]);
    const leftOnly = plain.map((line) => line.slice(0, boxCol)).join("\n");
    expect(leftOnly).not.toContain("Primera opción");
  });

  test("wraps the full-width title above the columns without narrowing it to the left column", () => {
    const title =
      "¿Qué querés crear en este proyecto con un título que ocupa buena parte del ancho?";
    const plain = render(0, { columns: 100, title }).map(strip);
    expect(plain[0]).toBe(`? ${title}`);
    expect(plain.filter((line) => line.includes(title)).length).toBe(1);
    const boxTop = plain.findIndex((line) => line.includes("┌─ Detalle "));
    expect(boxTop).toBeGreaterThan(1);
  });

  test("fits a long option label on one line at 100 columns with a single cursor", () => {
    const items: ChoiceItem<string>[] = [
      {
        value: "reopen",
        label: "Abrir de nuevo en el navegador",
        detail: ["Vuelve a lanzar el navegador."],
      },
      {
        value: "close",
        label: "Cerrar el studio",
        detail: ["Libera el puerto."],
      },
    ];
    const plain = render(0, { columns: 100, items }).map(strip);
    const optionLines = plain.filter((line) =>
      line.includes("Abrir de nuevo en el navegador")
    );
    expect(optionLines.length).toBe(1);
    expect(optionLines[0].startsWith("❯ Abrir de nuevo en el navegador")).toBe(true);
    expect(plain.join("\n").match(/❯/g)?.length ?? 0).toBe(1);
    const optionsRow = plain.findIndex((line) => line.includes("❯ Abrir"));
    const boxTop = plain.findIndex((line) => line.includes("┌─ Detalle "));
    expect(boxTop).toBe(optionsRow);
    const boxCol = plain[boxTop].indexOf("┌─ Detalle ");
    expect(boxCol).toBeGreaterThan("❯ Abrir de nuevo en el navegador".length);
  });

  test("wraps an overlong label with aligned continuations and no repeated cursor or marker", () => {
    const label =
      "Opción activa con una etiqueta demasiado larga para entrar en la columna izquierda de opciones";
    for (const multi of [false, true]) {
      const items: ChoiceItem<string>[] = [
        { value: "active", label, detail: ["Detalle breve."] },
      ];
      const plain = render(0, {
        columns: 100,
        items,
        multi,
        selectedValues: multi ? ["active"] : undefined,
      }).map(strip);
      const first = plain.findIndex((line) =>
        line.startsWith(multi ? "❯ ◉ " : "❯ ")
      );
      expect(first).toBeGreaterThan(0);
      const boxCol = plain[first].indexOf("┌─ Detalle ");
      expect(boxCol).toBeGreaterThan(0);
      const leftRows: string[] = [];
      for (let index = first; index < plain.length; index += 1) {
        const left = plain[index].slice(0, boxCol).trimEnd();
        if (left === "") break;
        leftRows.push(left);
      }
      expect(leftRows.length).toBeGreaterThan(1);
      const textCol = multi ? 4 : 2;
      const texts = leftRows.map((row) => row.slice(textCol));
      expect(texts.join(" ")).toBe(label);
      expect(plain.join("\n").match(/❯/g)?.length ?? 0).toBe(1);
      expect(plain.join("\n").match(/◉/g)?.length ?? 0).toBe(multi ? 1 : 0);
      expect(plain.join("\n").match(/○/g)?.length ?? 0).toBe(0);
      expect(leftRows[0].startsWith(multi ? "❯ ◉ " : "❯ ")).toBe(true);
      for (const row of leftRows.slice(1)) {
        expect(row.slice(0, textCol)).toBe(" ".repeat(textCol));
        expect(row[textCol]).not.toBe(" ");
        expect(row).not.toMatch(/[❯◉○]/);
      }
    }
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
  test("stacks the title, list and detail box below 78 columns", () => {
    const plain = render(0, { columns: 60, rows: 30 }).map(strip);
    expect(plain[0]).toBe("? ¿Qué querés crear?");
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

describe("renderChoicePanel item headings", () => {
  const HEADED: ChoiceItem<string>[] = [
    {
      value: "alpha",
      label: "Alpha",
      detail: ["Primera opción."],
      heading: "CATEGORÍA UNO",
    },
    { value: "beta", label: "Beta", detail: ["Segunda opción."] },
    {
      value: "gamma",
      label: "Gamma",
      detail: ["Tercera opción."],
      heading: "CATEGORÍA DOS",
    },
  ];

  test("prints each heading immediately before its item in the wide left column", () => {
    const plain = render(0, { items: HEADED, columns: 100 }).map(strip);
    const boxTop = plain.findIndex((line) => line.includes("┌─ Detalle "));
    const helpRow = plain.findIndex((line) => line.includes("↑↓/j/k"));
    const boxCol = plain[boxTop].indexOf("┌─ Detalle ");
    const left = plain
      .slice(boxTop, helpRow)
      .map((line) => line.slice(0, boxCol).trim())
      .filter(Boolean);
    expect(left).toEqual([
      "CATEGORÍA UNO",
      "❯ Alpha",
      "Beta",
      "CATEGORÍA DOS",
      "Gamma",
    ]);
    expect(left.join("\n").match(/❯/g)?.length ?? 0).toBe(1);
  });

  test("prints each heading above its item in the narrow stacked layout", () => {
    const plain = render(0, { items: HEADED, columns: 60, rows: 30 }).map(
      strip
    );
    const firstHeading = plain.indexOf("CATEGORÍA UNO");
    expect(firstHeading).toBeGreaterThan(1);
    expect(plain[firstHeading + 1]).toContain("❯ Alpha");
    const secondHeading = plain.indexOf("CATEGORÍA DOS");
    expect(secondHeading).toBeGreaterThan(firstHeading);
    expect(plain[secondHeading + 1]).toContain("Gamma");
    expect(plain.join("\n").match(/❯/g)?.length ?? 0).toBe(1);
  });

  test("keeps selection, defaults and wrapping on items only, never headings", async () => {
    const selected = render(2, { items: HEADED }).map(strip).join("\n");
    expect(selected).toContain("❯ Gamma");
    expect(selected.match(/❯/g)?.length ?? 0).toBe(1);

    const result = await drivePrompt(
      () =>
        promptChoice({
          title: "¿Qué querés crear?",
          items: HEADED,
          defaultValue: "gamma",
          color: false,
          size: () => ({ columns: 100, rows: 40 }),
        }),
      [
        { input: "j", key: { name: "j" } },
        { input: "k", key: { name: "k" } },
        { input: "k", key: { name: "k" } },
        { input: "\r", key: { name: "return" } },
      ]
    );
    expect(result).toEqual({ kind: "value", value: "beta" });
  });

  test("widens the left column so headings stay on one line", () => {
    const heading = "ENCABEZADO DE CATEGORÍA MUY LARGO";
    const items: ChoiceItem<string>[] = [
      { value: "a", label: "A", detail: ["Detalle."], heading },
    ];
    const plain = render(0, { items, columns: 100 }).map(strip);
    const headingLines = plain.filter((line) => line.includes(heading));
    expect(headingLines.length).toBe(1);
    const boxCol = headingLines[0].indexOf("┌─ Detalle ");
    expect(boxCol).toBeGreaterThan(heading.length);
    for (const line of plain) {
      expect(visibleLength(line)).toBeLessThanOrEqual(100);
    }
  });

  test("counts headings in the rows budget and clips them within columns", () => {
    const items: ChoiceItem<string>[] = Array.from(
      { length: 6 },
      (_, index) => ({
        value: `item-${index}`,
        label: `Opción ${index + 1}`,
        detail: ["Detalle."],
        ...(index % 2 === 0
          ? {
              heading: `GRUPO ${index + 1} CON UN TÍTULO QUE NECESITA ENVOLVERSE EN TERMINALES ANGOSTAS`,
            }
          : {}),
      })
    );
    for (const columns of [40, 60, 77, 78, 100]) {
      for (const rows of [5, 8, 30]) {
        const lines = render(0, { columns, rows, items });
        expect(lines.length).toBeLessThanOrEqual(rows);
        for (const line of lines) {
          expect(visibleLength(line)).toBeLessThanOrEqual(columns);
        }
      }
    }
    const tight = render(0, { columns: 60, rows: 3, items: HEADED });
    expect(tight).toHaveLength(3);
    expect(tight.map(strip).join("\n")).not.toContain("Alpha");
  });

  test("dims headings when color is on without accenting or marking them", () => {
    chalk.level = 3;
    const lines = render(0, {
      items: HEADED,
      columns: 100,
      color: true,
    });
    const heading = lines.find((line) => strip(line).startsWith("CATEGORÍA UNO"));
    expect(heading).toBeDefined();
    expect(heading!.startsWith(chalk.dim("CATEGORÍA UNO"))).toBe(true);
    expect(heading).not.toContain(chalk.hex(MENU_ACCENT)("CATEGORÍA UNO"));
    const active = lines.find((line) => strip(line).includes("❯ Alpha"));
    expect(active!.startsWith(chalk.hex(MENU_ACCENT)("❯ Alpha"))).toBe(true);
  });

  test("panels without headings render identically with explicit undefined headings", () => {
    const explicitUndefined = ITEMS.map((item) => ({
      ...item,
      heading: undefined,
    }));
    expect(render(0, { items: explicitUndefined })).toEqual(render(0));
    expect(render(0, { items: explicitUndefined, columns: 60 })).toEqual(
      render(0, { columns: 60 })
    );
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

  test("q rejects single-choice and multi-choice prompts with CliQuitError", async () => {
    const QUIT = { input: "q", key: { name: "q" } };
    const single = await drivePrompt(
      () =>
        promptChoice({
          title: "¿Qué querés hacer?",
          items: ITEMS,
          color: false,
          size: () => ({ columns: 100, rows: 40 }),
        }),
      [QUIT]
    ).then(
      (value) => ({ ok: true as const, value }),
      (error: unknown) => ({ ok: false as const, error })
    );
    expect(single.ok).toBe(false);
    if (!single.ok) expect((single.error as Error).name).toBe("CliQuitError");

    const multi = await drivePrompt(
      () =>
        promptMultiChoiceStep({
          title: "¿Qué querés crear?",
          items: ITEMS,
          color: false,
          size: () => ({ columns: 100, rows: 40 }),
        }),
      [QUIT]
    ).then(
      (value) => ({ ok: true as const, value }),
      (error: unknown) => ({ ok: false as const, error })
    );
    expect(multi.ok).toBe(false);
    if (!multi.ok) expect((multi.error as Error).name).toBe("CliQuitError");
  });

  test("the key help announces q salir", () => {
    expect(render(0, { canGoBack: true }).map(strip).join("\n")).toContain("q salir");
    expect(render(0, { multi: true, canGoBack: false }).map(strip).join("\n")).toContain("q salir");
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
