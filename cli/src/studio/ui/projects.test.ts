/** Contract of the studio multi-project UI: routes, project query propagation, registry view, create wizard and persistence. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderStudioHtml } from "./document.js";
import { CLIENT_JS } from "./client.js";
import { STUDIO_CSS } from "./styles.js";

function sourceOf(name: string): string {
  const start = CLIENT_JS.indexOf(`function ${name}(`);
  if (start === -1) throw new Error(`client is missing ${name}`);
  const end = CLIENT_JS.indexOf("\n  function ", start + 1);
  return CLIENT_JS.slice(start, end === -1 ? undefined : end);
}

function cssBlock(selector: string): string {
  const marker = `\n${selector} {\n`;
  const start = STUDIO_CSS.indexOf(marker);
  if (start === -1) throw new Error(`CSS is missing the rule ${selector}`);
  const end = STUDIO_CSS.indexOf("\n}\n", start);
  return STUDIO_CSS.slice(start, end === -1 ? undefined : end);
}

const html = renderStudioHtml({ version: "1.2.3", projectRoot: "/tmp/demo" });

describe("projects route and chrome (S3/S4)", () => {
  test("keeps the Proyectos route and brand shortcut without a Proyectos tab in the view nav", () => {
    expect(html).not.toContain('data-view="projects"');
    expect(html).not.toContain('<option value="projects">');
    expect(html).not.toContain(">Proyectos</button>");
    expect(html).toContain('<a class="brand" href="#/projects" aria-label="Ir a proyectos">');
    expect(html).toContain('data-view-panel="projects"');
    expect(html).toContain("data-projects-host");
    expect(html).not.toContain("data-project-chip");
    expect(html).not.toContain("project-chip");
    expect(CLIENT_JS).not.toContain("data-project-chip");
    expect(CLIENT_JS).not.toContain("syncProjectChip");
    expect(CLIENT_JS).toContain("first === 'projects'");
    expect(CLIENT_JS).toContain("state.view = 'projects'");
    expect(CLIENT_JS).toContain("'#/projects'");
    expect(cssBlock(".brand")).toContain("cursor: pointer");
    expect(cssBlock(".brand:hover")).toContain("background:");
    expect(cssBlock(".brand:focus-visible")).toContain("outline");
  });

  test("hides the statusbar and view navigation on the projects route and restores them elsewhere", () => {
    expect(sourceOf("syncShell")).toContain("document.body.dataset.view = state.view");
    expect(html).toContain('<footer class="statusbar">');
    expect(html).toContain('<nav class="tabs"');
    expect(cssBlock("body[data-view='projects'] .statusbar")).toContain("display: none");
    expect(cssBlock("body[data-view='projects'] .shell")).toContain("padding-bottom: 0");
    const nav = cssBlock("body[data-view='projects'] .tabs,\nbody[data-view='projects'] .view-select-wrap,\nbody[data-view='projects'] .nav-toggle");
    expect(nav).toContain("display: none");
    expect(STUDIO_CSS).not.toContain("body[data-view='specs'] .statusbar");
  });

  test("the client script still parses cleanly", () => {
    expect(() => new Function(CLIENT_JS)).not.toThrow();
  });

  test("Tauri capability allows the sidecar remote origin with a path and main window", () => {
    const root = join(import.meta.dir, "../../../..");
    const capability = JSON.parse(readFileSync(join(root, "studio/src-tauri/capabilities/default.json"), "utf8"));
    const config = JSON.parse(readFileSync(join(root, "studio/src-tauri/tauri.conf.json"), "utf8"));
    expect(capability.windows).toEqual(["main"]);
    expect(capability.remote.urls).toContain("http://127.0.0.1:*/*");
    expect(capability.permissions).toContain("dialog:allow-open");
    expect(config.app.withGlobalTauri).toBe(true);
    expect(config.app.windows[0].label).toBe("main");
  });
});

