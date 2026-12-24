/** Contract of the studio design editor UI: navigation-only panel, preview iframe canvas, Ver/Editor routes and persistence. */
import { describe, expect, test } from "bun:test";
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

describe("design view modes and routes (S1)", () => {
  test("the Design view exposes Ver/Editor sub-navigation and editor containers", () => {
    expect(html).toContain("data-design-mode-switch");
    expect(html).toContain('data-design-mode-button="ver"');
    expect(html).toContain('data-design-mode-button="editor"');
    expect(html).toContain(">Ver</button>");
    expect(html).toContain(">Editor</button>");
    expect(html).toContain("data-design-mine-group");
    expect(html).toContain("Mis diseños");
    expect(html).toContain('data-list="designs"');
    expect(html).toContain("data-design-editor");
    expect(html).toContain("data-editor-toolbar");
    expect(html).toContain("data-editor-left");
    expect(html).toContain("data-editor-canvas-area");
    expect(html).not.toContain("data-editor-right");
  });

  test("hash routes keep Ver defaults and add the editor slug route", () => {
    expect(CLIENT_JS).toContain("parts[1] === 'editor'");
    expect(CLIENT_JS).toContain("parts[2] || null");
    expect(CLIENT_JS).toContain("parts[1] === 'ver' || !parts[1]");
    expect(CLIENT_JS).toContain("'#/design/editor/'");
    expect(CLIENT_JS).toContain("navigate('#/design')");
    expect(CLIENT_JS).toContain("state.designMode = 'editor'");
    expect(CLIENT_JS).toContain("state.designMode = 'ver'");
  });

  test("the client script parses cleanly", () => {
    expect(() => new Function(CLIENT_JS)).not.toThrow();
  });
});

