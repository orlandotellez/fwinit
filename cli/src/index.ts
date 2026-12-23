#!/usr/bin/env node
/**
 * Root CLI entrypoint: command definitions and the interactive fullscreen
 * menu loop for creation, design, skills and studio flows.
 */

import { Command } from "commander";
import ora from "ora";
import chalk from "chalk";
import { readFileSync, statSync } from "node:fs";
import { mkdir, cp, readFile, readdir } from "fs/promises";
import { join, basename, resolve } from "path";
import {
  DASHBOARD_APPS,
  TEMPLATES,
  findDashboardApp,
  findTemplate,
  getDesignSystemTemplates,
  getFullStackFrontendTemplates,
  getTemplatesByLayer,
  isDashboardTemplate,
  type Template,
} from "./templates.js";
import {
  downloadAndExtract,
  downloadAndExtractRepo,
  copyTemplate,
  cleanup,
  substituteTemplate,
  localRepoRoot,
} from "./downloader.js";
import { planAgentBundle } from "./agent-bundle.js";
import { startStudio } from "./studio/server.js";
import { openBrowser } from "./studio/open-browser.js";
import { connectStudioAgents } from "./studio/connect.js";
import { runStudioMcp } from "./studio/mcp.js";
import {
  formatStudioMcpStatus,
  readStudioMcpStatus,
  shouldOfferMcpConnect,
} from "./studio/mcp-status.js";
import type { StudioMcpStatus } from "./studio/mcp-status.js";
import { printStudioSummary, renderStudioSummary } from "./studio/summary.js";
import type { StudioServer } from "./studio/types.js";
import { buildSpecsTree } from "./studio/specs.js";
import { discoverSkills } from "./studio/skills.js";
import { printBanner, renderBanner, resolveBannerMode } from "./banner.js";
import { contextLine, separatorRow } from "./menu.js";
import {
  selectMenuAction,
  selectScope,
  selectTemplateFromLayer,
  selectDesignSystem,
  selectProjectDesignSystem,
  selectDesignDashboard,
  selectDashboardApp,
  askProjectName,
  selectPackageManager,
  askLayerLayout,
  askGitInit,
  selectGlobalTargets,
  selectGlobalTargetsToRemove,
  selectSkillsAction,
  askGlobalSkillsToo,
  askFlutterOrg,
  askSummaryConfirm,
  selectStudioAction,
  askProjectSkills,
  selectProjectSkillTargets,
  type PanelPromptOptions,
  type ProjectScope,
  type StudioMenuAction,
} from "./prompts.js";
import {
  FLUTTER_ORG_DEFAULT,
  checkOrg,
  normalizeOrg,
} from "./flutter-naming.js";
import {
  planSteps,
  runFlow,
  parseProjectSkillTargets,
  PROJECT_SKILL_TARGETS,
  PROJECT_SKILL_TARGET_DIRS,
  type FlowAnswers,
  type FlowFlags,
  type FlowStepContext,
  type FlowStepId,
  type MenuAction,
  type ProjectSkillTarget,
  type StepResult,
} from "./flow.js";
import {
  resolveGlobalTargets,
  installGlobalSkills,
  uninstallGlobalSkills,
  filterBundleByNames,
  ensureGlobalOpencodeConfig,
  type GlobalTarget,
  type GlobalTargetSpec,
} from "./global-skills.js";
import {
  getProjectPath,
  projectExists,
  adaptToNodeRuntime,
  writeRootFiles,
  writeRootGitignore,
  gitInit,
  type PackageManager,
} from "./utils.js";
import { progressDots, renderFlowChrome } from "./chrome.js";
import { createScreen, type ScreenController } from "./screen.js";
import {
  createFrameCapture,
  fitFrameLines,
  type FrameCapture,
} from "./frame-output.js";
import {
  createFullscreenSession,
  type FullscreenSession,
} from "./session.js";
import { readDesignPreview, renderDesignPreviewCard } from "./design-preview.js";
import type { ProjectTreeSelection } from "./project-tree.js";
import {
  renderProjectSummaryCard,
  renderSuccessCard,
} from "./summary-card.js";

const program = new Command();

const PACKAGE_MANAGERS = ["npm", "pnpm", "bun"] as const;
const DESIGN_SYSTEM_VALUES = [
  "none",
  ...getDesignSystemTemplates().map((t) => t.folder.toLowerCase()),
] as const;
const DASHBOARD_VALUES = [
  "none",
  ...DASHBOARD_APPS.map((app) => app.slug),
] as const;

const PANEL_STEPS: ReadonlySet<FlowStepId> = new Set([
  "menu",
  "scope",
  "backend-template",
  "frontend-template",
  "design-system",
  "design-dashboard",
  "dashboard-app",
  "package-manager",
  "project-skill-targets",
]);

class CliDisplayError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CliDisplayError";
  }
}

interface ActivitySpinner {
  text: string;
  succeed(message?: string): void;
  fail(message?: string): void;
  stop(): void;
}

interface ActivityIO {
  log(text?: string): void;
  error(text?: string): void;
  spinner(text: string, mode?: "auto" | "ora"): ActivitySpinner;
  readonly capture?: FrameCapture;
}

function applyColorFlag(): void {
  const noColorEnv = process.env.NO_COLOR !== undefined && process.env.NO_COLOR !== "";
  if (program.opts().color === false || noColorEnv) {
    chalk.level = 0;
  }
}

function hasInteractiveTTY(): boolean {
  return process.stdin.isTTY === true && process.stdout.isTTY === true;
}

function parseProjectSkillsFlag(raw: string): ProjectSkillTarget[] {
  const parsed = parseProjectSkillTargets(raw);
  if (parsed.targets === undefined) {
    console.error(
      chalk.red(
        `\n\u2716 Valor "${parsed.invalid ?? raw}" inválido para --project-skills. Usá: all, none, ${PROJECT_SKILL_TARGETS.join(", ")}\n`
      )
    );
    process.exit(1);
  }
  return parsed.targets;
}

function startSpinner(text: string): ActivitySpinner {
  if (!hasInteractiveTTY() || chalk.level === 0) {
    let current = text;
    return {
      get text() {
        return current;
      },
      set text(value: string) {
        current = value;
      },
      succeed(message?: string) {
        if (message) console.log(message);
      },
      fail(message?: string) {
        if (message) console.error(message);
      },
      stop() {},
    };
  }
  return ora(text).start();
}

function createLinearIO(): ActivityIO {
  return {
    log(text?: string) {
      if (text === undefined) console.log();
      else console.log(text);
    },
    error(text?: string) {
      if (text === undefined) console.error();
      else console.error(text);
    },
    spinner(text: string, mode?: "auto" | "ora") {
      return mode === "ora" ? ora(text).start() : startSpinner(text);
    },
  };
}

function createCapturedIO(capture: FrameCapture): ActivityIO {
  return {
    capture,
    log(text?: string) {
      capture.log(text);
    },
    error(text?: string) {
      capture.error(text);
    },
    spinner(text: string) {
      return capture.spinner(text);
    },
  };
}

function printCaptured(capture: FrameCapture): void {
  const text = capture.text();
  if (text !== "") process.stdout.write(text);
}

async function globalSkillsCount(): Promise<number | undefined> {
  try {
    const report = await discoverSkills({
      projectRoot: process.cwd(),
      home: process.env.HOME,
    });
    return report.totals.global;
  } catch {
    return undefined;
  }
}

program.hook("preAction", () => {
  applyColorFlag();
});

function getCliVersion(): string {
  try {
    const pkgUrl = new URL("../package.json", import.meta.url);
    const pkg = JSON.parse(readFileSync(pkgUrl, "utf-8"));
    return typeof pkg.version === "string" ? pkg.version : "0.0.0";
  } catch {
    return "0.0.0";
  }
}


async function installAgentSkills(
  repoRoot: string,
  projectPath: string,
  io: ActivityIO = createLinearIO(),
  targets: readonly ProjectSkillTarget[] = PROJECT_SKILL_TARGETS
): Promise<void> {
  if (targets.length === 0) return;
  const plan = await planAgentBundle(repoRoot);

  for (const target of targets) {
    const agentDir = PROJECT_SKILL_TARGET_DIRS[target];
    const root = join(projectPath, agentDir);
    for (const dir of plan.skillDirs) {
      await mkdir(join(root, dir), { recursive: true });
    }
    for (const dir of plan.commandDirs) {
      await mkdir(join(root, dir), { recursive: true });
    }
    for (const item of plan.installs) {
      await cp(item.from, join(root, item.to), {
        recursive: item.recursive === true,
      });
    }
  }

  if (plan.missingRequired.length > 0) {
    io.log(
      chalk.yellow(
        `  Skills: el bundle remoto no trae ${plan.missingRequired.join(", ")} — omitido\n`
      )
    );
  }
}

async function installGlobalSkillsWithSpinner(
  targets: GlobalTargetSpec[],
  bundle?: Parameters<typeof installGlobalSkills>[2],
  io: ActivityIO = createLinearIO()
): Promise<void> {
  const spinner = io.spinner("Descargando bundle de skills...", "ora");
  const { tempDir, repoRoot } = await downloadAndExtractRepo();
  try {
    spinner.text = "Instalando skills...";
    const results = await installGlobalSkills(repoRoot, targets, bundle);
    spinner.succeed("Skills globales instaladas");
    for (const r of results) {
      if (r.error) {
        io.log(chalk.red(`  ✖ ${r.target.label}: ${r.error}`));
      } else {
        io.log(chalk.dim(`  ✔ ${r.target.label} — ${r.copied} archivos`));
      }
    }
    await ensureGlobalOpencodeConfig();
    io.log();
  } finally {
    await cleanup(tempDir);
  }
}

