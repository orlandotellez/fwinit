import { CLIENT_JS } from './client.js';
import { STUDIO_CSS } from './styles.js';
import { TOKENS_CSS } from './tokens.js';
import type { StudioInstallInfo } from '../types.js';

export interface StudioDocumentOptions {
  version: string;
  projectRoot: string;
  /** Home directory, so the client can shorten absolute paths to `~/…`. */
  home?: string;
  /** What the install action can offer, resolved by the server at start. */
  install?: StudioInstallInfo;
  /**
   * Token the client must echo on `POST /api/skills/install`. It travels in the
   * document on purpose: a page from another origin can reach loopback, but it
   * cannot read this HTML, so it cannot obtain the token.
   */
  installToken?: string;
}

/**
 * Theme bootstrap, identical in behaviour to the landing page: apply the stored
 * choice before first paint so the studio never flashes the wrong theme.
 */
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
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23A62B27'/%3E%3Ctext x='16' y='22' font-family='monospace' font-size='16' font-weight='700' fill='%23FFFFFF' text-anchor='middle'%3ES%3C/text%3E%3C/svg%3E";

/** Full HTML document served at `/`. Copy is Spanish: it is the product's language. */
export function renderStudioHtml(options: StudioDocumentOptions): string {
  const meta = JSON.stringify({
    version: options.version,
    projectRoot: options.projectRoot,
    home: options.home ?? '',
    install: options.install,
    installToken: options.installToken
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark light" />
<meta name="robots" content="noindex, nofollow" />
<title>fwinit studio</title>
<meta name="description" content="Vista local de las skills instaladas para opencode, pi y Gentle Shell, y de las specs de este proyecto." />
<link rel="icon" href="${FAVICON}" />
<script>${THEME_BOOTSTRAP}</script>
<style>${TOKENS_CSS}</style>
<style>${STUDIO_CSS}</style>
</head>
<body>
<a class="skip" href="#main">Saltar al contenido</a>
<header class="topbar">
  <div class="topbar__inner">
    <a class="brand" href="#/specs" aria-label="fwinit studio, inicio">
      <span class="ascii-logo">
        <span class="visually-hidden">fwinit</span>
        <pre class="ascii-logo__art" aria-hidden="true">${escapeHtml(ASCII_LOGO)}</pre>
      </span>
      <span class="brand__div" aria-hidden="true">/</span>
      <span class="brand__page">studio</span>
      <span class="badge badge--version">v${escapeHtml(options.version)}</span>
    </a>
    <nav class="tabs" aria-label="Secciones">
      <button type="button" class="tab" role="tab" data-view="specs" aria-selected="true">
        Specs <span class="tab__count" data-count="specs">—</span>
      </button>
      <button type="button" class="tab" role="tab" data-view="skills" aria-selected="false">
        Skills <span class="tab__count" data-count="skills">—</span>
      </button>
    </nav>
    <div class="topbar__actions">
      <button type="button" class="btn btn--icon theme-toggle" data-theme-toggle aria-pressed="false" aria-label="Cambiar al tema claro">
        ${ICON.moon}${ICON.sun}
      </button>
      <button type="button" class="btn btn--icon nav-toggle" data-drawer-toggle aria-expanded="false" aria-label="Abrir navegación">
        <span class="nav-bars" aria-hidden="true"><span></span><span></span><span></span></span>
      </button>
    </div>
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
    <aside class="toc" data-toc aria-label="En esta página">
      <p class="toc__title">En esta página</p>
      <div class="toc__list" data-toc-list></div>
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
      <div class="rail__runs" data-run-history aria-label="Ejecuciones">
        <p class="loading">Leyendo el historial…</p>
      </div>
    </aside>
    <section class="pane" data-detail="skills">
      <p class="loading">Leyendo las skills instaladas…</p>
    </section>
  </section>

  <!-- La lectura de la skill es una página del router por hash, no un modal:
       ocupa todo el marco y sólo su contenido scrollea (S19). -->
  <section class="view view--reader" data-view-panel="reader" data-active="false" aria-label="Lectura de la skill">
    <div class="reader" data-reader>
      <p class="loading">Leyendo la skill…</p>
    </div>
  </section>
</main>

<footer class="statusbar">
  <span class="statusbar__dot" aria-hidden="true">●</span>
  <span class="statusbar__item" data-status-root title="">${escapeHtml(options.projectRoot)}</span>
  <span class="statusbar__spacer"></span>
  <span class="statusbar__item" data-status-counts></span>
  <span class="statusbar__item statusbar__hint"><kbd>/</kbd> filtrar · <kbd>1</kbd><kbd>2</kbd> vista · <kbd>t</kbd> tema</span>
</footer>

<script type="application/json" id="studio-meta">${meta}</script>
<script>${CLIENT_JS}</script>
</body>
</html>
`;
}
