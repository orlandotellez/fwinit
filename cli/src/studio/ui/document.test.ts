/** Contract of the inline studio document: shell markup, brand, theme, read-only scope and no agent wiring. */
import { describe, expect, test } from "bun:test";
import { renderStudioHtml } from "./document.js";
import { CLIENT_JS } from "./client.js";
import { TOKENS_CSS } from "./tokens.js";
import { STUDIO_CSS } from "./styles.js";

describe("studio document", () => {
  const html = renderStudioHtml({ version: "1.2.3", projectRoot: "/tmp/demo" });

  test("renders the mobile navigation controls", () => {
    expect(html).toContain("data-drawer-toggle");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("data-drawer-scrim");
    expect(html).toContain("nav-bars");
  });

  test("opens on Specs, with the tab and the panel in agreement", () => {
    expect(html).toContain('data-view="specs" aria-selected="true"');
    expect(html).toContain('data-view-panel="specs" data-active="true"');
    expect(html).toContain('data-view-panel="skills" data-active="false"');
  });

  test("the client owns the drawer wiring", () => {
    expect(CLIENT_JS).toContain("function setDrawer(");
    expect(CLIENT_JS).toContain("closeDrawer();");
    expect(CLIENT_JS).toContain("body.dataset.drawer = 'open'");
  });

  test("starts the skills view on the project scope, with globals one click away", () => {
    expect(html).toContain('data-scope="project" aria-pressed="true"');
    expect(html).toContain('data-scope="global" aria-pressed="false"');
    expect(CLIENT_JS).toContain("scope: 'project'");
    expect(CLIENT_JS).toContain("function setScope(");
  });

  test("la marca muestra el logo ASCII de FWINIT con su badge de versión y sin fuentes remotas", () => {
    expect(html).toContain('class="ascii-logo"');
    expect(html).toContain('class="ascii-logo__art"');
    expect(html).toContain('<span class="visually-hidden">fwinit</span>');
    for (const line of [
      "███████╗ ██╗    ██╗ ██╗ ███╗   ██╗ ██╗ ████████╗",
      "██╔════╝ ██║    ██║ ██║ ████╗  ██║ ██║ ╚══██╔══╝",
      "█████╗   ██║ █╗ ██║ ██║ ██╔██╗ ██║ ██║    ██║   ",
      "██╔══╝   ██║███╗██║ ██║ ██║╚██╗██║ ██║    ██║   ",
      "██║      ╚███╔███╔╝ ██║ ██║ ╚████║ ██║    ██║   ",
      "╚═╝       ╚══╝╚══╝  ╚═╝ ╚═╝  ╚═══╝ ╚═╝    ╚═╝   ",
    ]) {
      expect(html).toContain(line);
    }
    const brand = html.slice(html.indexOf('<a class="brand"'), html.indexOf('</a>', html.indexOf('<a class="brand"')));
    expect(brand).toContain('badge badge--version');
    expect(brand).toContain('v1.2.3');
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("fonts.gstatic.com");
    expect(html).toContain("system-ui");
    expect(html).toContain("ui-monospace");
  });

  test("el favicon usa la paleta roja y la F en ASCII", () => {
    expect(html).toContain("%23A62B27");
    expect(html).toContain("%23FFD8D3");
    expect(html).toContain("tspan");
    expect(html).toContain("%E2%96%88");
    expect(html).not.toContain("%238aa2ff");
    expect(html).not.toContain("%2316203a");
  });

  test("los tokens son MD3 rojo fijo con fallback de preferencia del sistema", () => {
    expect(TOKENS_CSS).toContain("--primary: #A62B27");
    expect(TOKENS_CSS).toContain("--primary: #FFAFA5");
    expect(TOKENS_CSS).toContain('data-theme="dark"');
    expect(TOKENS_CSS).toContain("@media (prefers-color-scheme: dark)");
    expect(TOKENS_CSS).not.toContain("data-color");
    expect(TOKENS_CSS).not.toContain("#8aa2ff");
  });

  test("el estado vacío lleva su ícono tonal", () => {
    expect(CLIENT_JS).toContain("empty__icon");
  });

  test("el studio es de solo lectura: sin token, sin agente, sin ejecución ni instalación", () => {
    expect(html).not.toContain("installToken");
    expect(html).not.toContain('"install"');
    expect(html).not.toContain("data-run-history");
    expect(html).not.toContain("data-run-panel");
    expect(html).not.toContain("data-view-panel=\"reader\"");
    expect(html).not.toContain("data-reader");
    expect(html).not.toContain("view--reader");
    for (const forbidden of [
      "/api/skills/install",
      "/api/skills/run",
      "/api/skills/runs",
      "/api/skills/models",
      "meta.installToken",
      "function postJson(",
      "function canInstall(",
      "function renderRunBlock(",
      "function renderInstall(",
      "function startRun(",
      "Ejecutar skill",
      "Instalar en los agentes",
      "Leer skill",
      "data-run-prompt",
      "data-run-agent",
      "data-run-cancel",
      "data-run-model",
      "data-skill-read",
      "Historial",
    ]) {
      expect(CLIENT_JS).not.toContain(forbidden);
    }
    expect(TOKENS_CSS).not.toContain("--syn-");
  });

  test("ambas vistas exponen su propio outline de secciones", () => {
    expect(html).toContain('data-toc-list="specs"');
    expect(html).toContain('data-toc-list="skills"');
  });

  test("la tab Design muestra su contador y el panel de galerías", () => {
    expect(html).toContain('data-view="design"');
    expect(html).toContain('data-count="design"');
    expect(html).toContain('data-view-panel="design"');
    expect(html).toContain("Design");
    expect(html).toContain("frame-src 'self'");
    expect(CLIENT_JS).toContain("/api/design");
    expect(CLIENT_JS).toContain("/api/design/gallery?system=");
    expect(CLIENT_JS).not.toContain("/api/design/asset");
    expect(CLIENT_JS).toContain("iframe");
    expect(CLIENT_JS).toContain("Ver galería");
    expect(CLIENT_JS).toContain("Abrir en pestaña nueva");
  });

  test("el rail de Design separa el sistema del proyecto y el catálogo del repo", () => {
    expect(html).toContain("data-design-project-group");
    expect(html).toContain("Sistemas de diseño");
    expect(CLIENT_JS).toContain("Este proyecto");
    expect(CLIENT_JS).toContain("#/design/proyecto/");
    expect(CLIENT_JS).toContain("parts[1] === 'proyecto'");
    expect(CLIENT_JS).toContain("Ver sistema del proyecto");
    expect(CLIENT_JS).toContain("Volver a los sistemas");
    expect(CLIENT_JS).toContain("/design-project/");
    expect(CLIENT_JS).toContain("Este proyecto no tiene ningún sistema de diseño");
  });

  test("elegir una skill en la lista la abre en el panel derecho de la vista Skills", () => {
    const list = CLIENT_JS.slice(
      CLIENT_JS.indexOf("function renderSkillList("),
      CLIENT_JS.indexOf("function selectedSkill(")
    );
    expect(list).toContain("openReader(skill)");
    expect(list).not.toContain("skillHash(");
    expect(CLIENT_JS).toContain("function openReader(");
    expect(CLIENT_JS).toContain("navigate(readerHash(skill.target, skill.scope, skill.name))");
    expect(CLIENT_JS).toContain("'#/leer/'");
    expect(CLIENT_JS).not.toContain("renderReader(");
    expect(CLIENT_JS).toContain("ensureSkillDoc(");
  });

  test("la lectura de skills es una ruta hash sin botón Regresar ni diálogo", () => {
    expect(CLIENT_JS).toContain("first === 'leer'");
    expect(CLIENT_JS).not.toContain("'\u2190 Regresar'");
    expect(CLIENT_JS).not.toContain("data-reader-back");
    expect(CLIENT_JS).toContain("window.addEventListener('hashchange', route)");
    expect(CLIENT_JS).not.toContain("showModal");
    expect(html).not.toContain("<dialog");
  });
});