async function installGlobalSkillsInteractively(
  io: ActivityIO = createLinearIO(),
  onBeforePrompt?: () => void,
  panel?: PanelPromptOptions
): Promise<boolean> {
  const all = resolveGlobalTargets();
  if (all.length === 0) {
    io.log(
      chalk.yellow(
        "  \u26a0 No se pudo resolver el HOME — skills globales omitidas\n"
      )
    );
    return false;
  }
  onBeforePrompt?.();
  const selectedResult = await selectGlobalTargets(
    all.map((t) => ({ name: t.label, value: t.id })),
    panel
  );
  if (selectedResult.kind === "back") return false;
  const selected = selectedResult.value;
  if (selected.length > 0) {
    await installGlobalSkillsWithSpinner(
      all.filter((t) => selected.includes(t.id)),
      undefined,
      io
    );
    return true;
  }
  return false;
}

async function createDesignProject(
  projectName: string,
  template: Template,
  wantsGit: boolean,
  io: ActivityIO = createLinearIO(),
  projectSkillTargets: readonly ProjectSkillTarget[] = PROJECT_SKILL_TARGETS
): Promise<void> {
  if (projectExists(projectName)) {
    throw new CliDisplayError(
      `\n\u2716 El directorio "${projectName}" ya existe.`
    );
  }

  const projectPath = getProjectPath(projectName);
  const spinner = io.spinner(
    `Descargando sistema de diseño ${template.name}...`
  );
  const { tempDir, templatePath, repoRoot } = await downloadAndExtract(
    template.folder
  );

  spinner.text = "Creando proyecto...";
  await copyTemplate(templatePath, projectPath);
  const postInit = await readTemplatePostInit(projectPath);
  await installAgentSkills(repoRoot, projectPath, io, projectSkillTargets);
  await cleanup(tempDir);

  spinner.succeed("Sistema de diseño descargado");
  io.log(
    renderSuccessCard({
      selection: {
        projectName,
        mode: "design",
        template,
        wantsGit,
        projectSkillTargets,
      },
      repoRoot: localRepoRoot(),
      pm: "npm",
      postInit,
      color: chalk.level > 0,
      columns: process.stdout.columns ?? 80,
    })
  );

  if (wantsGit) {
    const ok = await gitInit(projectPath);
    if (ok) {
      io.log(chalk.dim("  Git: repositorio inicializado\n"));
    } else {
      io.log(
        chalk.yellow(
          "  \u26a0 No se pudo inicializar git (¿está instalado?)\n"
        )
      );
    }
  }
}

interface DesignFlowInput {
  system?: Template;
  name?: string;
  git?: boolean;
  projectSkillTargets?: readonly ProjectSkillTarget[];
}

interface DesignFlowUi {
  session: FullscreenSession;
  headerLines: readonly string[];
  returnToMenu?: boolean;
}

type DesignFlowResult = "back" | "done";

async function runDesignFlow(
  initial: DesignFlowInput = {},
  ui?: DesignFlowUi
): Promise<DesignFlowResult> {
  const steps: Array<"system" | "name" | "git"> = [];
  if (initial.system === undefined) steps.push("system");
  if (initial.name === undefined) steps.push("name");
  if (initial.git === undefined) steps.push("git");

  const session = ui?.session;
  const frameScreen =
    session !== undefined && session.screen.fullscreenEnabled()
      ? session.screen
      : undefined;
  if (frameScreen !== undefined) session!.begin();
  const headerLines = ui?.headerLines ?? [];

  let activeChromeLines: string[] = [];
  let previewLines: string[] | undefined;

  const renderDesignFrame = (body: readonly string[] = []): void => {
    if (session === undefined || frameScreen === undefined) return;
    const lines: string[] = [...headerLines];
    if (
      headerLines.length > 0 &&
      (activeChromeLines.length > 0 ||
        previewLines !== undefined ||
        body.length > 0)
    ) {
      lines.push("");
    }
    if (activeChromeLines.length > 0) lines.push(...activeChromeLines);
    if (previewLines !== undefined) {
      if (lines.length > 0) lines.push("");
      lines.push(...previewLines);
    }
    if (body.length > 0) {
      if (lines.length > 0) lines.push("");
      lines.push(...body);
    }
    session.frame(
      fitFrameLines(lines, frameScreen.size(), { reserveLastRow: true })
    );
  };

  const designPanelOptions = (): PanelPromptOptions => {
    if (frameScreen === undefined) return { color: chalk.level > 0 };
    return {
      color: chalk.level > 0,
      renderFrame: (lines: readonly string[]) => renderDesignFrame(lines),
      size: () => {
        const current = frameScreen.size();
        const headerRows =
          headerLines.length > 0 ? headerLines.length + 1 : 0;
        const chromeRows =
          activeChromeLines.length > 0 ? activeChromeLines.length + 1 : 0;
        const previewRows =
          previewLines !== undefined ? previewLines.length + 1 : 0;
        return {
          columns: current.columns,
          rows: Math.max(
            1,
            current.rows - headerRows - chromeRows - previewRows - 1
          ),
        };
      },
    };
  };

  let keepSession = false;
  try {
    let system = initial.system;
    let name = initial.name;
    let wantsGit = initial.git;
    let index = 0;
    let previewShownFor: string | undefined;

    while (index < steps.length) {
      const step = steps[index];
      const interactive = hasInteractiveTTY();
      let chromeLines: string[] = [];
      if (interactive) {
        chromeLines = [
          `  ${progressDots(steps.length, index, chalk.level > 0)}`,
        ];
        if (frameScreen !== undefined) {
          const selected: string[] = [];
          if (system !== undefined) selected.push(`sistema: ${system.name}`);
          if (name !== undefined) selected.push(`nombre: ${name}`);
          if (wantsGit !== undefined) {
            selected.push(wantsGit ? "git" : "sin git");
          }
          if (selected.length > 0) {
            chromeLines.push(`  ${selected.join(" · ")}`);
          }
        }
      }
      activeChromeLines = chromeLines;
      previewLines = undefined;
      if (
        step === "name" &&
        system !== undefined &&
        previewShownFor !== system.folder
      ) {
        const preview = await readDesignPreview(localRepoRoot(), system);
        const columns =
          frameScreen !== undefined
            ? frameScreen.size().columns
            : process.stdout.columns ?? 80;
        previewLines = renderDesignPreviewCard(preview, {
          columns,
          color: chalk.level > 0,
        }).split("\n");
        previewShownFor = system.folder;
      }
      if (frameScreen !== undefined) {
        if (step !== "system") renderDesignFrame();
      } else {
        if (interactive) console.log(`\n${chromeLines[0]}`);
        if (previewLines !== undefined) {
          console.log();
          console.log(previewLines.join("\n"));
          console.log();
        }
      }
      let result: StepResult<unknown>;
      if (step === "system") {
        result = await selectDesignSystem({
          defaultValue: system,
          canGoBack: index > 0,
          repoRoot: localRepoRoot(),
          ...designPanelOptions(),
        });
      } else if (step === "name") {
        result = await askProjectName({
          defaultValue: name,
          canGoBack: index > 0,
        });
      } else {
        result = await askGitInit({
          defaultValue: wantsGit,
          canGoBack: index > 0,
        });
      }

      if (result.kind === "back") {
        if (index === 0) {
          if (ui?.returnToMenu === true) {
            keepSession = true;
            return "back";
          }
          session?.end();
          console.log(chalk.dim("\n  Cancelado.\n"));
          process.exit(0);
        }
        previewShownFor = undefined;
        index -= 1;
        continue;
      }

      if (step === "system") system = result.value as Template;
      else if (step === "name") name = result.value as string;
      else wantsGit = result.value as boolean;
      index += 1;
    }

    if (system === undefined || name === undefined) {
      session?.end();
      return "done";
    }

    let designCapture: FrameCapture | undefined;
    if (frameScreen !== undefined) {
      designCapture = createFrameCapture({
        color: chalk.level > 0,
        onChange: (current) => renderDesignFrame(current.lines()),
      });
    }
    const io =
      designCapture !== undefined
        ? createCapturedIO(designCapture)
        : createLinearIO();

    await createDesignProject(
      name,
      system,
      wantsGit === true,
      io,
      initial.projectSkillTargets
    );

    if (designCapture !== undefined) {
      renderDesignFrame(designCapture.lines());
    }

    const globalAnswer = await askGlobalSkillsToo({ canGoBack: false });
    if (globalAnswer.kind === "value" && globalAnswer.value === true) {
      const designGlobalPanel: PanelPromptOptions =
        designCapture !== undefined && frameScreen !== undefined
          ? {
              color: chalk.level > 0,
              renderFrame: (lines: readonly string[]) =>
                renderDesignFrame([...designCapture.lines(), "", ...lines]),
              size: () => {
                const current = frameScreen.size();
                const headerRows =
                  headerLines.length > 0 ? headerLines.length + 1 : 0;
                const chromeRows =
                  activeChromeLines.length > 0
                    ? activeChromeLines.length + 1
                    : 0;
                const previewRows =
                  previewLines !== undefined ? previewLines.length + 1 : 0;
                const captureRows = designCapture.lines().length + 1;
                return {
                  columns: current.columns,
                  rows: Math.max(
                    1,
                    current.rows -
                      headerRows -
                      chromeRows -
                      previewRows -
                      captureRows -
                      1
                  ),
                };
              },
            }
          : { color: chalk.level > 0 };
      await installGlobalSkillsInteractively(
        io,
        designCapture !== undefined
          ? () => renderDesignFrame(designCapture!.lines())
          : undefined,
        designGlobalPanel
      );
    }

    if (designCapture !== undefined && session !== undefined) {
      renderDesignFrame(designCapture.lines());
      session.end();
      printCaptured(designCapture);
    } else {
      session?.end();
    }
    return "done";
  } finally {
    if (!keepSession) session?.end();
  }
}

async function readTemplatePostInit(
  dir: string
): Promise<{ install?: string; dev?: string } | undefined> {
  try {
    const tj = JSON.parse(
      await readFile(join(dir, "template.json"), "utf-8")
    );
    return tj.postInit;
  } catch {
    return undefined;
  }
}

