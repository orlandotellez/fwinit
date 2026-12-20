/** Contract of the read-only skill reader opened from the skills list: route, files, metadata and return. */
import { describe, expect, test } from "bun:test";
import { CLIENT_JS } from "./client.js";
import { renderStudioHtml } from "./document.js";
import { STUDIO_CSS } from "./styles.js";

function sourceOf(name: string): string {
  const start = CLIENT_JS.indexOf(`function ${name}(`);
  if (start === -1) throw new Error(`el cliente no tiene la función ${name}`);
  const end = CLIENT_JS.indexOf("\n  function ", start + 1);
  return CLIENT_JS.slice(start, end === -1 ? undefined : end);
}

function cssBlock(selector: string): string {
  const start = STUDIO_CSS.indexOf(`\n${selector} {\n`);
  if (start === -1) throw new Error(`el CSS no tiene la regla ${selector}`);
  const end = STUDIO_CSS.indexOf("\n}\n", start);
  return STUDIO_CSS.slice(start, end === -1 ? undefined : end);
}

const html = renderStudioHtml({ version: "1.2.3", projectRoot: "/tmp/demo" });

describe("la lista de skills abre el lector de solo lectura", () => {
  test("cada fila es un botón que abre el lector, sin acciones de agente", () => {
    const list = sourceOf("renderSkillList");
    expect(list).toContain("openReader(skill)");
    expect(list).not.toContain("Ejecutar");
    expect(CLIENT_JS).toContain("navigate(readerHash(skill.target, skill.scope, skill.name))");
    expect(CLIENT_JS).not.toContain("/api/skills/run");
    expect(CLIENT_JS).not.toContain("/api/skills/install");
  });

  test("la fila muestra el nombre legible en su línea y una meta aparte", () => {
    const list = sourceOf("renderSkillList");
    expect(list).toContain("row--skill");
    expect(list).toContain("row__name");
    expect(list).toContain("row__meta");
    expect(sourceOf("skillMetaLine")).toContain("archivo");
    expect(sourceOf("skillMetaLine")).toContain("skill.version");
  });

  test("el panel de skills no ofrece ejecutar ni instalar: sólo invita a elegir una", () => {
    const detail = sourceOf("renderSkillDetail");
    expect(detail).toContain("Elegí una skill");
    expect(detail).not.toContain("renderRunBlock");
    expect(detail).not.toContain("renderInstall");
    expect(detail).not.toContain("paintRun");
  });
});

describe("la lectura es una ruta propia, no un modal (S19)", () => {
  test("existe una ruta de lectura en el router por hash", () => {
    expect(CLIENT_JS).toContain("'#/leer/'");
    expect(CLIENT_JS).toContain("parts[0] === 'leer'");
    expect(sourceOf("render")).toContain("renderReader(");
    expect(CLIENT_JS).toContain("window.addEventListener('hashchange', route)");
  });

  test("la página de lectura es un estado del documento, no un diálogo", () => {
    expect(html).toContain('data-view-panel="reader"');
    expect(html).toContain("data-reader");
    expect(html).not.toContain("<dialog");
    expect(CLIENT_JS).not.toContain("showModal");
  });

  test("la página trae el SKILL.md, sus archivos y los metadatos de la skill", () => {
    const reader = sourceOf("renderReader");
    expect(reader).toContain("ensureSkillDoc(");
    expect(reader).toContain("el('h1'");
    expect(reader).toContain("metaRow('Directorio'");
    expect(reader).toContain("metaRow('Archivos'");
    expect(CLIENT_JS).toContain("'/api/skills/files?'");
    expect(CLIENT_JS).toContain("'/api/skills/file?'");
    expect(CLIENT_JS).toContain("article.innerHTML = sanitize(state.skillFile.html)");
  });

  test("el lector es de sólo lectura: no hay composer, salida ni historial", () => {
    const reader = sourceOf("renderReader");
    expect(reader).not.toContain("renderRunBlock");
    expect(reader).not.toContain("data-run-output");
    expect(CLIENT_JS).not.toContain("data-run-panel");
    expect(CLIENT_JS).not.toContain("data-run-composer");
    expect(CLIENT_JS).not.toContain("data-run-history");
    expect(CLIENT_JS).not.toContain("/api/skills/runs");
    expect(CLIENT_JS).not.toContain("/api/skills/models");
  });
});

describe("Regresar vuelve a la lista de skills", () => {
  test("el botón ← Regresar vuelve a la vista de skills y no a un panel de ejecución", () => {
    expect(CLIENT_JS).toContain("'\u2190 Regresar'");
    const leave = sourceOf("leaveReader");
    expect(leave).toContain("skillHash(");
    expect(leave).toContain("'#/skills'");
    expect(CLIENT_JS).not.toContain("captureOutputScroll");
    expect(CLIENT_JS).not.toContain("pendingScrollOutput");
  });

  test("el foco entra a la lectura y vuelve a la fila que la abrió", () => {
    expect(sourceOf("renderReader")).toContain("focus(");
    expect(sourceOf("restoreReaderFocus")).toContain("row--skill");
    expect(sourceOf("restoreReaderFocus")).toContain("focus()");
    expect(sourceOf("route")).toContain("restoreReaderFocus(");
  });

  test("Escape en la lectura vuelve, igual que ← Regresar", () => {
    expect(CLIENT_JS).toContain("event.key === 'Escape' && state.reader");
    expect(CLIENT_JS).toContain("leaveReader()");
  });
});

describe("el lector ocupa el marco y sólo su contenido scrollea", () => {
  test("la lectura ocupa todo el ancho y alto, y sólo su contenido scrollea", () => {
    const reader = cssBlock(".reader");
    expect(reader).toContain("height: 100%");
    expect(reader).toContain("overflow: hidden");
    expect(reader).toContain("grid-template-rows: auto minmax(0, 1fr)");
    expect(cssBlock(".reader__body")).toContain("overflow-y: auto");
    expect(cssBlock(".reader__head")).toContain("border-bottom: var(--hairline-strong)");
  });

  test("el texto mantiene medida de lectura aunque la página sea full width", () => {
    expect(cssBlock(".reader__inner")).toContain("max-width");
    expect(cssBlock(".reader__inner")).toContain("margin-inline: auto");
  });

  test("la lectura usa los tokens MD3 y no inventa colores", () => {
    expect(cssBlock(".reader")).not.toContain("border-radius");
    expect(cssBlock(".reader__head")).not.toContain("border-radius");
    expect(cssBlock(".reader__inner")).not.toContain("border-radius");
    expect(cssBlock(".reader__title")).toContain("var(--text-headline-small)");
    expect(cssBlock(".reader__title")).not.toMatch(/#[0-9a-f]{3,8}/i);
  });
});
