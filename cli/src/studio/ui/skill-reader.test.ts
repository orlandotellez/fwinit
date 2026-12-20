/** Contract of read-only skill reading inside the Skills view: persistent rail, right pane, files, metadata and route. */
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

describe("la lista de skills abre la lectura en la vista Skills", () => {
  test("cada fila es un botón que abre la lectura, sin acciones de agente", () => {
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

  test("sin selección el panel de skills invita a elegir una y no ofrece ejecutar ni instalar", () => {
    const detail = sourceOf("renderSkillDetail");
    expect(detail).toContain("Elegí una skill");
    expect(detail).not.toContain("renderRunBlock");
    expect(detail).not.toContain("renderInstall");
    expect(detail).not.toContain("paintRun");
  });
});

describe("la lectura vive dentro de la vista Skills, sin vista de lector aparte (S10)", () => {
  test("el documento no tiene panel de lector separado y conserva el rail de skills", () => {
    expect(html).not.toContain('data-view-panel="reader"');
    expect(html).not.toContain("data-reader");
    expect(html).not.toContain("view--reader");
    const skills = html.slice(
      html.indexOf('data-view-panel="skills"'),
      html.indexOf("</main>")
    );
    expect(skills).toContain('class="rail"');
    expect(skills).toContain('data-list="skills"');
    expect(skills).toContain('data-detail="skills"');
    expect(skills).toContain('data-toc-list="skills"');
  });

  test("el CSS ya no define el panel de lector aparte y la vista Skills comparte la grilla de Specs", () => {
    expect(STUDIO_CSS).not.toContain(".view--reader");
    expect(STUDIO_CSS).not.toContain("\n.reader {");
    expect(cssBlock(".view--skills")).toContain("grid-template-columns: var(--rail-width) minmax(0, 1fr) var(--toc-width)");
    const media = STUDIO_CSS.slice(STUDIO_CSS.indexOf("@media (max-width: 1280px)"));
    expect(media).toContain(".view--skills");
    expect(media).toContain("grid-template-columns: var(--rail-width) minmax(0, 1fr);");
  });

  test("la ruta de lectura activa la vista Skills y mantiene la pestaña Skills seleccionada", () => {
    expect(CLIENT_JS).toContain("first === 'leer'");
    const route = sourceOf("route");
    expect(route).toContain("state.view = 'skills'");
    expect(route).toContain("state.skillKey = parts.slice(2).join('/')");
    expect(route).toContain("syncScopeButtons()");
    expect(route).not.toContain("state.reader");
    const shell = sourceOf("syncShell");
    expect(shell).toContain("tab.dataset.view === state.view");
    expect(shell).not.toContain("reader");
    expect(sourceOf("render")).not.toContain("renderReader");
    expect(CLIENT_JS).not.toContain("function renderReader(");
    expect(CLIENT_JS).toContain("window.addEventListener('hashchange', route)");
    expect(CLIENT_JS).not.toContain("showModal");
    expect(html).not.toContain("<dialog");
  });

  test("elegir otra skill cambia el contenido y repetir la seleccionada no rompe nada", () => {
    const reader = sourceOf("openReader");
    expect(reader).toContain("state.scope = skill.scope");
    expect(reader).toContain("syncScopeButtons()");
    expect(reader).toContain("navigate(readerHash(");
    const navigate = sourceOf("navigate");
    expect(navigate).toContain("location.hash === hash");
    expect(sourceOf("renderSkillDetail")).toContain("selectedSkill()");
  });

  test("la fila abierta queda marcada con aria-current en el rail", () => {
    const list = sourceOf("renderSkillList");
    expect(list).toContain("'aria-current': state.skillKey === skill.target + '/' + skill.name ? 'true' : 'false'");
  });

  test("el panel derecho muestra cabecera, pestañas de archivos y contenido renderizado", () => {
    const detail = sourceOf("renderSkillDetail");
    expect(detail).toContain("ensureSkillDoc(");
    expect(detail).toContain("el('h1'");
    expect(detail).not.toContain("Regresar");
    expect(detail).toContain("readerMetaLine(skill, report)");
    expect(detail).toContain("metaRow('Directorio'");
    expect(detail).toContain("metaRow('Archivos'");
    const meta = sourceOf("readerMetaLine");
    expect(meta).toContain("label");
    expect(meta).toContain("global");
    expect(meta).toContain("v");
    expect(meta).toContain("archivo");

    const doc = sourceOf("renderSkillDoc");
    expect(doc).toContain("class: 'filelist'");
    expect(doc).toContain("role: 'tab'");
    expect(CLIENT_JS).toContain("'SKILL.md'");
    expect(doc).toContain("state.skillFile.html");
    expect(CLIENT_JS).toContain("'/api/skills/files?'");
    expect(CLIENT_JS).toContain("'/api/skills/file?'");
    expect(CLIENT_JS).toContain("article.innerHTML = sanitize(state.skillFile.html)");
  });

  test("el outline de la skill se arma con los headings del documento y se limpia si no hay", () => {
    const doc = sourceOf("renderSkillDoc");
    expect(doc).toContain("articleHeadings(article)");
    expect(doc).toContain("renderToc(headings, 'skills')");
    expect(doc).toContain("renderToc([], 'skills')");
    const headings = sourceOf("articleHeadings");
    expect(headings).toContain("h1, h2, h3");
  });

  test("el lector es de sólo lectura: no hay composer, salida ni historial", () => {
    const detail = sourceOf("renderSkillDetail");
    expect(detail).not.toContain("renderRunBlock");
    expect(detail).not.toContain("data-run-output");
    expect(CLIENT_JS).not.toContain("data-run-panel");
    expect(CLIENT_JS).not.toContain("data-run-composer");
    expect(CLIENT_JS).not.toContain("data-run-history");
    expect(CLIENT_JS).not.toContain("/api/skills/runs");
    expect(CLIENT_JS).not.toContain("/api/skills/models");
  });
});

describe("cerrar la lectura vuelve a la lista de skills", () => {
  test("Escape en la lectura vuelve a #/skills y conserva la vista Skills", () => {
    expect(CLIENT_JS).toContain("event.key === 'Escape' && state.reading");
    expect(CLIENT_JS).toContain("navigate('#/skills')");
    expect(CLIENT_JS).not.toContain("leaveReader");
    expect(CLIENT_JS).not.toContain("captureOutputScroll");
    expect(CLIENT_JS).not.toContain("pendingScrollOutput");
  });

  test("el foco entra a la lectura y vuelve a la fila que la abrió", () => {
    expect(sourceOf("renderSkillDetail")).toContain("focus()");
    expect(sourceOf("restoreReaderFocus")).toContain("row--skill");
    expect(sourceOf("restoreReaderFocus")).toContain("focus()");
    expect(sourceOf("route")).toContain("restoreReaderFocus()");
  });
});

describe("los grupos de agentes del rail de skills son carpetas colapsables (S11)", () => {
  test("cada grupo tiene cabecera con chevron, aria-expanded y arranca cerrado", () => {
    const list = sourceOf("renderSkillList");
    expect(list).toContain("row--group");
    expect(list).toContain("aria-expanded");
    expect(list).toContain("tree__chevron");
    expect(list).toContain("dataset: { open: open ? 'true' : 'false' }");
    expect(list).toContain("state.expanded[groupKey] === true");
    expect(list).not.toContain("state.collapsed");
    expect(CLIENT_JS).not.toContain("collapsed:");
    expect(list).toContain("state.expanded[groupKey] = !open");
  });

  test("la ruta del grupo y las filas de skills sólo se muestran cuando está abierto", () => {
    const list = sourceOf("renderSkillList");
    const openAt = list.indexOf("if (open)");
    expect(openAt).toBeGreaterThan(-1);
    const closed = list.slice(0, openAt);
    const opened = list.slice(openAt);
    expect(closed).not.toContain("group__path");
    expect(closed).not.toContain("row--skill");
    expect(opened).toContain("group__path");
    expect(opened).toContain("row--skill");
    expect(opened).toContain("No hay skills acá");
  });

  test("un grupo vacío se muestra cerrado y al abrirlo conserva su mensaje", () => {
    const list = sourceOf("renderSkillList");
    expect(list).toContain("var skills = (target.skills || []).filter(");
    expect(list).toContain("if (!exists || !skills.length)");
    expect(list).toContain("'No instalado'");
  });

  test("la cabecera del grupo se estiliza como carpeta compacta del árbol", () => {
    const group = cssBlock(".row--group");
    expect(group).toContain("min-height: 34px");
    expect(cssBlock(".row--group .row__name")).toContain("text-transform: uppercase");
    expect(cssBlock(".row--group .row__meta")).toContain("border-radius: var(--shape-full)");
    expect(cssBlock(".tree__chevron[data-open='true']")).toContain("transform: rotate(90deg)");
  });

  test("abrir una skill por ruta expande su grupo para que la fila seleccionada quede visible", () => {
    const route = sourceOf("route");
    expect(route).toContain("state.expanded['skills:' + state.scope + ':'");
    expect(sourceOf("renderSkillList")).toContain("state.expanded[groupKey] === true");
  });
});

describe("la lectura de skills ocupa el panel derecho y sólo el panel scrollea", () => {
  test("el panel y el outline siguen el patrón de Specs y no inventan colores", () => {
    expect(cssBlock(".pane")).toContain("overflow-y: auto");
    expect(cssBlock(".pane")).toContain("overflow-x: hidden");
    const toc = STUDIO_CSS.slice(STUDIO_CSS.indexOf("\n.toc {\n  min-width: 0;\n  min-height: 0;\n  overflow-y: auto;"));
    expect(toc).toContain("border-left: var(--hairline-strong)");
    expect(cssBlock(".doc-head__title")).toContain("var(--text-headline-medium)");
    expect(cssBlock(".doc")).toContain("max-width: 880px");
    expect(cssBlock(".filelist")).toContain("max-width: 880px");
    expect(cssBlock(".doc-head__title")).not.toMatch(/#[0-9a-f]{3,8}/i);
  });
});