describe("studio project design defaults and centered tabs", () => {
  test("la tab Design abre el sistema del proyecto por defecto y el catálogo queda en #/design/todos", () => {
    expect(CLIENT_JS).toContain("parts[1] === 'todos'");
    expect(CLIENT_JS).toContain("!state.designCatalog && !state.designSystem && defaultProject");
    expect(CLIENT_JS).toContain("#/design/todos");
  });

  test("los tabs del topbar van a la derecha con el icono de tema a su izquierda", () => {
    expect(STUDIO_CSS).toContain('grid-template-areas: "brand actions tabs"');
    expect(STUDIO_CSS).toContain("grid-template-columns: minmax(0, 1fr) auto auto");
    expect(STUDIO_CSS).toContain("grid-area: actions;");
    expect(STUDIO_CSS).toContain("grid-area: tabs;");
  });
});

describe("studio design cards preview", () => {
  test("cada card del catálogo incluye una preview en vivo de la galería", () => {
    expect(CLIENT_JS).toContain("designCardPreview(designGalleryUrl(system.id)");
    expect(CLIENT_JS).toContain("designCardPreview(designProjectUrl(system.id)");
    expect(CLIENT_JS).toContain("design-card__frame");
    expect(STUDIO_CSS).toContain(".design-card__media");
    expect(STUDIO_CSS).toContain("aspect-ratio: 16 / 10");
  });
});

describe("studio design empty project state", () => {
  test("muestra que el proyecto no tiene ningún sistema de diseño y mantiene el catálogo", () => {
    expect(CLIENT_JS).toContain("Este proyecto no tiene ningún sistema de diseño");
    expect(CLIENT_JS).toContain("Sin sistema de diseño");
    expect(CLIENT_JS).not.toContain("no tiene design-system/ todavía");
    expect(CLIENT_JS).toContain("function projectSystemDir");
    expect(CLIENT_JS).toContain("'design/design-system/'");
    expect(STUDIO_CSS).toContain(".design-hint__title");
    expect(STUDIO_CSS).toContain(".rail__empty");
  });
});

describe("studio mobile navigation select", () => {
  const html = renderStudioHtml({ version: "1.2.3", projectRoot: "/tmp/demo" });

  test("en mobile la navegación es un select a la izquierda y el menú hamburguesa a la derecha", () => {
    expect(html).toContain("data-view-select");
    expect(html).toContain('class="view-select"');
    expect(html).toContain('<option value="specs">Specs</option>');
    expect(html).toContain('<option value="skills">Skills</option>');
    expect(html).toContain('<option value="design">Design</option>');
    expect(CLIENT_JS).toContain("data-view-select");
    expect(CLIENT_JS).toContain("navigate('#/' + viewSelect.value)");
    expect(CLIENT_JS).toContain("viewSelect.value !== state.view");
    expect(STUDIO_CSS).toContain("grid-template-areas: \"select actions\"");
    expect(STUDIO_CSS).toContain(".view-select-wrap");
    expect(STUDIO_CSS).toContain(".view-select:focus-visible");
  });
});