describe("Mis diseños in Ver (S1)", () => {
  test("lists designs from GET /api/designs with preview, system chip, dates and actions", () => {
    const list = sourceOf("loadDesigns");
    expect(list).toContain("'/api/designs'");
    expect(CLIENT_JS).toContain("'/api/designs/duplicate'");
    expect(CLIENT_JS).toContain("'/api/designs?slug='");
    const card = sourceOf("designMineCard");
    expect(card).toContain("designPreviewUrl(design.slug)");
    expect(sourceOf("designPreviewUrl")).toContain("'/design-preview/'");
    expect(card).toContain("loading: 'lazy'");
    expect(card).toContain("tabindex: '-1'");
    expect(card).toContain("designSystemChip(design.designSystem)");
    expect(card).toContain("fmtDesignDate(design.updatedAt)");
    expect(card).toContain("design-card__fallback");
    expect(card).toContain("'design/' + design.slug + '/'");
    expect(card).toContain("Abrir en editor");
    expect(card).toContain("designMineMenu(design, state.designMenuSlug === design.slug)");
    expect(card).not.toContain("Duplicar");
    expect(card).not.toContain("Borrar");
    const menu = sourceOf("designMineMenu");
    expect(menu).toContain("design-card__more");
    expect(menu).toContain("'aria-haspopup': 'menu'");
    expect(menu).toContain("Duplicar");
    expect(menu).toContain("Borrar");
    expect(menu).toContain("duplicateDesignEntry(design)");
    expect(menu).toContain("openDesignDelete(design)");
    expect(card).toContain("'#/design/editor/'");
    const date = sourceOf("fmtDesignDate");
    expect(date).toContain("toLocaleDateString('es-AR'");
    expect(date).toContain("fmtDate(iso)");
    const chip = sourceOf("designSystemChip");
    expect(chip).toContain("Sin sistema");
    expect(chip).toContain("design-chip__dot");
    expect(chip).toContain("designSystemSwatchColor(systemId)");
    const option = sourceOf("designSystemOptionLabel");
    expect(option).toContain("label.toLowerCase() === String(id).toLowerCase()");
    expect(cssBlock(".design-card__media")).toContain("aspect-ratio: 16 / 10");
    expect(cssBlock(".design-card__media")).toContain("pointer-events: none");
    expect(cssBlock(".design-mine__grid")).toContain("minmax(min(100%, 280px), 1fr)");
  });

  test("shows duplicate and delete behind the 3-dot menu and confirms deletion in a dialog", () => {
    const menu = sourceOf("designMineMenu");
    expect(menu).toContain("dataset: { designMenu: design.slug }");
    expect(menu).toContain("role: 'menu'");
    expect(menu).toContain("role: 'menuitem'");
    expect(menu).toContain("state.designMenuSlug = state.designMenuSlug === design.slug ? null : design.slug");
    expect(sourceOf("openDesignDelete")).toContain("state.designDeleteSlug = design.slug");
    expect(sourceOf("openDesignDelete")).toContain("state.designDeleteError = null");
    const dialog = sourceOf("renderDesignDeleteDialog");
    expect(dialog).toContain("role: 'alertdialog'");
    expect(dialog).toContain("'aria-modal': 'true'");
    expect(dialog).toContain("Cancelar");
    expect(dialog).toContain("Borrar diseño");
    expect(dialog).toContain("closeDesignDelete");
    expect(dialog).toContain("deleteDesignEntry(design)");
    expect(dialog).toContain("state.designDeleteError");
    expect(sourceOf("deleteDesignEntry")).not.toContain("window.confirm");
    expect(sourceOf("deleteDesignEntry")).toContain("method: 'DELETE'");
    expect(sourceOf("deleteDesignEntry")).toContain("state.designDeleteBusy = true");
    expect(sourceOf("closeDesignDelete")).toContain("state.designDeleteSlug = null");
    expect(sourceOf("renderDesignPicker")).toContain("renderDesignDeleteDialog(pendingDelete)");
    expect(CLIENT_JS).toContain("event.key === 'Escape' && state.designDeleteSlug");
    expect(CLIENT_JS).toContain("event.key === 'Escape' && state.designMenuSlug");
    expect(cssBlock(".design-card__menu")).toContain("position: absolute");
    expect(cssBlock(".design-card__menu-item--danger")).toContain("var(--error)");
    expect(cssBlock(".design-confirm-wrap")).toContain("position: fixed");
    expect(cssBlock(".design-confirm")).toContain("background: var(--surface-container)");
    expect(cssBlock(".design-confirm__danger")).toContain("var(--error-container)");
    expect(cssBlock(".design-card__actions--mine")).toContain("grid-template-columns: minmax(0, 1fr) auto");
  });

  test("offers Nuevo diseño with an inline card, swatch and design-system form", () => {
    const form = sourceOf("renderDesignNewForm");
    expect(form).toContain("Sin sistema");
    expect(form).toContain("Sin sistema de diseño");
    expect(form).toContain("designSystemChoices()");
    expect(form).toContain("designSystemOptionLabel(system)");
    expect(form).toContain("design-swatch");
    expect(form).toContain("designSystemSwatchColor(value)");
    expect(form).toContain("Nombre");
    expect(form).toContain("Sistema de diseño");
    expect(form).toContain("Crear diseño");
    expect(form).toContain("Cancelar");
    expect(form).toContain("projectSystems[0].id");
    const submit = sourceOf("submitDesignNewForm");
    expect(submit).toContain("requestJson('/api/designs'");
    expect(submit).toContain("method: 'POST'");
    expect(submit).toContain("designSystem: systemId ? systemId : null");
    expect(submit).toContain("'#/design/editor/'");
    expect(cssBlock(".design-new-form")).toContain("border:");
    expect(cssBlock(".design-new-form")).toContain("background:");
    const drawer = sourceOf("renderDesignNewDrawer");
    expect(drawer).toContain("design-drawer-wrap");
    expect(drawer).toContain("design-drawer__scrim");
    expect(drawer).toContain("role: 'dialog'");
    expect(drawer).toContain("'aria-modal': 'true'");
    expect(drawer).toContain("closeDesignNewForm");
    expect(drawer).toContain("renderDesignNewForm()");
    const keys = sourceOf("bindDesignNewDrawerKeys");
    expect(keys).toContain("event.key === 'Escape'");
    expect(keys).toContain("closeDesignNewForm()");
    expect(cssBlock(".design-drawer-wrap")).toContain("position: fixed");
    expect(cssBlock(".design-drawer__scrim")).toContain("color-mix");
    expect(cssBlock(".design-drawer__scrim")).not.toContain("background: var(--scrim);");
    expect(cssBlock(".design-drawer")).toContain("right: 0");
    expect(cssBlock(".design-drawer")).toContain("animation: design-drawer-in");
    expect(STUDIO_CSS).toContain("@keyframes design-drawer-in");
    expect(STUDIO_CSS).toContain("transform: translateX(100%)");
    expect(STUDIO_CSS).toContain("transform: translateX(0)");
  });

  test("Ver omits Mis diseños and lets the project design system span the pane", () => {
    const detail = sourceOf("renderDesignDetail");
    expect(detail).not.toContain("renderDesignMineBlock");
    expect(CLIENT_JS).not.toContain("function renderDesignMineBlock(");
    expect(STUDIO_CSS).not.toContain(".view--design[data-design-stage='ver'] [data-design-mine-group]");
    expect(cssBlock(".design-system-section")).toContain("width: 100%");
    expect(cssBlock(".design-system-section")).toContain("padding: 0");
    expect(cssBlock(".design-system-section")).toContain("background: transparent");
    expect(cssBlock(".design-system-section")).not.toContain("max-width: 1200px");
    expect(cssBlock(".design-gallery")).toContain("max-width: none");
    expect(cssBlock(".design-gallery")).not.toContain("max-width: 1200px");
    expect(cssBlock(".design-mine__empty")).toContain("border: 1px dashed");
    const project = sourceOf("renderProjectDesignDetail");
    expect(project).not.toMatch(/badge--project[\s\S]*Volver a los sistemas/);
  });
});

