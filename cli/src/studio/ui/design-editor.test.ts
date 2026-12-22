/** Contract of the studio design editor UI: Ver/Editor routes, blocks, inspector, persistence and scoped CSS. */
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
    expect(html).toContain("data-editor-right");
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
    expect(card).toContain("Duplicar");
    expect(card).toContain("Borrar");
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
  });

  test("Ver omits Mis diseños and lets the project design system span the pane", () => {
    const detail = sourceOf("renderDesignDetail");
    expect(detail).not.toContain("renderDesignMineBlock");
    expect(CLIENT_JS).not.toContain("function renderDesignMineBlock(");
    expect(STUDIO_CSS).toContain(".view--design[data-design-stage='ver'] [data-design-mine-group]");
    expect(cssBlock(".view--design[data-design-stage='ver'] [data-design-mine-group]")).toContain("display: none");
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
  test("the rail groups sections with a quick create action and clear active rows", () => {
    expect(html).toContain("data-design-rail-new");
    expect(html).toContain("+ Nuevo");
    expect(CLIENT_JS).toContain("row__lead");
    expect(sourceOf("renderDesignsRail")).toContain("'sin sistema'");
    expect(sourceOf("renderDesignsRail")).toContain("row__lead-dot");
    expect(STUDIO_CSS).toContain(".rail__section-head");
    expect(cssBlock(".rail__action")).toContain("border-radius: var(--shape-full)");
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
    expect(picker).toContain("renderDesignNewForm()");
    expect(picker).toContain("designMineCard(design)");
    expect(picker).toContain("Todavía no tenés diseños");
    expect(picker).toContain("Crear el primero");
    expect(picker).toContain("state.designNewOpen");
    const form = sourceOf("renderDesignNewForm");
    expect(form).toContain("Cancelar");
    expect(form).toContain("state.designNewOpen = false");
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

  test("collapses the left and right panels and hides the status bar while editing", () => {
    const left = sourceOf("renderEditorLeft");
    expect(left).toContain("data-editor-left-toggle");
    expect(left).toContain("ed.leftCollapsed = true");
    expect(left).toContain("ed.leftCollapsed = false");
    const right = sourceOf("renderEditorRight");
    expect(right).toContain("data-editor-right-toggle");
    expect(right).toContain("ed.rightCollapsed = true");
    expect(right).toContain("ed.rightCollapsed = false");
    expect(right).not.toContain("Estilos");
    const reset = sourceOf("resetEditorState");
    expect(reset).toContain("leftCollapsed: false");
    expect(reset).toContain("rightCollapsed: false");
    const render = sourceOf("renderDesignEditor");
    expect(render).toContain("host.dataset.leftCollapsed");
    expect(render).toContain("host.dataset.rightCollapsed");
    expect(render).toContain("renderEditorRight(right, ed)");
    expect(cssBlock(".design-editor[data-left-collapsed='true'] .design-editor__body")).toContain("grid-template-columns: 34px");
    expect(cssBlock(".design-editor[data-right-collapsed='true'] .design-editor__body")).toContain("34px");
    expect(cssBlock(".design-editor[data-left-collapsed='true'][data-right-collapsed='true'] .design-editor__body")).toContain("grid-template-columns: 34px minmax(0, 1fr) 34px");
    expect(cssBlock(".design-editor__panel-toggle")).toContain("min-height: 30px");
    expect(sourceOf("syncShell")).toContain("document.body.dataset.editor");
    expect(cssBlock("body[data-editor='true'] .statusbar")).toContain("display: none");
    expect(cssBlock("body[data-editor='true'] .shell")).toContain("padding-bottom: 0");
  });

  test("renders multiple screens with edit and navigation modes", () => {
    const left = sourceOf("renderEditorLeft");
    expect(left).toContain("Edición");
    expect(left).toContain("Navegación");
    expect(left).toContain("editorLeftMode");
    expect(left).toContain("renderEditorScreensPanel(container, ed)");
    const panel = sourceOf("renderEditorScreensPanel");
    expect(panel).toContain("Nueva pantalla");
    expect(panel).toContain("design-screen-row");
    expect(panel).toContain("switchEditorScreen(ed, screen.id)");
    expect(panel).toContain("screen.group");
    expect(sourceOf("ensureDesignEditorLoaded")).toContain("normalizeEditorScreens(raw.screens");
    expect(sourceOf("ensureDesignEditorLoaded")).toContain("raw.activeScreenId");
    const save = sourceOf("saveEditor");
    expect(save).toContain("screens: screensSnapshot");
    expect(save).toContain("activeScreenId: ed.activeScreenId");
    expect(save).toContain("generateDesignHtml(ed.slug, ed.name || ed.slug, ed.blocks, screensSnapshot, ed.activeScreenId)");
    expect(cssBlock(".design-editor__left-modes")).toContain("z-index: 4");
    expect(cssBlock(".design-screen-row[aria-current='true']")).toContain("background: var(--primary-container)");
  });

  test("generates a multi-screen preview with sidebar navigation and a full-screen app mode", () => {
    const preview = sourceOf("generateDesignHtml");
    expect(preview).toContain("pv-sidebar");
    expect(preview).toContain("pv-brand");
    expect(preview).toContain("data-pv-target");
    expect(preview).toContain("data-pv-screen");
    expect(preview).toContain("data-pv-mode=\"design\"");
    expect(preview).toContain("data-pv-mode=\"app\"");
    expect(preview).toContain("data-fw-screen");
    expect(preview).toContain("pantallas");
    const shell = sourceOf("previewShellCss");
    expect(shell).toContain("body[data-preview-mode=\"app\"] .pv-sidebar{display:none}");
    expect(shell).not.toContain("max-width:960px");
    expect(shell).not.toContain("border-radius:24px");
    expect(shell).not.toContain("box-shadow:0 18px 50px");
    expect(shell).toContain(".pv-frame{width:100%;max-width:none;");
    expect(shell).toContain(".pv-stage{flex:1;min-height:0;display:flex;justify-content:center;padding:0;");
    expect(sourceOf("renderDesignBlockHtml")).toContain("data-fw-screen");
  });

  test("toolbar has back, editable name, system selector, viewports, undo/redo, save state and preview", () => {
    const toolbar = sourceOf("renderEditorToolbar");
    expect(toolbar).not.toContain("Volver a Ver");
    expect(toolbar).not.toContain("text: 'Mis diseños'");
    expect(toolbar).not.toContain("editorDesigns");
    expect(toolbar).toContain("editorBack");
    expect(toolbar).toContain("Volver a Mis diseños");
    expect(toolbar).toContain("clearLastDesignSlug()");
    expect(toolbar).toContain("navigate('#/design/editor')");
    expect(toolbar).not.toContain("text: 'Volver a Ver'");
    expect(toolbar).toContain("Nombre del diseño");
    expect(toolbar).toContain("Sistema de diseño");
    expect(toolbar).toContain("Escritorio");
    expect(toolbar).toContain("Tablet");
    expect(toolbar).toContain("Móvil");
    expect(toolbar).toContain("Deshacer");
    expect(toolbar).toContain("Rehacer");
    expect(toolbar).toContain("Abrir preview");
    expect(toolbar).toContain("'/design-preview/'");
    expect(toolbar).toContain("saveStateText(ed)");
    expect(CLIENT_JS).toContain("Guardado");
    expect(CLIENT_JS).toContain("Guardando…");
    expect(CLIENT_JS).toContain("Error al guardar");
    expect(toolbar).toContain("editorUndo");
    expect(toolbar).toContain("editorRedo");
  });

  test("groups the toolbar in three zones with token-based system labels and icon controls", () => {
    const toolbar = sourceOf("renderEditorToolbar");
    expect(toolbar).toContain("design-editor__toolbar-group--left");
    expect(toolbar).toContain("design-editor__toolbar-group--center");
    expect(toolbar).toContain("design-editor__toolbar-group--right");
    expect(toolbar).toContain("designSystemOptionLabel(entry)");
    expect(toolbar).toContain("design-editor__system-chip");
    expect(toolbar).toContain("design-editor__viewport-btn");
    expect(toolbar).toContain("design-editor__icon-btn");
    expect(toolbar).toContain("<svg");
    expect(cssBlock(".design-editor__toolbar")).toContain("grid-template-columns:");
    expect(cssBlock(".design-editor__viewport-btn[aria-pressed='true']")).toContain("background:");
    expect(cssBlock(".design-editor__save")).toContain("border-radius:");
    expect(STUDIO_CSS).toContain(".design-editor__save::before");
    expect(cssBlock(".design-editor__save[data-state='error']")).toContain("color: var(--error)");
    expect(cssBlock(".design-editor__icon-btn")).toContain("width: 34px");
  });

  test("viewport toggles drive the canvas widths", () => {
    expect(CLIENT_JS).toContain("768px");
    expect(CLIENT_JS).toContain("380px");
    expect(CLIENT_JS).toContain("100%");
    expect(cssBlock(".design-canvas__frame[data-viewport='desktop']")).toContain("width: 100%");
    expect(cssBlock(".design-canvas__frame[data-viewport='tablet']")).toContain("width: 768px");
    expect(cssBlock(".design-canvas__frame[data-viewport='mobile']")).toContain("width: 380px");
  });

  test("editor layout fills the Design panel and scopes the canvas", () => {
    expect(STUDIO_CSS).toContain(".view--design[data-design-mode='editor']");
    expect(STUDIO_CSS).toContain(".design-editor__body");
    expect(cssBlock(".design-editor__body")).toContain("grid-template-columns:");
    expect(cssBlock(".design-editor__canvas-area")).toContain("justify-content: center");
    expect(cssBlock(".design-canvas__frame")).toContain("box-shadow:");
    expect(STUDIO_CSS).toContain(".design-canvas__frame .fw-block[data-selected='true']");
    expect(STUDIO_CSS).toContain(".fw-canvas-scope");
    const canvasCss = sourceOf("designCanvasCss");
    expect(canvasCss).toContain(".fw-canvas-scope {");
    expect(canvasCss).not.toContain(":root {");
  });
});

describe("left panel: blocks, layers and assets (S2/S4)", () => {
  test("offers all nine block types with Spanish labels", () => {
    const types = sourceOf("designBlockTypes");
    for (const type of ["section", "container", "heading", "text", "button", "input", "card", "image", "divider"]) {
      expect(types).toContain(`type: '${type}'`);
    }
    for (const label of ["Sección", "Contenedor", "Título", "Texto", "Botón", "Campo", "Tarjeta", "Imagen", "Divisor"]) {
      expect(types).toContain(`label: '${label}'`);
    }
    const add = sourceOf("addEditorBlock");
    expect(add).toContain("createDesignBlock(type, generateDesignId(ed.blocks), editorCurrentSystem(ed))");
    expect(add).toContain("isDesignContainer(selected.type)");
    expect(add).toContain("insertDesignBlock(ed.blocks, block, parentId)");

    const panel = sourceOf("renderEditorBlocksPanel");
    expect(panel).toContain("Estructura");
    expect(panel).toContain("Contenido");
    expect(panel).toContain("design-add-group");
    expect(panel).toContain("designBlockIcon(item.type)");
    expect(CLIENT_JS).toContain("function designBlockIcon(");
    expect(cssBlock(".design-add-btn")).toContain("border-radius:");
    expect(cssBlock(".design-add-btn:hover")).toContain("border-color: var(--primary)");
  });

  test("layers show indented blocks and move, duplicate and delete controls", () => {
    const layers = sourceOf("renderEditorLayerRows");
    expect(layers).toContain("padding-left:");
    expect(layers).toContain("selectEditorBlock(block.id)");
    expect(layers).toContain("moveEditorBlock(block.id, -1)");
    expect(layers).toContain("moveEditorBlock(block.id, 1)");
    expect(layers).toContain("duplicateEditorBlock(block.id)");
    expect(layers).toContain("deleteEditorBlock(block.id)");
    expect(layers).toContain("aria-label");
    expect(layers).toContain("disabled:");
    expect(layers).toContain("design-layer--nested");
    expect(layers).toContain("design-icon-btn");
    expect(cssBlock(".design-layer[data-active='true']")).toContain("background: var(--secondary-container)");
    expect(cssBlock(".design-layer--nested")).toContain("border-left:");
  });

  test("assets upload via /api/designs/asset and support insert and delete", () => {
    const assets = sourceOf("renderEditorAssetsPanel");
    expect(assets).toContain("image/png,image/jpeg,image/webp,image/gif");
    expect(assets).toContain("Insertar");
    expect(assets).toContain("Borrar");
    expect(assets).toContain("No hay assets todavía");
    expect(assets).toContain("design-assets__dropzone");
    expect(assets).toContain("design-assets__empty-icon");
    expect(cssBlock(".design-assets__dropzone")).toContain("border: 1px dashed");
    expect(cssBlock(".design-assets__dropzone")).toContain("cursor: pointer");
    const upload = sourceOf("uploadEditorAsset");
    expect(upload).toContain("FileReader");
    expect(upload).toContain("requestJson('/api/designs/asset'");
    expect(upload).toContain("dataBase64");
    const remove = sourceOf("deleteEditorAsset");
    expect(remove).toContain("'/api/designs/asset?slug='");
    expect(remove).toContain("method: 'DELETE'");
    const insert = sourceOf("insertAssetBlock");
    expect(insert).toContain("createDesignBlock('image'");
    expect(insert).toContain("designAssetUrl(ed.slug, asset.path)");
  });
});

describe("canvas rendering and inspector (S2)", () => {
  test("canvas renders direct DOM blocks with semantic elements and selection click", () => {
    const canvas = sourceOf("renderCanvasBlock");
    expect(canvas).toContain("'section'");
    expect(canvas).toContain("'article'");
    expect(canvas).toContain("'h2'");
    expect(canvas).toContain("'input'");
    expect(canvas).toContain("'img'");
    expect(canvas).toContain("'hr'");
    expect(canvas).toContain("data-fw-id");
    expect(canvas).toContain("data-selected");
    const render = sourceOf("renderEditorCanvas");
    expect(render).toContain("designCanvasCss(system, ed.blocks)");
    expect(render).toContain("fw-canvas-scope");
    expect(render).toContain("closest('[data-fw-id]')");
    expect(render).toContain("selectEditorBlock(null)");
    expect(render).toContain("Tu diseño está vacío");
    expect(render).toContain("design-canvas__empty");
    expect(render).toContain("addEditorBlock('heading')");
    expect(render).toContain("addEditorBlock('text')");
    expect(render).toContain("addEditorBlock('button')");
    expect(cssBlock(".design-canvas__empty")).toContain("border: 1px dashed");
    expect(cssBlock(".design-editor__canvas-area")).toContain("background: var(--surface-container-high)");
    expect(cssBlock(".design-canvas__frame .fw-canvas-scope")).not.toContain("padding:");
    expect(STUDIO_CSS).not.toContain(".design-canvas__frame[data-viewport='tablet'] .fw-canvas-scope");
    expect(STUDIO_CSS).not.toContain(".design-canvas__frame[data-viewport='mobile'] .fw-canvas-scope");
    expect(CLIENT_JS).not.toContain(".pv-screen{min-height:100%;padding:24px");
    expect(CLIENT_JS).not.toContain(".pv-screen{padding:24px");
  });

  test("inspector exposes token-bound style controls with labels", () => {
    const inspector = sourceOf("renderEditorInspector");
    expect(inspector).toContain("Elegí un bloque en el canvas o en Capas");
    for (const label of [
      "Texto",
      "Texto del botón",
      "Placeholder",
      "Texto alternativo",
      "Asset",
      "URL de imagen",
      "Color",
      "Fondo",
      "Fuente",
      "Tamaño de fuente",
      "Peso de fuente",
      "Alineación",
      "Padding",
      "Margin",
      "Gap",
      "Dirección",
      "Radio de borde",
      "Borde",
      "Sombra",
      "Ancho máximo",
    ]) {
      expect(inspector).toContain(label);
    }
    expect(inspector).toContain("'font-size'");
    expect(inspector).toContain("'64px'");
    expect(inspector).toContain("'400'");
    expect(inspector).toContain("'700'");
    expect(inspector).toContain("'text-align'");
    expect(inspector).toContain("'flex-direction'");
    expect(inspector).toContain("'999px'");
    expect(inspector).toContain("'box-shadow'");
    expect(inspector).toContain("'max-width'");
    expect(CLIENT_JS).toContain("var(--fw-font)");
    for (const group of ["Contenido", "Color y fondo", "Tipografía", "Espaciado", "Borde y sombra", "Layout"]) {
      expect(inspector).toContain(group);
    }
    expect(inspector).toContain("design-inspector__group");
    expect(inspector).toContain("design-inspector--empty");
    expect(cssBlock(".design-inspector__group")).toContain("border-radius:");
    expect(cssBlock(".design-inspector")).toContain("overflow-y: auto");
    const color = sourceOf("editorColorField");
    expect(color).toContain("Heredar");
    expect(color).toContain("design-swatch");
    expect(color).toContain("entry.hex");
  });
});

describe("persistence, undo/redo and keyboard (S2/S4)", () => {
  test("loads design.json and autosaves all three files with JSON content type", () => {
    const load = sourceOf("ensureDesignEditorLoaded");
    expect(load).toContain("fetchDesignFile(slug, 'design.json')");
    const save = sourceOf("saveEditor");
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

  test("refreshes the active design when returning focus after an external edit", () => {
    const refresh = sourceOf("refreshDesignEditorFromServer");
    expect(refresh).toContain("fetchJson('/api/designs')");
    expect(refresh).toContain("summary.updatedAt !== ed.updatedAt");
    expect(refresh).toContain("ensureDesignEditorLoaded(ed.slug)");
    const boot = sourceOf("boot");
    expect(boot).toContain("addEventListener('focus'");
    expect(boot).toContain("visibilitychange");
  });

  test("undo/redo snapshots are capped and keyboard shortcuts respect inputs", () => {
    const push = sourceOf("pushEditorUndo");
    expect(push).toContain("cloneDesignBlocks(ed.blocks)");
    expect(push).toContain("> 50");
    expect(CLIENT_JS).toContain("function undoEditor()");
    expect(CLIENT_JS).toContain("function redoEditor()");
    expect(CLIENT_JS).toContain("event.key === 'z' || event.key === 'Z'");
    expect(CLIENT_JS).toContain("event.shiftKey");
    expect(CLIENT_JS).toContain("event.key === 'Delete' || event.key === 'Backspace'");
    expect(CLIENT_JS).toContain("function editorHasFocus()");
    expect(CLIENT_JS).toContain("target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'");
  });
});