async function copyDesignSystemDashboard(
  repoRoot: string,
  systemId: string,
  appSlug: string,
  projectPath: string
): Promise<void> {
  const system = findTemplate(systemId);
  if (system === undefined || !isDashboardTemplate(system)) {
    throw new Error(
      `Sistema de diseño "${systemId}" inválido para copiar un dashboard de ejemplo`
    );
  }
  const app = findDashboardApp(system, appSlug);
  if (app === undefined) {
    const validApps = (system.apps ?? [])
      .map((entry) => entry.slug)
      .join(", ");
    throw new Error(
      `App "${appSlug}" inválida para el sistema de diseño "${systemId}". Apps válidas: ${validApps}`
    );
  }
  const sourceDir = join(repoRoot, "templates", system.folder, app.slug);
  try {
    await readdir(sourceDir);
  } catch {
    throw new Error(
      `No se encontró el dashboard de ejemplo "${app.slug}" en templates/${system.folder}/${app.slug}`
    );
  }
  const targetParent = join(
    projectPath,
    "design-system",
    systemId,
    "dashboard"
  );
  await mkdir(targetParent, { recursive: true });
  await copyTemplate(sourceDir, join(targetParent, app.slug));
}

async function copyGalleryReference(
  sourceDir: string,
  targetDir: string
): Promise<void> {
  const referenceSource = join(sourceDir, "reference");
  try {
    if (!statSync(referenceSource).isDirectory()) return;
  } catch {
    return;
  }
  await cp(referenceSource, join(targetDir, "reference"), {
    recursive: true,
    filter: (source) => {
      try {
        return (
          statSync(source).isDirectory() ||
          source.toLowerCase().endsWith(".png")
        );
      } catch {
        return false;
      }
    },
  });
}

async function copyDesignSystemGallery(
  repoRoot: string,
  systemId: string,
  projectPath: string
): Promise<void> {
  const candidateDirs = [join(repoRoot, "galleries", `${systemId}-gallery`)];
  const targetDir = join(projectPath, "design-system", systemId);

  for (const sourceDir of candidateDirs) {
    let entries: string[] = [];
    let hasDesignJson = false;
    let htmlFile: string | undefined;
    try {
      entries = (await readdir(sourceDir, { withFileTypes: true }))
        .filter((entry) => entry.isFile())
        .map((entry) => entry.name);
      hasDesignJson = entries.includes("design.json");
      if (hasDesignJson) {
        try {
          const parsed = JSON.parse(
            await readFile(join(sourceDir, "design.json"), "utf-8")
          ) as { artboards?: Array<{ file?: unknown }> };
          const candidate = parsed.artboards?.[0]?.file;
          if (typeof candidate === "string" && entries.includes(candidate)) {
            htmlFile = candidate;
          }
        } catch {}
      }
      if (htmlFile === undefined) {
        const galleryFiles = entries
          .filter((name) => /^01-galeria-.*\.html$/.test(name))
          .sort();
        if (galleryFiles.length === 1) htmlFile = galleryFiles[0];
      }
    } catch {}

    if (htmlFile !== undefined) {
      await mkdir(targetDir, { recursive: true });
      await cp(join(sourceDir, htmlFile), join(targetDir, "index.html"));
      if (hasDesignJson) {
        await cp(join(sourceDir, "design.json"), join(targetDir, "design.json"));
      }
      await copyGalleryReference(sourceDir, targetDir);
      return;
    }
  }

  const publicGallery = join(
    repoRoot,
    "landing-page",
    "public",
    "sistemas",
    systemId,
    "index.html"
  );
  try {
    await readFile(publicGallery);
  } catch {
    throw new Error(
      `No se encontró la galería del sistema de diseño "${systemId}" en galleries/${systemId}-gallery ni en landing-page/public/sistemas/${systemId}`
    );
  }
  await mkdir(targetDir, { recursive: true });
  await cp(publicGallery, join(targetDir, "index.html"));
}

async function createFullStackProject(
  projectPath: string,
  backendTpl: Template,
  frontendTpl: Template,
  pm: PackageManager,
  org: string | undefined,
  designSystem: string | undefined,
  designDashboard: string | undefined,
  wantsGit: boolean,
  projectSkillTargets: readonly ProjectSkillTarget[],
  io: ActivityIO = createLinearIO()
): Promise<void> {
  const { tempDir, repoRoot } = await downloadAndExtractRepo();
  const projectName = basename(projectPath);

  const backendPath = join(projectPath, "backend");
  const frontendPath = join(projectPath, "frontend");

  await copyTemplate(
    join(repoRoot, "templates", backendTpl.folder),
    backendPath
  );
  await copyTemplate(
    join(repoRoot, "templates", frontendTpl.folder),
    frontendPath
  );
  await substituteTemplate(backendPath, projectName, backendTpl.folder, {
    org,
  });
  await substituteTemplate(frontendPath, projectName, frontendTpl.folder, {
    org,
  });
  await installAgentSkills(repoRoot, projectPath, io, projectSkillTargets);
  if (designSystem !== undefined) {
    await copyDesignSystemGallery(repoRoot, designSystem, projectPath);
    if (designDashboard !== undefined) {
      await copyDesignSystemDashboard(
        repoRoot,
        designSystem,
        designDashboard,
        projectPath
      );
    }
  }

  if (backendTpl.runtime === "bun" && pm !== "bun") {
    await adaptToNodeRuntime(backendPath);
  }

  const backendPost = await readTemplatePostInit(backendPath);
  const frontendPost = await readTemplatePostInit(frontendPath);

  await writeRootFiles({
    projectName,
    backend: {
      label: "backend",
      description: backendTpl.description,
      postInit: backendPost,
    },
    frontend: {
      label: "frontend",
      description: frontendTpl.description,
      postInit: frontendPost,
    },
    pm,
  });

  await cleanup(tempDir);

  io.log(
    renderSuccessCard({
      selection: {
        projectName,
        fullStack: true,
        backendTpl,
        frontendTpl,
        designSystem,
        designDashboard,
        useLayerLayout: false,
        wantsGit,
        projectSkillTargets,
      },
      repoRoot: localRepoRoot(),
      pm,
      layers: [
        { label: "backend", postInit: backendPost },
        { label: "frontend", postInit: frontendPost },
      ],
      color: chalk.level > 0,
      columns: process.stdout.columns ?? 80,
    })
  );
}

interface Creation {
  fullStack: boolean;
  template?: Template;
  backendTpl?: Template;
  frontendTpl?: Template;
  dashboardApp?: string;
  designSystem?: string;
  designDashboard?: string;
  projectName: string;
  pm?: PackageManager;
  org?: string;
  useLayerLayout: boolean;
  wantsGit: boolean;
  projectSkillTargets: readonly ProjectSkillTarget[];
}

async function createFromSelection(
  sel: Creation,
  io: ActivityIO = createLinearIO()
): Promise<void> {
  const projectName = sel.projectName;
  const layer = sel.template?.layer;

  if (projectExists(projectName)) {
    throw new CliDisplayError(
      `\n\u2716 El directorio "${projectName}" ya existe.`
    );
  }

  const projectPath = getProjectPath(projectName);
  const template = sel.template;
  const isDashboard =
    template !== undefined && isDashboardTemplate(template);

  const spinner = io.spinner(
    sel.fullStack
      ? "Descargando templates..."
      : `Descargando template ${template!.name}...`
  );

  if (sel.fullStack) {
    spinner.text = "Creando proyecto...";
    await createFullStackProject(
      projectPath,
      sel.backendTpl!,
      sel.frontendTpl!,
      sel.pm ?? "npm",
      sel.org,
      sel.designSystem,
      sel.designDashboard,
      sel.wantsGit,
      sel.projectSkillTargets,
      io
    );
    spinner.succeed("Template descargado");
  } else {
    const { tempDir, templatePath, repoRoot } = await downloadAndExtract(
      template!.folder
    );

    const codePath = sel.useLayerLayout
      ? join(projectPath, layer!)
      : projectPath;

    spinner.text = "Creando proyecto...";

    const sourcePath = isDashboard && sel.dashboardApp
      ? join(templatePath, sel.dashboardApp)
      : templatePath;
    await copyTemplate(sourcePath, codePath);
    await substituteTemplate(codePath, projectName, template!.folder, {
      org: sel.org,
    });
    const postInit = isDashboard
      ? await readTemplatePostInit(templatePath)
      : await readTemplatePostInit(codePath);
    await installAgentSkills(repoRoot, projectPath, io, sel.projectSkillTargets);
    if (sel.designSystem !== undefined) {
      await copyDesignSystemGallery(repoRoot, sel.designSystem, projectPath);
      if (sel.designDashboard !== undefined) {
        await copyDesignSystemDashboard(
          repoRoot,
          sel.designSystem,
          sel.designDashboard,
          projectPath
        );
      }
    }

    if (sel.useLayerLayout) {
      await writeRootGitignore(projectPath);
    }

    if (template!.runtime === "bun" && sel.pm && sel.pm !== "bun") {
      await adaptToNodeRuntime(codePath);
    }

    await cleanup(tempDir);

    spinner.succeed("Template descargado");

    io.log(
      renderSuccessCard({
        selection: {
          projectName,
          template,
          dashboardApp: sel.dashboardApp,
          designSystem: sel.designSystem,
          designDashboard: sel.designDashboard,
          useLayerLayout: sel.useLayerLayout,
          wantsGit: sel.wantsGit,
          projectSkillTargets: sel.projectSkillTargets,
        },
        repoRoot: localRepoRoot(),
        pm: sel.pm ?? "npm",
        postInit,
        color: chalk.level > 0,
        columns: process.stdout.columns ?? 80,
      })
    );
  }

  if (sel.designSystem !== undefined) {
    const designSystemTemplate = findTemplate(sel.designSystem);
    const label =
      designSystemTemplate?.name ?? sel.designSystem.toUpperCase();
    io.log(
      chalk.dim(
        `  Sistema de diseño: ${label} → design-system/${sel.designSystem}/index.html`
      )
    );
    if (sel.designDashboard !== undefined) {
      const appLabel =
        designSystemTemplate !== undefined
          ? findDashboardApp(designSystemTemplate, sel.designDashboard)?.label ??
            sel.designDashboard
          : sel.designDashboard;
      io.log(
        chalk.dim(
          `  Dashboard de ejemplo: ${appLabel} → design-system/${sel.designSystem}/dashboard/${sel.designDashboard}/`
        )
      );
    }
  }

  if (sel.wantsGit) {
    const ok = await gitInit(projectPath);
    if (ok) {
      io.log(chalk.dim("  Git: repositorio inicializado\n"));
    } else {
      io.log(
        chalk.yellow(
          "  \u26a0 No se pudo inicializar git (¿está instalado?)\n"
        )
      );
    }
  }
}