describe("Design rail and editor picker (S1/S2)", () => {
  test("the rail always shows Mis diseños without the quick create action and keeps clear active rows", () => {
    expect(html).toContain("data-design-mine-group");
    expect(html).toContain("Mis diseños");
    expect(html).not.toContain("data-design-rail-new");
    expect(html).not.toContain("+ Nuevo");
    expect(CLIENT_JS).not.toContain("data-design-rail-new");
    expect(STUDIO_CSS).not.toContain(".rail__action");
    expect(CLIENT_JS).toContain("row__lead");
    expect(sourceOf("renderDesignsRail")).toContain("'sin sistema'");
    expect(sourceOf("renderDesignsRail")).toContain("row__lead-dot");
    expect(cssBlock(".row--design[aria-current='true']")).toContain("background:");
    expect(STUDIO_CSS).toContain(".row--design[aria-current='true']::before");
  });

  test("Mis diseños previews scale down a larger iframe without scrollbars", () => {
    const card = sourceOf("designMineCard");
    expect(card).toContain("scrolling: 'no'");
    expect(sourceOf("watchDesignPreviewFrame")).toContain(".fw-empty");
    const frameCss = cssBlock(".design-card__frame");
    expect(frameCss).toContain("width: 200%");
    expect(frameCss).toContain("height: 200%");
    expect(frameCss).toContain("transform: scale(0.5)");
    expect(frameCss).toContain("transform-origin: top left");
  });

  test("opens a clean design picker when no editor slug is selected", () => {
    expect(CLIENT_JS).toContain("fwinit:studio:last-design");
    expect(CLIENT_JS).toContain("function renderDesignPicker(");
    const picker = sourceOf("renderDesignPicker");
    expect(picker).toContain("Editor de diseños");
    expect(picker).toContain("Elegí un diseño para editar");
    expect(picker).toContain("renderDesignNewDrawer()");
    expect(picker).toContain("designMineCard(design)");
    expect(picker).toContain("Todavía no tenés diseños");
    expect(picker).toContain("Crear el primero");
    expect(picker).toContain("state.designNewOpen");
    const form = sourceOf("renderDesignNewForm");
    expect(form).toContain("Cancelar");
    expect(sourceOf("closeDesignNewForm")).toContain("state.designNewOpen = false");
    expect(sourceOf("setDesignMode")).not.toContain("readLastDesignSlug()");
    expect(sourceOf("setDesignMode")).toContain("#/design/editor");
    expect(sourceOf("route")).not.toContain("lastHash");
    expect(sourceOf("route")).toContain("loadDesigns(true)");
    expect(CLIENT_JS).toContain("Volver al selector");
    expect(STUDIO_CSS).toContain(".view--design[data-design-mode='editor'][data-design-stage='editor']");
    expect(cssBlock(".design-picker")).toContain("max-width: 1200px");
  });
});

