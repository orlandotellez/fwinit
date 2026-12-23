/** Inline HTML document for the read-only studio: shell, brand, theme bootstrap, view rails and reader host. */
import { CLIENT_JS } from './client.js';
import { STUDIO_CSS } from './styles.js';
import { TOKENS_CSS } from './tokens.js';

export interface StudioDocumentOptions {
  version: string;
  projectRoot: string;
  home?: string;
}

const THEME_BOOTSTRAP = `(function(){try{var t=localStorage.getItem('fwinit:theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

const ICON = {
  search:
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/></svg>',
  moon:
    '<svg class="icon-moon" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M13.2 9.4A5.6 5.6 0 0 1 6.6 2.8a5.6 5.6 0 1 0 6.6 6.6Z"/></svg>',
  sun:
    '<svg class="icon-sun" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="8" cy="8" r="3.2"/><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.05 3.05l1.13 1.13M11.82 11.82l1.13 1.13M12.95 3.05l-1.13 1.13M4.18 11.82l-1.13 1.13"/></svg>',
} as const;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ASCII_LOGO = [
  '███████╗ ██╗    ██╗ ██╗ ███╗   ██╗ ██╗ ████████╗',
  '██╔════╝ ██║    ██║ ██║ ████╗  ██║ ██║ ╚══██╔══╝',
  '█████╗   ██║ █╗ ██║ ██║ ██╔██╗ ██║ ██║    ██║   ',
  '██╔══╝   ██║███╗██║ ██║ ██║╚██╗██║ ██║    ██║   ',
  '██║      ╚███╔███╔╝ ██║ ██║ ╚████║ ██║    ██║   ',
  '╚═╝       ╚══╝╚══╝  ╚═╝ ╚═╝  ╚═══╝ ╚═╝    ╚═╝   '
].join('\n');

const FAVICON =
  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%23FFD8D3'/><rect x='0.5' y='0.5' width='31' height='31' rx='7.5' fill='none' stroke='%23A62B27'/><text x='16' y='7.1' font-family='ui-monospace,SFMono-Regular,Menlo,Consolas,monospace' font-size='4.5' font-weight='700' fill='%233D0001' text-anchor='middle'><tspan x='16' dy='0'>%E2%96%88%E2%96%88%E2%96%88%E2%96%88%E2%96%88%E2%96%88%E2%95%97</tspan><tspan x='16' dy='4.5'>%E2%96%88%E2%96%88%E2%95%94%E2%95%90%E2%95%90%E2%95%9D</tspan><tspan x='16' dy='4.5'>%E2%96%88%E2%96%88%E2%96%88%E2%96%88%E2%95%97</tspan><tspan x='16' dy='4.5'>%E2%96%88%E2%96%88%E2%95%94%E2%95%90%E2%95%9D</tspan><tspan x='16' dy='4.5'>%E2%96%88%E2%96%88%E2%95%91</tspan><tspan x='16' dy='4.5'>%E2%95%9A%E2%95%90%E2%95%9D</tspan></text></svg>";

export function renderStudioHtml(options: StudioDocumentOptions): string {
  const meta = JSON.stringify({
    version: options.version,
    projectRoot: options.projectRoot,
    home: options.home ?? ''
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark light" />
<meta name="robots" content="noindex, nofollow" />
<title>fwinit studio</title>
<meta name="description" content="Visor local de solo lectura de las skills instaladas para opencode, pi y Gentle Shell, y de las specs de este proyecto." />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; img-src 'self' data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-src 'self'" />
<link rel="icon" href="${FAVICON}" />
<script>${THEME_BOOTSTRAP}</script>
<style>${TOKENS_CSS}</style>
<style>${STUDIO_CSS}</style>
</head>
<body>
<a class="skip" href="#main">Saltar al contenido</a>
<header class="topbar">
  <div class="topbar__inner">
    <a class="brand" href="#/projects" aria-label="Ir a proyectos">
      <span class="ascii-logo">
        <span class="visually-hidden">fwinit</span>
        <pre class="ascii-logo__art" aria-hidden="true">${escapeHtml(ASCII_LOGO)}</pre>
      </span>
      <span class="brand__div" aria-hidden="true">/</span>
      <span class="brand__page">studio</span>
      <span class="badge badge--version">v${escapeHtml(options.version)}</span>
    </a>
    <div class="view-select-wrap">
      <label class="visually-hidden" for="view-select">Sección</label>
      <select class="view-select" id="view-select" data-view-select aria-label="Sección">
        <option value="specs">Specs</option>
        <option value="skills">Skills</option>
        <option value="design">Design</option>
      </select>
    </div>
    <div class="topbar__actions">
      <button type="button" class="btn btn--icon theme-toggle" data-theme-toggle aria-pressed="false" aria-label="Cambiar al tema claro">
        ${ICON.moon}${ICON.sun}
      </button>
      <button type="button" class="btn btn--icon nav-toggle" data-drawer-toggle aria-expanded="false" aria-label="Abrir navegación">
        <span class="nav-bars" aria-hidden="true"><span></span><span></span><span></span></span>
      </button>
    </div>
    <nav class="tabs" aria-label="Secciones">
      <button type="button" class="tab" role="tab" data-view="specs" aria-selected="true">
        Specs <span class="tab__count" data-count="specs">—</span>
      </button>
      <button type="button" class="tab" role="tab" data-view="skills" aria-selected="false">
        Skills <span class="tab__count" data-count="skills">—</span>
      </button>
      <button type="button" class="tab" role="tab" data-view="design" aria-selected="false">
        Design <span class="tab__count" data-count="design">—</span>
      </button>
    </nav>
  </div>
</header>

<div class="drawer-scrim" data-drawer-scrim hidden></div>

<main id="main" class="shell">
  <section class="view view--specs" data-view-panel="specs" data-active="true" aria-label="Specs del proyecto">
    <aside class="rail">
      <div class="rail__head">
        <div class="field">
          ${ICON.search}
          <input class="field__input" type="search" data-search="specs" placeholder="Filtrar specs" aria-label="Filtrar specs" autocomplete="off" spellcheck="false" />
          <kbd>/</kbd>
        </div>
      </div>
      <div class="rail__body" data-list="specs">
        <p class="loading">Buscando specs/…</p>
      </div>
    </aside>
    <section class="pane" data-detail="specs">
      <p class="loading">Buscando specs/…</p>
    </section>
    <aside class="toc" data-toc="specs" aria-label="En esta página">
      <p class="toc__title">En esta página</p>
      <div class="toc__list" data-toc-list="specs"></div>
    </aside>
  </section>

  <section class="view view--skills" data-view-panel="skills" data-active="false" aria-label="Skills instaladas">
    <aside class="rail">
      <div class="rail__head">
        <div class="field">
          ${ICON.search}
          <input class="field__input" type="search" data-search="skills" placeholder="Filtrar skills" aria-label="Filtrar skills" autocomplete="off" spellcheck="false" />
          <kbd>/</kbd>
        </div>
        <div class="segmented" role="group" aria-label="Alcance">
          <button type="button" data-scope="project" aria-pressed="true">Proyecto</button>
          <button type="button" data-scope="global" aria-pressed="false">Globales</button>
        </div>
      </div>
      <div class="rail__body" data-list="skills">
        <p class="loading">Leyendo las skills instaladas…</p>
      </div>
    </aside>
    <section class="pane" data-detail="skills">
      <p class="loading">Leyendo las skills instaladas…</p>
    </section>
    <aside class="toc" data-toc="skills" aria-label="En esta página">
      <p class="toc__title">En esta página</p>
      <div class="toc__list" data-toc-list="skills"></div>
    </aside>
  </section>

  <section class="view view--design" data-view-panel="design" data-active="false" data-design-stage="ver" aria-label="Sistemas de diseño">
    <aside class="rail">
      <div class="rail__head">
        <p class="rail__title">Design</p>
        <p class="rail__hint" data-design-summary>—</p>
        <div class="segmented design-mode-switch" role="tablist" aria-label="Modo de Design" data-design-mode-switch>
          <button type="button" role="tab" data-design-mode-button="ver" aria-selected="true" aria-pressed="true">Ver</button>
          <button type="button" role="tab" data-design-mode-button="editor" aria-selected="false" aria-pressed="false">Editor</button>
        </div>
      </div>
      <div class="rail__body">
        <div class="rail__group" data-design-project-group hidden></div>
        <div class="rail__section" data-design-mine-group>
          <div class="rail__section-head">
            <p class="rail__section-title">Mis diseños</p>
            <button type="button" class="rail__action" data-design-rail-new aria-label="Crear nuevo diseño">+ Nuevo</button>
          </div>
          <div data-list="designs">
            <p class="loading">Leyendo mis diseños…</p>
          </div>
        </div>
        <div class="rail__section">
          <p class="rail__section-title">Sistemas de diseño</p>
          <div data-list="design">
            <p class="loading">Leyendo los sistemas de diseño…</p>
          </div>
        </div>
      </div>
    </aside>
    <section class="pane pane--design" data-detail="design">
      <p class="loading">Leyendo los sistemas de diseño…</p>
    </section>
    <section class="design-editor" data-design-editor hidden aria-label="Editor de diseños">
      <div class="design-editor__toolbar" data-editor-toolbar></div>
      <div class="design-editor__body">
        <aside class="design-editor__panel design-editor__left" data-editor-left aria-label="Navegación del diseño"></aside>
        <div class="design-editor__canvas-area" data-editor-canvas-area></div>
      </div>
    </section>
  </section>

  <section class="view view--projects" data-view-panel="projects" data-active="false" aria-label="Proyectos">
    <div class="projects-pane" data-projects-host>
      <p class="loading">Leyendo los proyectos…</p>
    </div>
  </section>
</main>

<footer class="statusbar">
  <span class="statusbar__dot" aria-hidden="true">●</span>
  <span class="statusbar__item" data-status-root title="">${escapeHtml(options.projectRoot)}</span>
  <span class="statusbar__spacer"></span>
  <span class="statusbar__item" data-status-counts></span>
</footer>

<script type="application/json" id="studio-meta">${meta}</script>
<script>${CLIENT_JS}</script>
</body>
</html>
`;
}