program
  .name("fwinit")
  .description("CLI para crear proyectos desde templates")
  .version(getCliVersion());

program
  .command("list")
  .description("Mostrar templates disponibles")
  .action(() => {
    console.log(
      chalk.bold("\nTemplates disponibles:\n")
    );
    for (const [label, layer] of [
      ["Backend", "backend"],
      ["Frontend", "frontend"],
    ] as const) {
      console.log(chalk.bold(`${label}:\n`));
      getTemplatesByLayer(layer).forEach((t) => {
        console.log(
          `  ${chalk.cyan(t.folder.toLowerCase())} — ${t.description}`
        );
      });
      console.log();
    }
  });

interface SkillsFlowUi {
  session: FullscreenSession;
  headerLines: readonly string[];
  returnToMenu?: boolean;
}

type SkillsFlowResult = "back" | "done";

async function runSkillsFlow(
  opts: { global?: string; only?: string; remove?: boolean } = {},
  ui?: SkillsFlowUi
): Promise<SkillsFlowResult> {
  const interactive = !opts.global;
  const interactivePrompt =
    hasInteractiveTTY() && !opts.global && !opts.remove && !opts.only;
  const returnToMenu = ui?.returnToMenu === true;
  let keepSession = false;

  let session: FullscreenSession | undefined;
  let useFullscreen = false;
  let headerLines: readonly string[] = [];
  if (ui !== undefined) {
    session = ui.session;
    headerLines = ui.headerLines;
    useFullscreen = session.screen.fullscreenEnabled();
  } else if (interactivePrompt) {
    const ownScreen = createScreen(process.stdout);
    if (ownScreen.fullscreenEnabled()) {
      session = createFullscreenSession(ownScreen);
      useFullscreen = true;
    }
  }

  const listingLines = [
    "",
    chalk.bold("Skills disponibles:"),
    "",
    chalk.dim("  create-specs — specs para proyecto nuevo (/create-specs)"),
    chalk.dim("  create-specs-from-code — specs desde código existente (/create-specs-from-code)"),
    chalk.dim("  create-prompt — detalla una idea en specs/prompt.md (/create-prompt)"),
    chalk.dim("  create-design-system — galería del sistema de diseño real (/create-design-system)"),
    "",
  ];

  let capture: FrameCapture | undefined;
  const renderSkillsFrame = (body: readonly string[] = []): void => {
    if (!useFullscreen || session === undefined) return;
    const lines: string[] = [];
    if (headerLines.length > 0) {
      lines.push(...headerLines);
      lines.push("");
    }
    lines.push(...listingLines);
    if (body.length > 0) {
      lines.push(...body);
    }
    session.frame(
      fitFrameLines(lines, session.screen.size(), { reserveLastRow: true })
    );
  };
  const ensureCapture = (): FrameCapture => {
    if (capture === undefined) {
      capture = createFrameCapture({
        color: chalk.level > 0,
        onChange: (current) => renderSkillsFrame(current.lines()),
      });
    }
    return capture;
  };
  const skillsPanelOptions = (): PanelPromptOptions => {
    if (!useFullscreen || session === undefined) {
      return { color: chalk.level > 0 };
    }
    return {
      color: chalk.level > 0,
      renderFrame: (lines: readonly string[]) => renderSkillsFrame(lines),
      size: () => {
        const current = session!.screen.size();
        const headerRows =
          headerLines.length > 0 ? headerLines.length + 1 : 0;
        return {
          columns: current.columns,
          rows: Math.max(
            1,
            current.rows - headerRows - listingLines.length - 1
          ),
        };
      },
    };
  };

  try {
    const cancelDirect = (): never => {
      session?.end();
      console.log(chalk.dim("\n  Cancelado.\n"));
      process.exit(0);
    };
    const all = resolveGlobalTargets();
    if (all.length === 0) {
      throw new CliDisplayError("\n✖ No se pudo resolver el HOME del usuario\n");
    }

    if (useFullscreen) {
      renderSkillsFrame();
    } else {
      for (const line of listingLines) console.log(line);
    }

    let bundle: Parameters<typeof installGlobalSkills>[2] | undefined;
    if (opts.only) {
      const names = opts.only.split(",").map((s) => s.trim()).filter(Boolean);
      const { bundle: filtered, unknown } = filterBundleByNames(names);
      if (unknown.length > 0) {
        console.log(chalk.yellow(`  ⚠ Skills desconocidas (ignoradas): ${unknown.join(", ")}\n`));
      }
      if (filtered.length === 0) {
        console.log(chalk.dim("\n  Ninguna skill válida en --only — no se hizo nada.\n"));
        return "done";
      }
      bundle = filtered;
    }

    const remove = opts.remove === true;

    let action: "install" | "remove" = remove ? "remove" : "install";
    let targets: GlobalTargetSpec[];
    if (opts.global) {
      const ids = opts.global.split(",").map((s) => s.trim().toLowerCase());
      if (ids.includes("all")) {
        targets = all;
      } else {
        const valid = new Map(all.map((t) => [t.id, t] as const));
        targets = [];
        for (const id of ids) {
          const t = valid.get(id as never);
          if (!t) {
            throw new CliDisplayError(
              `\n✖ Destino "${id}" inválido. Usá: ${all.map((x) => x.id).join(", ")} o all\n`
            );
          }
          targets.push(t);
        }
      }
    } else {
      const targetChoices = all.map((t) => ({ name: t.label, value: t.id }));
      const chooseTargets = (canGoBack: boolean) =>
        action === "remove"
          ? selectGlobalTargetsToRemove(targetChoices, {
              ...skillsPanelOptions(),
              canGoBack,
            })
          : selectGlobalTargets(targetChoices, {
              ...skillsPanelOptions(),
              canGoBack,
            });
      let selected: GlobalTarget[];
      if (interactive && !remove) {
        for (;;) {
          const actionResult = await selectSkillsAction({
            ...skillsPanelOptions(),
            defaultValue: action,
            canGoBack: returnToMenu,
          });
          if (actionResult.kind === "back") {
            if (returnToMenu) {
              keepSession = true;
              return "back";
            }
            return cancelDirect();
          }
          action = actionResult.value;
          const targetsResult = await chooseTargets(true);
          if (targetsResult.kind === "back") continue;
          selected = targetsResult.value;
          break;
        }
      } else {
        const targetsResult = await chooseTargets(false);
        if (targetsResult.kind === "back") {
          if (returnToMenu) {
            keepSession = true;
            return "back";
          }
          return cancelDirect();
        }
        selected = targetsResult.value;
      }
      if (selected.length === 0) {
        const message = chalk.dim(
          `\n  Nada seleccionado — no se ${action === "remove" ? "eliminó" : "instaló"} nada.\n`
        );
        if (useFullscreen) session?.end();
        console.log(message);
        return "done";
      }
      targets = all.filter((t) => selected.includes(t.id));
    }

    const captured = useFullscreen ? ensureCapture() : undefined;
    const io = captured !== undefined ? createCapturedIO(captured) : createLinearIO();

    if (action === "remove") {
      const results = await uninstallGlobalSkills(targets, bundle);
      for (const r of results) {
        io.log(chalk.dim(`  ✔ ${r.target.label} — ${r.removed.length} eliminados`));
      }
      io.log();
      if (useFullscreen && captured !== undefined) {
        renderSkillsFrame(captured.lines());
        session?.end();
        printCaptured(captured);
      }
      return "done";
    }

    await installGlobalSkillsWithSpinner(targets, bundle, io);
    if (useFullscreen && captured !== undefined) {
      renderSkillsFrame(captured.lines());
      session?.end();
      printCaptured(captured);
    }
    return "done";
  } finally {
    if (!keepSession) session?.end();
  }
}

program
  .command("skills")
  .description(
    "Instalar o eliminar las skills del repo en ubicaciones globales (OpenCode, Pi, Gentle Shell, Agent Skills)"
  )
  .option(
    "-g, --global <targets>",
    "Destinos separados por coma: opencode, pi, gentle-shell, agents (o 'all'). Saltea la pregunta"
  )
  .option(
    "-o, --only <skills>",
    "Solo estas skills, separadas por coma: create-specs, create-specs-from-code, create-prompt, create-design-system, design"
  )
  .option(
    "-r, --remove",
    "Eliminar en vez de instalar (combinar con --global y opcionalmente --only)"
  )
  .action(async (opts: { global?: string; only?: string; remove?: boolean }) => {
    try {
      await runSkillsFlow(opts);
    } catch (error) {
      if (isExitPromptError(error)) {
        process.exit(130);
      }
      if (error instanceof CliDisplayError) {
        console.error(chalk.red(error.message));
        process.exit(1);
      }
      console.error(chalk.red(`\n✖ Error: ${(error as Error).message}\n`));
      process.exit(1);
    }
  });

