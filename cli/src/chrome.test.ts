/** Flow chrome: stepper, breadcrumb and live selection rendering. */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { renderFlowChrome } from "./chrome.js";
import { findTemplate } from "./templates.js";

const ANSI = /\u001b\[[0-9;]*m/;
const savedLevel = chalk.level;

afterEach(() => {
  chalk.level = savedLevel;
});

describe("renderFlowChrome", () => {
  test("prints stepper, progress, breadcrumb and live selection plain without color", () => {
    chalk.level = 0;
    const out = renderFlowChrome({
      step: "backend-template",
      plan: ["menu", "scope", "backend-template", "project-name", "git"],
      answers: {
        action: "project",
        scope: "fullstack",
        projectName: "mi-app",
        designSystem: "md3",
      },
      color: false,
    });
    expect(out).not.toMatch(ANSI);
    expect(out).toContain("● ─ ● ─ ●");
    expect(out).toContain("(3/5)");
    expect(out).toContain("Crear proyecto › Full stack");
    expect(out).toContain("Backend");
    expect(out).toContain("proyecto: mi-app");
    expect(out).toContain("diseño: MD3");
  });

  test("live selection includes backend, dashboard and design labels", () => {
    chalk.level = 0;
    const out = renderFlowChrome({
      step: "summary",
      plan: ["git", "summary", "global-skills"],
      answers: {
        action: "project",
        scope: "fullstack",
        backendTemplate: findTemplate("fastify")!,
        designSystem: "cajora",
        designDashboard: "pos",
      },
      color: false,
    });
    expect(out).toContain("backend: Fastify");
    expect(out).toContain("diseño: CAJORA");
    expect(out).toContain("dashboard: Punto de venta");
  });
});
