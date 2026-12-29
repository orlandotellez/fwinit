/**
 * Project scaffolding for the CLI and the studio API: template copy and
 * substitution, design-system galleries, agent skills, root files, git init,
 * legacy template creation and creation from serialized flow answers.
 */
import { existsSync, statSync } from "node:fs";
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import { planAgentBundle, type BundlePlan } from "../agent-bundle.js";
import { cleanup, copyTemplate, downloadAndExtractRepo, substituteTemplate } from "../downloader.js";
import {
  FLUTTER_ORG_DEFAULT,
  checkOrg,
  normalizeOrg,
} from "../flutter-naming.js";
import {
  PROJECT_SKILL_TARGETS,
  PROJECT_SKILL_TARGET_DIRS,
  type FlowAnswers,
  type ProjectSkillTarget,
} from "../flow.js";
import {
  findDashboardApp,
  findTemplate,
  isDashboardTemplate,
  type Template,
} from "../templates.js";
import {
  adaptToNodeRuntime,
  gitInit,
  resolveCommand,
  writeRootGitignore,
  type PackageManager,
  type RootProjectInfo,
} from "../utils.js";
import { PROJECT_DESIGN_SYSTEM_ROOT } from "./design.js";
import { FlowAnswersError, parseFlowAnswers } from "./flow-questions.js";
import { registerProject, type ProjectRecord } from "./projects.js";
import { resolveResourcesRoot } from "./resources.js";

export interface CreateProjectOptions {
  template: string;
  name: string;
  parentDir: string;
  resourcesRoot?: string;
  configPath?: string;
}

export interface ScaffoldProjectOptions {
  template: string;
  name: string;
  parentDir: string;
  resourcesRoot?: string;
}

export interface ScaffoldedProject {
  path: string;
  template: Template;
}

export interface CreateProjectAnswersOptions {
  parentDir: string;
  answers: unknown;
  resourcesRoot?: string;
  configPath?: string;
}