describe("editor toolbar and layout (S2)", () => {
  test("styles the canvas scrollbar", () => {
    expect(cssBlock(".design-editor__canvas-area")).toContain("scrollbar-width: thin");
    expect(cssBlock(".design-editor__canvas-area")).toContain("scrollbar-color: var(--outline-variant) transparent");
    expect(STUDIO_CSS).toContain(".design-editor__canvas-area::-webkit-scrollbar");
    expect(STUDIO_CSS).toContain(".design-editor__canvas-area::-webkit-scrollbar-button");
  });

  test("collapses the left navigation panel and hides the status bar while editing", () => {
    const left = sourceOf("renderEditorLeft");
    expect(left).toContain("data-editor-left-toggle");
    expect(left).toContain("ed.leftCollapsed = true");
    expect(left).toContain("ed.leftCollapsed = false");
    const reset = sourceOf("resetEditorState");
    expect(reset).toContain("leftCollapsed: false");
    const render = sourceOf("renderDesignEditor");
    expect(render).toContain("host.dataset.leftCollapsed");
    expect(render).not.toContain("renderEditorRight");
    expect(CLIENT_JS).not.toContain("function renderEditorRight(");
    expect(cssBlock(".design-editor[data-left-collapsed='true'] .design-editor__body")).toContain("grid-template-columns: 34px minmax(0, 1fr)");
    expect(cssBlock(".design-editor__panel-toggle")).toContain("min-height: 30px");
    expect(sourceOf("syncShell")).toContain("document.body.dataset.editor");
    expect(cssBlock("body[data-editor='true'] .statusbar")).toContain("display: none");
    expect(cssBlock("body[data-editor='true'] .shell")).toContain("padding-bottom: 0");
  });

  test("uses the mobile hamburger drawer for the editor navigation on narrow viewports", () => {
    const left = sourceOf("renderEditorLeft");
    expect(left).toContain("isMobileViewport()");
    expect(left).toContain("setDrawer(false, { restoreFocus: true })");
    expect(left).toContain("Cerrar navegación");
    expect(sourceOf("renderDesignEditor")).toContain("!isMobileViewport()");
    expect(sourceOf("switchEditorScreen")).toContain("closeMobileDrawer()");
    expect(sourceOf("addEditorScreen")).toContain("closeMobileDrawer()");
    expect(sourceOf("boot")).toContain("data-drawer-toggle");
    expect(STUDIO_CSS).toContain("body[data-drawer='open'] .design-editor__left");
    expect(STUDIO_CSS).toContain("body[data-editor='true'][data-drawer='open'] .drawer-scrim");
    const drawerIndex = STUDIO_CSS.indexOf("body[data-drawer='open'] .design-editor__left");
    expect(STUDIO_CSS.slice(drawerIndex, drawerIndex + 120)).toContain("transform: translateX(0)");
    expect(STUDIO_CSS).toContain("width: min(86vw, 340px)");
    expect(STUDIO_CSS).not.toContain("grid-template-rows: auto minmax(320px, 1fr)");
    expect(sourceOf("renderEditorToolbar")).toContain("design-editor__save-label");
    expect(sourceOf("updateEditorSaveState")).toContain("data-editor-save-label");
    const mobileStart = STUDIO_CSS.indexOf("body[data-editor='true'][data-drawer='open'] .drawer-scrim");
    const mobileBlock = STUDIO_CSS.slice(mobileStart, mobileStart + 4000);
    expect(mobileBlock).toContain(".design-editor__name-field");
    expect(mobileBlock).toContain("text-overflow: ellipsis");
    expect(mobileBlock).toContain(".design-editor__save-label");
    expect(mobileBlock).toContain("width: 26px");
  });

  test("renders the screens list as the only left panel content", () => {
    const left = sourceOf("renderEditorLeft");
    expect(left).toContain("Navegación");
    expect(left).not.toContain("Edición");
    expect(left).not.toContain("Bloques");
    expect(left).not.toContain("Capas");
    expect(left).not.toContain("Assets");
    expect(left).toContain("renderEditorScreensPanel(container, ed)");
    const panel = sourceOf("renderEditorScreensPanel");
    expect(panel).toContain("Nueva pantalla");
    expect(panel).toContain("design-screen-row");
    expect(panel).toContain("switchEditorScreen(ed, screen.id)");
    expect(panel).toContain("screen.group");
    expect(panel).toContain("ed.html");
    expect(panel).toContain("DOMParser");
    expect(panel).toContain("designPreviewUrl(ed.slug)");
    expect(panel).toContain("design-screens__group-title");
    expect(panel).toContain("clickHtmlNavEntry");
    expect(panel).toContain("extractHtmlNavEntries(doc)");
    const nav = sourceOf("extractHtmlNavEntries");
    expect(nav).toContain("'data-nav'");
    expect(nav).toContain("'data-pv-target'");
    expect(nav).toContain("aria-label");
    expect(nav).toContain("isHtmlNavTrigger");
    expect(sourceOf("isHtmlNavTrigger")).toContain("tag === 'a' || tag === 'button'");
    expect(nav).toContain("replace(/\\s+/g, ' ')");
    expect(sourceOf("clickHtmlNavEntry")).toContain("data-design-canvas-frame");
    expect(sourceOf("clickHtmlNavEntry")).toContain("querySelector(entry.selector)");
    expect(panel).toContain("htmlNavKey");
    expect(CLIENT_JS).toContain("function bindPreviewNavSync(");
    expect(sourceOf("bindPreviewNavSync")).toContain("MutationObserver");
    expect(sourceOf("bindPreviewNavSync")).toContain("syncHtmlNavRows(frame)");
    expect(sourceOf("previewActiveNavKey")).toContain("is-active");
    expect(sourceOf("previewActiveNavKey")).toContain("aria-current");
    expect(sourceOf("previewActiveNavKey")).toContain("cur !== 'false'");
    expect(sourceOf("renderEditorCanvas")).toContain("bindPreviewNavSync(iframe)");
    expect(left).toContain("design-editor__left-title");
    expect(left).not.toContain("design-editor__tab");
    expect(cssBlock(".design-editor__left-title")).toContain("font-weight: 600");
    expect(sourceOf("ensureDesignEditorLoaded")).toContain("normalizeEditorScreens(raw.screens");
    expect(sourceOf("ensureDesignEditorLoaded")).toContain("raw.activeScreenId");
    const save = sourceOf("saveEditor");
    expect(save).toContain("screens: screensSnapshot");
    expect(save).toContain("activeScreenId: ed.activeScreenId");
    expect(save).toContain("generateDesignHtml(ed.slug, ed.name || ed.slug, ed.blocks, screensSnapshot, ed.activeScreenId)");
    expect(cssBlock(".design-screen-row[aria-current='true']")).toContain("background: var(--primary-container)");
  });

  test("generates a clean multi-screen preview without sidebar or mode switch", () => {
    const preview = sourceOf("generateDesignHtml");
    expect(preview).not.toContain("pv-sidebar");
    expect(preview).not.toContain("pv-brand");
    expect(preview).not.toContain("pv-top");
    expect(preview).not.toContain("data-pv-mode");
    expect(preview).toContain("data-pv-screen");
    expect(preview).toContain("data-fw-screen");
    expect(preview).toContain("window.fwPreviewShowScreen = showScreen;");
    const shell = sourceOf("previewShellCss");
    expect(shell).not.toContain("pv-sidebar");
    expect(shell).not.toContain("pv-mode");
    expect(shell).not.toContain("data-preview-mode");
    expect(shell).not.toContain("max-width:960px");
    expect(shell).not.toContain("border-radius:24px");
    expect(shell).not.toContain("box-shadow:0 18px 50px");
    expect(shell).toContain(".pv-frame{width:100%;max-width:none;");
    expect(shell).toContain(".pv-stage{flex:1;min-height:0;display:flex;justify-content:center;padding:0;");
    expect(sourceOf("renderDesignBlockHtml")).toContain("data-fw-screen");
  });

  test("toolbar is minimal: back, title, system chip, viewports, save state and preview", () => {
    const toolbar = sourceOf("renderEditorToolbar");
    expect(toolbar).not.toContain("Volver a Ver");
    expect(toolbar).not.toContain("text: 'Mis diseños'");
    expect(toolbar).not.toContain("editorDesigns");
    expect(toolbar).toContain("editorBack");
    expect(toolbar).toContain("Volver a Mis diseños");
    expect(toolbar).toContain("clearLastDesignSlug()");
    expect(toolbar).toContain("navigate('#/design/editor')");
    expect(toolbar).toContain("Nombre del diseño");
    expect(toolbar).toContain("Sistema de diseño");
    expect(toolbar).toContain("Escritorio");
    expect(toolbar).toContain("Tablet");
    expect(toolbar).toContain("Móvil");
    expect(toolbar).toContain("Abrir preview");
    expect(toolbar).toContain("designPreviewUrl(ed.slug)");
    expect(toolbar).toContain("saveStateText(ed)");
    expect(toolbar).not.toContain("Deshacer");
    expect(toolbar).not.toContain("Rehacer");
    expect(toolbar).not.toContain("editorUndo");
    expect(toolbar).not.toContain("editorRedo");
    expect(toolbar).not.toContain("markEditorDirty(ed)");
    expect(CLIENT_JS).toContain("Guardado");
    expect(CLIENT_JS).toContain("Guardando…");
    expect(CLIENT_JS).toContain("Error al guardar");
  });

  test("groups the toolbar in three zones with token-based labels and viewport controls", () => {
    const toolbar = sourceOf("renderEditorToolbar");
    expect(toolbar).toContain("design-editor__toolbar-group--left");
    expect(toolbar).toContain("design-editor__toolbar-group--center");
    expect(toolbar).toContain("design-editor__toolbar-group--right");
    expect(toolbar).toContain("design-editor__system-chip");
    expect(toolbar).toContain("design-editor__viewport-btn");
    expect(toolbar).toContain("<svg");
    expect(cssBlock(".design-editor__toolbar")).toContain("grid-template-columns:");
    expect(cssBlock(".design-editor__viewport-btn[aria-pressed='true']")).toContain("background:");
    expect(cssBlock(".design-editor__save")).toContain("border-radius:");
    expect(STUDIO_CSS).toContain(".design-editor__save::before");
    expect(cssBlock(".design-editor__save[data-state='error']")).toContain("color: var(--error)");
  });

  test("viewport toggles size the preview iframe", () => {
    expect(CLIENT_JS).toContain("768px");
    expect(CLIENT_JS).toContain("390px");
    expect(CLIENT_JS).toContain("100%");
    expect(cssBlock(".design-canvas__frame[data-viewport='desktop']")).toContain("width: 100%");
    expect(cssBlock(".design-canvas__frame[data-viewport='tablet']")).toContain("width: 768px");
    expect(cssBlock(".design-canvas__frame[data-viewport='mobile']")).toContain("width: 390px");
  });

  test("editor layout fills the Design panel with navigation and an iframe canvas", () => {
    expect(STUDIO_CSS).toContain(".view--design[data-design-mode='editor']");
    expect(STUDIO_CSS).toContain(".design-editor__body");
    expect(cssBlock(".design-editor__body")).toContain("grid-template-columns: minmax(220px, 260px) minmax(0, 1fr)");
    expect(cssBlock(".design-editor__canvas-area")).toContain("justify-content: center");
    expect(cssBlock(".design-canvas__frame")).toContain("box-shadow:");
    expect(cssBlock(".design-canvas__iframe")).toContain("width: 100%");
    expect(cssBlock(".design-canvas__iframe")).toContain("height: 100%");
    expect(cssBlock(".design-canvas__iframe")).toContain("border: 0");
    const render = sourceOf("renderEditorCanvas");
    expect(render).toContain("'iframe'");
    expect(render).toContain("designPreviewUrl(ed.slug)");
    expect(render).not.toContain("designCanvasCss");
    expect(CLIENT_JS).not.toContain("function designCanvasCss(");
  });
});

