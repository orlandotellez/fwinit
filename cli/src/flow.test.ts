/**
 * Step plan and runner for the interactive creation flow (spec S9).
 *
 * Everything here is pure: the plan is data, the runner takes the prompt as an
 * injected `ask`, and the templates come from the static registry. No test
 * touches the filesystem, inquirer or a real terminal — the prompts are
 * scripted answers, so the observable behaviour is the exact order of the steps
 * asked, the default each one receives and the answers the flow ends with.
 */
import { describe, expect, test } from "bun:test";
import {
  FLOW_STEP_ORDER,
  answerFor,
  applyAnswer,
  planSteps,
  runFlow,
  type FlowAnswers,
  type FlowFlags,
  type MenuAction,
  type FlowStepId,
  type StepResult,
} from "./flow.js";
import { findTemplate, type Template } from "./templates.js";
import { selectionTheme, withEscHint } from "./menu.js";

const EXPRESS = findTemplate("express")!;
const FASTIFY = findTemplate("fastify")!;
const ASPNET = findTemplate("aspnet")!;
const ASTRO = findTemplate("astro")!;
const FLUTTER = findTemplate("flutter")!;
const MD3 = findTemplate("md3")!;

function value<T>(result: T): StepResult<T> {
  return { kind: "value", value: result };
}

const back: StepResult<never> = { kind: "back" };

/**
 * Mirrors how the CLI feeds the plan: CLI flags stay flags, and the fullstack
 * templates already answered are folded in so the steps that depend on them
 * (flutter-org, package-manager) can be decided.
 */
function planFrom(
  flags: FlowFlags,
  projectName?: string,
  action: MenuAction | null = "project"
) {
  return (answers: FlowAnswers): FlowStepId[] =>
    planSteps({
      action: answers.action ?? action ?? undefined,
      scope: answers.scope,
      isFullStack: answers.scope === "fullstack",
      template: answers.template,
      projectName: answers.projectName ?? projectName,
      projectSkills: answers.projectSkills,
      flags: {
        ...flags,
        backendTemplate: flags.backendTemplate ?? answers.backendTemplate?.name,
        frontendTemplate:
          flags.frontendTemplate ?? answers.frontendTemplate?.name,
        designSystem: flags.designSystem ?? answers.designSystem,
        designDashboard: flags.designDashboard ?? answers.designDashboard,
      },
    });
}

interface Asked {
  step: FlowStepId;
  previous: unknown;
  canGoBack: boolean;
}

/** Records every prompt and answers it with the next scripted result. */
function scripted(results: StepResult<unknown>[]) {
  const asked: Asked[] = [];
  let index = 0;
  const ask: Parameters<typeof runFlow>[0]["ask"] = async (
    step,
    previous,
    context
  ) => {
    asked.push({ step, previous, canGoBack: context.canGoBack });
    const result = results[index++];
    if (result === undefined) throw new Error(`unscripted prompt: ${step}`);
    return result;
  };
  return { ask, asked };
}

