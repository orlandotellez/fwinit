/** Contract of the studio design editor UI: Ver/Editor routes, blocks, inspector, AI chat, persistence and scoped CSS. */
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
  test("lists designs from GET /api/designs with badges, dates and actions", () => {
    const list = sourceOf("loadDesigns");
    expect(list).toContain("'/api/designs'");
    expect(CLIENT_JS).toContain("'/api/designs/duplicate'");
    expect(CLIENT_JS).toContain("'/api/designs?slug='");
    const card = sourceOf("designMineCard");
    expect(card).toContain("designSystemName(design.designSystem)");
    expect(card).toContain("fmtDate(design.updatedAt)");
    expect(card).toContain("Abrir en editor");
    expect(card).toContain("Duplicar");
    expect(card).toContain("Borrar");
    expect(card).toContain("'#/design/editor/'");
  });

  test("offers Nuevo diseño with an inline name and design-system form", () => {
    const form = sourceOf("renderDesignNewForm");
    expect(form).toContain("Sin sistema de diseño");
    expect(form).toContain("designSystemChoices()");
    expect(form).toContain("Nombre");
    expect(form).toContain("Sistema de diseño");
    expect(form).toContain("Crear diseño");
    expect(form).toContain("projectSystems[0].id");
    const submit = sourceOf("submitDesignNewForm");
    expect(submit).toContain("requestJson('/api/designs'");
    expect(submit).toContain("method: 'POST'");
    expect(submit).toContain("designSystem: systemId ? systemId : null");
    expect(submit).toContain("'#/design/editor/'");
  });

  test("shows a Mis diseños hint when empty", () => {
    expect(CLIENT_JS).toContain("Mis diseños: todavía no creaste ninguno");
    expect(CLIENT_JS).toContain("renderDesignMineBlock()");
    expect(STUDIO_CSS).toContain(".design-mine__empty");
  });
});

describe("editor toolbar and layout (S2)", () => {
  test("toolbar has back, editable name, system selector, viewports, undo/redo, save state and preview", () => {
    const toolbar = sourceOf("renderEditorToolbar");
    expect(toolbar).toContain("Volver a Ver");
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
    expect(add).toContain("createDesignBlock(type, generateDesignId(ed.blocks))");
    expect(add).toContain("isDesignContainer(selected.type)");
    expect(add).toContain("insertDesignBlock(ed.blocks, block, parentId)");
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
  });

  test("assets upload via /api/designs/asset and support insert and delete", () => {
    const assets = sourceOf("renderEditorAssetsPanel");
    expect(assets).toContain("image/png,image/jpeg,image/webp,image/gif");
    expect(assets).toContain("Insertar");
    expect(assets).toContain("Borrar");
    expect(assets).toContain("No hay assets todavía");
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
    const color = sourceOf("editorColorField");
    expect(color).toContain("Heredar");
    expect(color).toContain("design-swatch");
    expect(color).toContain("entry.hex");
  });
});

describe("AI chat panel (S3)", () => {
  test("shows context, messages, quick chips, loading state and clear action", () => {
    const panel = sourceOf("renderEditorAiPanel");
    expect(panel).toContain("Contexto: ");
    expect(panel).toContain("documento completo");
    expect(panel).toContain("Hero con título, texto y botón");
    expect(panel).toContain("Tres tarjetas de features");
    expect(panel).toContain("Mejorá la tipografía");
    expect(panel).toContain("Pensando…");
    expect(panel).toContain("Limpiar chat");
    expect(panel).toContain("Enviar");
    expect(panel).toContain("ai_not_configured");
    expect(panel).toContain("OPENAI_API_KEY");
    expect(panel).toContain("ANTHROPIC_API_KEY");
    expect(panel).toContain("FWINIT_AI_API_KEY");
  });

  test("posts slug, prompt, history and selection and applies returned actions", () => {
    const send = sourceOf("sendDesignAi");
    expect(send).toContain("requestJson('/api/designs/ai'");
    expect(send).toContain("slug: ed.slug");
    expect(send).toContain("prompt: text");
    expect(send).toContain("history: history");
    expect(send).toContain("selection: selection");
    expect(send).toContain("applyDesignAiActions(ed.blocks, actions)");
    expect(send).toContain("pushEditorUndo(ed)");
    const actions = sourceOf("applyDesignAiActions");
    expect(actions).toContain("'set_blocks'");
    expect(actions).toContain("'insert_block'");
    expect(actions).toContain("'update_block'");
    expect(actions).toContain("'delete_block'");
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