describe("left panel keeps only navigation (S2)", () => {
  test("removes the Edición tab and the Bloques, Capas and Assets panels", () => {
    const left = sourceOf("renderEditorLeft");
    expect(left).not.toContain("Edición");
    expect(left).not.toContain("Bloques");
    expect(left).not.toContain("Capas");
    expect(left).not.toContain("Assets");
    expect(left).not.toContain("renderEditorBlocksPanel");
    expect(left).not.toContain("renderEditorLayersPanel");
    expect(left).not.toContain("renderEditorAssetsPanel");
    expect(CLIENT_JS).not.toContain("function renderEditorBlocksPanel(");
    expect(CLIENT_JS).not.toContain("function renderEditorLayerRows(");
    expect(CLIENT_JS).not.toContain("function renderEditorLayersPanel(");
    expect(CLIENT_JS).not.toContain("function renderEditorAssetsPanel(");
    expect(CLIENT_JS).not.toContain("function addEditorBlock(");
    expect(CLIENT_JS).not.toContain("function uploadEditorAsset(");
    expect(CLIENT_JS).not.toContain("function insertAssetBlock(");
    expect(CLIENT_JS).not.toContain("function deleteEditorAsset(");
    expect(CLIENT_JS).not.toContain("function undoEditor(");
    expect(CLIENT_JS).not.toContain("function redoEditor(");
    expect(CLIENT_JS).not.toContain("function moveEditorBlock(");
    expect(CLIENT_JS).not.toContain("function duplicateEditorBlock(");
    expect(CLIENT_JS).not.toContain("function deleteEditorBlock(");
    expect(html).not.toContain("data-editor-right");
    expect(html).not.toContain("Estilos");
  });
});

