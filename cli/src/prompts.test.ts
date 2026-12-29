/** Pure choice data and detail lines for every interactive selector (spec S1). */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { join } from "node:path";
import { findTemplate, getDesignSystemTemplates, getTemplatesByLayer } from "./templates.js";
import { readDesignPreview } from "./design-preview.js";
import { renderChoicePanel } from "./choice-menu.js";
import {
  buildDashboardAppChoices,
  buildDesignDashboardChoices,
  buildDesignSystemChoices,
  buildGlobalTargetChoices,
  buildPackageManagerChoices,
  buildProjectDesignSystemChoices,
  buildProjectSkillTargetChoices,
  buildScopeChoices,
  buildSkillsActionChoices,
  buildStudioActionChoices,
  buildTemplateChoices,
  selectGlobalTargets,
  selectSkillsAction,
  selectStudioAction,
} from "./prompts.js";

const REPO_ROOT = join(import.meta.dir, "..", "..");
const ANSI = /\u001b\[[0-9:;]*m/g;
const savedLevel = chalk.level;

afterEach(() => {
  chalk.level = savedLevel;
});

const plain = (lines: readonly string[]): string =>
  lines.join("\n").replace(ANSI, "");

describe("scope choices", () => {
  test("explain what each scope creates", () => {
    const choices = buildScopeChoices();
    expect(choices.map((choice) => choice.label)).toEqual([
      "Full stack",
      "Solo backend",
      "Solo frontend",
    ]);
    const full = plain(choices[0].detail);
    expect(full).toContain("monorepo");
    expect(full).toContain("backend/");
    expect(full).toContain("frontend/");
    const backend = plain(choices[1].detail);
    expect(backend).toContain("API");
    const frontend = plain(choices[2].detail);
    expect(frontend).toContain("app");
    expect(frontend).toContain("sistema de diseño");
    expect(frontend).toContain("dashboard de ejemplo");
  });
});

describe("template choices", () => {
  test("backend labels carry the badge and detail carries real registry data", () => {
    const choices = buildTemplateChoices("backend");
    expect(choices.map((choice) => choice.value)).toEqual(
      getTemplatesByLayer("backend")
    );
    for (const choice of choices) {
      expect(choice.label).toContain(choice.value.name);
      const detail = plain(choice.detail);
      expect(detail).toContain(choice.value.description);
      expect(detail).toContain(choice.value.runtime);
      expect(detail).toContain(choice.value.layer);
      expect(detail).toContain("API");
    }
  });

  test("frontend labels carry the badge and detail notes the design system step", () => {
    const choices = buildTemplateChoices("frontend");
    for (const choice of choices) {
      const detail = plain(choice.detail);
      expect(detail).toContain(choice.value.description);
      expect(detail).toContain(choice.value.runtime);
      expect(detail).toContain(choice.value.layer);
      expect(detail).toContain("sistema de diseño");
      expect(detail).toContain("dashboard de ejemplo");
    }
  });
});

describe("design system choices", () => {
  test("detail renders the real preview palette, typography and apps", async () => {
    const templates = getDesignSystemTemplates();
    const previews = await Promise.all(
      templates.map((template) => readDesignPreview(REPO_ROOT, template))
    );
    const choices = buildDesignSystemChoices(
      templates.map((template, index) => ({ template, preview: previews[index] }))
    );
    expect(choices.length).toBe(8);
    for (const choice of choices) {
      expect(choice.label).toContain(choice.value.name);
      const detail = plain(choice.detail);
      const preview = previews[templates.indexOf(choice.value)];
      expect(detail).toContain(preview.title);
      expect(detail).toContain(preview.palette[0].hex);
      expect(detail).toContain(preview.palette[0].token);
      expect(detail).toContain("Aa Bb Cc 0123");
      expect(detail).toContain("Barbería");
      expect(detail).toContain("Punto de venta");
    }
  });

  test("offline previews still show the real palette and typography detail", async () => {
    const templates = getDesignSystemTemplates();
    const previews = await Promise.all(
      templates.map((template) => readDesignPreview(undefined, template))
    );
    const choices = buildProjectDesignSystemChoices(
      templates.map((template, index) => ({
        template,
        preview: previews[index],
      }))
    );
    for (const choice of choices.slice(1)) {
      const detail = plain(choice.detail);
      expect(detail, choice.value).toContain("Paleta:");
      expect(detail, choice.value).toContain("Tipografía:");
      expect(detail, choice.value).toContain("███");
      expect(detail, choice.value).not.toContain("sin tokens legibles");
      expect(detail, choice.value).not.toContain("sin tipografía legible");
    }
  });

  test("project design system list starts with Ninguno explaining nothing is copied", async () => {
    const templates = getDesignSystemTemplates();
    const previews = await Promise.all(
      templates.map((template) => readDesignPreview(REPO_ROOT, template))
    );
    const choices = buildProjectDesignSystemChoices(
      templates.map((template, index) => ({ template, preview: previews[index] }))
    );
    expect(choices[0].value).toBe("none");
    expect(choices[0].label).toBe("Ninguno");
    expect(plain(choices[0].detail)).toContain("No copia");
    expect(choices[0].detail.join(" ")).toContain("design/design-system/");
    expect(choices[1].value).toBe("md3");
    expect(plain(choices[1].detail)).toContain("--primary");
  });

  test("renderer shows the preview card in the detail box and changes live", async () => {
    chalk.level = 0;
    const templates = getDesignSystemTemplates();
    const previews = await Promise.all(
      templates.map((template) => readDesignPreview(REPO_ROOT, template))
    );
    const choices = buildProjectDesignSystemChoices(
      templates.map((template, index) => ({ template, preview: previews[index] }))
    );
    const first = renderChoicePanel({
      title: "¿Qué sistema de diseño querés usar?",
      items: choices,
      selectedIndex: 0,
      columns: 100,
      rows: 40,
      color: false,
    })
      .map((line) => line.replace(ANSI, ""))
      .join("\n");
    const system = renderChoicePanel({
      title: "¿Qué sistema de diseño querés usar?",
      items: choices,
      selectedIndex: 1,
      columns: 100,
      rows: 40,
      color: false,
    })
      .map((line) => line.replace(ANSI, ""))
      .join("\n");
    expect(first).toContain("No copia");
    expect(first).not.toContain("--primary");
    expect(system).toContain("--primary");
    expect(system).toContain("Material Design 3");
  });
});

describe("dashboard choices", () => {
  test("design dashboard list explains Ninguno and shows app purpose plus destination", () => {
    const template = findTemplate("md3")!;
    const choices = buildDesignDashboardChoices(template);
    expect(choices[0].value).toBe("none");
    expect(plain(choices[0].detail)).toContain("No copia ningún dashboard");
    const pos = choices.find((choice) => choice.value === "pos")!;
    expect(pos.label).toContain("Punto de venta");
    const detail = plain(pos.detail);
    expect(detail).toContain("Punto de venta con caja y ventas");
    expect(detail).toContain("design/design-system/md3/dashboard/pos/");
  });

  test("dashboard app list shows the app purpose and project destination without Ninguno", () => {
    const template = findTemplate("md3")!;
    const choices = buildDashboardAppChoices(template);
    expect(choices.length).toBe(8);
    expect(choices.some((choice) => choice.value === "none")).toBe(false);
    const barberia = choices.find((choice) => choice.value === "barberia")!;
    expect(barberia.label).toContain("Barbería");
    const detail = plain(barberia.detail);
    expect(detail).toContain("Turnos, servicios y clientes de una barbería");
    expect(detail).toContain("raíz del proyecto nuevo");
  });
});

describe("package manager choices", () => {
  test("keep the current descriptions in the detail lines", () => {
    const choices = buildPackageManagerChoices();
    expect(choices.map((choice) => choice.label)).toEqual(["pnpm", "npm", "bun"]);
    expect(plain(choices[0].detail)).toContain("más rápido, lockfile determinista");
    expect(plain(choices[1].detail)).toContain("el que viene con Node");
    expect(plain(choices[2].detail)).toContain("instalación veloz y runner integrado");
  });
});

describe("skills action choices", () => {
  test("explain installing and removing", () => {
    const choices = buildSkillsActionChoices();
    expect(choices.map((choice) => choice.value)).toEqual(["install", "remove"]);
    expect(choices[0].label).toBe("Instalar / actualizar");
    expect(plain(choices[0].detail)).toContain("Copia el bundle");
    expect(choices[1].label).toBe("Eliminar");
    expect(plain(choices[1].detail)).toContain("Borra las skills globales");
  });
});

describe("global target choices", () => {
  const inputs = [
    { name: "OpenCode global (/home/ana/.config/opencode)", value: "opencode" as const },
    { name: "Pi global (/home/ana/.pi/agent)", value: "pi" as const },
    { name: "Gentle Shell global (/home/ana/.gentle-shell/agent)", value: "gentle-shell" as const },
    { name: "Agent Skills global (/home/ana/.agents/skills)", value: "agents" as const },
  ];

  test("labels are short names and install details carry path, skills and commands", () => {
    const choices = buildGlobalTargetChoices(inputs, "install");
    expect(choices.map((choice) => choice.label)).toEqual([
      "OpenCode",
      "Pi",
      "Gentle Shell",
      "Agent Skills",
    ]);
    expect(plain(choices[0].detail)).toContain("/home/ana/.config/opencode");
    expect(plain(choices[0].detail)).toContain("skills/<name>/");
    expect(plain(choices[0].detail)).toContain("command/<name>.md");
    expect(plain(choices[1].detail)).toContain("prompts/<name>.md");
    expect(plain(choices[2].detail)).toContain("prompts/<name>.md");
    const agents = plain(choices[3].detail);
    expect(agents).toContain("/home/ana/.agents/skills");
    expect(agents).toContain("skills/<name>/");
    expect(agents).toContain("sin commands");
  });

  test("remove details say what is removed for each destination", () => {
    const choices = buildGlobalTargetChoices(inputs, "remove");
    const detail = plain(choices[0].detail);
    expect(detail).toContain("Elimina");
    expect(detail).toContain("/home/ana/.config/opencode");
    expect(detail).toContain("skills/<name>/");
    expect(detail).toContain("command/<name>.md");
  });
});

describe("project skill target choices", () => {
  test("lists OpenCode, Pi and Gentle Shell with their real project layouts", () => {
    const choices = buildProjectSkillTargetChoices();
    expect(choices.map((choice) => choice.value)).toEqual([
      "opencode",
      "pi",
      "gentle-shell",
    ]);
    expect(choices.map((choice) => choice.label)).toEqual([
      "OpenCode",
      "Pi",
      "Gentle Shell",
    ]);
    const opencode = plain(choices[0].detail);
    expect(opencode).toContain(".opencode/skills/<name>/");
    expect(opencode).toContain("SKILL.md");
    expect(opencode).toContain(".opencode/command/<name>.md");
    const pi = plain(choices[1].detail);
    expect(pi).toContain(".pi/skills/<name>/");
    expect(pi).toContain(".pi/commands/<name>.md");
    const gentle = plain(choices[2].detail);
    expect(gentle).toContain(".agents/skills/<name>/");
    expect(gentle).toContain(".agents/commands/<name>.md");
    expect(gentle).toContain("Agent Skills");
  });
});

describe("studio action choices", () => {
  test("explain reopening and closing the studio", () => {
    const choices = buildStudioActionChoices();
    expect(choices.map((choice) => choice.value)).toEqual(["reopen", "close"]);
    expect(choices[0].label).toContain("Abrir de nuevo");
    expect(plain(choices[0].detail)).toContain("navegador");
    expect(choices[1].label).toContain("Cerrar");
    expect(plain(choices[1].detail)).toContain("puerto");
  });

  test("offers connecting the MCP when asked", () => {
    const choices = buildStudioActionChoices({ showConnectMcp: true });
    expect(choices.map((choice) => choice.value)).toEqual([
      "reopen",
      "connect-mcp",
      "close",
    ]);
    const connect = choices[1];
    expect(connect.label).toContain("Conectar MCP");
    expect(plain(connect.detail)).toContain("opencode.json");
    expect(plain(connect.detail)).toContain(".pi/mcp.json");
  });

  test("renders the studio panel cleanly at 100 columns", () => {
    const lines = renderChoicePanel({
      title: "Studio en http://127.0.0.1:45973",
      items: buildStudioActionChoices(),
      selectedIndex: 0,
      columns: 100,
      rows: 34,
      color: false,
    }).map((line) => line.replace(ANSI, ""));
    const text = lines.join("\n");
    expect(lines[0]).toBe("? Studio en http://127.0.0.1:45973");
    expect(
      lines.filter((line) => line.includes("? Studio en http://127.0.0.1:45973"))
        .length
    ).toBe(1);
    const active = lines.filter((line) =>
      line.includes("Abrir de nuevo en el navegador")
    );
    expect(active.length).toBe(1);
    expect(active[0].startsWith("❯ Abrir de nuevo en el navegador")).toBe(true);
    expect(text.match(/❯/g)?.length ?? 0).toBe(1);
    expect(
      lines.filter((line) => line.includes("Cerrar el studio")).length
    ).toBe(1);
    const optionsRow = lines.findIndex((line) =>
      line.includes("❯ Abrir de nuevo en el navegador")
    );
    const boxRow = lines.findIndex((line) => line.includes("┌─ Detalle "));
    expect(boxRow).toBe(optionsRow);
    expect(lines[boxRow].indexOf("┌─ Detalle ")).toBeGreaterThan(
      "❯ Abrir de nuevo en el navegador".length
    );
  });
});

const ESC = { input: "\u001b", key: { name: "escape" } };
const ENTER = { input: "\r", key: { name: "return" } };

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

describe("back-enabled action prompts", () => {
  test("selectSkillsAction returns its value as a StepResult and Esc goes back", async () => {
    const size = () => ({ columns: 100, rows: 40 });
    const selected = await drivePrompt(
      () => selectSkillsAction({ color: false, size }),
      [ENTER]
    );
    expect(selected).toEqual({ kind: "value", value: "install" });
    const back = await drivePrompt(
      () => selectSkillsAction({ color: false, size }),
      [ESC, ENTER]
    );
    expect(back).toEqual({ kind: "back" });
  });

  test("selectStudioAction returns its value as a StepResult and Esc goes back", async () => {
    const size = () => ({ columns: 100, rows: 40 });
    const selected = await drivePrompt(
      () =>
        selectStudioAction("http://127.0.0.1:4321", { color: false, size }),
      [ENTER]
    );
    expect(selected).toEqual({ kind: "value", value: "reopen" });
    const back = await drivePrompt(
      () =>
        selectStudioAction("http://127.0.0.1:4321", { color: false, size }),
      [ESC, ENTER]
    );
    expect(back).toEqual({ kind: "back" });
  });

  test("the studio prompt renders the title and options through renderFrame", async () => {
    const frames: string[][] = [];
    const result = await drivePrompt(
      () =>
        selectStudioAction("http://127.0.0.1:4321", {
          color: false,
          renderFrame: (lines) => frames.push([...lines]),
          size: () => ({ columns: 100, rows: 10 }),
        }),
      [ESC, ENTER]
    );
    expect(result).toEqual({ kind: "back" });
    expect(frames.length).toBeGreaterThan(0);
    const frame = frames[0].map((line) => line.replace(ANSI, "")).join("\n");
    expect(frame).toContain("Studio en");
    expect(frame).toContain("http://127.0.0.1:4321");
    expect(frame).toContain("Abrir de nuevo");
    expect(frame).toContain("navegador");
    expect(frame).toContain("Cerrar el studio");
  });

  test("selectGlobalTargets returns the selected targets as a StepResult and Esc goes back", async () => {
    const choices = [
      { name: "OpenCode global (/home/ana/.config/opencode)", value: "opencode" as const },
      { name: "Pi global (/home/ana/.pi/agent)", value: "pi" as const },
    ];
    const size = () => ({ columns: 100, rows: 40 });
    const selected = await drivePrompt(
      () => selectGlobalTargets(choices, { color: false, size }),
      [ENTER]
    );
    expect(selected).toEqual({ kind: "value", value: [] });
    const back = await drivePrompt(
      () => selectGlobalTargets(choices, { color: false, size }),
      [ESC, ENTER]
    );
    expect(back).toEqual({ kind: "back" });
  });
});