describe("project query parameter plumbing (S1/S4)", () => {
  test("withProjectParam appends project and skips registry endpoints", () => {
    const param = sourceOf("withProjectParam");
    expect(param).toContain("state.projectId");
    expect(param).toContain("'project='");
    expect(param).toContain("encodeURIComponent(state.projectId)");
    expect(param).toContain("'/api/projects'");
    expect(param).toContain("'/api/health'");
    expect(param).toContain("'/api/templates'");
    expect(param).toContain("project=");
  });

  test("fetchJson and requestJson route every API URL through withProjectParam", () => {
    expect(sourceOf("fetchJson")).toContain("withProjectParam(url)");
    expect(sourceOf("requestJson")).toContain("withProjectParam(url)");
  });

  test("preview, gallery, project-design and asset builders apply the project parameter", () => {
    expect(sourceOf("designPreviewUrl")).toContain("withProjectParam('/design-preview/'");
    expect(sourceOf("designGalleryUrl")).toContain("withProjectParam('/api/design/gallery?system='");
    expect(sourceOf("designProjectUrl")).toContain("withProjectParam('/design-project/'");
    expect(sourceOf("designAssetUrl")).toContain("withProjectParam('/api/designs/asset?");
    expect(CLIENT_JS).toContain("withProjectParam('/api/specs/asset?path='");
  });
});

