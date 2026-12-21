/** Flow chrome: progress dots and live selection rendering. */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { progressDots, renderFlowChrome } from "./chrome.js";
import { findTemplate } from "./templates.js";

const ANSI = /\u001b\[[0-9;]*m/;
const savedLevel = chalk.level;

afterEach(() => {
  chalk.level = savedLevel;
});

describe("progressDots", () => {
  test("fills past and current dots and keeps a fixed total", () => {
    chalk.level = 0;
    expect(progressDots(5, 0, false)).toBe("● ─ ○ ─ ○ ─ ○ ─ ○");
    expect(progressDots(5, 3, false)).toBe("● ─ ● ─ ● ─ ● ─ ○");
    expect(progressDots(5, 4, false)).toBe("● ─ ● ─ ● ─ ● ─ ●");
    expect(progressDots(3, 1, false)).toBe("● ─ ● ─ ○");
  });
});

describe("renderFlowChrome", () => {
  test("shows only dots for the step and the live selection, without breadcrumb or counts", () => {
    chalk.level = 0;
    const out = renderFlowChrome({
      step: "backend-template",
      answers: {
        action: "project",
        scope: "fullstack",
        projectName: "mi-app",
        designSystem: "md3",
      },
      color: false,
    });
    expect(out).not.toMatch(ANSI);
    expect(out).toBe(
      "  ● ─ ● ─ ○ ─ ○ ─ ○\n  proyecto: mi-app · diseño: MD3"
    );
    expect(out).not.toContain("›");
    expect(out).not.toContain("(1/");
    expect(out).not.toContain("Backend");
  });

  test("keeps a stable five-dot track from scope to summary", () => {
    chalk.level = 0;
    const stage = (step: Parameters<typeof renderFlowChrome>[0]["step"], answers: object) =>
      renderFlowChrome({
        step,
        answers: { action: "project", scope: "fullstack", ...answers } as never,
        color: false,
      }).split("\n")[0];
    expect(stage("scope", {})).toBe("  ● ─ ○ ─ ○ ─ ○ ─ ○");
    expect(stage("frontend-template", { backendTemplate: findTemplate("aspnet") })).toBe(
      "  ● ─ ● ─ ○ ─ ○ ─ ○"
    );
    expect(stage("design-system", { backendTemplate: findTemplate("fastify") })).toBe(
      "  ● ─ ● ─ ● ─ ○ ─ ○"
    );
    expect(stage("project-name", { designSystem: "md3" })).toBe(
      "  ● ─ ● ─ ● ─ ● ─ ○"
    );
    expect(stage("summary", { projectName: "nano" })).toBe(
      "  ● ─ ● ─ ● ─ ● ─ ●"
    );
  });

  test("prints nothing before the action is chosen and keeps live selection labels", () => {
    chalk.level = 0;
    expect(
      renderFlowChrome({ step: "menu", answers: {}, color: false })
    ).toBe("");
    const out = renderFlowChrome({
      step: "summary",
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
