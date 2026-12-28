/** Pure rendering tests for the two-column summary panel and its bounds. */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { findTemplate } from "./templates.js";
import type { DesignPreview } from "./design-preview.js";
import { renderProjectSummaryCard } from "./summary-card.js";

const ANSI = /\u001b\[[0-9:;]*m/;
const savedLevel = chalk.level;
const TREE_TITLE = "Árbol de directorios que se va a generar";

afterEach(() => {
  chalk.level = savedLevel;
});

const FASTIFY = findTemplate("fastify")!;
const ASTRO = findTemplate("astro")!;

const PREVIEW: DesignPreview = {
  id: "md3",
  name: "MD3",
  title: "Material Design 3",
  brief:
    "Galería completa de componentes con tokens reales y una descripción larga para forzar el envolvimiento dentro de la columna izquierda del resumen.",
  palette: [
    { token: "--primary", hex: "#6750A4" },
    { token: "--secondary", hex: "#625B71" },
  ],
  fontFamily: '"Roboto", sans-serif',
  apps: [
    { slug: "pos", label: "Punto de venta", purpose: "Caja y ventas" },
    { slug: "crm", label: "CRM", purpose: "Clientes" },
  ],
  source: null,
};

function selection() {
  return {
    projectName: "mi-app",
    fullStack: true,
    backendTpl: FASTIFY,
    frontendTpl: ASTRO,
    designSystem: "md3",
    designDashboard: "pos",
    useLayerLayout: false,
    wantsGit: true,
  };
}

describe("renderProjectSummaryCard two-column layout", () => {
  test("places the summary ficha on the left and the titled tree box on the right", () => {
    chalk.level = 0;
    const out = renderProjectSummaryCard({
      selection: selection(),
      preview: PREVIEW,
      columns: 100,
      rows: 36,
      color: false,
    });
    const lines = out.split("\n");
    for (const line of lines) {
      expect(line).not.toMatch(ANSI);
      expect([...line].length).toBeLessThanOrEqual(100);
    }
    expect(lines.length).toBeLessThanOrEqual(36);

    const titleLine = lines.find((line) => line.includes(TREE_TITLE));
    expect(titleLine).toBeDefined();
    expect(titleLine).toContain("┌─");
    expect(titleLine).toContain("┐");
    const leftColumnStart = titleLine!.indexOf("┌");
    expect(leftColumnStart).toBeGreaterThanOrEqual(44);
    expect(leftColumnStart).toBeLessThanOrEqual(54);

    const leftSide = lines
      .map((line) => line.slice(0, leftColumnStart))
      .join("\n");
    expect(leftSide).toContain("Resumen del proyecto");
    expect(leftSide).toContain("Nombre");
    expect(leftSide).toContain("mi-app");
    expect(leftSide).toContain("Stack");
    expect(leftSide).toContain("Fastify");
    expect(leftSide).toContain("Astro");
    expect(leftSide).toContain("Diseño");
    expect(leftSide).toContain("MD3");
    expect(leftSide).toContain("Dashboard");
    expect(leftSide).toContain("Punto de venta");
    expect(leftSide).toContain("Layout");
    expect(leftSide).toContain("backend/ + frontend/");
    expect(leftSide).toContain("Git");
    expect(leftSide).toContain("Destino");
    expect(leftSide).toContain("./mi-app");

    const rightSide = lines
      .map((line) => line.slice(leftColumnStart))
      .join("\n");
    expect(rightSide).toContain(TREE_TITLE);
    expect(rightSide).toContain("mi-app/");
    expect(rightSide).toContain("├── backend/");
    expect(rightSide).toContain("├── frontend/");
    expect(rightSide).toContain("design/design-system/md3/index.html");
    expect(rightSide).toContain("└");
  });

  test("includes the design preview card wrapped inside the left column", () => {
    chalk.level = 0;
    const out = renderProjectSummaryCard({
      selection: selection(),
      preview: PREVIEW,
      columns: 100,
      rows: 36,
      color: false,
    });
    const lines = out.split("\n");
    const titleLine = lines.find((line) => line.includes(TREE_TITLE))!;
    const leftColumnStart = titleLine.indexOf("┌");
    const leftSide = lines
      .map((line) => line.slice(0, leftColumnStart))
      .join("\n");
    expect(leftSide).toContain("Material Design 3");
    expect(leftSide).toContain("--primary");
    expect(leftSide).toContain("#6750A4");
    expect(leftSide).toContain("Roboto");
    expect(leftSide).toContain("Aa Bb Cc 0123");
    expect(leftSide).toContain("Punto de venta");
    expect(leftSide).toContain("forzar");
    expect(leftSide).toContain("resumen.");
    for (const line of lines) {
      expect([...line].length).toBeLessThanOrEqual(100);
    }
    expect(
      lines.filter((line) => line.includes("forzar el envolvimiento")).length
    ).toBeLessThanOrEqual(1);
  });

  test("stacks the ficha above the titled tree box on narrow terminals", () => {
    chalk.level = 0;
    const out = renderProjectSummaryCard({
      selection: selection(),
      preview: PREVIEW,
      columns: 60,
      rows: 30,
      color: false,
    });
    const lines = out.split("\n");
    for (const line of lines) {
      expect(line).not.toMatch(ANSI);
      expect([...line].length).toBeLessThanOrEqual(60);
    }
    expect(lines.length).toBeLessThanOrEqual(30);
    const titleIndex = lines.findIndex((line) => line.includes(TREE_TITLE));
    const headingIndex = lines.findIndex((line) =>
      line.includes("Resumen del proyecto")
    );
    expect(titleIndex).toBeGreaterThan(headingIndex);
    expect(titleIndex).toBeGreaterThanOrEqual(0);
    const titleLine = lines[titleIndex];
    expect(titleLine).toContain("┌─");
    expect(titleLine).toContain("┐");
    expect(titleLine).not.toContain("Resumen del proyecto");
    const above = lines.slice(0, titleIndex).join("\n");
    expect(above).toContain("Nombre");
    expect(above).toContain("mi-app");
    expect(above).toContain("Material Design 3");
    const box = lines.slice(titleIndex).join("\n");
    expect(box).toContain("mi-app/");
    expect(box).toContain("├── backend/");
  });

  test("clips the tree to the available rows and marks the continuation", () => {
    chalk.level = 0;
    const out = renderProjectSummaryCard({
      selection: selection(),
      preview: PREVIEW,
      columns: 100,
      rows: 8,
      color: false,
    });
    const lines = out.split("\n");
    expect(lines.length).toBeLessThanOrEqual(8);
    for (const line of lines) {
      expect([...line].length).toBeLessThanOrEqual(100);
    }
    const joined = lines.join("\n");
    expect(joined).toContain(TREE_TITLE);
    expect(joined).toMatch(/…|más/);
  });

  test("bounds narrow stacked output to the requested rows", () => {
    chalk.level = 0;
    const out = renderProjectSummaryCard({
      selection: selection(),
      preview: PREVIEW,
      columns: 60,
      rows: 12,
      color: false,
    });
    const lines = out.split("\n");
    expect(lines.length).toBeLessThanOrEqual(12);
    for (const line of lines) {
      expect([...line].length).toBeLessThanOrEqual(60);
    }
    expect(lines.join("\n")).toContain(TREE_TITLE);
  });

  test("honors NO_COLOR with deterministic plain output and a visible title", () => {
    chalk.level = 3;
    const first = renderProjectSummaryCard({
      selection: selection(),
      preview: PREVIEW,
      columns: 100,
      rows: 36,
      color: false,
    });
    const second = renderProjectSummaryCard({
      selection: selection(),
      preview: PREVIEW,
      columns: 100,
      rows: 36,
      color: false,
    });
    expect(first).toBe(second);
    expect(first).not.toMatch(ANSI);
    expect(first).toContain("Resumen del proyecto");
    expect(first).toContain(TREE_TITLE);
    expect(first.toLowerCase()).toContain("fastify");
    expect(first).toContain("Punto de venta");
  });
});