describe("project registry view and flows (S3/S4)", () => {
  test("reads the registry and stores the selection in localStorage", () => {
    expect(CLIENT_JS).toContain("fwinit:studio:project");
    expect(sourceOf("readProjectId")).toContain("localStorage.getItem(PROJECT_KEY)");
    expect(sourceOf("rememberProjectId")).toContain("localStorage.setItem(PROJECT_KEY");
    expect(sourceOf("rememberProjectId")).toContain("localStorage.removeItem(PROJECT_KEY)");
    expect(CLIENT_JS).toContain("projectId: null");
    expect(CLIENT_JS).toContain("state.projectId = readProjectId()");
    expect(sourceOf("loadProjects")).toContain("fetchJson('/api/projects')");
  });

  test("renders projects with name, path, fwinit badge, last open date and Quitar", () => {
    const view = sourceOf("renderProjectsView");
    expect(view).toContain("'Proyectos'");
    expect(view).toContain("'Agregar proyecto'");
    expect(view).toContain("'Crear proyecto'");
    expect(view).toContain("'Todavía no hay proyectos registrados'");
    expect(sourceOf("renderProjectCard")).toContain("project.fwinit");
    expect(sourceOf("renderProjectCard")).toContain("'fwinit'");
    expect(sourceOf("renderProjectCard")).toContain("project.path");
    expect(sourceOf("projectDateLabel")).toContain("'Última apertura");
    expect(sourceOf("renderProjectCard")).toContain("'Quitar'");
    expect(sourceOf("renderProjectCard")).toContain("removeProject(project)");
    expect(sourceOf("renderProjectCard")).toContain("selectProject(project)");
  });

  test("selecting a project persists it and opens Specs, and unprefixed API URLs reload data", () => {
    const select = sourceOf("selectProject");
    expect(select).toContain("state.projectId = project.id");
    expect(select).toContain("rememberProjectId(project.id)");
    expect(select).toContain("resetProjectData()");
    expect(select).toContain("navigate('#/specs')");
  });

  test("add, remove and create hit the right endpoints and refresh the registry", () => {
    const add = sourceOf("submitProjectAdd");
    expect(add).toContain("requestJson('/api/projects'");
    expect(add).toContain("method: 'POST'");
    expect(add).toContain("path: trimmed");
    expect(add).toContain("loadProjects(true)");

    const remove = sourceOf("removeProject");
    expect(remove).toContain("window.confirm");
    expect(remove).toContain("requestJson('/api/projects/' + encodeURIComponent(project.id)");
    expect(remove).toContain("method: 'DELETE'");
    expect(remove).toContain("loadProjects(true)");

    const create = sourceOf("submitProjectCreate");
    expect(create).toContain("requestJson('/api/projects/create'");
    expect(create).toContain("method: 'POST'");
    expect(create).toContain("template: template");
    expect(create).toContain("name: trimmedName");
    expect(create).toContain("parentDir: trimmedDir");
    expect(create).toContain("loadProjects(true)");
    expect(create).toContain("selectProject(created)");

    const templates = sourceOf("loadTemplates");
    expect(templates).toContain("fetchJson('/api/templates')");

    const createForm = sourceOf("renderProjectCreateForm");
    expect(createForm).toContain("'Nombre'");
    expect(createForm).toContain("'Plantilla'");
    expect(createForm).toContain("'Carpeta destino'");
    expect(createForm).toContain("submitProjectCreate(");
  });

  test("folder picking uses Tauri, falls back to pick_folder and announces failures", () => {
    expect(CLIENT_JS).toContain("window.__TAURI__");
    expect(CLIENT_JS).toContain("window.__TAURI__.core");
    expect(CLIENT_JS).toContain("typeof window.__TAURI__.core.invoke === 'function'");
    expect(CLIENT_JS).toContain("invoke('pick_folder')");
    expect(CLIENT_JS).toContain("Elegir carpeta…");
    expect(CLIENT_JS).toContain("Escribí la ruta a mano");
    expect(sourceOf("isTauri")).toContain("typeof window.__TAURI__.core.invoke === 'function'");
    const pick = sourceOf("pickFolder");
    expect(pick).toContain("window.__TAURI__.dialog");
    expect(pick).toContain("dialog.open({ directory: true, multiple: false })");
    expect(pick).toContain("window.__TAURI__.core.invoke('pick_folder')");
    expect(pick).toContain("typeof value === 'string'");
    expect(pick).toContain("PICK_FOLDER_ERROR");
    const button = sourceOf("pickFolderButton");
    expect(button).toContain("Elegir carpeta…");
    expect(button).toContain("onPickError");
    expect(button).not.toContain("if (!isTauri()) return null");
    expect(sourceOf("renderProjectAddForm")).toContain("pickFolderButton(");
    expect(sourceOf("renderProjectAddForm")).toContain("state.projectPickError");
    expect(sourceOf("renderProjectCreateForm")).toContain("pickFolderButton(");
    expect(sourceOf("renderProjectCreateForm")).toContain("state.projectPickError");
  });

  test("initial view prefers Proyectos only when supported and nothing persisted, keeping plain fallback", () => {
    const initial = sourceOf("bootInitialRoute");
    expect(initial).toContain("state.projectId");
    expect(initial).toContain("fetch('/api/projects'");
    expect(initial).toContain("isTauri()");
    expect(initial).toContain("'#/projects'");
    expect(initial).toContain("state.projectsSupported = false");
    expect(sourceOf("boot")).toContain("bootInitialRoute(");
  });

  test("boot adopts the studio current project and skips the projects home when scoped", () => {
    const initial = sourceOf("bootInitialRoute");
    expect(initial).toContain("state.currentProject");
    expect(initial).toContain("rememberProjectId(current.id)");
    expect(initial).toContain("meta.projectScoped");
    const scopedHtml = renderStudioHtml({ version: "1.2.3", projectRoot: "/tmp/demo", projectScoped: true });
    expect(scopedHtml).toContain('"projectScoped":true');
  });

  test("errors are announced with role alert and drawers reuse the design drawer pattern", () => {
    expect(sourceOf("renderProjectsView")).toContain("role: 'alert'");
    expect(sourceOf("renderProjectAddForm")).toContain("role: 'alert'");
    expect(sourceOf("renderProjectCreateForm")).toContain("role: 'alert'");
    expect(sourceOf("renderProjectAddForm")).toContain("state.projectPickError");
    expect(sourceOf("renderProjectCreateForm")).toContain("state.projectPickError");
    expect(sourceOf("renderProjectAddDrawer")).toContain("design-drawer-wrap");
    expect(sourceOf("renderProjectAddDrawer")).toContain("role: 'dialog'");
    expect(sourceOf("renderProjectCreateDrawer")).toContain("design-drawer-wrap");
  });
});