async function studioMcpStatusLine(
  projectRoot: string,
  home?: string
): Promise<string> {
  try {
    return formatStudioMcpStatus(await readStudioMcpStatus({ projectRoot, home }));
  } catch {
    return "sin conectar";
  }
}

const studioCommand = program
  .command("studio")
  .description(
    "Abrir en el navegador las skills instaladas (OpenCode, Pi, Gentle Shell) y las specs/ del proyecto en modo lectura"
  )
  .option(
    "--port <puerto>",
    "Puerto fijo para el servidor local (por defecto lo elige el sistema)"
  )
  .option("--no-open", "No abrir el navegador automáticamente")
  .action(async (opts: { port?: string; open: boolean }) => {
    const rawPort = opts.port?.trim();
    const port = rawPort === undefined ? 0 : rawPort === "" ? NaN : Number(rawPort);
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
      console.error(chalk.red(`\n✖ Error: puerto inválido: ${opts.port}\n`));
      process.exit(1);
      return;
    }

    const projectRoot = process.cwd();
    const home = process.env.HOME;

    let skillsLine = "no disponible";
    let specsLine = "no disponible";
    try {
      const report = await discoverSkills({ projectRoot, home });
      skillsLine = `${report.totals.global + report.totals.project} (${report.totals.global} globales · ${report.totals.project} del proyecto)`;
    } catch {
    }
    try {
      const specs = await buildSpecsTree(projectRoot);
      specsLine = specs.found
        ? `${specs.totals.files} archivos en specs/`
        : "sin carpeta specs/ (creala con la skill create-specs)";
    } catch {
    }

    try {
      const studio = await startStudio({
        port,
        projectRoot,
        version: getCliVersion(),
        open: opts.open !== false,
      });

      printStudioSummary({
        version: getCliVersion(),
        projectRoot,
        skillsLine,
        specsLine,
        mcpLine: await studioMcpStatusLine(projectRoot, home),
        url: studio.address.url,
      });

      const shutdown = (): void => {
        void studio.close().finally(() => process.exit(0));
      };
      process.once("SIGINT", shutdown);
      process.once("SIGTERM", shutdown);
    } catch (error) {
      console.error(
        chalk.red(`\n✖ Error: no se pudo abrir el studio: ${(error as Error).message}\n`)
      );
      process.exit(1);
    }
  });

studioCommand
  .command("mcp")
  .description(
    "Servidor MCP por stdio con el contexto de diseño y edición validada para agentes en terminal"
  )
  .option("--project <directorio>", "Directorio del proyecto")
  .action(async (opts: { project?: string }) => {
    const projectRoot = resolve(opts.project || process.cwd());
    try {
      await runStudioMcp({ projectRoot, version: getCliVersion() });
    } catch (error) {
      console.error(
        chalk.red(`\n✖ Error: no se pudo iniciar el MCP del Studio: ${(error as Error).message}\n`)
      );
      process.exit(1);
    }
  });

studioCommand
  .command("connect")
  .description(
    "Conecta el MCP del Studio a Gentle Shell/Pi (.pi/mcp.json) y OpenCode (opencode.json) del proyecto"
  )
  .option("--project <directorio>", "Directorio del proyecto")
  .option("--agent <agente>", "gentle-shell, opencode o both", "both")
  .action(async (opts: { project?: string; agent?: string }) => {
    const projectRoot = resolve(opts.project || process.cwd());
    try {
      const result = await connectStudioAgents({
        projectRoot,
        agent: opts.agent,
        home: process.env.HOME,
        gentleShellHome: process.env.GENTLE_SHELL_HOME,
      });
      console.log(chalk.bold("\n  fwinit studio connect\n"));
      for (const file of result.files) {
        console.log(`  ${chalk.dim("Config")}  ${file}`);
      }
      if (result.globalFile !== null) {
        console.log(`  ${chalk.dim("Global")}  ${result.globalFile}`);
      }
      console.log(`  ${chalk.dim("Guía")}    ${result.agentsFile}`);
      console.log(
        `  ${chalk.dim("MCP")}     ${result.launch.command} ${result.launch.args.join(" ")}`
      );
      console.log(
        `  ${chalk.dim("Agentes")} ${result.targets
          .map((target) => (target === "gentle-shell" ? "Gentle Shell/Pi" : "OpenCode"))
          .join(" y ")}`
      );
      console.log(
        chalk.dim(
          "\n  Abrí una sesión nueva del agente o recargá MCP. En Gentle Shell/Pi aceptá el proyecto como confiable.\n"
        )
      );
    } catch (error) {
      console.error(
        chalk.red(`\n✖ Error: no se pudo conectar el Studio: ${(error as Error).message}\n`)
      );
      process.exit(1);
    }
  });

function isExitPromptError(error: unknown): boolean {
  return error instanceof Error && error.name === "ExitPromptError";
}

interface StudioFlowUi {
  session: FullscreenSession;
  headerLines: readonly string[];
}

type StudioFlowResult = "back" | "closed";

async function runStudioFromMenu(
  ui: StudioFlowUi
): Promise<StudioFlowResult> {
  const { session, headerLines } = ui;
  const projectRoot = process.cwd();
  const home = process.env.HOME;
  const frameScreen = session.screen.fullscreenEnabled()
    ? session.screen
    : undefined;
  if (frameScreen !== undefined) session.begin();

  let studio: StudioServer;
  try {
    studio = await startStudio({
      port: 0,
      projectRoot,
      version: getCliVersion(),
      open: true,
    });
  } catch (error) {
    session.end();
    console.error(
      chalk.red(
        `\n\u2716 Error: no se pudo abrir el studio: ${(error as Error).message}\n`
      )
    );
    process.exit(1);
    return "closed";
  }

  let closed = false;
  let exiting = false;
  let returnedToMenu = false;
  const closeStudio = async (): Promise<void> => {
    if (closed) return;
    closed = true;
    await studio.close();
  };
  const onSignal = (): void => {
    if (exiting) return;
    exiting = true;
    void closeStudio().finally(() => {
      session.end();
      process.exit(0);
    });
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);
  const removeSignalHandlers = (): void => {
    process.removeListener("SIGINT", onSignal);
    process.removeListener("SIGTERM", onSignal);
  };

  let skillsLine = "no disponible";
  let specsLine = "no disponible";
  try {
    const report = await discoverSkills({ projectRoot, home });
    skillsLine = `${report.totals.global + report.totals.project} (${report.totals.global} globales · ${report.totals.project} del proyecto)`;
  } catch {
  }
  try {
    const specs = await buildSpecsTree(projectRoot);
    specsLine = specs.found
      ? `${specs.totals.files} archivos en specs/`
      : "sin carpeta specs/ (creala con la skill create-specs)";
  } catch {
  }

  const url = studio.address.url;
  const baseSummary = {
    version: getCliVersion(),
    projectRoot,
    skillsLine,
    specsLine,
    url,
  };
  let mcpStatus: StudioMcpStatus | null = null;
  let mcpLineOverride: string | null = null;
  let summaryInput = { ...baseSummary, mcpLine: "sin conectar" };
  let summaryLines = renderStudioSummary(summaryInput);
  const refreshSummaryStatus = async (): Promise<void> => {
    try {
      mcpStatus = await readStudioMcpStatus({ projectRoot, home });
    } catch {
      mcpStatus = null;
    }
    const baseLine = mcpStatus
      ? formatStudioMcpStatus(mcpStatus)
      : await studioMcpStatusLine(projectRoot, home);
    if (
      mcpStatus &&
      (mcpStatus.opencode.connected ||
        mcpStatus.gentleShell.connected ||
        mcpStatus.unknownConnected)
    ) {
      mcpLineOverride = null;
    }
    summaryInput = {
      ...baseSummary,
      mcpLine: mcpLineOverride ? `${baseLine} · ${mcpLineOverride}` : baseLine,
    };
    summaryLines = renderStudioSummary(summaryInput);
  };
  await refreshSummaryStatus();
  const renderStudioFrame = (body: readonly string[] = []): void => {
    if (frameScreen === undefined) return;
    const lines: string[] = [...headerLines, ...summaryLines];
    if (body.length > 0) lines.push(...body);
    session.frame(
      fitFrameLines(lines, frameScreen.size(), { reserveLastRow: true })
    );
  };
  const studioPanelOptions = (): PanelPromptOptions => {
    if (frameScreen === undefined) {
      return { color: chalk.level > 0 };
    }
    return {
      color: chalk.level > 0,
      renderFrame: (lines: readonly string[]) => renderStudioFrame(lines),
      size: () => {
        const current = frameScreen.size();
        const baseRows = headerLines.length + summaryLines.length;
        return {
          columns: current.columns,
          rows: Math.max(1, current.rows - baseRows - 1),
        };
      },
    };
  };

  if (frameScreen === undefined) {
    printStudioSummary(summaryInput);
  } else {
    renderStudioFrame();
  }

  let action: StudioMenuAction = "reopen";
  try {
    for (;;) {
      await refreshSummaryStatus();
      if (frameScreen !== undefined) renderStudioFrame();
      let result: StepResult<StudioMenuAction>;
      try {
        result = await selectStudioAction(url, {
          ...studioPanelOptions(),
          defaultValue: action,
          canGoBack: true,
          showConnectMcp: mcpStatus ? shouldOfferMcpConnect(mcpStatus) : true,
        });
      } catch (error) {
        if (!isExitPromptError(error)) throw error;
        action = "close";
        break;
      }
      if (result.kind === "back") {
        returnedToMenu = true;
        break;
      }
      if (result.value === "connect-mcp") {
        try {
          await connectStudioAgents({
            projectRoot,
            home,
            gentleShellHome: process.env.GENTLE_SHELL_HOME,
          });
          mcpLineOverride = "abrí una sesión nueva del agente";
        } catch {
          mcpLineOverride = "no se pudo conectar el MCP";
        }
        action = "reopen";
        await refreshSummaryStatus();
        if (frameScreen === undefined) printStudioSummary(summaryInput);
        continue;
      }
      action = result.value;
      if (action !== "reopen") break;
      openBrowser(url);
      if (frameScreen !== undefined) renderStudioFrame();
    }

    if (returnedToMenu) {
      await closeStudio();
      return "back";
    }

    await closeStudio();
    session.end();
    console.log(chalk.green("  \u2714 Studio cerrado."));
    return "closed";
  } finally {
    removeSignalHandlers();
    await closeStudio();
    if (!returnedToMenu && session.active) session.end();
    exiting = false;
  }
}