export interface ProjectCreationSelection {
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

export interface ScaffoldedLayer {
  label: string;
  postInit?: { install?: string; dev?: string };
}

export interface ScaffoldedSelection {
  postInit?: { install?: string; dev?: string };
  layers?: ScaffoldedLayer[];
}

export interface ScaffoldSelectionOptions {
  projectPath: string;
  selection: ProjectCreationSelection;
  resourcesRoot?: string;
}

function validateName(input: string): string {
  if (typeof input !== "string") {
    throw new Error("El nombre del proyecto es obligatorio.");
  }
  const name = input.trim();
  if (name === "" || name === "." || name === ".." || /[\\/\u0000]/.test(name)) {
    throw new Error("El nombre del proyecto es inválido.");
  }
  return name;
}

function resolveTemplate(input: string): Template {
  if (typeof input !== "string" || input.trim() === "") {
    throw new Error("El template es obligatorio.");
  }
  const template = findTemplate(input);
  if (template === undefined) {
    throw new Error(`Template inválido: ${input}`);
  }
  return template;
}

async function resolveParentDir(parentDirInput: string): Promise<string> {
  if (typeof parentDirInput !== "string" || parentDirInput.trim() === "") {
    throw new Error("La carpeta destino es obligatoria.");
  }
  if (!isAbsolute(parentDirInput.trim())) {
    throw new Error("La carpeta destino debe ser una ruta absoluta.");
  }
  const parentDir = resolve(parentDirInput.trim());
  const parentInfo = await stat(parentDir).catch(() => null);
  if (parentInfo === null || !parentInfo.isDirectory()) {
    throw new Error(`La carpeta destino no existe: ${parentDir}`);
  }
  return parentDir;
}

export async function readTemplatePostInit(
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

export async function copyDesignSystemDashboard(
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
  const targetParent = resolve(
    projectPath,
    PROJECT_DESIGN_SYSTEM_ROOT,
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

export async function copyDesignSystemGallery(
  repoRoot: string,
  systemId: string,
  projectPath: string
): Promise<void> {
  const resourcesRoot = resolveResourcesRoot(repoRoot) ?? repoRoot;
  const candidateDirs = [join(resourcesRoot, "galleries", `${systemId}-gallery`)];
  const targetDir = resolve(projectPath, PROJECT_DESIGN_SYSTEM_ROOT, systemId);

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
    resourcesRoot,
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

export async function installProjectSkills(
  sourceRoot: string,
  projectPath: string,
  targets: readonly ProjectSkillTarget[] = PROJECT_SKILL_TARGETS
): Promise<BundlePlan> {
  const plan = await planAgentBundle(sourceRoot);
  for (const target of targets) {
    const root = join(projectPath, PROJECT_SKILL_TARGET_DIRS[target]);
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
  return plan;
}

export async function writeRootProjectFiles(
  projectPath: string,
  info: RootProjectInfo
): Promise<void> {
  await writeRootGitignore(projectPath);

  const installB = info.backend.postInit?.install
    ? resolveCommand(info.backend.postInit.install, info.pm)
    : `${info.pm} install`;
  const devB = info.backend.postInit?.dev
    ? resolveCommand(info.backend.postInit.dev, info.pm)
    : `${info.pm} run dev`;
  const installF = info.frontend.postInit?.install
    ? resolveCommand(info.frontend.postInit.install, info.pm)
    : `${info.pm} install`;
  const devF = info.frontend.postInit?.dev
    ? resolveCommand(info.frontend.postInit.dev, info.pm)
    : `${info.pm} run dev`;

  const readme = [
    `# ${info.projectName}`,
    "",
    "Proyecto full stack generado con [fwinit](https://github.com/orlandotellez/fwinit).",
    "",
    "## Estructura",
    "",
    `- \`backend/\` — ${info.backend.description}`,
    `- \`frontend/\` — ${info.frontend.description}`,
    "- `.opencode/`, `.pi/` y `.agents/` — skills de agentes: `/create-prompt` para detallar tu idea, `/create-specs` para generar las specs, `/create-specs-from-code` para documentar un proyecto que ya existe. Mismo bundle en las 3 ubicaciones: OpenCode lee `.opencode/`; Pi y Gentle Shell leen `.pi/` (skills + prompt templates); los agentes Agent Skills leen `.agents/`",
    "- `specs/` — especificaciones del proyecto",
    "",
    "## Backend",
    "",
    "```bash",
    "cd backend",
    installB,
    devB,
    "```",
    "",
    "## Frontend",
    "",
    "```bash",
    "cd frontend",
    installF,
    devF,
    "```",
    "",
  ].join("\n");

  await writeFile(join(projectPath, "README.md"), readme);
}

async function loadSourceRepo(
  resourcesRoot?: string
): Promise<{ repoRoot: string; tempDir: string | null }> {
  const resolved = resolveResourcesRoot(resourcesRoot);
  if (resolved !== null) return { repoRoot: resolved, tempDir: null };
  const downloaded = await downloadAndExtractRepo();
  return { repoRoot: downloaded.repoRoot, tempDir: downloaded.tempDir };
}

export async function scaffoldSelection(
  options: ScaffoldSelectionOptions
): Promise<ScaffoldedSelection> {
  const { selection, projectPath } = options;
  const loaded = await loadSourceRepo(options.resourcesRoot);
  const repoRoot = loaded.repoRoot;
  try {
    if (selection.fullStack) {
      const backendTpl = selection.backendTpl;
      const frontendTpl = selection.frontendTpl;
      if (backendTpl === undefined || frontendTpl === undefined) {
        throw new FlowAnswersError(
          "Faltan los templates de backend y frontend del proyecto full stack."
        );
      }
      const projectName = selection.projectName;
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
        org: selection.org,
      });
      await substituteTemplate(frontendPath, projectName, frontendTpl.folder, {
        org: selection.org,
      });
      await installProjectSkills(
        repoRoot,
        projectPath,
        selection.projectSkillTargets
      );
      if (selection.designSystem !== undefined) {
        await copyDesignSystemGallery(
          repoRoot,
          selection.designSystem,
          projectPath
        );
        if (selection.designDashboard !== undefined) {
          await copyDesignSystemDashboard(
            repoRoot,
            selection.designSystem,
            selection.designDashboard,
            projectPath
          );
        }
      }
      const pm = selection.pm ?? "npm";
      if (backendTpl.runtime === "bun" && pm !== "bun") {
        await adaptToNodeRuntime(backendPath);
      }
      const backendPost = await readTemplatePostInit(backendPath);
      const frontendPost = await readTemplatePostInit(frontendPath);
      await writeRootProjectFiles(projectPath, {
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
      return {
        layers: [
          { label: "backend", postInit: backendPost },
          { label: "frontend", postInit: frontendPost },
        ],
      };
    }

    const template = selection.template;
    if (template === undefined) {
      throw new FlowAnswersError("Falta el template del proyecto.");
    }
    const projectName = selection.projectName;
    const templatePath = join(repoRoot, "templates", template.folder);
    await readdir(templatePath);
    const isDashboard = isDashboardTemplate(template);
    const codePath = selection.useLayerLayout
      ? join(projectPath, template.layer)
      : projectPath;
    const sourcePath =
      isDashboard && selection.dashboardApp
        ? join(templatePath, selection.dashboardApp)
        : templatePath;
    await copyTemplate(sourcePath, codePath);
    await substituteTemplate(codePath, projectName, template.folder, {
      org: selection.org,
    });
    const postInit = isDashboard
      ? await readTemplatePostInit(templatePath)
      : await readTemplatePostInit(codePath);
    await installProjectSkills(
      repoRoot,
      projectPath,
      selection.projectSkillTargets
    );
    if (selection.designSystem !== undefined) {
      await copyDesignSystemGallery(
        repoRoot,
        selection.designSystem,
        projectPath
      );
      if (selection.designDashboard !== undefined) {
        await copyDesignSystemDashboard(
          repoRoot,
          selection.designSystem,
          selection.designDashboard,
          projectPath
        );
      }
    }
    if (selection.useLayerLayout) {
      await writeRootGitignore(projectPath);
    }
    if (template.runtime === "bun" && selection.pm && selection.pm !== "bun") {
      await adaptToNodeRuntime(codePath);
    }
    return { postInit };
  } finally {
    if (loaded.tempDir !== null) {
      await cleanup(loaded.tempDir).catch(() => undefined);
    }
  }
}

export function selectionFromAnswers(
  answers: Readonly<FlowAnswers>
): ProjectCreationSelection {
  const scope = answers.scope;
  if (scope === undefined) {
    throw new FlowAnswersError("Falta el alcance del proyecto (scope).");
  }
  const fullStack = scope === "fullstack";
  let template: Template | undefined;
  let backendTpl: Template | undefined;
  let frontendTpl: Template | undefined;
  if (fullStack) {
    backendTpl = answers.backendTemplate;
    frontendTpl = answers.frontendTemplate;
    if (backendTpl === undefined) {
      throw new FlowAnswersError(
        "Falta el template de backend (backendTemplate)."
      );
    }
    if (frontendTpl === undefined) {
      throw new FlowAnswersError(
        "Falta el template de frontend (frontendTemplate)."
      );
    }
    if (isDashboardTemplate(frontendTpl)) {
      throw new FlowAnswersError(
        `Frontend "${frontendTpl.folder.toLowerCase()}" no está disponible para fullstack.`
      );
    }
  } else {
    template = answers.template;
    if (template === undefined) {
      throw new FlowAnswersError("Falta el template del proyecto (template).");
    }
    if (template.layer !== scope) {
      throw new FlowAnswersError(
        `El template "${template.folder.toLowerCase()}" no corresponde al alcance "${scope}".`
      );
    }
  }
  if (answers.projectName === undefined) {
    throw new FlowAnswersError("Falta el nombre del proyecto (projectName).");
  }

  const runtimes = fullStack
    ? [backendTpl?.runtime, frontendTpl?.runtime]
    : [template?.runtime];
  let org: string | undefined;
  if (runtimes.includes("flutter")) {
    if (answers.org !== undefined) {
      const check = checkOrg(answers.org);
      if (check !== true) throw new FlowAnswersError(check);
      org = normalizeOrg(answers.org);
    } else {
      org = FLUTTER_ORG_DEFAULT;
    }
  }

  const dashboard =
    !fullStack && template !== undefined && isDashboardTemplate(template);
  const designSystemChoice = answers.designSystem;
  const designSystem =
    (fullStack || (scope === "frontend" && !dashboard)) &&
    designSystemChoice !== undefined &&
    designSystemChoice !== "none"
      ? designSystemChoice
      : undefined;
  const designDashboardChoice = answers.designDashboard;
  const designDashboard =
    designSystem !== undefined &&
    designDashboardChoice !== undefined &&
    designDashboardChoice !== "none"
      ? designDashboardChoice
      : undefined;
  const projectSkillTargets =
    answers.projectSkills === false
      ? []
      : answers.projectSkillTargets ?? PROJECT_SKILL_TARGETS;

  return {
    fullStack,
    template: fullStack ? undefined : template,
    backendTpl: fullStack ? backendTpl : undefined,
    frontendTpl: fullStack ? frontendTpl : undefined,
    dashboardApp: dashboard ? answers.dashboardApp : undefined,
    designSystem,
    designDashboard,
    projectName: answers.projectName,
    pm: answers.packageManager,
    org,
    useLayerLayout:
      fullStack || dashboard ? false : answers.layerLayout ?? false,
    wantsGit: answers.git ?? true,
    projectSkillTargets,
  };
}

export async function scaffoldProject(
  options: ScaffoldProjectOptions
): Promise<ScaffoldedProject> {
  const template = resolveTemplate(options.template);
  const name = validateName(options.name);
  const parentDir = await resolveParentDir(options.parentDir);
  const projectPath = join(parentDir, name);
  if (existsSync(projectPath)) {
    throw new Error(`El directorio "${name}" ya existe en ${parentDir}.`);
  }

  let tempDir: string | null = null;
  let sourceRoot = resolveResourcesRoot(options.resourcesRoot);
  if (sourceRoot === null) {
    const downloaded = await downloadAndExtractRepo();
    sourceRoot = downloaded.repoRoot;
    tempDir = downloaded.tempDir;
  }
  try {
    const templatePath = join(sourceRoot, "templates", template.folder);
    await readdir(templatePath);
    await copyTemplate(templatePath, projectPath);
    await substituteTemplate(projectPath, name, template.folder);
    await installProjectSkills(sourceRoot, projectPath);
  } catch (error) {
    await rm(projectPath, { recursive: true, force: true }).catch(() => undefined);
    throw error;
  } finally {
    if (tempDir !== null) await cleanup(tempDir).catch(() => undefined);
  }
  return { path: projectPath, template };
}

export async function createProject(options: CreateProjectOptions): Promise<ProjectRecord> {
  const scaffolded = await scaffoldProject(options);
  return registerProject(scaffolded.path, options.configPath);
}

export async function createProjectFromAnswers(
  options: CreateProjectAnswersOptions
): Promise<ProjectRecord> {
  const answers = parseFlowAnswers(options.answers, options.resourcesRoot);
  const selection = selectionFromAnswers(answers);
  const parentDir = await resolveParentDir(options.parentDir);
  const projectPath = join(parentDir, selection.projectName);
  if (existsSync(projectPath)) {
    throw new Error(
      `El directorio "${selection.projectName}" ya existe en ${parentDir}.`
    );
  }
  try {
    await scaffoldSelection({
      projectPath,
      selection,
      resourcesRoot: options.resourcesRoot,
    });
    if (selection.wantsGit) {
      await gitInit(projectPath);
    }
  } catch (error) {
    await rm(projectPath, { recursive: true, force: true }).catch(() => undefined);
    throw error;
  }
  return registerProject(projectPath, options.configPath);
}
