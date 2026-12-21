#!/usr/bin/env node

import { Command } from "commander";
import ora from "ora";
import chalk from "chalk";
import { readFileSync } from "node:fs";
import { mkdir, cp, readFile, readdir } from "fs/promises";
import { join, basename } from "path";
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
import { printStudioSummary } from "./studio/summary.js";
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
  type FlowAnswers,
  type FlowFlags,
  type FlowStepContext,
  type FlowStepId,
  type MenuAction,
  type StepResult,
} from "./flow.js";
import {
  resolveGlobalTargets,
  installGlobalSkills,
  uninstallGlobalSkills,
  filterBundleByNames,
  ensureGlobalOpencodeConfig,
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
import { renderFlowChrome } from "./chrome.js";
import { createScreen, type ScreenController } from "./screen.js";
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

// --no-color tiene que ganarle a la detección automática de chalk antes de que
// se imprima cualquier cosa: el nivel 0 apaga también los prompts y los
// spinners. Se aplica en el hook (cubre subcomandos y el comando raíz) y de
// nuevo al entrar a la acción, así el orden no depende del hook.
//
// chalk 5 no mira NO_COLOR por su cuenta (a diferencia de chalk 4), así que la
// convención se respeta acá: NO_COLOR no vacío equivale a --no-color.
function applyColorFlag(): void {
  const noColorEnv = process.env.NO_COLOR !== undefined && process.env.NO_COLOR !== "";
  if (program.opts().color === false || noColorEnv) {
    chalk.level = 0;
  }
}

function hasInteractiveTTY(): boolean {
  return process.stdin.isTTY === true && process.stdout.isTTY === true;
}

function startSpinner(text: string): {
  text: string;
  succeed: (message?: string) => void;
  fail: (message?: string) => void;
  stop: () => void;
} {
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

// Conteo de skills globales para la línea de contexto. Es cortesía: si el
// home no se deja leer, la línea simplemente omite ese fragmento.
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

// El hook corre antes de cualquier acción (comando raíz o subcomando), así
// `fwinit --no-color <cmd>` también sale sin escapes.
program.hook("preAction", () => {
  applyColorFlag();
});

// Lee la versión real del package.json adjunto al binario (dist/ y
// package.json viven juntos tanto en dev como en la instalación global).
// Evita desincronizar la version de npm con la que reporta --version.
function getCliVersion(): string {
  try {
    const pkgUrl = new URL("../package.json", import.meta.url);
    const pkg = JSON.parse(readFileSync(pkgUrl, "utf-8"));
    return typeof pkg.version === "string" ? pkg.version : "0.0.0";
  } catch {
    return "0.0.0";
  }
}

// Directorio raíz por agente donde vive el bundle de skills. Las
// convenciones de cada agente son compatibles: skills en <root>/skills/<name>/
// con SKILL.md (descubrimiento recursivo) y commands en <root>/commands/
// <name>.md → /<name>. En Pi los commands son prompt templates y también
// existe /skill:<name> como alternativa. .agents/ es la ubicación estándar
// de Agent Skills: la lee Freebuff y cualquier agente compatible.
const AGENT_DIRS = [".opencode", ".pi", ".agents"] as const;

// Instala el bundle de skills del repo (skills/) en cada agente soportado
// (.opencode/, .pi/ y .agents/), con el mismo layout en todos: skills/<name>/ con
// SKILL.md + extras, commands/<name>.md con el comando slash, y las
// bibliotecas de skills con sus commands.
//
// El bundle viene del repo remoto, así que puede no coincidir con lo que el
// CLI instalado espera (version skew). Cuando eso pasa se instala todo lo que
// haya y se avisa: silenciosamente no instalar nada dejaba al usuario sin
// /create-specs y sin /design, que es peor que un bundle parcial.
async function installAgentSkills(
  repoRoot: string,
  projectPath: string
): Promise<void> {
  const plan = await planAgentBundle(repoRoot);

  for (const agentDir of AGENT_DIRS) {
    const root = join(projectPath, agentDir);
    for (const dir of plan.skillDirs) {
      await mkdir(join(root, dir), { recursive: true });
    }
    for (const dir of plan.commandDirs) {
      await mkdir(join(root, dir), { recursive: true });
    }
    for (const item of plan.installs) {
      // `recursive: undefined` hace explotaar fs.cp (ERR_INVALID_ARG_TYPE):
      // la opción solo se pasa cuando la copia es de un directorio.
      await cp(item.from, join(root, item.to), {
        recursive: item.recursive === true,
      });
    }
  }

  // Aviso explícito: mejor saber que falta una skill que creer que el bundle
  // se instaló completo. Casi siempre es que el CLI local va más adelante que
  // el repo remoto (o al revés) y hay que pushear o actualizar.
  if (plan.missingRequired.length > 0) {
    console.log(
      chalk.yellow(
        `  Skills: el bundle remoto no trae ${plan.missingRequired.join(", ")} — omitido\n`
      )
    );
  }
}

// Descarga el bundle del repo e instala las skills en los destinos globales
// elegidos. Compartido por `fwinit skills` y la pregunta post-creación.
// `bundle` permite instalar un subconjunto (--only).
async function installGlobalSkillsWithSpinner(
  targets: GlobalTargetSpec[],
  bundle?: Parameters<typeof installGlobalSkills>[2]
): Promise<void> {
  const spinner = ora("Descargando bundle de skills...").start();
  const { tempDir, repoRoot } = await downloadAndExtractRepo();
  try {
    spinner.text = "Instalando skills...";
    const results = await installGlobalSkills(repoRoot, targets, bundle);
    spinner.succeed("Skills globales instaladas");
    for (const r of results) {
      if (r.error) {
        console.log(chalk.red(`  ✖ ${r.target.label}: ${r.error}`));
      } else {
        console.log(chalk.dim(`  ✔ ${r.target.label} — ${r.copied} archivos`));
      }
    }
    // Asegura que la config global de opencode tenga parallel_tool_calls habilitado
    await ensureGlobalOpencodeConfig();
    console.log();
  } finally {
    await cleanup(tempDir);
  }
}

async function installGlobalSkillsInteractively(): Promise<void> {
  const all = resolveGlobalTargets();
  if (all.length === 0) {
    console.log(
      chalk.yellow(
        "  \u26a0 No se pudo resolver el HOME — skills globales omitidas\n"
      )
    );
    return;
  }
  const selected = await selectGlobalTargets(
    all.map((t) => ({ name: t.label, value: t.id }))
  );
  if (selected.length > 0) {
    await installGlobalSkillsWithSpinner(
      all.filter((t) => selected.includes(t.id))
    );
  }
}

async function createDesignProject(
  projectName: string,
  template: Template,
  wantsGit: boolean
): Promise<void> {
  if (projectExists(projectName)) {
    console.error(
      chalk.red(`\n\u2716 El directorio "${projectName}" ya existe.`)
    );
    process.exit(1);
  }

  const projectPath = getProjectPath(projectName);
  const spinner = startSpinner(
    `Descargando sistema de diseño ${template.name}...`
  );
  const { tempDir, templatePath, repoRoot } = await downloadAndExtract(
    template.folder
  );

  spinner.text = "Creando proyecto...";
  await copyTemplate(templatePath, projectPath);
  const postInit = await readTemplatePostInit(projectPath);
  await installAgentSkills(repoRoot, projectPath);
  await cleanup(tempDir);

  spinner.succeed("Sistema de diseño descargado");
  console.log(
    renderSuccessCard({
      selection: {
        projectName,
        mode: "design",
        template,
        wantsGit,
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
      console.log(chalk.dim("  Git: repositorio inicializado\n"));
    } else {
      console.log(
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
}

interface DesignFlowUi {
  screen: ScreenController;
  headerLines: readonly string[];
}

async function runDesignFlow(
  initial: DesignFlowInput = {},
  ui?: DesignFlowUi
): Promise<void> {
  const steps: Array<"system" | "name" | "git"> = [];
  if (initial.system === undefined) steps.push("system");
  if (initial.name === undefined) steps.push("name");
  if (initial.git === undefined) steps.push("git");

  const frameScreen =
    ui !== undefined && ui.screen.fullscreenEnabled() ? ui.screen : undefined;
  if (frameScreen !== undefined && !frameScreen.active) frameScreen.enter();
  const headerLines = ui?.headerLines ?? [];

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
      const labels = steps.map((entry) =>
        entry === "system" ? "Sistema" : entry === "name" ? "Nombre" : "Git"
      );
      const dots = labels
        .map((_, position) =>
          position <= index ? "●" : "○"
        )
        .join(" ─ ");
      const trail = labels
        .slice(0, index + 1)
        .concat()
        .join(" › ");
      chromeLines = [`  ${dots}  (${index + 1}/${steps.length}) · ${trail}`];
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
    let previewLines: string[] | undefined;
    if (step === "name" && system !== undefined && previewShownFor !== system.folder) {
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
      const lines: string[] = [...headerLines];
      if (headerLines.length > 0) lines.push("");
      lines.push(...chromeLines);
      if (previewLines !== undefined) {
        if (chromeLines.length > 0) lines.push("");
        lines.push(...previewLines);
      }
      const rows = frameScreen.size().rows;
      const capped = lines.slice(0, Math.max(0, rows - 1));
      capped.push("");
      frameScreen.render(capped);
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
        frameScreen?.leave();
        console.log(chalk.dim("\n  Cancelado.\n"));
        process.exit(0);
      }
      index -= 1;
      continue;
    }

    if (step === "system") system = result.value as Template;
    else if (step === "name") name = result.value as string;
    else wantsGit = result.value as boolean;
    index += 1;
  }

  if (system === undefined || name === undefined) {
    frameScreen?.leave();
    return;
  }
  frameScreen?.leave();
  await createDesignProject(name, system, wantsGit === true);

  const globalAnswer = await askGlobalSkillsToo({ canGoBack: false });
  if (globalAnswer.kind === "value" && globalAnswer.value === true) {
    await installGlobalSkillsInteractively();
  }
}

// Lee postInit de template.json copiado al proyecto (si existe)
async function readTemplatePostInit(
  dir: string
): Promise<{ install?: string; dev?: string } | undefined> {
  try {
    const tj = JSON.parse(
      await readFile(join(dir, "template.json"), "utf-8")
    );
    return tj.postInit;
  } catch {
    // template.json no encontrado o inválido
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

async function copyDesignSystemGallery(
  repoRoot: string,
  systemId: string,
  projectPath: string
): Promise<void> {
  const candidateDirs = [
    join(repoRoot, "material-web", "design", `${systemId}-gallery`),
    join(repoRoot, `${systemId}-gallery`),
  ];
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
      `No se encontró la galería del sistema de diseño "${systemId}" en material-web/design/${systemId}-gallery, en ${systemId}-gallery ni en landing-page/public/sistemas/${systemId}`
    );
  }
  await mkdir(targetDir, { recursive: true });
  await cp(publicGallery, join(targetDir, "index.html"));
}

// Modo fullstack: un solo fetch del repo, dos templates copiados como
// backend/ y frontend/, y archivos raíz (.gitignore + README). La DB
// viene incluida en el template backend (Prisma o EF).
async function createFullStackProject(
  projectPath: string,
  backendTpl: Template,
  frontendTpl: Template,
  pm: PackageManager,
  org: string | undefined,
  designSystem: string | undefined,
  designDashboard: string | undefined,
  wantsGit: boolean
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
  await installAgentSkills(repoRoot, projectPath);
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

  // Template nativo de bun + npm/pnpm → portar a runtime node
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

  console.log(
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

/**
 * Selección final del flujo interactivo: lo que ya traían los flags/argumentos
 * más lo que preguntó el runner. Es el único lugar donde se mezclan las dos
 * fuentes, así el camino con flags y el interactivo terminan en el mismo objeto.
 */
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
}

// Crea el proyecto con la selección ya resuelta. Vive fuera de la acción porque
// el flujo la invoca desde el paso de skills globales: la creación es el punto
// de no retorno y tiene que pasar antes de esa pregunta (y de su "volver", que
// ya no puede deshacerla).
async function createFromSelection(sel: Creation): Promise<void> {
  const projectName = sel.projectName;
  const layer = sel.template?.layer;

  // Verificar si el directorio ya existe
  if (projectExists(projectName)) {
    console.error(
      chalk.red(`\n\u2716 El directorio "${projectName}" ya existe.`)
    );
    process.exit(1);
  }

  const projectPath = getProjectPath(projectName);
  const template = sel.template;
  const isDashboard =
    template !== undefined && isDashboardTemplate(template);

  const spinner = startSpinner(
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
      sel.wantsGit
    );
    spinner.succeed("Template descargado");
  } else {
    const { tempDir, templatePath, repoRoot } = await downloadAndExtract(
      template!.folder
    );

    // Con layout de capa, el código del template vive en backend/
    // (o frontend/) y .opencode/ + specs/ quedan en la raíz.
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
    await installAgentSkills(repoRoot, projectPath);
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

    // Con layout de capa, .opencode/, .pi/, .agents/ y specs/ viven fuera de
    // la carpeta del template → .gitignore raíz que solo ignora el estado
    // local de AI (.atl/, odd). Los bundles de skills se versionan con el
    // proyecto.
    if (sel.useLayerLayout) {
      await writeRootGitignore(projectPath);
    }

    // Template nativo de bun + npm/pnpm → portar a runtime node
    // (scripts con tsx, tests con vitest, sin bun-types)
    if (template!.runtime === "bun" && sel.pm && sel.pm !== "bun") {
      await adaptToNodeRuntime(codePath);
    }

    await cleanup(tempDir);

    spinner.succeed("Template descargado");

    console.log(
      renderSuccessCard({
        selection: {
          projectName,
          template,
          dashboardApp: sel.dashboardApp,
          designSystem: sel.designSystem,
          designDashboard: sel.designDashboard,
          useLayerLayout: sel.useLayerLayout,
          wantsGit: sel.wantsGit,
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
    console.log(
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
      console.log(
        chalk.dim(
          `  Dashboard de ejemplo: ${appLabel} → design-system/${sel.designSystem}/dashboard/${sel.designDashboard}/`
        )
      );
    }
  }

  // Inicializar el repositorio git en la raíz del proyecto
  // (cubre backend/ + .opencode/ + specs/ según el layout)
  if (sel.wantsGit) {
    const ok = await gitInit(projectPath);
    if (ok) {
      console.log(chalk.dim("  Git: repositorio inicializado\n"));
    } else {
      console.log(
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

// Flujo completo de skills globales, con o sin flags. Usado por el comando
// `fwinit skills` y por la opción "Skills globales" del menú principal.
// Devuelve true si ejecutó una acción; false si el usuario canceló.
async function runSkillsFlow(
  opts: { global?: string; only?: string; remove?: boolean } = {}
): Promise<boolean> {
  const all = resolveGlobalTargets();
  if (all.length === 0) {
    console.error(chalk.red("\n✖ No se pudo resolver el HOME del usuario\n"));
    process.exit(1);
  }

  console.log(chalk.bold("\nSkills disponibles:\n"));
  console.log(chalk.dim("  create-specs — specs para proyecto nuevo (/create-specs)"));
  console.log(chalk.dim("  create-specs-from-code — specs desde código existente (/create-specs-from-code)"));
  console.log(chalk.dim("  create-prompt — detalla una idea en specs/prompt.md (/create-prompt)"));
  console.log(chalk.dim("  create-design-system — galería del sistema de diseño real (/create-design-system)"));
  console.log(chalk.dim("  design/ — dark-luxury, glassmorphism, minimal-dashboard, minimal-light, neo-brutalist, docs-starship + catálogo ui-ux-pro-max (/design-<estilo>; el catálogo requiere Python 3)\n"));

  // --only: subconjunto del bundle. Nombres desconocidos se avisan y
  // se ignoran (no abortan): el resto viaja igual.
  let bundle: Parameters<typeof installGlobalSkills>[2] | undefined;
  if (opts.only) {
    const names = opts.only.split(",").map((s) => s.trim()).filter(Boolean);
    const { bundle: filtered, unknown } = filterBundleByNames(names);
    if (unknown.length > 0) {
      console.log(chalk.yellow(`  ⚠ Skills desconocidas (ignoradas): ${unknown.join(", ")}\n`));
    }
    if (filtered.length === 0) {
      console.log(chalk.dim("\n  Ninguna skill válida en --only — no se hizo nada.\n"));
      return false;
    }
    bundle = filtered;
  }

  const remove = opts.remove === true;
  const interactive = !opts.global;

  // Interactivo: preguntar instalar/eliminar (salvo que --remove lo diga).
  let action: "install" | "remove" = remove ? "remove" : "install";
  if (interactive && !remove) {
    action = await selectSkillsAction();
  }

  // Elegir destinos: por flag, o checkboxes según la acción.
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
          console.error(
            chalk.red(`\n✖ Destino "${id}" inválido. Usá: ${all.map((x) => x.id).join(", ")} o all\n`)
          );
          process.exit(1);
        }
        targets.push(t);
      }
    }
  } else {
    const pick = action === "remove" ? selectGlobalTargetsToRemove : selectGlobalTargets;
    const selected = await pick(all.map((t) => ({ name: t.label, value: t.id })));
    if (selected.length === 0) {
      console.log(
        chalk.dim(`\n  Nada seleccionado — no se ${action === "remove" ? "eliminó" : "instaló"} nada.\n`)
      );
      return false;
    }
    targets = all.filter((t) => selected.includes(t.id));
  }

  if (action === "remove") {
    const results = await uninstallGlobalSkills(targets, bundle);
    for (const r of results) {
      console.log(chalk.dim(`  ✔ ${r.target.label} — ${r.removed.length} eliminados`));
    }
    console.log();
    return true;
  }

  await installGlobalSkillsWithSpinner(targets, bundle);
  return true;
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
      console.error(chalk.red(`\n✖ Error: ${(error as Error).message}\n`));
      process.exit(1);
    }
  });

// `fwinit studio` abre una vista local de solo lectura en el navegador: las
// skills que ya están instaladas para cada agente y las specs/ del proyecto
// actual. Escucha en 127.0.0.1 y no escribe nada.
program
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
    // `--port=""` no es "puerto aleatorio": es un valor ilegible y se rechaza.
    const rawPort = opts.port?.trim();
    const port = rawPort === undefined ? 0 : rawPort === "" ? NaN : Number(rawPort);
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
      console.error(chalk.red(`\n✖ Error: puerto inválido: ${opts.port}\n`));
      process.exit(1);
      return;
    }

    const projectRoot = process.cwd();
    const home = process.env.HOME;

    // Los números del resumen son cortesía: si el disco no se deja leer, el
    // studio igual arranca y la UI muestra el error que corresponda.
    let skillsLine = "no disponible";
    let specsLine = "no disponible";
    try {
      const report = await discoverSkills({ projectRoot, home });
      skillsLine = `${report.totals.global + report.totals.project} (${report.totals.global} globales · ${report.totals.project} del proyecto)`;
    } catch {
      // se mantiene el valor por defecto
    }
    try {
      const specs = await buildSpecsTree(projectRoot);
      specsLine = specs.found
        ? `${specs.totals.files} archivos en specs/`
        : "sin carpeta specs/ (creala con la skill create-specs)";
    } catch {
      // se mantiene el valor por defecto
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

// Ctrl+C dentro de un prompt no llega como SIGINT al proceso: el readline de
// inquirer lo intercepta y rechaza la promesa con un ExitPromptError, que sin
// manejar imprime un stack trace. Se detecta por nombre en vez de importar
// @inquirer/core, un transitivo que ninguna dependencia declarada garantiza.
function isExitPromptError(error: unknown): boolean {
  return error instanceof Error && error.name === "ExitPromptError";
}

// "Abrir studio" del menú principal: el mismo servidor que `fwinit studio`
// (mismo resumen y misma UI), en un puerto libre, con un prompt para volver a
// abrir el navegador o cerrarlo. El puerto nunca queda tomado: cerrar desde el
// menú, Ctrl+C en el prompt y SIGINT/SIGTERM pasan todos por studio.close().
async function runStudioFromMenu(): Promise<void> {
  const projectRoot = process.cwd();
  const home = process.env.HOME;

  let studio: StudioServer;
  try {
    studio = await startStudio({
      port: 0,
      projectRoot,
      version: getCliVersion(),
      open: true,
    });
  } catch (error) {
    console.error(
      chalk.red(
        `\n\u2716 Error: no se pudo abrir el studio: ${(error as Error).message}\n`
      )
    );
    process.exit(1);
    return;
  }

  // Una sola salida: la señal y el cierre del prompt no pueden correr dos
  // veces ni dejar el puerto colgado.
  let closing = false;
  const shutdown = (code: number): void => {
    if (closing) return;
    closing = true;
    void studio.close().finally(() => process.exit(code));
  };
  process.once("SIGINT", () => shutdown(0));
  process.once("SIGTERM", () => shutdown(0));

  // Los números del resumen son cortesía: si el disco no se deja leer, el
  // studio igual arranca y la UI muestra el error que corresponda.
  let skillsLine = "no disponible";
  let specsLine = "no disponible";
  try {
    const report = await discoverSkills({ projectRoot, home });
    skillsLine = `${report.totals.global + report.totals.project} (${report.totals.global} globales · ${report.totals.project} del proyecto)`;
  } catch {
    // se mantiene el valor por defecto
  }
  try {
    const specs = await buildSpecsTree(projectRoot);
    specsLine = specs.found
      ? `${specs.totals.files} archivos en specs/`
      : "sin carpeta specs/ (creala con la skill create-specs)";
  } catch {
    // se mantiene el valor por defecto
  }

  const url = studio.address.url;
  printStudioSummary({
    version: getCliVersion(),
    projectRoot,
    skillsLine,
    specsLine,
    url,
  });
  // El resumen ya avisa que Ctrl+C cierra: no repetir el mismo aviso acá.

  let action: StudioMenuAction = "close";
  for (;;) {
    try {
      action = await selectStudioAction(url);
    } catch (error) {
      if (!isExitPromptError(error)) throw error;
      // Ctrl+C en el prompt: inquirer ya soltó el readline, así que se apaga
      // el studio y se sale en 0 en vez de mostrar un stack trace.
      action = "close";
    }
    if (action !== "reopen") break;
    openBrowser(url);
  }

  if (!closing) {
    closing = true;
    await studio.close();
    console.log(chalk.green("  \u2714 Studio cerrado."));
  }
  process.exit(0);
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
  .action(
    async (
      systemArg: string | undefined,
      nameArg: string | undefined,
      options: { git?: boolean }
    ) => {
      try {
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
          await createDesignProject(nameArg, system, options.git === true);
          return;
        }

        await runDesignFlow({
          system,
          name: nameArg,
          git: options.git,
        });
      } catch (error) {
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
  .action(
    async (
      templateArg?: string,
      projectNameArg?: string,
      thirdArg?: string
    ) => {
      let screenRef: ScreenController | undefined;
      try {
        applyColorFlag();
        const screen = createScreen(process.stdout, {
          fullscreen: program.opts<{ fullscreen?: boolean }>().fullscreen !== false,
        });
        screenRef = screen;
        let fullscreenForFlow = screen.fullscreenEnabled();
        const headerLines: string[] = [];

        // Sin TTY y sin argumentos no hay menú que se pueda responder:
        // imprimir la ayuda y salir en vez de esperar para siempre una tecla
        // que nunca va a llegar. Un TTY conserva el flujo interactivo.
        if (templateArg === undefined && process.stdout.isTTY !== true) {
          program.outputHelp();
          process.exit(0);
        }

        // Banner sólo en el camino interactivo (sin template/fullstack) y en
        // un TTY: los runs scripteados no ensucian stdout.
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
        }>();

        // Validar el flag --pm si se proporcionó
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

        // ---- Flujo interactivo (S9) ----
        // El alcance y los templates que ya vinieron por argumento no se
        // preguntan: el plan de pasos solo lista lo que falta. Los flags -b/-f
        // del modo fullstack se validan al resolver la selección, con el mismo
        // mensaje y la misma salida que antes.
        const rawArg = templateArg?.toLowerCase();
        let forcedScope: ProjectScope | undefined;
        let forcedTemplate: Template | undefined;
        let dashboardAppArg: string | undefined;
        let effectiveProjectName = projectNameArg;
        if (rawArg === "fullstack") {
          forcedScope = "fullstack";
        } else if (rawArg !== undefined) {
          forcedTemplate = findTemplate(rawArg);
          // El argumento del template no se encontró: error directo
          // (no caer en el modo interactivo)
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

        // Flags que ya respondieron un paso: su pregunta no se hace.
        const cliFlags: FlowFlags = {
          pm: pmArg as PackageManager | undefined,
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
            flags: {
              ...cliFlags,
              // El template ya respondido entra al plan: los pasos que dependen
              // de él (flutter-org, package-manager) no se deciden antes.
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

        // Mezcla de flags + respuestas del flujo: lo que crea el proyecto es
        // siempre esto, venga de un flag o de un prompt.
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
            console.error(
              chalk.red(
                `\n\u2716 Backend "${backendTemplate}" no encontrado.\n`
              )
            );
            process.exit(1);
          }
          if (fullStack && frontendTemplate && !frontendTpl) {
            console.error(
              chalk.red(
                `\n\u2716 Frontend "${frontendTemplate}" no encontrado.\n`
              )
            );
            process.exit(1);
          }
          if (fullStack && frontendTpl && isDashboardTemplate(frontendTpl)) {
            console.error(
              chalk.red(
                `\n\u2716 Frontend "${frontendTpl.folder.toLowerCase()}" no está disponible para fullstack.\n`
              )
            );
            console.error("Frontends disponibles para fullstack:");
            for (const t of getFullStackFrontendTemplates()) {
              console.error(`  - ${t.folder.toLowerCase()}`);
            }
            process.exit(1);
          }

          // Runtimes seleccionados: definen si aparece Flutter (y su org) y si
          // hace falta pedir un package manager (ASP.NET usa dotnet y Flutter
          // usa Dart: ninguno aplica).
          const runtimes = fullStack
            ? [backendTpl?.runtime, frontendTpl?.runtime]
            : [template?.runtime];

          // Organización reverse-domain del bundle id: solo aplica cuando la
          // selección incluye Flutter. El flag manda; en modo scripting/CI el
          // fallback es com.example porque no se puede promptear.
          let org: string | undefined;
          if (runtimes.includes("flutter")) {
            if (orgArg) {
              const check = checkOrg(orgArg);
              if (check !== true) {
                console.error(chalk.red(`\n\u2716 ${check}\n`));
                process.exit(1);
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
            // El paso del nombre garantiza un valor (o vino como argumento).
            projectName: answers.projectName ?? effectiveProjectName ?? "",
            pm: answers.packageManager ?? (pmArg as PackageManager | undefined),
            org,
            // En fullstack el layout es fijo: backend/ + frontend/.
            useLayerLayout:
              fullStack || dashboard
                ? false
                : answers.layerLayout ?? backend ?? false,
            wantsGit: answers.git ?? cliFlags.git ?? true,
          };
        };

        // La creación corre una sola vez: puede dispararse desde el paso de
        // skills globales (que va después del resumen de creación) y vuelve a
        // pedirse al terminar el flujo.
        let committed = false;
        const commit = async (
          answers: Readonly<FlowAnswers>
        ): Promise<void> => {
          if (committed) return;
          committed = true;
          await createFromSelection(selection(answers));
        };

        // Cada paso del plan es un prompt; el índice y el "volver con Esc" los
        // maneja el runner.
        const askStep = async (
          step: FlowStepId,
          previous: unknown,
          context: FlowStepContext
        ): Promise<StepResult<unknown>> => {
          if (step === "global-skills" && screen.active) {
            screen.leave();
            fullscreenForFlow = false;
          }
          const interactive = hasInteractiveTTY() && context.plan !== undefined;
          const chrome = interactive
            ? renderFlowChrome({
                step,
                plan: context.plan!,
                answers: context.answers,
                color: chalk.level > 0,
              })
            : undefined;
          const renderFrameFor = (extraLines: readonly string[] = []): void => {
            if (!screen.active) return;
            const lines: string[] = [...headerLines];
            if (headerLines.length > 0) lines.push("");
            if (chrome !== undefined) lines.push(...chrome.split("\n"));
            if (extraLines.length > 0) {
              if (chrome !== undefined) lines.push("");
              lines.push(...extraLines);
            }
            const rows = screen.size().rows;
            const capped = lines.slice(0, Math.max(0, rows - 1));
            capped.push("");
            screen.render(capped);
          };
          const logChrome = (): void => {
            if (!interactive) return;
            console.log();
            console.log(chrome!);
            console.log();
          };
          if (step !== "summary") {
            if (fullscreenForFlow && screen.fullscreenEnabled()) {
              if (!screen.active) screen.enter();
              renderFrameFor();
            } else {
              logChrome();
            }
          }
          switch (step) {
            case "menu":
              return selectMenuAction({
                defaultValue: previous as MenuAction | undefined,
                canGoBack: context.canGoBack,
              });
            case "scope":
              return selectScope({
                defaultValue: previous as ProjectScope | undefined,
                canGoBack: context.canGoBack,
              });
            case "backend-template":
              return selectTemplateFromLayer("backend", {
                defaultValue: previous as Template | undefined,
                canGoBack: context.canGoBack,
              });
            case "frontend-template":
              return selectTemplateFromLayer("frontend", {
                defaultValue: previous as Template | undefined,
                canGoBack: context.canGoBack,
              });
            case "design-system":
              return selectProjectDesignSystem({
                defaultValue:
                  typeof previous === "string" ? previous : undefined,
                canGoBack: context.canGoBack,
                repoRoot: localRepoRoot(),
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
              };
              const summaryCard = renderProjectSummaryCard({
                selection: treeSelection,
                repoRoot: localRepoRoot(),
                preview,
                color: chalk.level > 0,
                columns:
                  fullscreenForFlow && screen.fullscreenEnabled()
                    ? screen.size().columns
                    : process.stdout.columns ?? 80,
              });
              if (fullscreenForFlow && screen.fullscreenEnabled()) {
                if (!screen.active) screen.enter();
                renderFrameFor(summaryCard.split("\n"));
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
            case "global-skills":
              // La creación es el punto de no retorno: se hace acá para que la
              // pregunta post-creación siga saliendo después del resumen.
              await commit(context.answers);
              return askGlobalSkillsToo({
                defaultValue: previous as boolean | undefined,
                canGoBack: context.canGoBack,
              });
          }
        };

        const outcome = await runFlow({
          plan: plannedSteps,
          ask: askStep,
          answers: { action: forcedAction, scope: forcedScope },
        });

        // Volver en el primer paso no tiene nada que deshacer: se sale en 0.
        if (outcome.kind === "cancelled") {
          screen.leave();
          fullscreenForFlow = false;
          console.log(chalk.dim("\n  Cancelado.\n"));
          process.exit(0);
          return;
        }

        const answers = outcome.answers;
        const action = answers.action ?? forcedAction ?? "project";

        if (action === "skills") {
          screen.leave();
          fullscreenForFlow = false;
          await runSkillsFlow();
          return;
        }
        if (action === "studio") {
          screen.leave();
          fullscreenForFlow = false;
          await runStudioFromMenu();
          return;
        }
        if (action === "design") {
          await runDesignFlow({}, { screen, headerLines });
          return;
        }

        screen.leave();
        fullscreenForFlow = false;
        await commit(answers);

        // Skills globales (solo modo interactivo): después de crear el
        // proyecto, ofrecer instalar el bundle también en los destinos
        // globales. Con flags (--git/--no-git) el paso ni siquiera existe.
        if (answers.globalSkills === true) {
          await installGlobalSkillsInteractively();
        }
      } catch (error) {
        screenRef?.leave();
        if (isExitPromptError(error)) {
          process.exit(130);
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