program
  .command("design")
  .description(
    "Descargar un sistema de diseño completo (8 apps + template.json) en la raíz de un proyecto nuevo"
  )
  .argument(
    "[sistema]",
    "Sistema de diseño: md3, hig, skillset, skeleton, pastel, console, fluent o cajora"
  )
  .argument("[nombre]", "Nombre del proyecto")
  .option("--git", "Inicializar un repositorio git")
  .option("--no-git", "No inicializar git")
  .option(
    "--project-skills <valores>",
    "Skills del proyecto a instalar: all, none o lista (opencode, pi, gentle-shell)"
  )
  .action(
    async (
      systemArg: string | undefined,
      nameArg: string | undefined,
      options: { git?: boolean; projectSkills?: string }
    ) => {
      try {
        const projectSkillTargets =
          options.projectSkills !== undefined
            ? parseProjectSkillsFlag(options.projectSkills)
            : undefined;
        const validSlugs = getDesignSystemTemplates()
          .map((t) => t.folder.toLowerCase())
          .join(", ");

        let system: Template | undefined;
        if (systemArg !== undefined) {
          const found = findTemplate(systemArg);
          if (found === undefined || !isDashboardTemplate(found)) {
            console.error(
              chalk.red(
                `\n\u2716 Sistema de diseño "${systemArg}" inválido. Sistemas válidos: ${validSlugs}\n`
              )
            );
            process.exit(1);
            return;
          }
          system = found;
        }

        if (
          (system === undefined || nameArg === undefined) &&
          !hasInteractiveTTY()
        ) {
          console.error(
            chalk.red(
              `\n\u2716 Faltan argumentos. Uso: fwinit design <sistema> <nombre>\nSistemas válidos: ${validSlugs}\n`
            )
          );
          process.exit(1);
          return;
        }

        if (system !== undefined && nameArg !== undefined) {
          await createDesignProject(
            nameArg,
            system,
            options.git === true,
            undefined,
            projectSkillTargets
          );
          return;
        }

        await runDesignFlow({
          system,
          name: nameArg,
          git: options.git,
          projectSkillTargets,
        });
      } catch (error) {
        if (error instanceof CliDisplayError) {
          console.error(chalk.red(error.message));
          process.exit(1);
        }
        console.error(
          chalk.red(`\n\u2716 Error: ${(error as Error).message}`)
        );
        process.exit(1);
      }
    }
  );

