/** Unit tests for the two-column main menu renderer (spec S2). */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { MENU_ACCENT, visibleLength } from "./menu.js";
import {
  MAIN_MENU_OPTIONS,
  renderMainMenu,
} from "./main-menu.js";

const ANSI = /\u001b\[[0-9:;]*m/g;
const savedLevel = chalk.level;

afterEach(() => {
  chalk.level = savedLevel;
});

const strip = (text: string): string => text.replace(ANSI, "");

function render(
  selectedIndex: number,
  columns = 100,
  rows = 40,
  color = false
): string[] {
  return renderMainMenu({ selectedIndex, columns, rows, color });
}

describe("renderMainMenu wide layout", () => {
  test("shows the heading above the columns and only option names in the left column", () => {
    const plain = render(0).map(strip);
    expect(plain[0]).toBe("? ¿Qué querés hacer?");
    expect(plain.filter((line) => line.includes("? ¿Qué querés hacer?")).length).toBe(1);
    expect(plain[1]).toBe("");
    const optionsRow = plain.findIndex((line) => line.includes("❯ Ver todos los proyectos"));
    const boxTop = plain.findIndex((line) => line.includes("┌─ Detalle "));
    expect(optionsRow).toBe(2);
    expect(boxTop).toBe(optionsRow);
    const boxCol = plain[boxTop].indexOf("┌─ Detalle ");
    const left = plain
      .slice(optionsRow, optionsRow + MAIN_MENU_OPTIONS.length)
      .map((line) => line.slice(0, boxCol).trim())
      .filter(Boolean);
    expect(left).toEqual([
      "❯ Ver todos los proyectos",
      "Crear proyecto",
      "Instalar Sistema de diseño",
      "Instalar Skills",
      "Abrir Studio",
      "Integrar proyecto existente",
    ]);
    const leftOnly = plain.map((line) => line.slice(0, boxCol)).join("\n");
    for (const option of MAIN_MENU_OPTIONS) {
      expect(leftOnly).toContain(option.name);
    }
    expect(leftOnly).not.toContain("full stack");
  });

  test("draws the detail box for the highlighted option", () => {
    const text = render(1).map(strip).join("\n");
    expect(text).toContain("┌─ Detalle ");
    expect(text).toContain("└");
    expect(text).toContain("│");
    expect(text).toContain("full stack");
    expect(text).toContain("solo backend");
    expect(text).toContain("solo frontend");
    expect(text).toContain("dashboard de ejemplo");
    expect(text).toContain("resumen con árbol");
  });

  test("updates the detail box when the selection changes", () => {
    const project = render(1).map(strip).join("\n");
    const design = render(2).map(strip).join("\n");
    expect(design).not.toBe(project);
    for (const system of [
      "MD3",
      "HIG",
      "SKILLSET",
      "SKELETON",
      "PASTEL",
      "CONSOLE",
      "FLUENT",
      "CAJORA",
    ]) {
      expect(design).toContain(system);
    }
    expect(design).toContain("design.json");
    expect(design).toContain("8 apps");
    expect(design).toContain("template.json");

    const skills = render(3).map(strip).join("\n");
    expect(skills).toContain("create-specs");
    expect(skills).toContain("create-specs-from-code");
    expect(skills).toContain("create-prompt");
    expect(skills).toContain("create-design-system");
    expect(skills).not.toContain("biblioteca de diseño");
    expect(skills).toContain("OpenCode");
    expect(skills).toContain("Pi");
    expect(skills).toContain("Gentle Shell");
    expect(skills).toContain("Agent Skills");

    const studio = render(4).map(strip).join("\n");
    expect(studio).toContain("visor local");
    expect(studio).toContain("solo lectura");
    expect(studio).toContain("specs/");
    expect(studio).toContain("navegador");

    const lobby = render(0).map(strip).join("\n");
    expect(lobby).toContain("lobby");
    expect(lobby).toContain("proyectos fwinit registrados");
    expect(lobby).toContain("Enter abre el menú del proyecto");
  });
});

describe("MAIN_MENU_OPTIONS", () => {
  test("includes Ver todos los proyectos with the lobby action and keeps the existing items", () => {
    const actions = MAIN_MENU_OPTIONS.map((option) => option.action);
    expect(actions).toContain("lobby");
    expect(actions).toContain("project");
    expect(actions).toContain("design");
    expect(actions).toContain("skills");
    expect(actions).toContain("studio");
    const lobby = MAIN_MENU_OPTIONS.find((option) => option.action === "lobby");
    expect(lobby?.name).toBe("Ver todos los proyectos");
    expect(lobby?.description).toContain("lobby");
    expect(lobby?.description).toContain("terminal");
    expect(lobby?.bullets.length).toBeGreaterThan(0);
    const names = MAIN_MENU_OPTIONS.map((option) => option.name);
    expect(names).toEqual([
      "Ver todos los proyectos",
      "Crear proyecto",
      "Instalar Sistema de diseño",
      "Instalar Skills",
      "Abrir Studio",
      "Integrar proyecto existente",
    ]);
  });

  test("offers Integrar proyecto existente with the adopt action", () => {
    const adopt = MAIN_MENU_OPTIONS.find(
      (option) => option.action === "adopt"
    );
    expect(adopt?.name).toBe("Integrar proyecto existente");
    expect(adopt?.description).toContain("Registra en fwinit");
    expect(adopt?.bullets.join(" ")).toContain("AGENTS.md");
    expect(adopt?.bullets.join(" ")).toContain("MCP");
    const detail = render(5).map(strip).join("\n");
    expect(detail).toContain("❯ Integrar proyecto existente");
    expect(detail).toContain("lobby");
    expect(detail).toContain("AGENTS.md");
  });
});

describe("renderMainMenu narrow layout", () => {
  test("stacks the title, list and detail box", () => {
    const plain = render(1, 60, 30).map(strip);
    expect(plain[0]).toBe("? ¿Qué querés hacer?");
    const lastOption = plain.findIndex((line) =>
      line.includes(MAIN_MENU_OPTIONS[MAIN_MENU_OPTIONS.length - 1].name)
    );
    const boxTop = plain.findIndex((line) => line.includes("┌─ Detalle "));
    expect(lastOption).toBeGreaterThanOrEqual(0);
    expect(boxTop).toBeGreaterThan(lastOption);
    expect(plain.some((line) => line.includes("❯ Crear proyecto"))).toBe(true);
    expect(plain.some((line) => line.includes("full stack"))).toBe(true);
    expect(plain.join("\n")).not.toMatch(ANSI);
  });
});

describe("renderMainMenu bounds and color", () => {
  test("never emits a line wider than the terminal or taller than the rows", () => {
    for (const columns of [40, 60, 77, 78, 80, 100, 140]) {
      for (
        let selectedIndex = 0;
        selectedIndex < MAIN_MENU_OPTIONS.length;
        selectedIndex += 1
      ) {
        const lines = render(selectedIndex, columns, 30, false);
        expect(lines.length).toBeLessThanOrEqual(30);
        for (const line of lines) {
          expect(visibleLength(line)).toBeLessThanOrEqual(columns);
        }
      }
    }
    expect(render(1, 50, 8, false).length).toBeLessThanOrEqual(8);
  });

  test("produces deterministic plain output without ANSI when color is off", () => {
    chalk.level = 3;
    const first = render(1, 80, 24, false);
    const second = render(1, 80, 24, false);
    expect(first).toEqual(second);
    expect(first.join("\n")).not.toMatch(ANSI);
  });

  test("paints the whole active row with the brand accent when color is on", () => {
    chalk.level = 3;
    const lines = render(2, 100, 40, true);
    const active = lines.find((line) =>
      strip(line).includes("❯ Instalar Sistema de diseño")
    );
    expect(active).toBeDefined();
    expect(active!.startsWith(chalk.hex(MENU_ACCENT)("❯ Instalar Sistema de diseño"))).toBe(true);
  });
});