describe("projects styles (S3/S4)", () => {
  test("projects view, grid, form and empty state use tokens and stay constrained", () => {
    expect(cssBlock(".view--projects")).toContain("grid-template-columns: minmax(0, 1fr)");
    expect(cssBlock(".projects-pane")).toContain("overflow-y: auto");
    expect(cssBlock(".projects-grid")).toContain("minmax(min(100%, 300px), 1fr)");
    expect(cssBlock(".projects-card")).toContain("var(--surface-container-low)");
    expect(cssBlock(".projects-card")).toContain("padding: var(--space-md)");
    expect(cssBlock(".projects-card:hover,\n.projects-card:focus-within")).toContain("var(--elev-3)");
    expect(cssBlock(".projects-card__open")).toContain("cursor: pointer");
    expect(cssBlock(".projects-card__head")).toContain("justify-content: space-between");
    expect(cssBlock(".projects-card__path")).toContain("text-overflow: ellipsis");
    expect(cssBlock(".projects-card__path")).toContain("white-space: nowrap");
    expect(cssBlock(".projects-card__path")).toContain("font-family: var(--font-mono)");
    expect(cssBlock(".projects-card__actions")).toContain("border-top: var(--hairline)");
    expect(cssBlock(".projects-card__remove:hover")).toContain("var(--error)");
    expect(sourceOf("renderProjectCard")).toContain("title: project.path");
    expect(cssBlock(".projects-empty")).toContain("border: 1px dashed var(--outline-variant)");
    expect(cssBlock(".projects-empty")).toContain("max-width: 560px");
    expect(cssBlock(".projects-empty")).toContain("margin-inline: auto");
    expect(cssBlock(".projects-empty")).toContain("width: 100%");
    expect(sourceOf("renderProjectsView")).toContain("projects-empty");
    expect(cssBlock(".projects-form")).toContain("grid-template-columns: minmax(0, 1fr)");
    expect(cssBlock(".projects-field-row")).toContain("min-width: 0");
  });

  test("the template select is styled like the dark drawer inputs with a custom chevron", () => {
    expect(sourceOf("renderProjectCreateForm")).toContain('class: \'design-input projects-select\'');
    const select = cssBlock(".projects-select");
    expect(select).toContain("appearance: none");
    expect(select).toContain("background-color: var(--surface-container-high)");
    expect(select).toContain("background-image:");
    expect(select).toContain("border: 1px solid var(--outline-variant)");
    expect(select).toContain("color: var(--on-surface)");
    expect(cssBlock(".projects-select:focus-visible")).toContain("outline");
  });
});