describe("planSteps", () => {
  test("the canonical order covers every step exactly once", () => {
    expect(new Set(FLOW_STEP_ORDER).size).toBe(FLOW_STEP_ORDER.length);
    expect(FLOW_STEP_ORDER[0]).toBe("menu");
    expect(FLOW_STEP_ORDER.indexOf("scope")).toBe(1);
    expect(FLOW_STEP_ORDER).toContain("global-skills");
    expect(FLOW_STEP_ORDER.indexOf("project-skills")).toBe(
      FLOW_STEP_ORDER.indexOf("git") + 1
    );
    expect(FLOW_STEP_ORDER.indexOf("project-skill-targets")).toBe(
      FLOW_STEP_ORDER.indexOf("project-skills") + 1
    );
    expect(FLOW_STEP_ORDER.indexOf("summary")).toBe(
      FLOW_STEP_ORDER.indexOf("project-skill-targets") + 1
    );
    expect(FLOW_STEP_ORDER.indexOf("global-skills")).toBe(
      FLOW_STEP_ORDER.indexOf("summary") + 1
    );
    expect(FLOW_STEP_ORDER.indexOf("design-system")).toBe(
      FLOW_STEP_ORDER.indexOf("frontend-template") + 1
    );
    expect(FLOW_STEP_ORDER.indexOf("design-dashboard")).toBe(
      FLOW_STEP_ORDER.indexOf("design-system") + 1
    );
    expect(FLOW_STEP_ORDER.indexOf("design-dashboard")).toBeLessThan(
      FLOW_STEP_ORDER.indexOf("dashboard-app")
    );
  });

  test("no flags with a backend asks the layer template first", () => {
    expect(planSteps({ action: "project", scope: "backend", isFullStack: false, flags: {} })).toEqual([
      "backend-template",
      "project-name",
      "package-manager",
      "layer-layout",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
  });

  test("no flags with a known backend template", () => {
    expect(
      planSteps({ action: "project",
        scope: "backend",
        isFullStack: false,
        template: EXPRESS,
        flags: {},
      })
    ).toEqual([
      "project-name",
      "package-manager",
      "layer-layout",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
  });

  test("no flags with a known frontend template", () => {
    expect(
      planSteps({ action: "project",
        scope: "frontend",
        isFullStack: false,
        template: ASTRO,
        flags: {},
      })
    ).toEqual([
      "design-system",
      "project-name",
      "package-manager",
      "layer-layout",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
  });

  test("Solo frontend plans design-system right after the frontend template", () => {
    expect(
      planSteps({ action: "project", scope: "frontend", isFullStack: false, flags: {} })
    ).toEqual([
      "frontend-template",
      "design-system",
      "project-name",
      "package-manager",
      "layer-layout",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
  });

  test("design-system is skipped for backend scopes and dashboard templates", () => {
    expect(
      planSteps({ action: "project",
        scope: "backend",
        isFullStack: false,
        template: EXPRESS,
        flags: {},
      })
    ).not.toContain("design-system");
    expect(
      planSteps({ action: "project",
        scope: "frontend",
        isFullStack: false,
        template: MD3,
        flags: {},
      })
    ).not.toContain("design-system");
  });

  test("design-system is skipped when the flag is already set", () => {
    expect(
      planSteps({ action: "project",
        scope: "frontend",
        isFullStack: false,
        template: ASTRO,
        flags: { designSystem: "md3" },
      })
    ).not.toContain("design-system");
    expect(
      planSteps({ action: "project",
        scope: "fullstack",
        isFullStack: true,
        flags: {
          backendTemplate: "fastify",
          frontendTemplate: "astro",
          designSystem: "none",
        },
      })
    ).not.toContain("design-system");
  });

  test("design-dashboard is planned with a resolved real design system", () => {
    const frontend = planSteps({ action: "project",
      scope: "frontend",
      isFullStack: false,
      template: ASTRO,
      flags: { designSystem: "md3" },
    });
    expect(frontend).toContain("design-dashboard");
    expect(frontend.indexOf("design-dashboard")).toBeLessThan(
      frontend.indexOf("project-name")
    );

    const fullstack = planSteps({ action: "project",
      scope: "fullstack",
      isFullStack: true,
      flags: {
        backendTemplate: "fastify",
        frontendTemplate: "astro",
        designSystem: "hig",
      },
    });
    expect(fullstack).toContain("design-dashboard");
  });

  test("design-dashboard is skipped without a real design system, on dashboards and on backend", () => {
    expect(
      planSteps({ action: "project",
        scope: "frontend",
        isFullStack: false,
        template: ASTRO,
        flags: { designSystem: "none" },
      })
    ).not.toContain("design-dashboard");
    expect(
      planSteps({ action: "project",
        scope: "frontend",
        isFullStack: false,
        template: ASTRO,
        flags: {},
      })
    ).not.toContain("design-dashboard");
    expect(
      planSteps({ action: "project",
        scope: "frontend",
        isFullStack: false,
        template: MD3,
        flags: { designSystem: "md3" },
      })
    ).not.toContain("design-dashboard");
    expect(
      planSteps({ action: "project",
        scope: "backend",
        isFullStack: false,
        template: EXPRESS,
        flags: { designSystem: "md3" },
      })
    ).not.toContain("design-dashboard");
  });

  test("design-dashboard is skipped when the flag is already set", () => {
    expect(
      planSteps({ action: "project",
        scope: "frontend",
        isFullStack: false,
        template: ASTRO,
        flags: { designSystem: "md3", designDashboard: "pos" },
      })
    ).not.toContain("design-dashboard");
  });

  test("unknown action starts at the main menu, project starts at scope", () => {
    expect(
      planSteps({ isFullStack: false, flags: {} })
    ).toEqual(["menu"]);
    expect(
      planSteps({ action: "project", isFullStack: false, flags: {} })[0]
    ).toBe("scope");
  });

  test("design, skills, studio and adopt delegate and create nothing", () => {
    for (const action of ["design", "skills", "studio", "adopt"] as const) {
      expect(
        planSteps({ action, isFullStack: false, flags: {} })
      ).toEqual([]);
    }
  });

  test("summary is planned only in the interactive create flow", () => {
    const interactive = planSteps({
      action: "project",
      scope: "frontend",
      isFullStack: false,
      template: ASTRO,
      flags: {},
    });
    expect(interactive).toContain("summary");
    expect(interactive.indexOf("project-skills")).toBe(
      interactive.indexOf("git") + 1
    );
    expect(interactive).not.toContain("project-skill-targets");
    expect(interactive.indexOf("summary")).toBe(
      interactive.indexOf("project-skills") + 1
    );
    expect(interactive.indexOf("global-skills")).toBe(
      interactive.indexOf("summary") + 1
    );

    for (const git of [true, false]) {
      const scripted = planSteps({
        action: "project",
        scope: "frontend",
        isFullStack: false,
        template: ASTRO,
        flags: { git },
      });
      expect(scripted).not.toContain("summary");
      expect(scripted).not.toContain("global-skills");
      expect(scripted).not.toContain("project-skills");
      expect(scripted).not.toContain("project-skill-targets");
    }
  });

  test("project-skill-targets is planned only after project-skills is true", () => {
    const base = {
      action: "project" as const,
      scope: "frontend" as const,
      isFullStack: false,
      template: ASTRO,
      flags: { pm: "bun" as const, designSystem: "none" as const, git: true as const },
    };
    const before = planSteps(base);
    expect(before).not.toContain("project-skills");
    expect(before).not.toContain("project-skill-targets");

    const interactive = {
      ...base,
      flags: { pm: "bun" as const, designSystem: "none" as const },
    };
    expect(planSteps({ ...interactive, projectSkills: undefined })).toEqual([
      "project-name",
      "layer-layout",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
    expect(planSteps({ ...interactive, projectSkills: false })).toEqual([
      "project-name",
      "layer-layout",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
    expect(planSteps({ ...interactive, projectSkills: true })).toEqual([
      "project-name",
      "layer-layout",
      "git",
      "project-skills",
      "project-skill-targets",
      "summary",
      "global-skills",
    ]);
  });

  test("the --project-skills flag skips both skill steps in the interactive flow", () => {
    expect(
      planSteps({
        action: "project",
        scope: "frontend",
        isFullStack: false,
        template: ASTRO,
        flags: {
          pm: "bun",
          designSystem: "none",
          projectSkillTargets: ["opencode", "pi"],
        },
      })
    ).toEqual([
      "project-name",
      "layer-layout",
      "git",
      "summary",
      "global-skills",
    ]);
    expect(
      planSteps({
        action: "project",
        scope: "frontend",
        isFullStack: false,
        template: ASTRO,
        flags: {
          pm: "bun",
          git: true,
          designSystem: "none",
          projectSkillTargets: [],
        },
      })
    ).toEqual(["project-name", "layer-layout"]);
  });

  test("fullstack with no flags asks both templates and no layer layout", () => {
    expect(planSteps({ action: "project", scope: "fullstack", isFullStack: true, flags: {} })).toEqual([
      "backend-template",
      "frontend-template",
      "design-system",
      "project-name",
      "package-manager",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
  });

  test("fullstack with -b skips only the backend template", () => {
    expect(
      planSteps({ action: "project",
        scope: "fullstack",
        isFullStack: true,
        flags: { backendTemplate: "fastify" },
      })
    ).toEqual([
      "frontend-template",
      "design-system",
      "project-name",
      "package-manager",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
  });

  test("fullstack with -b and -f asks no templates", () => {
    expect(
      planSteps({ action: "project",
        scope: "fullstack",
        isFullStack: true,
        flags: { backendTemplate: "fastify", frontendTemplate: "astro" },
      })
    ).toEqual([
      "design-system",
      "project-name",
      "package-manager",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
  });

  test("a single template with -p and --git keeps only name and layout", () => {
    expect(
      planSteps({ action: "project",
        scope: "frontend",
        isFullStack: false,
        template: ASTRO,
        flags: { pm: "bun", git: true },
      })
    ).toEqual(["design-system", "project-name", "layer-layout"]);
  });

  test("Flutter asks the org and no package manager", () => {
    expect(
      planSteps({ action: "project",
        scope: "frontend",
        isFullStack: false,
        template: FLUTTER,
        flags: {},
      })
    ).toEqual([
      "design-system",
      "project-name",
      "layer-layout",
      "flutter-org",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
  });

  test("Flutter with --org skips the org step", () => {
    expect(
      planSteps({ action: "project",
        scope: "frontend",
        isFullStack: false,
        template: FLUTTER,
        flags: { org: "ar.miempresa" },
      })
    ).toEqual([
      "design-system",
      "project-name",
      "layer-layout",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
  });

  test("a flag-driven complete run leaves an empty plan", () => {
    expect(
      planSteps({ action: "project",
        scope: "fullstack",
        isFullStack: true,
        projectName: "demo",
        flags: {
          pm: "bun",
          git: true,
          layerLayout: true,
          backendTemplate: "fastify",
          frontendTemplate: "astro",
          org: "ar.miempresa",
          designSystem: "none",
        },
      })
    ).toEqual([]);
  });
});

describe("runFlow", () => {
  test("going back re-asks the previous step with its answer as default", async () => {
    const { ask, asked } = scripted([
      value("demo"),
      back,
      value("demo"),
      value("bun"),
      value(true),
      value(true),
      value(false),
      value(true),
      value(false),
    ]);

    const outcome = await runFlow({
      plan: planFrom({}),
      ask,
      answers: { scope: "backend", template: EXPRESS },
    });

    expect(outcome.kind).toBe("completed");
    if (outcome.kind !== "completed") return;

    expect(asked.map((entry) => entry.step)).toEqual([
      "project-name",
      "package-manager",
      "project-name",
      "package-manager",
      "layer-layout",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
    expect(asked[0]?.canGoBack).toBe(false);
    expect(asked[2]?.previous).toBe("demo");
    expect(asked[3]?.previous).toBeUndefined();
    expect(outcome.answers.projectName).toBe("demo");
    expect(outcome.answers.packageManager).toBe("bun");
    expect(outcome.answers.layerLayout).toBe(true);
    expect(outcome.answers.git).toBe(true);
    expect(outcome.answers.projectSkills).toBe(false);
    expect(outcome.answers.globalSkills).toBe(false);
  });

  test("going back at the first step cancels", async () => {
    const { ask, asked } = scripted([back]);

    const outcome = await runFlow({
      plan: planFrom({}),
      ask,
      answers: { scope: "backend", template: EXPRESS },
    });

    expect(outcome.kind).toBe("cancelled");
    expect(asked.map((entry) => entry.step)).toEqual(["project-name"]);
    expect(asked[0]?.canGoBack).toBe(false);
  });

  test("going back past the template drops the Flutter org", async () => {
    const { ask, asked } = scripted([
      value(FLUTTER),
      value("none"),
      value("demo"),
      value(true),
      value("ar.miempresa"),
      value(true),
      back,
      back,
      back,
      back,
      back,
      back,
      value(ASTRO),
      value("none"),
      value("bun"),
      value(true),
      value(true),
      value(false),
      value(true),
      value(false),
    ]);

    const outcome = await runFlow({
      plan: planFrom({}),
      ask,
      answers: { scope: "frontend" },
    });

    expect(outcome.kind).toBe("completed");
    if (outcome.kind !== "completed") return;

    const steps = asked.map((entry) => entry.step);
    // The template is re-entered holding the previous selection.
    const templateAsks = asked.filter(
      (entry) => entry.step === "frontend-template"
    );
    expect(templateAsks.map((entry) => entry.previous)).toEqual([
      undefined,
      FLUTTER,
    ]);
    // Astro is not Flutter, so the org answer no longer applies.
    expect(steps).toContain("flutter-org");
    expect(outcome.answers.template).toBe(ASTRO);
    expect(outcome.answers.org).toBeUndefined();
    expect(outcome.answers.projectName).toBe("demo");
    expect(outcome.answers.packageManager).toBe("bun");
  });

  test("switching the scope to fullstack asks both templates", async () => {
    const { ask, asked } = scripted([
      value("backend"),
      value(EXPRESS),
      value("demo"),
      // back from the layout (the last open step) all the way to the menu
      back,
      back,
      back,
      value("fullstack"),
      value(FASTIFY),
      value(ASTRO),
      value("none"),
    ]);

    const outcome = await runFlow({
      plan: planFrom({ pm: "bun", git: true }),
      ask,
    });

    expect(outcome.kind).toBe("completed");
    if (outcome.kind !== "completed") return;

    expect(asked.map((entry) => entry.step)).toEqual([
      "scope",
      "backend-template",
      "project-name",
      "layer-layout",
      "project-name",
      "backend-template",
      "scope",
      "backend-template",
      "frontend-template",
      "design-system",
    ]);
    expect(outcome.answers.scope).toBe("fullstack");
    expect(outcome.answers.template).toBeUndefined();
    expect(outcome.answers.backendTemplate).toBe(FASTIFY);
    expect(outcome.answers.frontendTemplate).toBe(ASTRO);
  });

  test("an empty plan asks nothing and keeps what the flags said", async () => {
    let asked = 0;
    const outcome = await runFlow({
      plan: planFrom({
        pm: "bun",
        git: true,
        layerLayout: true,
        backendTemplate: "fastify",
        frontendTemplate: "astro",
        org: "ar.miempresa",
        designSystem: "none",
      }, "demo"),
      ask: async () => {
        asked += 1;
        return value("unexpected");
      },
      answers: { scope: "fullstack" },
    });

    expect(asked).toBe(0);
    expect(outcome.kind).toBe("completed");
  });

  test("the Esc hint lives in the bottom key help, not in the message", () => {
    const plain = (text: string | undefined) =>
      (text ?? "").replace(/\u001b\[[0-9;]*m/g, "");
    const keys: [string, string][] = [
      ["↑↓", "navigate"],
      ["⏎", "select"],
    ];

    expect(plain(selectionTheme.style.keysHelpTip(keys))).toBe(
      "↑↓ navigate • ⏎ select"
    );
    expect(
      plain(withEscHint(selectionTheme, true).style.keysHelpTip(keys))
    ).toBe("↑↓ navigate • ⏎ select • esc para volver");
    expect(
      plain(withEscHint(selectionTheme, false).style.keysHelpTip(keys))
    ).toBe("↑↓ navigate • ⏎ select • esc para cancelar");
  });

  test("design-system answer replans design-dashboard and stores the app", async () => {
    const { ask, asked } = scripted([
      value(ASTRO),
      value("md3"),
      value("pos"),
      value("demo"),
      value("bun"),
      value(true),
      value(true),
      value(false),
      value(true),
      value(false),
    ]);

    const outcome = await runFlow({
      plan: planFrom({}),
      ask,
      answers: { scope: "frontend" },
    });

    expect(outcome.kind).toBe("completed");
    if (outcome.kind !== "completed") return;

    expect(asked.map((entry) => entry.step)).toEqual([
      "frontend-template",
      "design-system",
      "design-dashboard",
      "project-name",
      "package-manager",
      "layer-layout",
      "git",
      "project-skills",
      "summary",
      "global-skills",
    ]);
    expect(outcome.answers.designSystem).toBe("md3");
    expect(outcome.answers.designDashboard).toBe("pos");
  });

  test("design-system none skips design-dashboard", async () => {
    const { ask, asked } = scripted([
      value(ASTRO),
      value("none"),
      value("demo"),
      value("bun"),
      value(true),
      value(true),
      value(false),
      value(true),
      value(false),
    ]);

    const outcome = await runFlow({
      plan: planFrom({}),
      ask,
      answers: { scope: "frontend" },
    });

    expect(outcome.kind).toBe("completed");
    expect(asked.map((entry) => entry.step)).not.toContain("design-dashboard");
  });

  test("going back keeps the answers that do not depend on the change", async () => {
    const answers = applyAnswer(
      { scope: "backend", template: ASPNET, projectName: "api", org: "ar.x" },
      "backend-template",
      EXPRESS
    );

    expect(answers.projectName).toBe("api");
    expect(answers.template).toBe(EXPRESS);
    expect(answers.org).toBeUndefined();
  });

  test("stores designSystem and clears it on scope or frontend template changes", () => {
    const chosen = applyAnswer(
      { scope: "frontend", template: ASTRO },
      "design-system",
      "md3"
    );
    expect(chosen.designSystem).toBe("md3");
    expect(answerFor("design-system", chosen)).toBe("md3");
    expect(applyAnswer(chosen, "scope", "backend").designSystem).toBeUndefined();

    const changed = applyAnswer(chosen, "frontend-template", FLUTTER);
    expect(changed.designSystem).toBeUndefined();

    const dashboard = applyAnswer(chosen, "frontend-template", MD3);
    expect(dashboard.designSystem).toBeUndefined();

    const fullStack = applyAnswer(
      { scope: "fullstack", frontendTemplate: ASTRO },
      "design-system",
      "hig"
    );
    expect(fullStack.designSystem).toBe("hig");
    expect(
      applyAnswer(fullStack, "frontend-template", FLUTTER).designSystem
    ).toBeUndefined();
  });

  test("stores designDashboard and clears it on scope or design-system changes", () => {
    const chosen = applyAnswer(
      { scope: "frontend", template: ASTRO, designSystem: "md3" },
      "design-dashboard",
      "pos"
    );
    expect(chosen.designDashboard).toBe("pos");
    expect(answerFor("design-dashboard", chosen)).toBe("pos");

    expect(
      applyAnswer(chosen, "design-system", "md3").designDashboard
    ).toBe("pos");

    const changedSystem = applyAnswer(chosen, "design-system", "hig");
    expect(changedSystem.designSystem).toBe("hig");
    expect(changedSystem.designDashboard).toBeUndefined();

    const changedScope = applyAnswer(chosen, "scope", "fullstack");
    expect(changedScope.designDashboard).toBeUndefined();

    const changedTemplate = applyAnswer(chosen, "frontend-template", FLUTTER);
    expect(changedTemplate.designDashboard).toBeUndefined();
  });
  test("stores project skills answer and selection with invalidation", () => {
    const enabled = applyAnswer(
      { projectSkills: true },
      "project-skill-targets",
      ["opencode", "pi"]
    );
    expect(enabled.projectSkills).toBe(true);
    expect(enabled.projectSkillTargets).toEqual(["opencode", "pi"]);
    expect(answerFor("project-skill-targets", enabled)).toEqual([
      "opencode",
      "pi",
    ]);

    const sameConfirm = applyAnswer(enabled, "project-skills", true);
    expect(sameConfirm.projectSkills).toBe(true);
    expect(sameConfirm.projectSkillTargets).toEqual(["opencode", "pi"]);

    const disabled = applyAnswer(enabled, "project-skills", false);
    expect(disabled.projectSkills).toBe(false);
    expect(disabled.projectSkillTargets).toBeUndefined();
    expect(answerFor("project-skills", disabled)).toBe(false);
    expect(answerFor("project-skill-targets", disabled)).toBeUndefined();
  });

  test("confirming project skills opens the target selector and back returns to the confirm", async () => {
    const { ask, asked } = scripted([
      value("demo"),
      value(true),
      value(true),
      value(true),
      value(["opencode", "pi"]),
      back,
      value(["opencode", "gentle-shell"]),
      value(true),
      value(false),
    ]);
    const outcome = await runFlow({
      plan: planFrom({ pm: "bun" }),
      ask,
      answers: { action: "project", scope: "backend", template: EXPRESS },
    });
    expect(outcome.kind).toBe("completed");
    if (outcome.kind !== "completed") return;
    expect(asked.map((entry) => entry.step)).toEqual([
      "project-name",
      "layer-layout",
      "git",
      "project-skills",
      "project-skill-targets",
      "summary",
      "project-skill-targets",
      "summary",
      "global-skills",
    ]);
    const targetAsks = asked.filter(
      (entry) => entry.step === "project-skill-targets"
    );
    expect(targetAsks.map((entry) => entry.previous)).toEqual([
      undefined,
      ["opencode", "pi"],
    ]);
    expect(outcome.answers.projectSkills).toBe(true);
    expect(outcome.answers.projectSkillTargets).toEqual([
      "opencode",
      "gentle-shell",
    ]);
  });

  test("changing the confirm to no skips the target selector and clears its selection", async () => {
    const { ask, asked } = scripted([
      value("demo"),
      value(true),
      value(true),
      value(true),
      value(["opencode"]),
      back,
      back,
      value(false),
      value(true),
      value(false),
    ]);
    const outcome = await runFlow({
      plan: planFrom({ pm: "bun" }),
      ask,
      answers: { action: "project", scope: "backend", template: EXPRESS },
    });
    expect(outcome.kind).toBe("completed");
    if (outcome.kind !== "completed") return;
    expect(asked.map((entry) => entry.step)).toEqual([
      "project-name",
      "layer-layout",
      "git",
      "project-skills",
      "project-skill-targets",
      "summary",
      "project-skill-targets",
      "project-skills",
      "summary",
      "global-skills",
    ]);
    expect(asked[7]?.previous).toBe(true);
    expect(outcome.answers.projectSkills).toBe(false);
    expect(outcome.answers.projectSkillTargets).toBeUndefined();
  });
});


describe("menu action and summary behavior", () => {
  test("menu answer stores the action and clears derived project answers", () => {
    const before: FlowAnswers = {
      scope: "fullstack",
      template: ASTRO,
      backendTemplate: EXPRESS,
      frontendTemplate: ASTRO,
      designSystem: "md3",
      designDashboard: "pos",
      dashboardApp: "pos",
      projectName: "demo",
      packageManager: "bun",
      layerLayout: true,
      org: "ar.x",
    };
    const next = applyAnswer(before, "menu", "design");
    expect(next.action).toBe("design");
    expect(next.scope).toBeUndefined();
    expect(next.template).toBeUndefined();
    expect(next.backendTemplate).toBeUndefined();
    expect(next.frontendTemplate).toBeUndefined();
    expect(next.designSystem).toBeUndefined();
    expect(next.designDashboard).toBeUndefined();
    expect(next.dashboardApp).toBeUndefined();
    expect(next.projectName).toBeUndefined();
    expect(next.packageManager).toBeUndefined();
    expect(next.layerLayout).toBeUndefined();
    expect(next.org).toBeUndefined();
    expect(answerFor("menu", next)).toBe("design");
  });

  test("menu -> project asks scope and continues the usual flow", async () => {
    const { ask, asked } = scripted([
      value("project"),
      value("backend"),
      value(EXPRESS),
      value("demo"),
      value(true),
    ]);

    const outcome = await runFlow({
      plan: planFrom({ pm: "bun", git: true }, undefined, null),
      ask,
    });

    expect(outcome.kind).toBe("completed");
    if (outcome.kind !== "completed") return;
    expect(asked.map((entry) => entry.step)).toEqual([
      "menu",
      "scope",
      "backend-template",
      "project-name",
      "layer-layout",
    ]);
    expect(outcome.answers.action).toBe("project");
    expect(outcome.answers.scope).toBe("backend");
    expect(outcome.answers.template).toBe(EXPRESS);
    expect(asked[0]?.previous).toBeUndefined();
  });

  test("menu projects delegate design, skills and studio without another step", async () => {
    for (const action of ["design", "skills", "studio"] as const) {
      const { ask, asked } = scripted([value(action)]);
      const outcome = await runFlow({
        plan: planFrom({}, undefined, null),
        ask,
      });
      expect(outcome.kind).toBe("completed");
      if (outcome.kind !== "completed") continue;
      expect(asked.map((entry) => entry.step)).toEqual(["menu"]);
      expect(outcome.answers.action).toBe(action);
    }
  });

  test("back from summary re-asks project-skills with its previous answer", async () => {
    const { ask, asked } = scripted([
      value("demo"),
      value(true),
      value(true),
      value(false),
      back,
      value(false),
      value(true),
      value(false),
    ]);
    const outcome = await runFlow({
      plan: planFrom({ pm: "bun" }),
      ask,
      answers: { action: "project", scope: "backend", template: EXPRESS },
    });
    expect(outcome.kind).toBe("completed");
    if (outcome.kind !== "completed") return;
    expect(asked.map((entry) => entry.step)).toEqual([
      "project-name",
      "layer-layout",
      "git",
      "project-skills",
      "summary",
      "project-skills",
      "summary",
      "global-skills",
    ]);
    expect(asked[5]?.previous).toBe(false);
    expect(asked[6]?.previous).toBeUndefined();
  });

  test("action project with a forced scope skips menu and scope", async () => {
    const { ask, asked } = scripted([value("demo"), value(true)]);
    const outcome = await runFlow({
      plan: planFrom({ pm: "bun", git: true }),
      ask,
      answers: { action: "project", scope: "backend", template: EXPRESS },
    });
    expect(outcome.kind).toBe("completed");
    if (outcome.kind !== "completed") return;
    expect(asked.map((entry) => entry.step)).toEqual([
      "project-name",
      "layer-layout",
    ]);
  });
});