describe("canvas renders the preview iframe (S3)", () => {
  test("renders a same-origin iframe of /design-preview/<slug>/index.html sized by the viewport", () => {
    const render = sourceOf("renderEditorCanvas");
    expect(render).toContain("'iframe'");
    expect(render).toContain("designPreviewUrl(ed.slug)");
    expect(render).toContain("design-canvas__iframe");
    expect(render).toContain("dataset: { viewport: ed.viewport || 'desktop' }");
    expect(render).toContain("DESIGN_VIEWPORT_WIDTHS");
    expect(render).toContain("ed.viewport || 'desktop'");
    expect(render).not.toContain("fw-canvas-scope");
    expect(render).not.toContain("designCanvasCss");
    expect(render).not.toContain("renderCanvasBlock");
    expect(CLIENT_JS).not.toContain("function renderCanvasBlock(");
    expect(CLIENT_JS).not.toContain("fw-canvas-scope");
    expect(sourceOf("syncPreviewActiveScreen")).toContain("fwPreviewShowScreen");
    expect(cssBlock(".design-canvas__iframe")).toContain("width: 100%");
    expect(cssBlock(".design-editor__canvas-area")).toContain("background: var(--surface-container-high)");
  });

  test("removes the right inspector and its editing controls", () => {
    expect(html).not.toContain("data-editor-right");
    expect(CLIENT_JS).not.toContain("function renderEditorRight(");
    expect(CLIENT_JS).not.toContain("function renderEditorInspector(");
    expect(CLIENT_JS).not.toContain("Sin bloque seleccionado");
    expect(CLIENT_JS).not.toContain("Elegí un bloque en el canvas o en Capas");
    expect(CLIENT_JS).not.toContain("function updateEditorBlockStyle(");
    expect(CLIENT_JS).not.toContain("function editorColorField(");
    expect(cssBlock(".design-editor__body")).not.toContain("minmax(290px, 350px)");
    expect(STUDIO_CSS).not.toContain("data-right-collapsed");
  });
});