describe("create project wizard (S5)", () => {
  test("opens with the step API and sends the accumulated normalized answers after each answer", () => {
    const requestStep = sourceOf("requestCreateStep");
    expect(requestStep).toContain("requestJson('/api/projects/create/step'");
    expect(requestStep).toContain("method: 'POST'");
    expect(requestStep).toContain("answers: copyAnswers(answers)");

    const open = sourceOf("openProjectCreate");
    expect(open).toContain("state.projectWizard = wizard");
    expect(open).toContain("requestCreateStep({})");
    expect(open).toContain("applyCreateStep(wizard, data, {})");
    expect(open).toContain("renderProjectsView()");

    const apply = sourceOf("applyCreateStep");
    expect(apply).toContain("wizard.answers =");
    expect(apply).toContain("data.answers");
    expect(apply).toContain("wizard.step =");
    expect(apply).toContain("wizard.ready =");
    expect(apply).toContain("wizard.plan =");
    expect(apply).toContain("initWizardDraft(wizard)");

    const submit = sourceOf("submitProjectWizardAnswer");
    expect(submit).toContain("copyAnswers(wizard.answers)");
    expect(submit).toContain("merged[step.id] = value");
    expect(submit).toContain("wizard.history.push(base)");
    expect(submit).toContain("requestCreateStep(merged)");
    expect(submit).toContain("applyCreateStep(wizard, data, merged)");
  });

  test("renders list, confirm, input and checkbox steps with defaults and hints", () => {
    const body = sourceOf("renderWizardStepBody");
    expect(body).toContain("'confirm'");
    expect(body).toContain("'input'");
    expect(body).toContain("'checkbox'");
    expect(body).toContain("'list'");

    const list = sourceOf("renderWizardListStep");
    expect(list).toContain("type: 'radio'");
    expect(list).toContain("choice.label");
    expect(list).toContain("choice.hint");
    expect(list).toContain("Por defecto");
    expect(list).toContain("step.default !== undefined");

    const confirm = sourceOf("renderWizardConfirmStep");
    expect(confirm).toContain("'Sí'");
    expect(confirm).toContain("'No'");
    expect(confirm).toContain("aria-pressed");
    expect(confirm).toContain("wizard.draft === true");

    const input = sourceOf("renderWizardInputStep");
    expect(input).toContain("placeholder: step.placeholder");
    expect(input).toContain("wizard.draft");
    expect(input).toContain("name: 'wizardInput'");

    const checkbox = sourceOf("renderWizardCheckboxStep");
    expect(checkbox).toContain("type: 'checkbox'");
    expect(checkbox).toContain("indexOf(choice.value)");
    expect(checkbox).toContain("current.push(choice.value)");
    expect(checkbox).toContain("current.splice(index, 1)");
    expect(checkbox).toContain("Array.isArray(wizard.draft)");

    const form = sourceOf("renderProjectWizardForm");
    expect(form).toContain("wizardCounterText(wizard)");
    expect(form).toContain("step.message");
    expect(form).toContain("step.help");
    expect(form).toContain("'Siguiente'");
    expect(form).toContain("role: 'alert'");
    expect(form).toContain("disabled: wizard.busy ? 'disabled' : null");

    const counter = sourceOf("wizardCounterText");
    expect(counter).toContain("'Paso '");
    expect(counter).toContain("' de '");
    expect(counter).toContain("wizard.plan");
  });

  test("Atrás resubmits the previous answers snapshot when canGoBack is true", () => {
    const back = sourceOf("goBackProjectWizard");
    expect(back).toContain("wizard.history.pop()");
    expect(back).toContain("requestCreateStep(previous)");
    expect(back).toContain("applyCreateStep(wizard, data, previous)");
    expect(back).toContain("wizard.history.push(previous)");
    const form = sourceOf("renderProjectWizardForm");
    expect(form).toContain("step.canGoBack");
    expect(form).toContain("'Atrás'");
    expect(form).toContain("goBackProjectWizard");
  });

  test("summary translates choices, shows parentDir with pick folder and creates with answers", () => {
    const rows = sourceOf("projectWizardSummaryRows");
    expect(sourceOf("wizardScopeLabel")).toContain("'Full stack'");
    expect(sourceOf("wizardTemplateLabel")).toContain("state.templates");
    expect(rows).toContain("'Sistema de diseño'");
    expect(rows).toContain("'Package manager'");
    expect(rows).toContain("'Git'");
    expect(rows).toContain("'project-skill-targets'");
    expect(rows).toContain("'Destinos de skills'");
    expect(sourceOf("wizardTargetsLabel")).toContain("'OpenCode'");
    expect(sourceOf("wizardTargetsLabel")).toContain("'Pi'");
    expect(sourceOf("wizardTargetsLabel")).toContain("'Gentle Shell'");
    expect(sourceOf("wizardBoolLabel")).toContain("'Sí'");
    expect(sourceOf("wizardBoolLabel")).toContain("'No'");

    const summary = sourceOf("renderWizardSummary");
    expect(summary).toContain("el('dl'");
    expect(summary).toContain("'wizard-summary'");
    expect(summary).toContain("'Carpeta destino'");
    expect(summary).toContain("pickFolderButton(parentInput");
    expect(sourceOf("renderProjectWizardForm")).toContain("'Crear proyecto'");
    expect(sourceOf("isProjectWizardSummary")).toContain("wizard.ready");
    expect(sourceOf("isProjectWizardSummary")).toContain("'summary'");

    const create = sourceOf("submitProjectWizardCreate");
    expect(create).toContain("requestJson('/api/projects/create'");
    expect(create).toContain("method: 'POST'");
    expect(create).toContain("body: { parentDir: trimmedDir, answers: answers }");
    expect(create).toContain("loadProjects(true)");
    expect(create).toContain("selectProject(created)");
    expect(create).toContain("state.projectWizard = null");
    expect(create).toContain("state.projectCreateOpen = false");
  });

  test("falls back to the legacy single-shot form when the step API returns 404", () => {
    const fail = sourceOf("failCreateStep");
    expect(fail).toContain("error.status === 404");
    expect(fail).toContain("wizard.legacy = true");
    expect(fail).toContain("loadTemplates()");
    const drawer = sourceOf("renderProjectCreateDrawer");
    expect(drawer).toContain("wizard.legacy");
    expect(drawer).toContain("renderProjectCreateForm()");
    expect(sourceOf("renderProjectCreateForm")).toContain("'Plantilla'");
    expect(sourceOf("renderProjectCreateForm")).toContain("submitProjectCreate(");
  });

  test("resets the wizard on close, scrim and Esc and announces pick and step errors", () => {
    expect(sourceOf("closeProjectDrawers")).toContain("state.projectWizard = null");
    expect(sourceOf("openProjectAdd")).toContain("state.projectWizard = null");
    expect(sourceOf("renderProjectCreateDrawer")).toContain("onclick: closeProjectDrawers");
    expect(CLIENT_JS).toContain("event.key === 'Escape' && (state.projectAddOpen || state.projectCreateOpen)");
    const form = sourceOf("renderProjectWizardForm");
    expect(form).toContain("wizard.error");
    expect(form).toContain("wizard.pickError");
    expect(form).toContain("role: 'alert'");
    expect(sourceOf("renderWizardSummary")).toContain("wizard.pickError = message");
  });

  test("wizard styles use tokens for options, confirm, input, checkbox, counter, summary and actions", () => {
    expect(STUDIO_CSS).toContain(".wizard-options,\n.wizard-checkboxes");
    expect(cssBlock(".wizard-option")).toContain("var(--surface-container-high)");
    expect(cssBlock(".wizard-option.is-selected")).toContain("var(--secondary-container)");
    expect(cssBlock(".wizard-confirm")).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
    expect(cssBlock(".wizard-confirm__option.is-selected")).toContain("var(--secondary-container)");
    expect(cssBlock(".wizard-counter")).toContain("var(--on-surface-variant)");
    expect(cssBlock(".wizard-summary")).toContain("var(--surface-container-high)");
    expect(cssBlock(".wizard-summary__row")).toContain("minmax(0, 132px)");
    expect(cssBlock(".wizard-actions")).toContain("flex-wrap: wrap");
    expect(cssBlock(".wizard-actions .btn--primary")).toContain("margin-left: auto");
  });
});

describe("statusbar selected project (S5)", () => {
  test("updates the statusbar root and counts from the selected project", () => {
    const status = sourceOf("syncStatusbar");
    expect(status).toContain("[data-status-root]");
    expect(status).toContain("[data-status-counts]");
    expect(status).toContain("project.path");
    expect(status).toContain("project.name");
    expect(status).toContain("shortPath");
    expect(status).toContain("state.skills");
    expect(status).toContain("state.specs");

    const select = sourceOf("selectProject");
    expect(select).toContain("state.activeProject = project");
    expect(select).toContain("syncStatusbar()");
    expect(select).toContain("resetProjectData()");
    expect(select).toContain("bootSkills()");
    expect(select).toContain("bootSpecs()");

    const load = sourceOf("loadProjects");
    expect(load).toContain("state.activeProject");
    expect(load).toContain("syncStatusbar()");

    expect(sourceOf("syncShell")).toContain("syncStatusbar()");
    expect(sourceOf("syncShell")).not.toContain("shortPath(meta.projectRoot");
    expect(sourceOf("removeProject")).toContain("state.activeProject = null");
  });
});