program
  .argument("[template]", "Template a usar (o 'fullstack' para backend + frontend)")
  .argument("[project-name]", "Nombre del proyecto")
  .argument("[app-or-name]", "App del dashboard (fwinit <sistema> <app> <nombre>)")
  .option("--no-banner", "No mostrar el banner ASCII en el menú interactivo")
  .option("--no-fullscreen", "No usar pantalla completa en el menú interactivo")
  .option(
    "--no-color",
    "Desactivar el color de toda la salida (equivale a NO_COLOR)"
  )
  .option("-p, --pm <package-manager>", "Package manager a usar: npm, pnpm o bun")
  .option(
    "-o, --org <domain>",
    "Organización reverse-domain para el bundle id de Flutter (ej: ar.miempresa)"
  )
  .option("--backend", "Empaquetar el código en backend/ (saltea la pregunta)")
  .option("--no-backend", "Dejar el código en la raíz del proyecto (saltea la pregunta)")
  .option("-b, --backend-template <tpl>", "Backend a usar en fullstack (saltea la pregunta)")
  .option("-f, --frontend-template <tpl>", "Frontend a usar en fullstack (saltea la pregunta)")
  .option("--app <slug>", "App del dashboard a instalar (con dos argumentos posicionales)")
  .option(
    "--design-system <sistema>",
    "Sistema de diseño de referencia: md3, hig, skillset, skeleton, pastel, console, fluent, cajora o none (saltea la pregunta)"
  )
  .option(
    "--dashboard <app|none>",
    "Dashboard de ejemplo a copiar dentro de design-system/<id>/dashboard/<app>/; none lo omite"
  )
  .option("--git", "Inicializar un repositorio git (saltea la pregunta)")
  .option("--no-git", "No inicializar git (saltea la pregunta)")
  .option(
    "--project-skills <valores>",
    "Skills del proyecto a instalar: all, none o lista (opencode, pi, gentle-shell)"
  )
  .action(
    async (
      templateArg?: string,
      projectNameArg?: string,
      thirdArg?: string
    ) => {
      let screenRef: ScreenController | undefined;
      let sessionRef: FullscreenSession | undefined;
      try {
        applyColorFlag();
        const screen = createScreen(process.stdout, {
          fullscreen: program.opts<{ fullscreen?: boolean }>().fullscreen !== false,
        });
        screenRef = screen;
        const session = createFullscreenSession(screen);
        sessionRef = session;
        const headerLines: string[] = [];

        if (templateArg === undefined && process.stdout.isTTY !== true) {
          program.outputHelp();
          process.exit(0);
        }

        if (
          templateArg === undefined &&
          process.stdout.isTTY === true &&
          program.opts().banner !== false
        ) {
          const version = getCliVersion();
          const context = contextLine({
            version,
            cwd: process.cwd(),
            templates: TEMPLATES.length,
            globalSkills: await globalSkillsCount(),
          });
          if (screen.fullscreenEnabled()) {
            const size = screen.size();
            const color = chalk.level > 0;
            const mode = resolveBannerMode({
              columns: size.columns > 0 ? size.columns : 80,
              isTTY: process.stdout.isTTY === true,
              color,
            });
            headerLines.push(
              ...renderBanner({ version, mode, color }).split("\n"),
              "",
              context,
              separatorRow()
            );
          } else {
            printBanner({ version });
            console.log(context);
            console.log(separatorRow());
            console.log();
          }
        }

        const {
          pm: pmArg,
          org: orgArg,
          backend,
          backendTemplate,
          frontendTemplate,
          app: appFlag,
          git,
          designSystem: designSystemArg,
          dashboard: dashboardArg,
          projectSkills: projectSkillsArg,
        } = program.opts<{
          pm?: string;
          org?: string;
          backend?: boolean;
          backendTemplate?: string;
          frontendTemplate?: string;
          app?: string;
          git?: boolean;
          designSystem?: string;
          dashboard?: string;
          projectSkills?: string;
        }>();

        if (pmArg && !PACKAGE_MANAGERS.includes(pmArg as PackageManager)) {
          console.error(
            chalk.red(
              `\n\u2716 Package manager "${pmArg}" inválido. Usá: npm, pnpm o bun.\n`
            )
          );
          process.exit(1);
        }

        let designSystemFlag: string | undefined;
        if (designSystemArg !== undefined) {
          const normalized = designSystemArg.trim().toLowerCase();
          if (!DESIGN_SYSTEM_VALUES.includes(normalized as never)) {
            console.error(
              chalk.red(
                `\n\u2716 Sistema de diseño "${designSystemArg}" inválido. Usá: ${DESIGN_SYSTEM_VALUES.join(", ")}\n`
              )
            );
            process.exit(1);
          }
          designSystemFlag = normalized;
        }

        let designDashboardFlag: string | undefined;
        if (dashboardArg !== undefined) {
          const normalized = dashboardArg.trim().toLowerCase();
          if (!DASHBOARD_VALUES.includes(normalized as never)) {
            console.error(
              chalk.red(
                `\n\u2716 Dashboard "${dashboardArg}" inválido. Usá: ${DASHBOARD_VALUES.join(", ")}\n`
              )
            );
            process.exit(1);
          }
          designDashboardFlag = normalized;
        }

        let projectSkillTargetsFlag: readonly ProjectSkillTarget[] | undefined;
        if (projectSkillsArg !== undefined) {
          projectSkillTargetsFlag = parseProjectSkillsFlag(projectSkillsArg);
        }

        if (
          designDashboardFlag !== undefined &&
          designDashboardFlag !== "none" &&
          (designSystemFlag === undefined || designSystemFlag === "none")
        ) {
          const systems = getDesignSystemTemplates()
            .map((t) => t.folder.toLowerCase())
            .join(", ");
          console.error(
            chalk.red(
              `\n\u2716 Un dashboard de ejemplo necesita un sistema de diseño. Usá: --design-system <id> (${systems})\n`
            )
          );
          process.exit(1);
        }

        const rawArg = templateArg?.toLowerCase();
        let forcedScope: ProjectScope | undefined;
        let forcedTemplate: Template | undefined;
        let dashboardAppArg: string | undefined;
        let effectiveProjectName = projectNameArg;
        if (rawArg === "fullstack") {
          forcedScope = "fullstack";
        } else if (rawArg !== undefined) {
          forcedTemplate = findTemplate(rawArg);
          if (!forcedTemplate) {
            console.error(
              chalk.red(
                `\n\u2716 Template "${templateArg}" no encontrado.\n`
              )
            );
            console.log("Templates disponibles:");
            for (const [label, layer] of [
              ["Backend", "backend"],
              ["Frontend", "frontend"],
            ] as const) {
              console.log(chalk.bold(`${label}:`));
              getTemplatesByLayer(layer).forEach((t) =>
                console.log(`  - ${t.folder.toLowerCase()}`)
              );
            }
            process.exit(1);
            return;
          }
          forcedScope = forcedTemplate.layer;
        }
        const forcedAction: MenuAction | undefined =
          forcedScope !== undefined ? "project" : undefined;

        const appOption = appFlag?.trim();
        const isDashboardArg =
          forcedTemplate !== undefined && isDashboardTemplate(forcedTemplate);
        const dashboardNonInteractive = isDashboardArg && !hasInteractiveTTY();
        if (isDashboardArg) {
          const folderSlug = forcedTemplate!.folder.toLowerCase();
          const validApps = (forcedTemplate!.apps ?? [])
            .map((app) => app.slug)
            .join(", ");
          if (thirdArg !== undefined) {
            if (appOption !== undefined) {
              console.error(
                chalk.red(
                  `\n\u2716 Usá --app solo con dos argumentos posicionales: fwinit ${folderSlug} <nombre> --app <app>\n`
                )
              );
              process.exit(1);
            }
            dashboardAppArg = projectNameArg;
            effectiveProjectName = thirdArg;
          } else {
            dashboardAppArg = appOption;
            effectiveProjectName = projectNameArg;
          }

          if (dashboardAppArg !== undefined) {
            const found = findDashboardApp(forcedTemplate!, dashboardAppArg);
            if (!found) {
              console.error(
                chalk.red(
                  `\n\u2716 App "${dashboardAppArg}" inválida para ${folderSlug}. Apps válidas: ${validApps}\n`
                )
              );
              process.exit(1);
            }
            dashboardAppArg = found.slug;
          } else if (!hasInteractiveTTY()) {
            console.error(
              chalk.red(
                `\n\u2716 Falta la app para ${folderSlug}. Usá: fwinit ${folderSlug} <app> <nombre> o --app <app>. Apps válidas: ${validApps}\n`
              )
            );
            process.exit(1);
          }

          if (
            dashboardNonInteractive &&
            dashboardAppArg !== undefined &&
            effectiveProjectName === undefined
          ) {
            console.error(
              chalk.red(
                `\n\u2716 Falta el nombre del proyecto. Usá: fwinit ${folderSlug} <app> <nombre>\n`
              )
            );
            process.exit(1);
          }
        } else {
          if (thirdArg !== undefined) {
            console.error(
              chalk.red(
                `\n\u2716 Argumentos de más. Uso: fwinit <template> <nombre>\n`
              )
            );
            process.exit(1);
          }
          if (appOption !== undefined) {
            console.error(
              chalk.red(
                `\n\u2716 --app solo aplica a los templates de dashboard.\n`
              )
            );
            process.exit(1);
          }
        }

        const flagBackendTpl = backendTemplate
          ? findTemplate(backendTemplate)
          : undefined;
        const flagFrontendTpl = frontendTemplate
          ? findTemplate(frontendTemplate)
          : undefined;

        const cliFlags: FlowFlags = {
          pm: pmArg as PackageManager | undefined,
          projectSkillTargets: projectSkillTargetsFlag,
          git:
            dashboardNonInteractive && git === undefined ? false : git,
          layerLayout:
            !hasInteractiveTTY() && backend === undefined ? true : backend,
          backendTemplate,
          frontendTemplate,
          org: orgArg,
          designSystem:
            designSystemFlag ??
            (!hasInteractiveTTY() ? "none" : undefined),
          designDashboard:
            designDashboardFlag ??
            (!hasInteractiveTTY() ? "none" : undefined),
          app: dashboardAppArg,
        };

        const plannedSteps = (answers: FlowAnswers): FlowStepId[] =>
          planSteps({
            action: answers.action ?? forcedAction,
            scope: answers.scope ?? forcedScope,
            isFullStack: (answers.scope ?? forcedScope) === "fullstack",
            template: answers.template ?? forcedTemplate,
            projectName: answers.projectName ?? effectiveProjectName,
            projectSkills: answers.projectSkills,
            flags: {
              ...cliFlags,
              backendTemplate:
                cliFlags.backendTemplate ?? answers.backendTemplate?.name,
              frontendTemplate:
                cliFlags.frontendTemplate ?? answers.frontendTemplate?.name,
              designSystem:
                cliFlags.designSystem ?? answers.designSystem,
              designDashboard:
                cliFlags.designDashboard ?? answers.designDashboard,
              app: cliFlags.app ?? answers.dashboardApp,
            },
          });

        const selection = (answers: Readonly<FlowAnswers>): Creation => {
          const scope = answers.scope ?? forcedScope;
          const fullStack = scope === "fullstack";
          const template = fullStack
            ? undefined
            : answers.template ?? forcedTemplate;
          const backendTpl = fullStack
            ? answers.backendTemplate ?? flagBackendTpl
            : undefined;
          const frontendTpl = fullStack
            ? answers.frontendTemplate ?? flagFrontendTpl
            : undefined;

          if (fullStack && backendTemplate && !backendTpl) {
            throw new CliDisplayError(
              `\n\u2716 Backend "${backendTemplate}" no encontrado.\n`
            );
          }
          if (fullStack && frontendTemplate && !frontendTpl) {
            throw new CliDisplayError(
              `\n\u2716 Frontend "${frontendTemplate}" no encontrado.\n`
            );
          }
          if (fullStack && frontendTpl && isDashboardTemplate(frontendTpl)) {
            const frontends = getFullStackFrontendTemplates()
              .map((t) => `  - ${t.folder.toLowerCase()}`)
              .join("\n");
            throw new CliDisplayError(
              `\n\u2716 Frontend "${frontendTpl.folder.toLowerCase()}" no está disponible para fullstack.\nFrontends disponibles para fullstack:\n${frontends}`
            );
          }

          const runtimes = fullStack
            ? [backendTpl?.runtime, frontendTpl?.runtime]
            : [template?.runtime];

          let org: string | undefined;
          if (runtimes.includes("flutter")) {
            if (orgArg) {
              const check = checkOrg(orgArg);
              if (check !== true) {
                throw new CliDisplayError(`\n\u2716 ${check}\n`);
              }
              org = normalizeOrg(orgArg);
            } else {
              org = answers.org ?? FLUTTER_ORG_DEFAULT;
            }
          }

          const dashboard =
            !fullStack &&
            template !== undefined &&
            isDashboardTemplate(template);
          const designSystemChoice =
            answers.designSystem ?? cliFlags.designSystem;
          const designSystem =
            (fullStack || (scope === "frontend" && !dashboard)) &&
            designSystemChoice !== undefined &&
            designSystemChoice !== "none"
              ? designSystemChoice
              : undefined;
          const designDashboardChoice =
            answers.designDashboard ?? cliFlags.designDashboard;
          const designDashboard =
            designSystem !== undefined &&
            designDashboardChoice !== undefined &&
            designDashboardChoice !== "none"
              ? designDashboardChoice
              : undefined;
          const projectSkillTargets =
            projectSkillTargetsFlag ??
            (answers.projectSkills === false
              ? []
              : answers.projectSkillTargets ?? PROJECT_SKILL_TARGETS);

          return {
            fullStack,
            template,
            backendTpl,
            frontendTpl,
            dashboardApp: dashboard
              ? answers.dashboardApp ?? dashboardAppArg
              : undefined,
            designSystem,
            designDashboard,
            projectName: answers.projectName ?? effectiveProjectName ?? "",
            pm: answers.packageManager ?? (pmArg as PackageManager | undefined),
            org,
            useLayerLayout:
              fullStack || dashboard
                ? false
                : answers.layerLayout ?? backend ?? false,
            wantsGit: answers.git ?? cliFlags.git ?? true,
            projectSkillTargets,
          };
        };

        let activeChromeLines: string[] = [];
        const renderWithChrome = (body: readonly string[] = []): void => {
          const lines: string[] = [...headerLines];
          if (
            lines.length > 0 &&
            (activeChromeLines.length > 0 || body.length > 0)
          ) {
            lines.push("");
          }
          if (activeChromeLines.length > 0) lines.push(...activeChromeLines);
          if (body.length > 0) {
            if (lines.length > 0) lines.push("");
            lines.push(...body);
          }
          session.frame(
            fitFrameLines(lines, screen.size(), { reserveLastRow: true })
          );
        };

        const panelOptions = (): PanelPromptOptions => {
          if (!screen.fullscreenEnabled()) return { color: chalk.level > 0 };
          return {
            color: chalk.level > 0,
            renderFrame: (lines: readonly string[]) => renderWithChrome(lines),
            size: () => {
              const current = screen.size();
              const headerRows =
                headerLines.length > 0 ? headerLines.length + 1 : 0;
              const chromeRows =
                activeChromeLines.length > 0
                  ? activeChromeLines.length + 1
                  : 0;
              return {
                columns: current.columns,
                rows: Math.max(
                  1,
                  current.rows - headerRows - chromeRows - 1
                ),
              };
            },
          };
        };

        let creationCapture: FrameCapture | undefined;
        const ensureCreationCapture = (): FrameCapture => {
          if (creationCapture === undefined) {
            creationCapture = createFrameCapture({
              color: chalk.level > 0,
              onChange: (current) => renderWithChrome(current.lines()),
            });
          }
          return creationCapture;
        };
        const creationIO = (): ActivityIO => {
          if (screen.fullscreenEnabled() && session.active) {
            return createCapturedIO(ensureCreationCapture());
          }
          return createLinearIO();
        };

        let committed = false;
        let menuDefaultAction: MenuAction | undefined;
        const commit = async (
          answers: Readonly<FlowAnswers>
        ): Promise<void> => {
          if (committed) return;
          committed = true;
          await createFromSelection(selection(answers), creationIO());
        };

        const askStep = async (
          step: FlowStepId,
          previous: unknown,
          context: FlowStepContext
        ): Promise<StepResult<unknown>> => {
          const interactive = hasInteractiveTTY() && context.plan !== undefined;
          const chromeText = interactive
            ? renderFlowChrome({
                step,
                answers: context.answers,
                color: chalk.level > 0,
              })
            : "";
          const chrome = chromeText === "" ? undefined : chromeText;
          activeChromeLines =
            chrome === undefined ? [] : chrome.split("\n");
          const logChrome = (): void => {
            if (!interactive) return;
            console.log();
            console.log(chrome!);
            console.log();
          };
          if (
            step !== "summary" &&
            step !== "menu" &&
            !(PANEL_STEPS.has(step) && screen.fullscreenEnabled())
          ) {
            if (screen.fullscreenEnabled()) {
              renderWithChrome();
            } else {
              logChrome();
            }
          }
          switch (step) {
            case "menu": {
              const fullscreen = screen.fullscreenEnabled();
              return selectMenuAction({
                defaultValue:
                  (previous as MenuAction | undefined) ?? menuDefaultAction,
                canGoBack: context.canGoBack,
                color: chalk.level > 0,
                renderFrame: fullscreen
                  ? (lines: readonly string[]) => {
                      activeChromeLines = [];
                      renderWithChrome(lines);
                    }
                  : undefined,
                size: fullscreen
                  ? () => {
                      const current = screen.size();
                      const headerRows =
                        headerLines.length > 0
                          ? headerLines.length + 1
                          : 0;
                      return {
                        columns: current.columns,
                        rows: Math.max(1, current.rows - headerRows - 1),
                      };
                    }
                  : undefined,
              });
            }
            case "scope":
              return selectScope({
                defaultValue: previous as ProjectScope | undefined,
                canGoBack: context.canGoBack,
                ...panelOptions(),
              });
            case "backend-template":
              return selectTemplateFromLayer("backend", {
                defaultValue: previous as Template | undefined,
                canGoBack: context.canGoBack,
                ...panelOptions(),
              });
            case "frontend-template":
              return selectTemplateFromLayer("frontend", {
                defaultValue: previous as Template | undefined,
                canGoBack: context.canGoBack,
                ...panelOptions(),
              });
            case "design-system":
              return selectProjectDesignSystem({
                defaultValue:
                  typeof previous === "string" ? previous : undefined,
                canGoBack: context.canGoBack,
                repoRoot: localRepoRoot(),
                ...panelOptions(),
              });
            case "design-dashboard": {
              const designSystemChoice =
                context.answers.designSystem ??
                designSystemFlag ??
                cliFlags.designSystem;
              const designTemplate =
                designSystemChoice !== undefined
                  ? findTemplate(designSystemChoice)
                  : undefined;
              if (
                designTemplate === undefined ||
                !isDashboardTemplate(designTemplate)
              ) {
                throw new Error(
                  "No hay un sistema de diseño seleccionado para el dashboard de ejemplo"
                );
              }
              return selectDesignDashboard(designTemplate, {
                defaultValue:
                  typeof previous === "string" ? previous : undefined,
                canGoBack: context.canGoBack,
                ...panelOptions(),
              });
            }
            case "dashboard-app": {
              const dashboardTemplate =
                context.answers.template ?? forcedTemplate;
              if (dashboardTemplate === undefined) {
                throw new Error("No hay template de dashboard seleccionado");
              }
              return selectDashboardApp(dashboardTemplate, {
                defaultValue:
                  typeof previous === "string" ? previous : undefined,
                canGoBack: context.canGoBack,
                ...panelOptions(),
              });
            }
            case "project-name":
              return askProjectName({
                defaultValue:
                  typeof previous === "string" ? previous : undefined,
                canGoBack: context.canGoBack,
              });
            case "package-manager":
              return selectPackageManager({
                defaultValue: previous as PackageManager | undefined,
                canGoBack: context.canGoBack,
                ...panelOptions(),
              });
            case "layer-layout":
              return askLayerLayout(
                context.answers.template?.layer ??
                  (context.answers.scope === "frontend"
                    ? "frontend"
                    : "backend"),
                {
                  defaultValue: previous as boolean | undefined,
                  canGoBack: context.canGoBack,
                }
              );
            case "flutter-org":
              return askFlutterOrg({
                defaultValue:
                  typeof previous === "string" ? previous : undefined,
                canGoBack: context.canGoBack,
              });
            case "git":
              return askGitInit({
                defaultValue: previous as boolean | undefined,
                canGoBack: context.canGoBack,
              });
            case "project-skills":
              return askProjectSkills({
                defaultValue:
                  typeof previous === "boolean" ? previous : undefined,
                canGoBack: context.canGoBack,
              });
            case "project-skill-targets":
              return selectProjectSkillTargets({
                defaultValue: Array.isArray(previous)
                  ? (previous as ProjectSkillTarget[])
                  : undefined,
                canGoBack: context.canGoBack,
                ...panelOptions(),
              });
            case "summary": {
              const creation = selection(context.answers);
              const designTemplate =
                creation.designSystem !== undefined
                  ? findTemplate(creation.designSystem)
                  : undefined;
              const preview =
                designTemplate !== undefined &&
                isDashboardTemplate(designTemplate)
                  ? await readDesignPreview(localRepoRoot(), designTemplate)
                  : undefined;
              const treeSelection: ProjectTreeSelection = {
                projectName: creation.projectName,
                fullStack: creation.fullStack,
                template: creation.template,
                backendTpl: creation.backendTpl,
                frontendTpl: creation.frontendTpl,
                dashboardApp: creation.dashboardApp,
                designSystem: creation.designSystem,
                designDashboard: creation.designDashboard,
                useLayerLayout: creation.useLayerLayout,
                wantsGit: creation.wantsGit,
                projectSkillTargets: creation.projectSkillTargets,
              };
              const fullscreen = screen.fullscreenEnabled();
              const size = screen.size();
              const headerRows =
                headerLines.length > 0 ? headerLines.length + 1 : 0;
              const chromeRows =
                activeChromeLines.length > 0
                  ? activeChromeLines.length + 1
                  : 0;
              const summaryCard = renderProjectSummaryCard({
                selection: treeSelection,
                repoRoot: localRepoRoot(),
                preview,
                color: chalk.level > 0,
                columns: fullscreen
                  ? size.columns
                  : process.stdout.columns ?? 80,
                rows: fullscreen
                  ? Math.max(1, size.rows - headerRows - chromeRows - 1)
                  : undefined,
              });
              if (fullscreen) {
                renderWithChrome(summaryCard.split("\n"));
              } else {
                logChrome();
                console.log();
                console.log(summaryCard);
                console.log();
              }
              const result = await askSummaryConfirm({
                defaultValue:
                  typeof previous === "boolean" ? previous : true,
                canGoBack: context.canGoBack,
              });
              return result.kind === "value" && result.value === true
                ? { kind: "value", value: true }
                : { kind: "back" };
            }
            case "global-skills": {
              await commit(context.answers);
              const streamedCapture =
                screen.fullscreenEnabled() &&
                session.active &&
                creationCapture !== undefined
                  ? creationCapture
                  : undefined;
              if (streamedCapture !== undefined) {
                renderWithChrome(streamedCapture.lines());
              }
              const globalIO =
                streamedCapture !== undefined
                  ? createCapturedIO(streamedCapture)
                  : createLinearIO();
              const globalResult = await askGlobalSkillsToo({
                defaultValue: previous as boolean | undefined,
                canGoBack: context.canGoBack,
              });
              if (globalResult.kind === "value" && globalResult.value === true) {
                const globalPanel: PanelPromptOptions =
                  streamedCapture !== undefined
                    ? {
                        color: chalk.level > 0,
                        renderFrame: (lines: readonly string[]) =>
                          renderWithChrome([
                            ...streamedCapture.lines(),
                            "",
                            ...lines,
                          ]),
                        size: () => {
                          const current = screen.size();
                          const headerRows =
                            headerLines.length > 0
                              ? headerLines.length + 1
                              : 0;
                          const chromeRows =
                            activeChromeLines.length > 0
                              ? activeChromeLines.length + 1
                              : 0;
                          const captureRows =
                            streamedCapture.lines().length + 1;
                          return {
                            columns: current.columns,
                            rows: Math.max(
                              1,
                              current.rows -
                                headerRows -
                                chromeRows -
                                captureRows -
                                1
                            ),
                          };
                        },
                      }
                    : { color: chalk.level > 0 };
                await installGlobalSkillsInteractively(
                  globalIO,
                  streamedCapture !== undefined
                    ? () => renderWithChrome(streamedCapture.lines())
                    : undefined,
                  globalPanel
                );
              }
              return globalResult;
            }
          }
        };

        for (;;) {
          activeChromeLines = [];
          creationCapture = undefined;
          committed = false;
          const outcome = await runFlow({
            plan: plannedSteps,
            ask: askStep,
            answers: { action: forcedAction, scope: forcedScope },
          });

          if (outcome.kind === "cancelled") {
            session.end();
            console.log(chalk.dim("\n  Cancelado.\n"));
            process.exit(0);
            return;
          }

          const answers = outcome.answers;
          const action = answers.action ?? forcedAction ?? "project";
          menuDefaultAction = action;

          if (action === "skills") {
            const result = await runSkillsFlow(
              {},
              { session, headerLines, returnToMenu: true }
            );
            if (result === "back") continue;
            return;
          }
          if (action === "studio") {
            const result = await runStudioFromMenu({ session, headerLines });
            if (result === "back") continue;
            return;
          }
          if (action === "design") {
            const result = await runDesignFlow(
              {},
              { session, headerLines, returnToMenu: true }
            );
            if (result === "back") continue;
            return;
          }

          await commit(answers);
          session.end();
          if (creationCapture !== undefined) {
            printCaptured(creationCapture);
          }
          return;
        }
      } catch (error) {
        sessionRef?.end();
        screenRef?.leave();
        if (isExitPromptError(error)) {
          process.exit(130);
        }
        if (error instanceof CliDisplayError) {
          console.error(chalk.red(error.message));
          process.exit(1);
        }
        console.error(
          chalk.red(
            `\n\u2716 Error: ${(error as Error).message}`
          )
        );
        process.exit(1);
      }
    }
  );

program.parse();