describe("persistence and html designs (S1/S2)", () => {
  test("loads design.json, flags HTML designs and skips block regeneration for them", () => {
    const load = sourceOf("ensureDesignEditorLoaded");
    expect(load).toContain("fetchDesignFile(slug, 'design.json')");
    expect(load).toContain("raw.html === true");
    expect(load).toContain("ed.html = ");
    const save = sourceOf("saveEditor");
    expect(save).toContain("if (ed.html)");
    expect(save).toContain("'index.html'");
    expect(save).toContain("'styles.css'");
    expect(save).toContain("'design.json'");
    expect(save).toContain("generateDesignHtml(");
    expect(save).toContain("designExportCss(");
    expect(save).toContain("requestJson('/api/designs/file'");
    expect(save).toContain("method: 'PUT'");
    expect(save).toContain("saveState = 'error'");
    const dirty = sourceOf("markEditorDirty");
    expect(dirty).toContain("500");
    expect(dirty).toContain("saveEditor(ed)");
    const request = sourceOf("requestJson");
    expect(request).toContain("headers['content-type'] = 'application/json'");
    expect(request).toContain("if (!response.ok)");
    expect(request).toContain("failure.code");
  });

  test("refreshes the active design on focus and drops block editing shortcuts", () => {
    const refresh = sourceOf("refreshDesignEditorFromServer");
    expect(refresh).toContain("fetchJson('/api/designs')");
    expect(refresh).toContain("summary.updatedAt !== ed.updatedAt");
    expect(refresh).toContain("ensureDesignEditorLoaded(ed.slug)");
    const boot = sourceOf("boot");
    expect(boot).toContain("addEventListener('focus'");
    expect(boot).toContain("visibilitychange");
    expect(boot).not.toContain("event.key === 'z' || event.key === 'Z'");
    expect(boot).not.toContain("event.key === 'Delete' || event.key === 'Backspace'");
    expect(CLIENT_JS).not.toContain("function editorHasFocus(");
  });
});
