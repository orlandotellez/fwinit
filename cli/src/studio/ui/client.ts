/** Browser client for the read-only studio: specs tree and reader, skills rail and skill detail pane. */
export const CLIENT_JS = `
(function () {
  'use strict';

  var THEME_KEY = 'fwinit:theme';
  var DESIGN_LAST_KEY = 'fwinit:studio:last-design';
  var metaEl = document.getElementById('studio-meta');
  var meta = metaEl ? JSON.parse(metaEl.textContent || '{}') : {};

  var state = {
    view: 'specs',
    reading: false,
    returnFromReader: false,
    returnSkillKey: null,
    focusSkill: false,
    scope: 'project',
    skillKey: null,
    specPath: null,
    loadedSkillKey: null,
    skillDocLoading: null,
    skillFiles: null,
    skillFile: null,
    skillFileError: null,
    filter: { skills: '', specs: '' },
    skills: null,
    specs: null,
    design: null,
    designError: null,
    designSystem: null,
    designCatalog: false,
    designProjectSystem: null,
    designProjectDashboard: null,
    designMode: 'ver',
    designEditorSlug: null,
    designs: null,
    designsError: null,
    designsLoading: false,
    designsPromise: null,
    designsActionError: null,
    designNewOpen: false,
    designNewError: null,
    designNewBusy: false,
    designNewEscBound: false,
    editor: null,
    doc: null,
    expanded: {},
    drawerOpen: false,
    tocLinks: { specs: [], skills: [] }
  };

  function q(sel, root) {
    return (root || document).querySelector(sel);
  }

  function qa(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function el(tag, props, children) {
    var node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (key) {
        var value = props[key];
        if (value === undefined || value === null || value === false) return;
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = String(value);
        else if (key === 'dataset') {
          Object.keys(value).forEach(function (dataKey) {
            node.dataset[dataKey] = String(value[dataKey]);
          });
        } else if (key.indexOf('on') === 0 && typeof value === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (key === 'html') {
          node.innerHTML = value;
        } else {
          node.setAttribute(key, String(value));
        }
      });
    }
    (children || []).forEach(function (child) {
      if (child === null || child === undefined || child === false) return;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  function fmtBytes(bytes) {
    if (typeof bytes !== 'number' || !isFinite(bytes)) return '—';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '—';
    var pad = function (value) { return String(value).padStart(2, '0'); };
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function fmtDesignDate(iso) {
    if (!iso) return '—';
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '—';
    try {
      if (typeof date.toLocaleDateString === 'function') {
        var day = date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
        var time = date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
        if (day) return day + ', ' + time;
      }
    } catch (error) {}
    return fmtDate(iso);
  }

  function readLastDesignSlug() {
    try {
      var value = localStorage.getItem(DESIGN_LAST_KEY);
      return value && value.trim() ? value.trim() : null;
    } catch (error) {
      return null;
    }
  }

  function rememberLastDesignSlug(slug) {
    if (!slug) return;
    try { localStorage.setItem(DESIGN_LAST_KEY, String(slug)); } catch (error) {}
  }

  function clearLastDesignSlug() {
    try { localStorage.removeItem(DESIGN_LAST_KEY); } catch (error) {}
  }

  function shortPath(path) {
    var home = meta.home || '';
    if (home && path.indexOf(home) === 0) return '~' + path.slice(home.length);
    return path;
  }

  function copyValue(value, button) {
    var run = function () {
      var done = function () {
        if (!button) return;
        var previous = button.getAttribute('data-label') || button.textContent;
        button.setAttribute('data-label', previous);
        button.setAttribute('data-copied', 'true');
        button.textContent = 'Copiado';
        setTimeout(function () {
          button.removeAttribute('data-copied');
          button.textContent = previous;
        }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done, function () {});
        return;
      }
      var area = el('textarea', { style: 'position:fixed;opacity:0' });
      area.value = value;
      document.body.appendChild(area);
      area.select();
      try { document.execCommand('copy'); done(); } catch (error) {}
      document.body.removeChild(area);
    };
    run();
  }

  function copyButton(label, value) {
    return el('button', {
      type: 'button',
      class: 'btn',
      'aria-label': 'Copiar ' + label,
      text: label,
      onclick: function (event) { copyValue(value, event.currentTarget); }
    });
  }

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function currentTheme() {
    var stored = document.documentElement.dataset.theme;
    if (stored === 'light' || stored === 'dark') return stored;
    return systemTheme();
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch (error) {}
    var button = q('[data-theme-toggle]');
    if (!button) return;
    var isLight = theme === 'light';
    button.setAttribute('aria-pressed', isLight ? 'true' : 'false');
    button.setAttribute('aria-label', isLight ? 'Cambiar al tema oscuro' : 'Cambiar al tema claro');
  }

  function toggleTheme() {
    applyTheme(currentTheme() === 'light' ? 'dark' : 'light');
  }

  function setDrawer(open, options) {
    state.drawerOpen = open === true;
    if (state.drawerOpen) document.body.dataset.drawer = 'open';
    else delete document.body.dataset.drawer;

    var toggle = q('[data-drawer-toggle]');
    if (toggle) {
      toggle.setAttribute('aria-expanded', state.drawerOpen ? 'true' : 'false');
      toggle.setAttribute('aria-label', state.drawerOpen ? 'Cerrar navegación' : 'Abrir navegación');
    }
    var scrim = q('[data-drawer-scrim]');
    if (scrim) scrim.hidden = !state.drawerOpen;

    if (state.drawerOpen) {
      var input = q('[data-search="' + state.view + '"]');
      if (input) input.focus();
    } else if (options && options.restoreFocus && toggle) {
      toggle.focus();
    }
  }

  function closeDrawer(options) {
    if (!state.drawerOpen) return;
    setDrawer(false, options);
  }

  function fetchJson(url) {
    return fetch(url, { headers: { accept: 'application/json' } }).then(function (response) {
      if (response.ok) return response.json();
      return response.json().catch(function () { return {}; }).then(function (body) {
        var error = new Error(body.error || 'La solicitud falló (' + response.status + ')');
        error.status = response.status;
        throw error;
      });
    });
  }

  function requestJson(url, options) {
    var opts = options || {};
    var method = opts.method || 'GET';
    var headers = { accept: 'application/json' };
    var init = { method: method, headers: headers };
    if (method !== 'GET' && method !== 'HEAD') {
      headers['content-type'] = 'application/json';
      init.body = JSON.stringify(opts.body === undefined ? {} : opts.body);
    }
    return fetch(url, init).then(function (response) {
      return response.text().then(function (text) {
        var body = {};
        if (text) {
          try { body = JSON.parse(text); } catch (error) { body = { error: text }; }
        }
        if (!response.ok) {
          var failure = new Error(body && body.error ? body.error : 'La solicitud falló (' + response.status + ')');
          failure.status = response.status;
          failure.code = body && body.code ? body.code : null;
          failure.body = body;
          throw failure;
        }
        return body;
      });
    });
  }

  function loadSkills() {
    if (state.skills) return Promise.resolve(state.skills);
    return fetchJson('/api/skills').then(function (data) {
      state.skills = data;
      return data;
    });
  }

  function loadSpecs() {
    if (state.specs) return Promise.resolve(state.specs);
    return fetchJson('/api/specs').then(function (data) {
      state.specs = data;
      return data;
    });
  }

  function loadDesign() {
    if (state.design) return Promise.resolve(state.design);
    return fetchJson('/api/design').then(function (data) {
      state.design = data;
      state.designError = null;
      return data;
    }, function (error) {
      state.designError = error;
      throw error;
    });
  }

  function route() {
    var raw = (location.hash || '#/specs').replace(/^#\\/?/, '');
    var parts = raw.split('/').map(function (part) {
      try { return decodeURIComponent(part); } catch (error) { return part; }
    });
    var wasReading = state.reading;
    var prevScope = state.scope;
    var prevKey = state.skillKey;
    var first = parts[0] || '';
    state.reading = false;
    if (first === 'leer' || first === 'skills') {
      state.view = 'skills';
      if (parts.length >= 4) {
        state.scope = parts[1] === 'project' ? 'project' : 'global';
        state.skillKey = parts.slice(2).join('/');
        state.expanded['skills:' + state.scope + ':' + state.skillKey.split('/')[0]] = true;
        syncScopeButtons();
      } else {
        state.skillKey = null;
      }
      state.reading = first === 'leer' || parts.length >= 4;
    } else if (first === 'design') {
      state.view = 'design';
      if (parts[1] === 'editor') {
        state.designMode = 'editor';
        state.designEditorSlug = parts[2] || null;
        state.designCatalog = false;
        state.designProjectSystem = null;
        state.designProjectDashboard = null;
        state.designSystem = null;
      } else {
        state.designMode = 'ver';
        state.designEditorSlug = null;
        if (parts[1] === 'proyecto') {
          state.designCatalog = false;
          state.designProjectSystem = parts[2] || null;
          state.designProjectDashboard = parts[3] || null;
          state.designSystem = null;
        } else if (parts[1] === 'todos') {
          state.designCatalog = true;
          state.designProjectSystem = null;
          state.designProjectDashboard = null;
          state.designSystem = null;
        } else if (parts[1] === 'ver' || !parts[1]) {
          state.designCatalog = false;
          state.designProjectSystem = null;
          state.designProjectDashboard = null;
          state.designSystem = null;
        } else {
          state.designCatalog = false;
          state.designProjectSystem = null;
          state.designProjectDashboard = null;
          state.designSystem = parts[1] || null;
        }
      }
    } else {
      state.view = 'specs';
      var nextPath = parts.slice(1).join('/') || null;
      if (state.doc && state.doc.path !== nextPath) state.doc = null;
      state.specPath = nextPath;
    }
    if (state.reading && state.skillKey && (!wasReading || prevScope !== state.scope || prevKey !== state.skillKey)) {
      state.focusSkill = true;
    }
    if (!(state.view === 'design' && state.designMode === 'editor') && state.editor) {
      state.editor = null;
    }
    if (wasReading && !state.reading) {
      state.returnFromReader = true;
      if (prevKey) {
        var prevParts = prevKey.split('/');
        state.returnSkillKey = prevParts[0] + '/' + prevScope + '/' + prevParts.slice(1).join('/');
        state.expanded['skills:' + prevScope + ':' + prevParts[0]] = true;
      }
    }
    render();
    if (state.view === 'specs') loadSpecDoc();
    if (state.view === 'design' && state.designMode === 'editor') {
      if (state.designEditorSlug) {
        state.designNewOpen = false;
        state.designNewError = null;
        ensureDesignEditorLoaded(state.designEditorSlug);
      } else {
        loadDesigns(true).then(refreshDesignViews, refreshDesignViews);
      }
    } else if (state.view === 'design' && !state.designs && !state.designsError) {
      loadDesigns().then(refreshDesignViews, refreshDesignViews);
    }
    restoreReaderFocus();
  }

  function navigate(hash) {
    closeDrawer();
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function readerHash(target, scope, name) {
    return '#/leer/' + scope + '/' + encodeURIComponent(target) + '/' + encodeURIComponent(name);
  }

  function specHash(path) {
    return '#/specs/' + path.split('/').map(encodeURIComponent).join('/');
  }

  function designEditorFailed() {
    var ed = state.editor;
    return !!(ed && state.designEditorSlug && ed.slug === state.designEditorSlug && ed.loadError);
  }

  function designStage() {
    if (state.view !== 'design') return 'ver';
    if (state.designMode !== 'editor') return 'ver';
    if (!state.designEditorSlug) return 'picker';
    if (designEditorFailed()) return 'picker';
    return 'editor';
  }

  function syncShell() {
    qa('[data-view]').forEach(function (tab) {
      tab.setAttribute('aria-selected', tab.dataset.view === state.view ? 'true' : 'false');
    });
    var viewSelect = q('[data-view-select]');
    if (viewSelect && viewSelect.value !== state.view) {
      viewSelect.value = state.view;
    }
    qa('[data-view-panel]').forEach(function (panel) {
      panel.dataset.active = panel.dataset.viewPanel === state.view ? 'true' : 'false';
    });
    var designPanel = q('[data-view-panel="design"]');
    var stage = designStage();
    if (designPanel) {
      designPanel.dataset.designMode = state.view === 'design' ? state.designMode : 'ver';
      designPanel.dataset.designStage = stage;
    }
    document.body.dataset.editor = state.view === 'design' && state.designMode === 'editor' ? 'true' : 'false';
    qa('[data-design-mode-button]').forEach(function (button) {
      var active = state.view === 'design' && button.dataset.designModeButton === state.designMode;
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    var editorHost = q('[data-design-editor]');
    if (editorHost) editorHost.hidden = stage !== 'editor';
    var skillsCount = q('[data-count="skills"]');
    var specsCount = q('[data-count="specs"]');
    var designCount = q('[data-count="design"]');
    if (skillsCount && state.skills) {
      skillsCount.textContent = String(state.skills.totals.global + state.skills.totals.project);
    }
    if (specsCount && state.specs) {
      specsCount.textContent = String(state.specs.totals.files);
    }
    if (designCount && state.design) {
      designCount.textContent = state.design.available ? String((state.design.systems || []).length) : '0';
    }
    var counts = q('[data-status-counts]');
    if (counts) {
      var bits = [];
      if (state.skills) bits.push(state.skills.totals.global + ' skills globales');
      if (state.skills) bits.push(state.skills.totals.project + ' skills del proyecto');
      if (state.specs) bits.push(state.specs.totals.files + ' archivos de specs');
      counts.textContent = bits.join(' · ');
      counts.title = bits.join(' · ');
    }
    var root = q('[data-status-root]');
    if (root) {
      root.textContent = shortPath(meta.projectRoot || '');
      root.title = meta.projectRoot || '';
    }
  }

  function emptyState(options) {
    var icon = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h7l5 5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M13 3.5V9h5"/><path d="M8.5 13h7M8.5 16.5h4.5"/></svg>';
    return el('div', { class: 'empty' }, [
      el('span', { class: 'empty__icon', 'aria-hidden': 'true', html: icon }),
      el('p', { class: 'empty__title', text: options.title }),
      options.text ? el('p', { class: 'empty__text', text: options.text }) : null,
      options.path ? el('p', { class: 'empty__path', text: options.path }) : null,
      options.hint ? el('p', { class: 'empty__hint', text: options.hint }) : null
    ]);
  }

  function renderError(container, error) {
    container.textContent = '';
    container.appendChild(emptyState({
      title: 'El studio no pudo leer esto',
      text: error && error.message ? error.message : 'Error desconocido.',
      hint: 'Volvé a ejecutar fwinit studio desde la raíz del proyecto.'
    }));
  }

  function setScope(scope) {
    state.scope = scope === 'project' ? 'project' : 'global';
    state.skillKey = null;
    state.reading = false;
    syncScopeButtons();
    history.replaceState(null, '', '#/skills');
    renderSkillList();
    renderSkillDetail();
    syncShell();
  }

  function syncScopeButtons() {
    qa('[data-scope]').forEach(function (button) {
      button.setAttribute('aria-pressed', button.dataset.scope === state.scope ? 'true' : 'false');
    });
  }

  function visibleSkills(report, scope) {
    var filter = state.filter.skills.trim().toLowerCase();
    var out = [];
    (report.targets || []).forEach(function (target) {
      (target.skills || []).forEach(function (skill) {
        if (skill.scope !== scope) return;
        if (filter) {
          var haystack = (skill.name + ' ' + (skill.description || '') + ' ' + (skill.version || '')).toLowerCase();
          if (haystack.indexOf(filter) === -1) return;
        }
        out.push(skill);
      });
    });
    return out;
  }

  function skillMetaLine(skill) {
    var bits = [];
    bits.push(skill.files + (skill.files === 1 ? ' archivo' : ' archivos'));
    if (skill.version) bits.push('v' + skill.version);
    if (skill.hasCommand) bits.push('command');
    return bits.join(' · ');
  }

  function renderSkillList() {
    var container = q('[data-list="skills"]');
    if (!container) return;
    container.textContent = '';
    var report = state.skills;
    if (!report) {
      container.appendChild(el('p', { class: 'loading', text: 'Leyendo las skills instaladas…' }));
      return;
    }
    var shown = visibleSkills(report, state.scope);
    if (!shown.length) {
      container.appendChild(emptyState({
        title: state.filter.skills ? 'Ninguna skill coincide con el filtro' : 'No hay skills en este alcance',
        text: state.filter.skills
          ? 'Limpiá el filtro para ver todo lo instalado.'
          : state.scope === 'project'
            ? 'Este proyecto todavía no tiene skills propias. Las globales siguen disponibles.'
            : 'Instalalas con: fwinit skills --global opencode,pi,gentle-shell',
        hint: String(shown.length) + ' de ' + String(report.totals[state.scope]) + ' en este alcance'
      }));
      if (state.scope === 'project' && !state.filter.skills && report.totals.global > 0) {
        container.appendChild(el('button', {
          type: 'button',
          class: 'btn',
          text: 'Ver las ' + report.totals.global + ' skills globales',
          onclick: function () { setScope('global'); }
        }));
      }
    }
    (report.targets || []).forEach(function (target) {
      var skills = (target.skills || []).filter(function (skill) {
        return skill.scope === state.scope && shown.indexOf(skill) !== -1;
      });
      var dir = state.scope === 'global' ? target.globalDir : target.projectDir;
      var exists = state.scope === 'global' ? target.globalExists : target.projectExists;
      var groupKey = 'skills:' + state.scope + ':' + target.id;
      var open = state.expanded[groupKey] === true;
      var group = el('div', { class: 'group' });

      group.appendChild(el('button', {
        type: 'button',
        class: 'row row--dir row--group',
        'aria-expanded': open ? 'true' : 'false',
        onclick: function () {
          state.expanded[groupKey] = !open;
          renderSkillList();
        }
      }, [
        el('span', { class: 'tree__toggle' }, [
          el('span', { class: 'tree__chevron', dataset: { open: open ? 'true' : 'false' }, text: '\u203a' }),
          el('span', { class: 'row__name', text: target.label })
        ]),
        el('span', { class: 'row__meta', text: String(skills.length) })
      ]));

      if (open) {
        var body = el('div', { class: 'group__body' });
        body.appendChild(el('p', { class: 'group__path', title: dir, text: shortPath(dir) }));
        if (!exists || !skills.length) {
          body.appendChild(el('p', {
            class: 'row--empty',
            text: exists ? 'No hay skills acá' : 'No instalado'
          }));
        }
        skills.forEach(function (skill) {
          var key = skill.target + '/' + skill.scope + '/' + skill.name;
          body.appendChild(el('button', {
            type: 'button',
            class: 'row row--skill',
            'aria-current': state.skillKey === skill.target + '/' + skill.name ? 'true' : 'false',
            'data-skill-key': key,
            title: skill.description || skill.name,
            onclick: function () { openReader(skill); }
          }, [
            el('span', { class: 'row__name', text: skill.name }),
            el('span', { class: 'row__meta', text: skillMetaLine(skill) })
          ]));
        });
        group.appendChild(body);
      }
      container.appendChild(group);
    });
    (report.warnings || []).forEach(function (warning) {
      container.appendChild(el('p', { class: 'row--empty', text: 'Aviso: ' + warning }));
    });
  }

  function selectedSkill() {
    if (!state.skills || !state.skillKey) return null;
    var parts = state.skillKey.split('/');
    var target = parts[0];
    var name = parts.slice(1).join('/');
    var found = null;
    (state.skills.targets || []).forEach(function (entry) {
      if (entry.id !== target) return;
      (entry.skills || []).forEach(function (skill) {
        if (skill.scope !== state.scope) return;
        if (skill.name !== name) return;
        found = skill;
      });
    });
    return found;
  }

  function metaRow(key, value, strong) {
    return el('div', { class: 'meta__row' }, [
      el('span', { class: 'meta__key', text: key }),
      el('span', { class: 'meta__value' + (strong ? ' meta__value--strong' : ''), text: value === undefined || value === '' ? '—' : String(value) })
    ]);
  }

  function renderSkillDetail() {
    var container = q('[data-detail="skills"]');
    if (!container) return;
    container.textContent = '';
    if (!state.skills) {
      container.appendChild(el('p', { class: 'loading', text: 'Leyendo las skills instaladas…' }));
      renderToc([], 'skills');
      return;
    }
    var skill = selectedSkill();
    if (!skill) {
      var ref = readerSkillRef();
      if (ref) {
        var missingTitle = el('h1', { class: 'doc-head__title', tabindex: '-1', text: ref.name });
        container.appendChild(el('header', { class: 'doc-head' }, [
          el('p', { class: 'doc-head__path', text: 'skills/' + ref.target + '/' + ref.name }),
          missingTitle,
          el('div', { class: 'doc-head__stats' }, [
            el('span', { text: (ref.scope === 'global' ? 'global' : 'proyecto') + ' · no instalada' })
          ])
        ]));
        container.appendChild(emptyState({
          title: 'La skill no está instalada',
          text: 'Su contenido no está en este destino, así que no hay archivos que leer.',
          hint: 'Elegí otra skill en la lista para leer su contenido.'
        }));
        renderToc([], 'skills');
        if (state.focusSkill) {
          state.focusSkill = false;
          if (missingTitle.focus) missingTitle.focus();
        }
        container.scrollTop = 0;
        return;
      }
      var target = (state.skills.targets || [])[0] || null;
      var dir = target ? (state.scope === 'global' ? target.globalDir : target.projectDir) : '';
      container.appendChild(emptyState({
        title: 'Elegí una skill',
        text: 'Elegí una skill de la izquierda para leer su SKILL.md y sus archivos. El studio sólo muestra contenido: no ejecuta agentes ni instala nada.',
        path: dir ? shortPath(dir) : undefined,
        hint: 'fwinit skills --global opencode|pi|gentle-shell'
      }));
      renderToc([], 'skills');
      return;
    }

    var report = null;
    (state.skills.targets || []).forEach(function (entry) {
      if (entry.id === skill.target) report = entry;
    });

    var title = el('h1', { class: 'doc-head__title', tabindex: '-1', text: skill.name });
    container.appendChild(el('header', { class: 'doc-head' }, [
      el('p', { class: 'doc-head__path', text: shortPath(skill.dir) }),
      title,
      el('div', { class: 'doc-head__stats' }, [
        el('span', { text: readerMetaLine(skill, report) })
      ])
    ]));
    container.appendChild(el('section', { class: 'skill-doc', dataset: { skillDoc: '' } }));
    container.appendChild(el('div', { class: 'meta' }, [
      metaRow('Directorio', shortPath(skill.dir), true),
      metaRow('Archivo', skill.path.replace(meta.projectRoot || '', '')),
      metaRow('Destino', report ? report.label : skill.target),
      metaRow('Alcance', skill.scope === 'global' ? 'instalación global del usuario' : 'este proyecto'),
      metaRow('Versión', skill.version),
      metaRow('Licencia', skill.license),
      metaRow('Autor', skill.author),
      metaRow('Archivos', String(skill.files)),
      metaRow('Tamaño', fmtBytes(skill.bytes)),
      metaRow('Modificado', fmtDate(skill.modified))
    ]));
    if (skill.warnings && skill.warnings.length) {
      container.appendChild(el('div', { class: 'meta' }, skill.warnings.map(function (warning) {
        return el('div', { class: 'meta__row' }, [
          el('span', { class: 'meta__key', text: 'Aviso' }),
          el('span', { class: 'meta__value', text: warning })
        ]);
      })));
    }

    ensureSkillDoc(skill);
    if (state.focusSkill) {
      state.focusSkill = false;
      if (title.focus) title.focus();
    }
    container.scrollTop = 0;
  }

  function skillKeyOf(skill) {
    return skill.target + '/' + skill.scope + '/' + skill.name;
  }

  function skillQuery(skill) {
    return 'target=' + encodeURIComponent(skill.target) +
      '&scope=' + encodeURIComponent(skill.scope) +
      '&name=' + encodeURIComponent(skill.name);
  }

  function resetSkillDoc(skill) {
    var key = skillKeyOf(skill);
    if (state.loadedSkillKey === key) return;
    state.loadedSkillKey = key;
    state.skillFiles = null;
    state.skillFile = null;
    state.skillFileError = null;
    state.skillDocLoading = null;
  }

  function ensureSkillDoc(skill) {
    resetSkillDoc(skill);
    renderSkillDoc(skill);
    if (state.skillFiles || state.skillFile || state.skillFileError) return;
    loadSkillFiles(skill);
  }

  function loadSkillFiles(skill) {
    var key = skillKeyOf(skill);
    if (state.skillDocLoading === key) return;
    state.skillDocLoading = key;
    fetchJson('/api/skills/files?' + skillQuery(skill)).then(function (list) {
      if (state.loadedSkillKey !== key) return;
      state.skillDocLoading = null;
      state.skillFiles = list;
      var files = list.files || [];
      var preferred = null;
      for (var i = 0; i < files.length; i++) {
        if (files[i].path === 'SKILL.md') { preferred = files[i]; break; }
      }
      if (!preferred) preferred = files[0] || null;
      if (preferred) loadSkillFile(skill, preferred.path);
      else renderSkillDoc(skill);
    }, function (error) {
      if (state.loadedSkillKey !== key) return;
      state.skillDocLoading = null;
      state.skillFileError = error;
      renderSkillDoc(skill);
    });
  }

  function loadSkillFile(skill, path) {
    var key = skillKeyOf(skill);
    state.skillFileError = null;
    fetchJson('/api/skills/file?' + skillQuery(skill) + '&path=' + encodeURIComponent(path)).then(function (file) {
      if (state.loadedSkillKey !== key) return;
      state.skillFile = file;
      renderSkillDoc(skill);
    }, function (error) {
      if (state.loadedSkillKey !== key) return;
      state.skillFile = null;
      state.skillFileError = error;
      renderSkillDoc(skill);
    });
  }

  function resolveRelativePath(basePath, target) {
    var stack = basePath.indexOf('/') === -1 ? [] : basePath.slice(0, basePath.lastIndexOf('/')).split('/');
    target.split('/').forEach(function (segment) {
      if (segment === '' || segment === '.') return;
      if (segment === '..') { stack.pop(); return; }
      stack.push(segment);
    });
    return stack.join('/');
  }

  function renderSkillDoc(skill) {
    var host = q('[data-skill-doc]');
    if (!host) return;
    host.textContent = '';

    if (state.skillFileError) {
      host.appendChild(emptyState({
        title: 'No se pudo leer el contenido',
        text: state.skillFileError.message || 'Error desconocido.',
        hint: 'El archivo está fuera de la carpeta de la skill o no es de texto.'
      }));
      renderToc([], 'skills');
      return;
    }
    if (!state.skillFiles) {
      host.appendChild(el('p', { class: 'loading', text: 'Leyendo el contenido de la skill…' }));
      renderToc([], 'skills');
      return;
    }

    var files = state.skillFiles.files || [];
    if (!files.length) {
      host.appendChild(el('p', { class: 'empty__hint', text: 'Esta skill no tiene archivos de texto para mostrar.' }));
      renderToc([], 'skills');
      return;
    }

    var current = state.skillFile ? state.skillFile.path : null;
    host.appendChild(el('div', { class: 'filelist', role: 'tablist', 'aria-label': 'Archivos de la skill' }, files.map(function (file) {
      return el('button', {
        type: 'button',
        class: 'filelist__item',
        role: 'tab',
        'aria-current': file.path === current ? 'true' : null,
        title: shortPath(state.skillFiles.dir) + '/' + file.path + ' · ' + fmtBytes(file.bytes),
        text: file.path,
        onclick: function () { loadSkillFile(skill, file.path); }
      });
    })));

    if (!state.skillFile) {
      host.appendChild(el('p', { class: 'loading', text: 'Leyendo…' }));
      renderToc([], 'skills');
      return;
    }

    var headings = [];
    if (state.skillFile.html) {
      var article = el('article', { class: 'doc' });
      article.innerHTML = sanitize(state.skillFile.html);
      wrapTables(article);
      var duplicate = q('h1', article);
      if (duplicate) duplicate.remove();
      qa('[data-spec-link]', article).forEach(function (link) {
        link.addEventListener('click', function (event) {
          event.preventDefault();
          var target = link.getAttribute('data-spec-link');
          if (!target) return;
          loadSkillFile(skill, resolveRelativePath(state.skillFile.path, target));
        });
      });
      host.appendChild(article);
      headings = articleHeadings(article);
    } else {
      host.appendChild(el('pre', { class: 'doc-plain', text: state.skillFile.text }));
    }
    renderToc(headings, 'skills');

    if (state.skillFile.warnings && state.skillFile.warnings.length) {
      var warnings = el('div', { class: 'meta' }, state.skillFile.warnings.map(function (warning) {
        return el('div', { class: 'meta__row' }, [
          el('span', { class: 'meta__key', text: 'Aviso' }),
          el('span', { class: 'meta__value', text: warning })
        ]);
      }));
      host.appendChild(warnings);
    }
  }

  function articleHeadings(article) {
    return qa('h1, h2, h3', article).filter(function (heading) {
      return heading.id;
    }).map(function (heading) {
      return {
        level: Number(heading.tagName.slice(1)),
        text: heading.textContent,
        id: heading.id
      };
    });
  }

  function readerSkillRef() {
    if (!state.skillKey) return null;
    var parts = state.skillKey.split('/');
    if (parts.length < 2) return null;
    return { target: parts[0], scope: state.scope, name: parts.slice(1).join('/') };
  }

  function openReader(skill) {
    state.returnSkillKey = skill.target + '/' + skill.scope + '/' + skill.name;
    state.scope = skill.scope;
    state.skillKey = skill.target + '/' + skill.name;
    syncScopeButtons();
    navigate(readerHash(skill.target, skill.scope, skill.name));
  }

  function restoreReaderFocus() {
    if (!state.returnFromReader) return;
    state.returnFromReader = false;
    if (state.view !== 'skills') return;
    var key = state.returnSkillKey;
    var button = key ? q('.row--skill[data-skill-key="' + key + '"]') : null;
    if (button && button.focus) button.focus();
  }

  function readerMetaLine(skill, report) {
    var bits = [];
    bits.push(report ? report.label : skill.target);
    bits.push(skill.scope === 'global' ? 'global' : 'proyecto');
    if (skill.version) bits.push('v' + skill.version);
    bits.push(skill.files + (skill.files === 1 ? ' archivo' : ' archivos'));
    return bits.join(' \u00b7 ');
  }

  function fileKind(name) {
    var lower = String(name || '').toLowerCase();
    if (/\\.(png|jpe?g|webp)$/.test(lower)) return 'image';
    if (/\\.(md|markdown|txt)$/.test(lower)) return 'text';
    return 'file';
  }

  function fileIcon(name) {
    if (fileKind(name) === 'image') {
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M20 15l-4.5-4.5L6 20"/></svg>';
    }
    if (fileKind(name) === 'text') {
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h7l5 5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M13 3.5V9h5"/><path d="M8.5 13h7M8.5 16.5h4.5"/></svg>';
    }
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h7l5 5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M13 3.5V9h5"/></svg>';
  }

  function findSpecNode(nodes, path) {
    for (var i = 0; i < (nodes || []).length; i++) {
      var node = nodes[i];
      if (node.path === path) return node;
      if (node.children) {
        var found = findSpecNode(node.children, path);
        if (found) return found;
      }
    }
    return null;
  }

  function matchesFilter(node, filter) {
    if (!filter) return true;
    if (node.path.toLowerCase().indexOf(filter) !== -1) return true;
    return (node.children || []).some(function (child) { return matchesFilter(child, filter); });
  }

  function renderTreeNodes(nodes, depth, container) {
    var filter = state.filter.specs.trim().toLowerCase();
    (nodes || []).forEach(function (node) {
      if (!matchesFilter(node, filter)) return;
      if (node.type === 'dir') {
        var key = node.path;
        var open = filter ? true : state.expanded[key] === true;
        container.appendChild(el('button', {
          type: 'button',
          class: 'row row--dir',
          'aria-expanded': open ? 'true' : 'false',
          onclick: function () {
            state.expanded[key] = !open;
            renderSpecTree();
          }
        }, [
          el('span', { class: 'tree__toggle' }, [
            el('span', { class: 'tree__chevron', dataset: { open: open ? 'true' : 'false' }, text: '›' }),
            el('span', { class: 'row__name', text: node.name })
          ]),
          el('span', { class: 'row__meta', text: String(countFiles(node)) + ' arch.' })
        ]));
        if (open) {
          var kids = el('div', { class: 'tree__children' });
          renderTreeNodes(node.children, depth + 1, kids);
          container.appendChild(kids);
        }
        return;
      }
      var kind = fileKind(node.name);
      container.appendChild(el('button', {
        type: 'button',
        class: 'row row--file',
        'aria-current': state.specPath === node.path ? 'true' : 'false',
        title: node.path,
        onclick: function () { navigate(specHash(node.path)); }
      }, [
        el('span', { class: 'tree__toggle' }, [
          el('span', {
            class: 'row__icon row__icon--' + kind,
            'aria-hidden': 'true',
            html: fileIcon(node.name)
          }),
          el('span', { class: 'row__name', text: node.name })
        ]),
        el('span', { class: 'row__meta', text: fmtBytes(node.bytes) })
      ]));
    });
  }

  function countFiles(node) {
    if (node.type === 'file') return 1;
    var total = 0;
    (node.children || []).forEach(function (child) { total += countFiles(child); });
    return total;
  }

  function renderSpecTree() {
    var container = q('[data-list="specs"]');
    if (!container) return;
    container.textContent = '';
    var specs = state.specs;
    if (!specs) {
      container.appendChild(el('p', { class: 'loading', text: 'Buscando specs/…' }));
      return;
    }
    if (!specs.found) {
      container.appendChild(el('p', { class: 'row--empty', text: 'Este proyecto no tiene carpeta specs/' }));
      return;
    }
    if (!specs.tree.length) {
      container.appendChild(el('p', { class: 'row--empty', text: 'specs/ está vacía' }));
      return;
    }
    var tree = el('div', { class: 'tree' });
    renderTreeNodes(specs.tree, 0, tree);
    container.appendChild(tree);
  }

  var SANITIZE_TAGS = ['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'form', 'base', 'noscript'];

  function sanitize(html) {
    var doc = new DOMParser().parseFromString('<div id="studio-root">' + html + '</div>', 'text/html');
    var root = doc.getElementById('studio-root');
    if (!root) return '';
    qa(SANITIZE_TAGS.join(','), root).forEach(function (node) { node.remove(); });
    qa('*', root).forEach(function (node) {
      Array.prototype.slice.call(node.attributes).forEach(function (attribute) {
        var name = attribute.name.toLowerCase();
        if (name.indexOf('on') === 0 || name === 'style' || name === 'srcdoc') {
          node.removeAttribute(attribute.name);
          return;
        }
        if (name === 'href' || name === 'src' || name === 'xlink:href') {
          var value = String(attribute.value).trim().toLowerCase();
          var safe = value.indexOf('http://') === 0 || value.indexOf('https://') === 0 ||
            value.indexOf('mailto:') === 0 || value.indexOf('#') === 0;
          if (!safe) node.removeAttribute(attribute.name);
        }
      });
    });
    return root.innerHTML;
  }

  function wrapTables(root) {
    qa('table', root).forEach(function (table) {
      if (!table.parentNode) return;
      if (table.parentNode.classList && table.parentNode.classList.contains('table-wrap')) return;
      var wrap = el('div', { class: 'table-wrap' });
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });
  }

  function renderToc(headings, view) {
    var list = q('[data-toc-list="' + view + '"]');
    if (!list) return;
    list.textContent = '';
    var links = [];
    state.tocLinks[view] = links;
    var items = (headings || []).filter(function (heading) { return heading.level >= 2 && heading.level <= 3; });
    if (!items.length) {
      list.appendChild(el('p', { class: 'empty__hint', text: 'Sin secciones' }));
      return;
    }
    var root = q('[data-view-panel="' + view + '"]') || document;
    items.forEach(function (heading) {
      var link = el('a', {
        class: 'toc__link',
        href: '#' + heading.id,
        dataset: { level: String(heading.level), target: heading.id },
        text: heading.text,
        onclick: function (event) {
          event.preventDefault();
          var target = root.querySelector('[id="' + heading.id + '"]');
          if (target) target.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }
      });
      list.appendChild(link);
      links.push(link);
    });
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { syncToc(view); });
    else syncToc(view);
  }

  function markToc(links, active) {
    for (var i = 0; i < links.length; i++) {
      if (links[i] === active) links[i].setAttribute('aria-current', 'location');
      else links[i].removeAttribute('aria-current');
    }
  }

  function syncToc(view) {
    var links = state.tocLinks[view] || [];
    var pane = q('[data-detail="' + view + '"]');
    if (!links.length || !pane) return;
    if (pane.clientHeight === 0) return;
    if (pane.scrollHeight <= pane.clientHeight + 2) {
      markToc(links, links[0]);
      return;
    }
    var paneTop = pane.getBoundingClientRect().top;
    var atBottom = pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 2;
    var root = q('[data-view-panel="' + view + '"]') || document;
    var active = null;
    for (var i = 0; i < links.length; i++) {
      var heading = root.querySelector('[id="' + links[i].dataset.target + '"]');
      if (!heading) continue;
      if (heading.getBoundingClientRect().top - paneTop <= 32) active = links[i];
    }
    if (atBottom) active = links[links.length - 1];
    if (!active) active = links[0];
    markToc(links, active);
  }

  function renderSpecDoc() {
    var container = q('[data-detail="specs"]');
    if (!container) return;
    var specs = state.specs;
    if (!specs) {
      container.textContent = '';
      container.appendChild(el('p', { class: 'loading', text: 'Buscando specs/…' }));
      return;
    }
    if (!specs.found) {
      container.textContent = '';
      container.appendChild(emptyState({
        title: 'Este proyecto todavía no tiene specs/',
        text: 'El studio busca specs/ en la raíz del proyecto. Creala con la skill create-specs y recargá la página.',
        path: specs.projectRoot + '/specs',
        hint: 'Skill: create-specs · /create-specs'
      }));
      renderToc([], 'specs');
      return;
    }
    var doc = state.doc;
    if (!doc) {
      container.textContent = '';
      container.appendChild(
        state.specPath ? el('p', { class: 'loading', text: 'Leyendo la spec…' }) : emptyState({
          title: 'Elegí un documento',
          text: 'El árbol de la izquierda es el specs/ de este proyecto, ordenado como lo escribe la skill create-specs.',
          path: specs.root ? shortPath(specs.root) : undefined,
          hint: specs.totals.files + ' archivos · ' + fmtBytes(specs.totals.bytes)
        })
      );
      renderToc([], 'specs');
      return;
    }
    container.textContent = '';
    if (fileKind(doc.path) === 'image') {
      var assetUrl = '/api/specs/asset?path=' + encodeURIComponent(doc.path);
      container.appendChild(el('header', { class: 'doc-head' }, [
        el('p', { class: 'doc-head__path', text: 'specs/' + doc.path }),
        el('h1', { class: 'doc-head__title', text: doc.title }),
        el('div', { class: 'doc-head__stats' }, [
          el('span', { text: fmtBytes(doc.bytes) }),
          el('span', { text: 'modificado ' + fmtDate(doc.modified) }),
          copyButton('Copiar ruta', doc.absolutePath),
          el('a', {
            class: 'btn',
            href: assetUrl,
            target: '_blank',
            rel: 'noopener',
            text: 'Abrir en nueva pestaña'
          })
        ])
      ]));
      var figure = el('figure', { class: 'spec-image' });
      var img = el('img', {
        class: 'spec-image__img',
        src: assetUrl,
        alt: doc.title,
        decoding: 'async'
      });
      img.addEventListener('error', function () {
        figure.textContent = '';
        figure.appendChild(el('p', {
          class: 'spec-image__error',
          role: 'alert',
          text: 'No se pudo cargar la imagen ' + doc.path + '.'
        }));
      });
      figure.appendChild(img);
      container.appendChild(figure);
      renderToc([], 'specs');
      container.scrollTop = 0;
      return;
    }
    container.appendChild(el('header', { class: 'doc-head' }, [
      el('p', { class: 'doc-head__path', text: 'specs/' + doc.path }),
      el('h1', { class: 'doc-head__title', text: doc.title }),
      el('div', { class: 'doc-head__stats' }, [
        el('span', { text: fmtBytes(doc.bytes) }),
        el('span', { text: 'modificado ' + fmtDate(doc.modified) }),
        el('span', { text: (doc.headings ? doc.headings.length : 0) + ' títulos' }),
        copyButton('Copiar ruta', doc.absolutePath)
      ])
    ]));
    var article = el('article', { class: 'doc' });
    article.innerHTML = sanitize(doc.html || '');
    wrapTables(article);
    var duplicateTitle = q('h1', article);
    if (duplicateTitle && duplicateTitle.textContent.trim() === doc.title.trim()) {
      duplicateTitle.remove();
    }
    qa('[data-spec-link]', article).forEach(function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        var target = link.getAttribute('data-spec-link');
        if (!target) return;
        navigate(specHash(target));
      });
    });
    container.appendChild(article);
    if (doc.warnings && doc.warnings.length) {
      container.appendChild(el('div', { class: 'meta' }, doc.warnings.map(function (warning) {
        return el('div', { class: 'meta__row' }, [
          el('span', { class: 'meta__key', text: 'Aviso' }),
          el('span', { class: 'meta__value', text: warning })
        ]);
      })));
    }
    renderToc(doc.headings, 'specs');
    container.scrollTop = 0;
  }

  function designHash(systemId) {
    return '#/design/' + encodeURIComponent(systemId);
  }

  function designProjectHash(systemId, app) {
    return '#/design/proyecto/' + encodeURIComponent(systemId) + (app ? '/' + encodeURIComponent(app) : '');
  }

  function designProjectUrl(systemId, app) {
    return '/design-project/' + encodeURIComponent(systemId) + '/' +
      (app ? 'dashboard/' + encodeURIComponent(app) + '/index.html' : 'index.html');
  }

  function designGalleryUrl(systemId) {
    return '/api/design/gallery?system=' + encodeURIComponent(systemId);
  }

  function findDesignSystem(id) {
    if (!state.design || !id) return null;
    var systems = state.design.systems || [];
    for (var i = 0; i < systems.length; i++) {
      if (systems[i].id === id) return systems[i];
    }
    return null;
  }

  function findProjectDesignSystem(report, id) {
    var project = report && report.project ? report.project : { systems: [] };
    var systems = project.systems || [];
    for (var i = 0; i < systems.length; i++) {
      if (systems[i].id === id) return systems[i];
    }
    return null;
  }

  function renderDesignList() {
    var container = q('[data-list="design"]');
    if (!container) return;
    renderDesignsRail();
    var projectHost = q('[data-design-project-group]');
    if (projectHost) {
      projectHost.textContent = '';
      projectHost.hidden = true;
    }
    container.textContent = '';
    var summary = q('[data-design-summary]');
    if (state.designError) {
      if (summary) summary.textContent = 'no disponible';
      container.appendChild(el('p', {
        class: 'row--empty',
        text: state.designError.message || 'No se pudieron leer los sistemas de diseño.'
      }));
      return;
    }
    var report = state.design;
    if (!report) {
      if (summary) summary.textContent = '—';
      container.appendChild(el('p', { class: 'loading', text: 'Leyendo los sistemas de diseño…' }));
      return;
    }
    var project = report.project || { found: false, systems: [] };
    var projectSystems = project.systems || [];
    if (projectHost) {
      projectHost.hidden = false;
      projectHost.appendChild(el('p', { class: 'rail__section-title', text: 'Este proyecto' }));
      if (!projectSystems.length) {
        projectHost.appendChild(el('p', {
          class: 'row--empty rail__empty',
          title: 'Este proyecto no tiene ningún sistema de diseño',
          text: 'Sin sistema de diseño'
        }));
      }
      projectSystems.forEach(function (system, index) {
        var dashboards = system.dashboards || [];
        var isDefaultProject = index === 0 && !state.designCatalog && !state.designSystem && !state.designProjectSystem;
        projectHost.appendChild(el('button', {
          type: 'button',
          class: 'row row--design row--design-project',
          'aria-current': state.designProjectSystem === system.id || isDefaultProject ? 'true' : 'false',
          title: 'design-system/' + system.id + '/',
          onclick: function () { navigate(designProjectHash(system.id)); }
        }, [
          el('span', {
            class: 'row__lead row__lead--project',
            'aria-hidden': 'true',
            html: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M2 6h12M6 6v7.5"/></svg>'
          }),
          el('span', { class: 'row__name', text: system.name }),
          el('span', { class: 'row__meta', text: dashboards.length ? dashboards.length + ' dash' : 'proyecto' })
        ]));
      });
    }
    var systems = report.systems || [];
    var bits = [];
    if (projectSystems.length) bits.push(projectSystems.length + ' proyecto');
    if (report.available) bits.push(systems.length + ' sistemas');
    if (summary) summary.textContent = bits.length ? bits.join(' · ') : 'no disponible';
    if (!report.available) {
      container.appendChild(el('p', {
        class: 'row--empty',
        text: report.reason || 'Los sistemas de diseño no están disponibles.'
      }));
      return;
    }
    if (!systems.length) {
      container.appendChild(el('p', { class: 'row--empty', text: 'No hay sistemas de diseño' }));
      return;
    }
    container.appendChild(el('button', {
      type: 'button',
      class: 'row row--design',
      'aria-current': state.designCatalog ? 'true' : 'false',
      onclick: function () { navigate('#/design/todos'); }
    }, [
      el('span', {
        class: 'row__lead row__lead--catalog',
        'aria-hidden': 'true',
        html: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>'
      }),
      el('span', { class: 'row__name', text: 'Todos' }),
      el('span', { class: 'row__meta', text: String(systems.length) })
    ]));
    systems.forEach(function (system) {
      var color = designSystemSwatchColor(system.id);
      var dot = el('span', { class: 'row__lead-dot' + (color ? '' : ' row__lead-dot--none'), 'aria-hidden': 'true' });
      if (color) dot.style.background = color;
      container.appendChild(el('button', {
        type: 'button',
        class: 'row row--design',
        'aria-current': state.designSystem === system.id ? 'true' : 'false',
        title: system.title || system.description || system.name,
        onclick: function () { navigate(designHash(system.id)); }
      }, [
        el('span', { class: 'row__lead' }, [dot]),
        el('span', { class: 'row__name', text: system.name }),
        el('span', { class: 'row__meta', text: system.galleryAvailable ? 'galería' : 'sin galería' })
      ]));
    });
  }

  function watchDesignPreviewFrame(preview) {
    var hide = function (empty) {
      preview.hidden = true;
      if (!empty) return;
      var media = preview.closest ? preview.closest('.design-card__media') : null;
      var label = media ? media.querySelector('.design-card__fallback-label') : null;
      if (label) label.textContent = 'Diseño vacío';
    };
    preview.addEventListener('error', function () { hide(false); });
    preview.addEventListener('load', function () {
      try {
        var doc = preview.contentDocument;
        if (!doc || !doc.body) return;
        if (doc.body.classList.contains('fw-empty') || doc.querySelector('.fw-empty')) {
          hide(true);
          return;
        }
        if (!doc.querySelector('.fw-block, [data-fw-id], img, video, canvas, svg')) hide(true);
      } catch (error) {}
    });
  }

  function designCardPreview(src, label) {
    var preview = el('iframe', {
      class: 'design-card__frame',
      src: src,
      title: label,
      loading: 'lazy',
      tabindex: '-1',
      scrolling: 'no'
    });
    watchDesignPreviewFrame(preview);
    return el('div', { class: 'design-card__media', 'aria-hidden': 'true' }, [preview]);
  }

  function designCard(system) {
    var card = el('article', { class: 'design-card' });
    if (system.galleryAvailable) {
      card.appendChild(designCardPreview(designGalleryUrl(system.id), 'Vista previa de ' + system.name));
    }
    card.appendChild(el('div', { class: 'design-card__head' }, [
      el('h2', { class: 'design-card__name', text: system.name }),
      el('span', { class: 'badge badge--muted', text: system.id })
    ]));
    card.appendChild(el('p', { class: 'design-card__title', text: system.title || system.name }));
    card.appendChild(el('p', { class: 'design-card__desc', text: system.brief || system.description }));
    card.appendChild(el('div', { class: 'design-card__command' }, [
      el('code', { class: 'design-command', text: system.command }),
      copyButton('Copiar comando', system.command)
    ]));
    card.appendChild(el('div', { class: 'design-card__actions' }, [
      el('button', {
        type: 'button',
        class: 'btn',
        text: 'Ver galería',
        onclick: function () { navigate(designHash(system.id)); }
      })
    ]));
    return card;
  }

  function projectDesignCard(system) {
    var card = el('article', { class: 'design-card design-card--project' });
    var dashboards = system.dashboards || [];
    if (system.hasGallery) {
      card.appendChild(designCardPreview(designProjectUrl(system.id), 'Vista previa de ' + system.name));
    }
    card.appendChild(el('div', { class: 'design-card__head' }, [
      el('h2', { class: 'design-card__name', text: system.name }),
      el('div', { class: 'design-card__badges' }, [
        el('span', { class: 'badge badge--project', text: 'proyecto' }),
        el('span', { class: 'badge badge--muted', text: system.id })
      ])
    ]));
    card.appendChild(el('p', { class: 'design-card__title', text: system.title || system.name }));
    card.appendChild(el('p', {
      class: 'design-card__desc',
      text: system.hasGallery
        ? 'Galería y dashboards del sistema de diseño de este proyecto.'
        : 'Sistema de diseño de este proyecto.'
    }));
    card.appendChild(el('p', { class: 'design-card__path', text: 'design-system/' + system.id + '/' }));
    if (dashboards.length) {
      card.appendChild(el('div', { class: 'design-card__dashboards' }, dashboards.map(function (dashboard) {
        return el('span', {
          class: 'design-chip' + (dashboard.hasIndex ? '' : ' design-chip--muted'),
          title: dashboard.path,
          text: dashboard.label
        });
      })));
    }
    card.appendChild(el('div', { class: 'design-card__actions' }, [
      el('button', {
        type: 'button',
        class: 'btn btn--primary',
        text: 'Ver sistema del proyecto',
        onclick: function () { navigate(designProjectHash(system.id)); }
      })
    ]));
    return card;
  }

  function renderProjectDesignDetail(container, report, systemId) {
    container.dataset.mode = 'gallery';
    var system = findProjectDesignSystem(report, systemId);
    if (!system) {
      container.appendChild(el('div', { class: 'design-gallery' }, [
        el('header', { class: 'design-gallery__head' }, [
          el('div', { class: 'doc-head__stats' }, [
            el('button', {
              type: 'button',
              class: 'btn',
              text: 'Volver a los sistemas',
              onclick: function () { navigate('#/design/todos'); }
            })
          ])
        ]),
        emptyState({
          title: 'Este sistema de diseño ya no está en el proyecto',
          text: 'No existe design-system/' + systemId + '/ en este proyecto.',
          path: 'design-system/' + systemId + '/',
          hint: 'Elegí otro sistema del proyecto o volvé al catálogo.'
        })
      ]));
      container.scrollTop = 0;
      return;
    }

    var dashboards = system.dashboards || [];
    var activeApp = state.designProjectDashboard;
    var activeDashboard = null;
    if (activeApp) {
      for (var i = 0; i < dashboards.length; i++) {
        if (dashboards[i].slug === activeApp) activeDashboard = dashboards[i];
      }
      if (!activeDashboard) activeApp = null;
    }
    var url = designProjectUrl(system.id, activeApp);
    var head = el('header', { class: 'design-gallery__head' }, [
      el('p', { class: 'doc-head__path', text: 'design-system/' + system.id + '/' }),
      el('h1', { class: 'doc-head__title', text: system.name }),
      el('p', { class: 'design-gallery__brief', text: system.title || system.name }),
      el('div', { class: 'doc-head__stats' }, [
        el('span', { class: 'badge badge--project', text: 'proyecto' }),
        el('span', { class: 'badge badge--muted', text: system.id }),
        el('a', {
          class: 'btn btn--primary',
          href: url,
          target: '_blank',
          rel: 'noopener',
          text: 'Abrir en pestaña nueva'
        })
      ])
    ]);

    var content = [];
    if (dashboards.length) {
      var tabs = el('div', { class: 'design-tabs', role: 'tablist', 'aria-label': 'Vista del sistema de diseño' });
      tabs.appendChild(el('button', {
        type: 'button',
        class: 'design-tabs__tab',
        role: 'tab',
        'aria-selected': activeApp ? 'false' : 'true',
        text: 'Galería',
        onclick: function () { navigate(designProjectHash(system.id)); }
      }));
      dashboards.forEach(function (dashboard) {
        tabs.appendChild(el('button', {
          type: 'button',
          class: 'design-tabs__tab',
          role: 'tab',
          'aria-selected': activeApp === dashboard.slug ? 'true' : 'false',
          text: dashboard.label,
          title: dashboard.path,
          onclick: function () { navigate(designProjectHash(system.id, dashboard.slug)); }
        }));
      });
      content.push(tabs);
    }

    var hasViewable = activeDashboard ? activeDashboard.hasIndex : system.hasGallery;
    if (!hasViewable) {
      content.push(emptyState({
        title: activeDashboard ? 'El dashboard no tiene index.html' : 'La galería no está disponible',
        text: activeDashboard
          ? 'La carpeta del dashboard existe pero le falta index.html.'
          : 'No se encontró index.html en design-system/' + system.id + '/.',
        path: activeDashboard ? activeDashboard.path : system.galleryPath,
        hint: 'Elegí otra pestaña o revisá los archivos descargados.'
      }));
      container.appendChild(el('div', { class: 'design-gallery' }, [head].concat(content)));
      container.scrollTop = 0;
      return;
    }

    var loading = el('p', { class: 'loading design-gallery__loading', text: 'Cargando…' });
    var viewport = el('div', { class: 'design-gallery__viewport' });
    var frame = el('iframe', {
      class: 'design-gallery__frame',
      src: url,
      title: (activeDashboard ? activeDashboard.label + ' · ' : 'Galería · ') + (system.title || system.name)
    });
    frame.addEventListener('load', function () {
      loading.hidden = true;
      frame.dataset.loaded = 'true';
      try {
        var frameDoc = frame.contentDocument;
        if (frameDoc && frameDoc.documentElement) {
          frame.style.height = Math.max(480, frameDoc.documentElement.scrollHeight) + 'px';
        }
      } catch (error) {
        frame.style.height = '';
      }
    });
    frame.addEventListener('error', function () {
      viewport.textContent = '';
      viewport.appendChild(emptyState({
        title: 'No se pudo cargar el sistema de diseño',
        text: 'El studio no pudo mostrar ' + (activeDashboard ? activeDashboard.label : 'la galería') + '.',
        hint: url
      }));
    });
    viewport.appendChild(loading);
    viewport.appendChild(frame);
    content.push(viewport);
    container.appendChild(el('div', { class: 'design-gallery' }, [head].concat(content)));
    container.scrollTop = 0;
  }

  function renderDesignGallery(container, system) {
    container.dataset.mode = 'gallery';
    var url = designGalleryUrl(system.id);
    var head = el('header', { class: 'design-gallery__head' }, [
      el('p', {
        class: 'doc-head__path',
        text: system.galleryPath || ('galleries/' + system.id + '-gallery/')
      }),
      el('h1', { class: 'doc-head__title', text: system.title || system.name }),
      el('p', { class: 'design-gallery__brief', text: system.brief || system.description }),
      el('div', { class: 'doc-head__stats' }, [
        el('span', { class: 'badge badge--muted', text: system.id }),
        el('button', {
          type: 'button',
          class: 'btn',
          text: 'Volver a los sistemas',
          onclick: function () { navigate('#/design/todos'); }
        }),
        copyButton('Copiar comando', system.command),
        el('a', {
          class: 'btn btn--primary',
          href: url,
          target: '_blank',
          rel: 'noopener',
          text: 'Abrir en pestaña nueva'
        })
      ])
    ]);
    if (!system.galleryAvailable) {
      container.appendChild(el('div', { class: 'design-gallery' }, [
        head,
        emptyState({
          title: 'La galería no está disponible',
          text: system.brief || system.description,
          hint: 'No se encontró el HTML de la galería en galleries/' + system.id + '-gallery/.'
        })
      ]));
      return;
    }
    var loading = el('p', { class: 'loading design-gallery__loading', text: 'Cargando la galería…' });
    var viewport = el('div', { class: 'design-gallery__viewport' });
    var frame = el('iframe', {
      class: 'design-gallery__frame',
      src: url,
      title: 'Galería de ' + (system.title || system.name)
    });
    frame.addEventListener('load', function () {
      loading.hidden = true;
      frame.dataset.loaded = 'true';
      try {
        var galleryDoc = frame.contentDocument;
        if (galleryDoc && galleryDoc.documentElement) {
          frame.style.height = Math.max(480, galleryDoc.documentElement.scrollHeight) + 'px';
        }
      } catch (error) {
        frame.style.height = '';
      }
    });
    frame.addEventListener('error', function () {
      viewport.textContent = '';
      viewport.appendChild(emptyState({
        title: 'No se pudo cargar la galería',
        text: 'El studio no pudo mostrar la galería de ' + system.name + '.',
        hint: url
      }));
    });
    viewport.appendChild(loading);
    viewport.appendChild(frame);
    container.appendChild(el('div', { class: 'design-gallery' }, [head, viewport]));
  }

  function designSystemSection(title, subtitle) {
    var body = el('div', { class: 'design-system-section__body' });
    var section = el('section', { class: 'design-system-section' }, [
      el('header', { class: 'design-section__head' }, [
        el('div', { class: 'design-section__heading' }, [
          el('h2', { class: 'design-section__title', text: title }),
          subtitle ? el('p', { class: 'design-section__subtitle', text: subtitle }) : null
        ])
      ]),
      body
    ]);
    return { section: section, body: body };
  }

  function renderDesignDetail() {
    var container = q('[data-detail="design"]');
    if (!container) return;
    container.textContent = '';
    delete container.dataset.mode;
    if (state.view === 'design' && state.designMode === 'editor') {
      if (designEditorFailed()) renderDesignEditorLoadError(state.editor);
      else container.appendChild(renderDesignPicker());
      container.scrollTop = 0;
      return;
    }
    if (state.designError) {
      container.appendChild(emptyState({
        title: 'El studio no pudo leer esto',
        text: state.designError.message || 'Error desconocido.',
        hint: 'Volvé a ejecutar fwinit studio desde la raíz del proyecto.'
      }));
      return;
    }
    var report = state.design;
    if (!report) {
      container.appendChild(el('p', { class: 'loading', text: 'Leyendo los sistemas de diseño…' }));
      return;
    }
    if (state.designProjectSystem) {
      var projectWrap = designSystemSection('Sistema de diseño del proyecto', 'Galería y dashboards del sistema de diseño de este proyecto.');
      container.dataset.mode = 'gallery';
      container.appendChild(projectWrap.section);
      renderProjectDesignDetail(projectWrap.body, report, state.designProjectSystem);
      container.scrollTop = 0;
      return;
    }
    var defaultProject = ((report.project || {}).systems || [])[0];
    if (!state.designCatalog && !state.designSystem && defaultProject) {
      var defaultWrap = designSystemSection('Sistema de diseño del proyecto', 'Galería y dashboards del sistema de diseño de este proyecto.');
      container.dataset.mode = 'gallery';
      container.appendChild(defaultWrap.section);
      renderProjectDesignDetail(defaultWrap.body, report, defaultProject.id);
      container.scrollTop = 0;
      return;
    }
    if (!report.available) {
      container.appendChild(emptyState({
        title: 'Los sistemas de diseño no están disponibles',
        text: report.reason || 'No se pudo resolver el repositorio de templates.',
        hint: 'Revisá la conexión o ejecutá el studio desde el repositorio.'
      }));
      return;
    }
    var systems = report.systems || [];
    if (!systems.length) {
      container.appendChild(emptyState({
        title: 'No hay sistemas de diseño',
        text: 'El registro de templates del CLI no tiene sistemas de diseño cargados.'
      }));
      return;
    }
    if (state.designSystem) {
      var system = findDesignSystem(state.designSystem);
      if (system) {
        var galleryWrap = designSystemSection(system.title || system.name, 'Sistema de diseño del catálogo del repo.');
        container.dataset.mode = 'gallery';
        container.appendChild(galleryWrap.section);
        renderDesignGallery(galleryWrap.body, system);
        container.scrollTop = 0;
        return;
      }
      container.appendChild(emptyState({
        title: 'No existe el sistema de diseño',
        text: 'El sistema pedido no está en el registro de templates.',
        hint: 'fwinit design <sistema> <nombre>'
      }));
      return;
    }
    var project = report.project || { found: false, systems: [] };
    var projectSystems = project.systems || [];
    var catalogWrap = designSystemSection(
      'Sistemas de diseño',
      String(projectSystems.length) + ' del proyecto · ' + String(systems.length) + ' del catálogo del repo'
    );
    container.dataset.mode = 'gallery';
    container.appendChild(catalogWrap.section);
    if (!projectSystems.length) {
      catalogWrap.body.appendChild(el('div', { class: 'design-hint' }, [
        el('p', { class: 'design-hint__title', text: 'Este proyecto no tiene ningún sistema de diseño' }),
        el('p', {
          class: 'design-hint__note',
          text: 'Elegí uno del catálogo de abajo, copiá uno con fwinit design <sistema> mi-proyecto o creá el tuyo con /create-design-system.'
        })
      ]));
    }
    var grid = el('div', { class: 'design-grid' });
    projectSystems.forEach(function (entry) { grid.appendChild(projectDesignCard(entry)); });
    systems.forEach(function (entry) { grid.appendChild(designCard(entry)); });
    catalogWrap.body.appendChild(grid);
    container.scrollTop = 0;
  }

  var NL = String.fromCharCode(10);
  var DESIGN_VIEWPORT_WIDTHS = { desktop: '100%', tablet: '768px', mobile: '390px' };

  function designBlockTypes() {
    return [
      { type: 'section', label: 'Sección', group: 'estructura' },
      { type: 'container', label: 'Contenedor', group: 'estructura' },
      { type: 'heading', label: 'Título', group: 'contenido' },
      { type: 'text', label: 'Texto', group: 'contenido' },
      { type: 'button', label: 'Botón', group: 'contenido' },
      { type: 'input', label: 'Campo', group: 'contenido' },
      { type: 'card', label: 'Tarjeta', group: 'contenido' },
      { type: 'image', label: 'Imagen', group: 'contenido' },
      { type: 'divider', label: 'Divisor', group: 'estructura' }
    ];
  }

  function designBlockLabel(type) {
    var list = designBlockTypes();
    for (var i = 0; i < list.length; i++) {
      if (list[i].type === type) return list[i].label;
    }
    return type || 'Bloque';
  }

  function designBlockIcon(type) {
    var open = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    var body = '<rect x="2.5" y="3" width="11" height="10" rx="1.5"/>';
    if (type === 'section') body = '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 6h12"/>';
    else if (type === 'container') body = '<rect x="2.5" y="3" width="11" height="10" rx="1.5"/><path d="M5 5.5h6v5H5z"/>';
    else if (type === 'divider') body = '<path d="M2.5 8h11"/><path d="M4 4.5h8M4 11.5h8" opacity="0.35"/>';
    else if (type === 'heading') body = '<path d="M4 3.5v9M12 3.5v9M4 8h8"/>';
    else if (type === 'text') body = '<path d="M3 4.5h10M3 8h10M3 11.5h6"/>';
    else if (type === 'button') body = '<rect x="2" y="5" width="12" height="6" rx="3"/><path d="M5.5 8h5"/>';
    else if (type === 'input') body = '<rect x="2" y="4.5" width="12" height="7" rx="1.5"/><path d="M4.5 8h4"/>';
    else if (type === 'card') body = '<rect x="2.5" y="2.5" width="11" height="11" rx="2"/><path d="M5 6h6M5 8.5h4"/>';
    else if (type === 'image') body = '<rect x="2" y="3" width="12" height="10" rx="1.5"/><circle cx="6" cy="6.5" r="1"/><path d="M3 11l3-3 2.5 2.5L10 9l3 3"/>';
    return open + body + '</svg>';
  }

  function isDesignContainer(type) {
    return type === 'section' || type === 'container' || type === 'card';
  }

  function collectDesignIds(blocks, ids) {
    (blocks || []).forEach(function (block) {
      if (!block || typeof block !== 'object') return;
      if (typeof block.id === 'string' && block.id) ids.add(block.id);
      collectDesignIds(block.children, ids);
    });
  }

  function nextDesignId(ids) {
    var max = 0;
    ids.forEach(function (id) {
      if (id.indexOf('blk-') === 0) {
        var numeric = Number(id.slice(4));
        if (isFinite(numeric) && numeric > max) max = numeric;
      }
    });
    var next = max + 1;
    var candidate = 'blk-' + next;
    while (ids.has(candidate)) {
      next += 1;
      candidate = 'blk-' + next;
    }
    ids.add(candidate);
    return candidate;
  }

  function generateDesignId(blocks) {
    var ids = new Set();
    collectDesignIds(blocks, ids);
    return nextDesignId(ids);
  }

  function designPaletteEntries(system) {
    var out = [];
    var palette = system && system.palette ? system.palette : [];
    palette.forEach(function (entry) {
      if (!entry || typeof entry.token !== 'string' || typeof entry.hex !== 'string') return;
      var rawToken = entry.token.trim();
      var token = rawToken.indexOf('--') === 0 ? rawToken : '--' + rawToken.replace(/^-+/, '');
      if (!/^--[a-zA-Z0-9-]+$/.test(token)) return;
      var value = safeCssValue(entry.hex);
      if (!value) return;
      out.push({ token: token, value: value });
    });
    return out;
  }

  function pickDesignRole(entries, include, exclude) {
    var i;
    for (i = 0; i < entries.length; i++) {
      if (!include.test(entries[i].token)) continue;
      if (exclude && exclude.test(entries[i].token)) continue;
      return entries[i];
    }
    if (exclude) {
      for (i = 0; i < entries.length; i++) {
        if (include.test(entries[i].token)) return entries[i];
      }
    }
    return null;
  }

  function designRoleRef(entry) {
    return entry ? 'var(' + entry.token + ')' : '';
  }

  function resolveDesignRoles(system) {
    var entries = designPaletteEntries(system);
    var brandEntry = pickDesignRole(entries, /primary|brand|accent|tint/i);
    var surfaceEntry = pickDesignRole(entries, /surface|bg|background|page|panel/i, /container|elevated|variant|sunken|high|low|dim|bright|brand|accent|tint|primary|danger|error/i);
    var surfaceAltEntry = pickDesignRole(entries, /container|elevated|panel|screen|side/i);
    var textEntry = pickDesignRole(entries, /on-surface|text|label|foreground/i, /variant|secondary|muted|text-2|inverse/i);
    var mutedEntry = pickDesignRole(entries, /text-secondary|muted|text-2|outline/i);
    var dangerEntry = pickDesignRole(entries, /error|danger|red/i);
    var onBrandEntry = pickDesignRole(entries, /on-primary|on-brand|onaccent|inverse/i);
    var brand = designRoleRef(brandEntry) || '#6750A4';
    var surface = designRoleRef(surfaceEntry) || designRoleRef(entries[1] || null) || designRoleRef(entries[0] || null) || '#FFFFFF';
    var surfaceAlt = designRoleRef(surfaceAltEntry) || designRoleRef(entries[1] || null) || surface;
    var text = designRoleRef(textEntry) || designRoleRef(entries[2] || null) || '#1D1B20';
    var muted = designRoleRef(mutedEntry) || text || '#6B7280';
    var danger = designRoleRef(dangerEntry) || '#B3261E';
    var onBrand = designRoleRef(onBrandEntry) || surface;
    if (onBrand === brand) onBrand = '#FFFFFF';
    return { brand: brand, onBrand: onBrand, surface: surface, surfaceAlt: surfaceAlt, text: text, muted: muted, danger: danger };
  }

  function createDesignBlock(type, id, system) {
    var roles = resolveDesignRoles(system);
    var defaults = {
      section: { children: [], style: { display: 'flex', 'flex-direction': 'column', gap: '24px', padding: '32px' } },
      container: { children: [], style: { display: 'flex', 'flex-direction': 'column', gap: '12px', padding: '24px' } },
      heading: { text: 'Título', style: { 'font-size': '36px', 'font-weight': '700', color: roles.text } },
      text: { text: 'Escribí un párrafo breve…', style: { 'font-size': '16px', color: roles.muted } },
      button: {
        text: 'Botón',
        style: {
          'font-size': '16px',
          'font-weight': '600',
          background: roles.brand,
          color: roles.onBrand,
          padding: '10px 20px',
          'border-radius': '999px'
        }
      },
      input: {
        text: 'Escribe acá',
        style: {
          'font-size': '16px',
          padding: '10px',
          'border-radius': '8px',
          background: roles.surface,
          color: roles.text,
          border: '1px solid color-mix(in srgb, ' + roles.muted + ' 32%, transparent)'
        }
      },
      card: {
        children: [],
        style: {
          display: 'flex',
          'flex-direction': 'column',
          gap: '8px',
          padding: '20px',
          'border-radius': '16px',
          background: roles.surfaceAlt,
          'box-shadow': '0 1px 3px rgb(0 0 0 / 0.08)'
        }
      },
      image: {
        src: '',
        alt: 'Imagen',
        style: {
          width: '100%',
          'max-width': '100%',
          'min-height': '160px',
          border: '1px dashed ' + roles.muted,
          'border-radius': '12px',
          background: 'color-mix(in srgb, ' + roles.surfaceAlt + ' 60%, transparent)'
        }
      },
      divider: {
        style: {
          margin: '16px 0',
          'border-top': '1px solid color-mix(in srgb, ' + roles.muted + ' 45%, transparent)'
        }
      }
    };
    var preset = defaults[type] || {};
    var block = { id: id || 'blk-1', type: type };
    Object.keys(preset).forEach(function (key) {
      if (key === 'style') block.style = Object.assign({}, preset.style);
      else if (key === 'children') block.children = [];
      else block[key] = preset[key];
    });
    if (isDesignContainer(type) && !block.children) block.children = [];
    return block;
  }

  function cloneDesignBlocks(blocks) {
    return JSON.parse(JSON.stringify(blocks || []));
  }

  function findDesignBlock(blocks, id) {
    if (!id) return null;
    for (var i = 0; i < (blocks || []).length; i++) {
      var block = blocks[i];
      if (!block || typeof block !== 'object') continue;
      if (block.id === id) return block;
      var found = findDesignBlock(block.children, id);
      if (found) return found;
    }
    return null;
  }

  function findDesignBlockParent(blocks, id) {
    if (!id) return null;
    for (var i = 0; i < (blocks || []).length; i++) {
      var block = blocks[i];
      if (block.id === id) return { parent: null, list: blocks, index: i };
      if (block.children && block.children.length) {
        var childIndex = -1;
        for (var j = 0; j < block.children.length; j++) {
          if (block.children[j].id === id) { childIndex = j; break; }
        }
        if (childIndex !== -1) return { parent: block, list: block.children, index: childIndex };
        var nested = findDesignBlockParent(block.children, id);
        if (nested) return nested;
      }
    }
    return null;
  }

  function insertDesignBlock(blocks, block, parentId, index) {
    var targetList = blocks;
    if (parentId) {
      var parent = findDesignBlock(blocks, parentId);
      if (parent && isDesignContainer(parent.type)) {
        if (!Array.isArray(parent.children)) parent.children = [];
        targetList = parent.children;
      }
    }
    if (index === undefined || index === null || isNaN(Number(index))) {
      targetList.push(block);
      return blocks;
    }
    var position = Math.max(0, Math.min(targetList.length, Math.floor(Number(index))));
    targetList.splice(position, 0, block);
    return blocks;
  }

  function updateDesignBlock(blocks, id, patch) {
    var block = findDesignBlock(blocks, id);
    if (!block) return null;
    ['text', 'src', 'alt', 'screen'].forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(patch, key)) return;
      var value = patch[key];
      if (typeof value === 'string') block[key] = value;
      else delete block[key];
    });
    if (patch.style && typeof patch.style === 'object') {
      var style = Object.assign({}, block.style || {});
      Object.keys(patch.style).forEach(function (property) {
        var value = patch.style[property];
        if (typeof value === 'string' && value !== '') style[property] = value;
        else delete style[property];
      });
      block.style = style;
    }
    return block;
  }

  function deleteDesignBlock(blocks, id) {
    var location = findDesignBlockParent(blocks, id);
    if (!location) return null;
    var removed = location.list.splice(location.index, 1);
    return removed[0] || null;
  }

  function moveDesignBlock(blocks, id, direction) {
    var location = findDesignBlockParent(blocks, id);
    if (!location) return false;
    var target = location.index + direction;
    if (target < 0 || target >= location.list.length) return false;
    var current = location.list[location.index];
    location.list[location.index] = location.list[target];
    location.list[target] = current;
    return true;
  }

  function cloneDesignBlockWithIds(block, ids) {
    var copy = { id: nextDesignId(ids), type: block.type };
    if (block.text !== undefined) copy.text = block.text;
    if (block.src !== undefined) copy.src = block.src;
    if (block.alt !== undefined) copy.alt = block.alt;
    if (block.style) copy.style = Object.assign({}, block.style);
    if (block.children) copy.children = block.children.map(function (child) { return cloneDesignBlockWithIds(child, ids); });
    return copy;
  }

  function duplicateDesignBlock(blocks, id) {
    var location = findDesignBlockParent(blocks, id);
    if (!location) return null;
    var ids = new Set();
    collectDesignIds(blocks, ids);
    var copy = cloneDesignBlockWithIds(location.list[location.index], ids);
    location.list.splice(location.index + 1, 0, copy);
    return copy;
  }

  function ensureDesignIds(blocks) {
    var ids = new Set();
    collectDesignIds(blocks, ids);
    var visit = function (list) {
      (list || []).forEach(function (block) {
        if (!block || typeof block !== 'object') return;
        if (!block.id) block.id = nextDesignId(ids);
        else ids.add(block.id);
        if (Array.isArray(block.children)) visit(block.children);
      });
    };
    visit(blocks);
  }

  function assetPathFromSrc(src) {
    var value = String(src || '').trim();
    if (!value) return null;
    if (value.indexOf('/api/designs/asset') === 0) {
      var queryIndex = value.indexOf('?');
      if (queryIndex === -1) return null;
      var params = new URLSearchParams(value.slice(queryIndex + 1));
      var path = params.get('path');
      if (!path) return null;
      var normalized = path.replace(/^[/]+/, '');
      return normalized.indexOf('assets/') === 0 ? normalized : null;
    }
    if (value.indexOf('assets/') === 0) return value;
    return null;
  }

  function designAssetUrl(slug, path) {
    return '/api/designs/asset?slug=' + encodeURIComponent(slug) + '&path=' + encodeURIComponent(path);
  }

  function relativeAssetSrc(src) {
    var value = String(src || '').trim();
    if (!value) return '';
    var path = assetPathFromSrc(value);
    return path || value;
  }

  function safeCssValue(value) {
    return String(value).replace(/[;{}<>]/g, '').trim();
  }

  function designSystemCssVars(system) {
    var vars = {};
    var palette = system && system.palette ? system.palette : [];
    palette.forEach(function (entry) {
      if (!entry || typeof entry.token !== 'string' || typeof entry.hex !== 'string') return;
      var rawToken = entry.token.trim();
      var token = rawToken.indexOf('--') === 0 ? rawToken : '--' + rawToken.replace(/^-+/, '');
      if (!/^--[a-zA-Z0-9-]+$/.test(token)) return;
      var value = safeCssValue(entry.hex);
      if (value) vars[token] = value;
    });
    var font = safeCssValue(String((system && system.fontFamily) || '')) || 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
    vars['--fw-font'] = font;
    return vars;
  }

  function designCssDeclarations(style) {
    var declarations = [];
    Object.keys(style || {}).forEach(function (property) {
      var value = style[property];
      if (!/^[a-zA-Z-]+$/.test(property)) return;
      if (typeof value !== 'string') return;
      var raw = value.trim();
      if (!raw || /[;{}<>]/.test(raw)) return;
      declarations.push(property + ': ' + raw + ';');
    });
    return declarations;
  }

  function escapeCssAttr(value) {
    return String(value || '').replace(/[^a-zA-Z0-9_-]/g, '');
  }

  function collectDesignBlockRules(blocks, prefix, out) {
    (blocks || []).forEach(function (block) {
      if (!block || typeof block !== 'object') return;
      var declarations = designCssDeclarations(block.style);
      if (declarations.length) {
        var selector = (prefix ? prefix + ' ' : '') + '[data-fw-id="' + escapeCssAttr(block.id) + '"]';
        out.push(selector + ' {' + NL + declarations.map(function (line) { return '  ' + line; }).join(NL) + NL + '}');
      }
      collectDesignBlockRules(block.children, prefix, out);
    });
  }

  function designBaseRules(prefix) {
    var p = prefix || '';
    var lines = [];
    if (p) {
      lines.push(p + ' *,', p + ' *::before,', p + ' *::after {', '  box-sizing: border-box;', '}');
    } else {
      lines.push('*,', '*::before,', '*::after {', '  box-sizing: border-box;', '}', 'html,', 'body {', '  margin: 0;', '}', 'body {', '  font-family: var(--fw-font);', '  color: var(--on-surface, var(--text, var(--label, var(--colorNeutralForeground1, var(--text-primary, #1d1b20)))));', '  background: var(--surface, var(--background, var(--bg, var(--bg-app, var(--page, var(--colorNeutralBackground1, #ffffff))))));', '  line-height: 1.5;', '}', '#page {', '  min-height: 100vh;', '}');
    }
    lines.push(p + '.fw-block {', '  min-width: 0;', '}');
    lines.push(p + '.fw-section,', p + '.fw-container,', p + '.fw-card {', '  display: flex;', '  flex-direction: column;', '  gap: 16px;', '}');
    lines.push(p + '.fw-heading {', '  margin: 0;', '  font-family: inherit;', '  line-height: 1.2;', '}');
    lines.push(p + '.fw-text {', '  margin: 0;', '}');
    lines.push(p + '.fw-button {', '  display: inline-flex;', '  align-items: center;', '  justify-content: center;', '  align-self: flex-start;', '  padding: 10px 18px;', '  border: 0;', '  border-radius: 8px;', '  background: var(--primary, var(--tint, var(--accent, var(--colorBrandBackground, #6750a4))));', '  color: var(--on-primary, var(--on-brand, var(--surface, #ffffff)));', '  font: inherit;', '  font-weight: 600;', '  cursor: pointer;', '}');
    lines.push(p + '.fw-input {', '  width: 100%;', '  padding: 10px 12px;', '  border: 1px solid color-mix(in srgb, currentColor 22%, transparent);', '  border-radius: 8px;', '  background: transparent;', '  color: inherit;', '  font: inherit;', '}');
    lines.push(p + '.fw-card {', '  padding: 16px;', '  border-radius: 12px;', '  background: color-mix(in srgb, var(--surface-container, var(--bg-elevated, #ffffff)) 70%, transparent);', '  box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);', '}');
    lines.push(p + '.fw-image {', '  display: block;', '  max-width: 100%;', '  height: auto;', '}');
    lines.push(p + '.fw-divider {', '  width: 100%;', '  margin: 16px 0;', '  border: 0;', '  border-top: 1px solid color-mix(in srgb, currentColor 20%, transparent);', '}');
    return lines;
  }

  function designExportCss(system, blocks) {
    var vars = designSystemCssVars(system);
    var root = [':root {'];
    Object.keys(vars).forEach(function (token) { root.push('  ' + token + ': ' + vars[token] + ';'); });
    root.push('}');
    var rules = [];
    collectDesignBlockRules(blocks, '', rules);
    return root.concat(designBaseRules(''), rules).join(NL) + NL;
  }

  function escHtml(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderDesignBlockHtml(block) {
    var type = block.type || 'container';
    var cls = ' class="fw-block fw-' + escHtml(type) + '" data-fw-id="' + escHtml(block.id || '') + '"';
    var children = (block.children || []).map(renderDesignBlockHtml).join(NL);
    if (type === 'section') return '<section' + cls + '>' + NL + children + NL + '</section>';
    if (type === 'container') return '<div' + cls + '>' + NL + children + NL + '</div>';
    if (type === 'card') return '<article' + cls + '>' + NL + children + NL + '</article>';
    if (type === 'heading') return '<h2' + cls + '>' + escHtml(block.text || '') + '</h2>';
    if (type === 'text') return '<p' + cls + '>' + escHtml(block.text || '') + '</p>';
    if (type === 'button') return '<button' + cls + (block.screen ? ' data-fw-screen="' + escHtml(block.screen) + '"' : '') + ' type="button">' + escHtml(block.text || '') + '</button>';
    if (type === 'input') return '<input' + cls + ' type="text" placeholder="' + escHtml(block.text || '') + '" />';
    if (type === 'image') return '<img' + cls + ' src="' + escHtml(relativeAssetSrc(block.src)) + '" alt="' + escHtml(block.alt || '') + '" />';
    if (type === 'divider') return '<hr' + cls + ' />';
    return '<div' + cls + '>' + NL + children + NL + '</div>';
  }

  function previewShellCss() {
    return [
      '*,*::before,*::after{box-sizing:border-box}',
      'html,body{height:100%;margin:0}',
      'body{font-family:var(--fw-font,system-ui,sans-serif);background:var(--surface-container-low,#f6f1ea);color:var(--on-surface,#1d1b20);overflow:hidden}',
      '.pv-app{display:flex;height:100vh;height:100dvh}',
      '.pv-main{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0;position:relative}',
      '.pv-stage{flex:1;min-height:0;display:flex;justify-content:center;padding:0;overflow:hidden}',
      '.pv-frame{width:100%;max-width:none;height:100%;overflow:auto;border:0;border-radius:0;background:var(--surface,#fff);box-shadow:none;scrollbar-width:thin}',
      '.pv-screen{min-height:100%;background:var(--surface,#fff);color:var(--on-surface,#1d1b20);font-family:var(--fw-font,system-ui,sans-serif);line-height:1.5}',
      '.pv-screen[hidden]{display:none}'
    ].join(NL);
  }

  function generateDesignHtml(slug, name, blocks, screens, activeScreenId) {
    var list = Array.isArray(screens) && screens.length ? screens : [{ id: 'inicio', name: 'Inicio', group: 'General', blocks: blocks || [] }];
    var validActive = activeScreenId;
    var hasActive = list.some(function (screen) { return screen.id === validActive; });
    if (!hasActive) validActive = list[0].id;
    var screensHtml = list.map(function (screen) {
      var body = (screen.blocks || []).map(renderDesignBlockHtml).join(NL);
      return '<section class="pv-screen" data-pv-screen="' + escHtml(screen.id) + '"' + (screen.id === validActive ? '' : ' hidden') + '>' + NL + body + NL + '</section>';
    }).join(NL);
    var script = [
      '(function(){',
      '  var screens = Array.prototype.slice.call(document.querySelectorAll("[data-pv-screen]"));',
      '  function showScreen(id) {',
      '    screens.forEach(function(screen){ screen.hidden = screen.getAttribute("data-pv-screen") !== id; });',
      '  }',
      '  window.fwPreviewShowScreen = showScreen;',
      '  Array.prototype.slice.call(document.querySelectorAll("[data-fw-screen]")).forEach(function(block){',
      '    block.addEventListener("click", function(){ var id = block.getAttribute("data-fw-screen"); if (id) showScreen(id); });',
      '  });',
      '})();'
    ].join(NL);
    return '<!doctype html>' + NL +
      '<html lang="es">' + NL +
      '<head>' + NL +
      '<meta charset="utf-8" />' + NL +
      '<meta name="viewport" content="width=device-width, initial-scale=1" />' + NL +
      '<title>' + escHtml(name || slug) + '</title>' + NL +
      '<link rel="stylesheet" href="styles.css" />' + NL +
      '<style>' + NL + previewShellCss() + NL + '</style>' + NL +
      '</head>' + NL +
      '<body data-design="' + escHtml(slug) + '">' + NL +
      '<div class="pv-app">' + NL +
      '<main class="pv-main">' + NL +
      '<div class="pv-stage"><div class="pv-frame">' + NL +
      screensHtml + NL +
      '</div></div>' + NL +
      '</main>' + NL +
      '</div>' + NL +
      '<' + 'script>' + NL + script + NL + '<' + '/script>' + NL +
      '</body>' + NL +
      '</html>' + NL;
  }

  function designSystemChoices() {
    var out = [];
    var seen = {};
    var report = state.design;
    if (report) {
      (report.systems || []).forEach(function (system) {
        if (system && system.id && !seen[system.id]) { seen[system.id] = true; out.push(system); }
      });
      ((report.project || {}).systems || []).forEach(function (system) {
        if (system && system.id && !seen[system.id]) { seen[system.id] = true; out.push(system); }
      });
    }
    return out;
  }

  function findDesignSystemInfo(id) {
    if (!id) return null;
    var list = designSystemChoices();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function designSystemLabel(system) {
    if (!system) return '';
    return system.name || system.title || system.id || '';
  }

  function designSystemName(id) {
    if (!id) return 'Sin sistema de diseño';
    var info = findDesignSystemInfo(id);
    return info ? designSystemLabel(info) : id;
  }

  function designSystemOptionLabel(system) {
    if (!system) return '';
    var label = designSystemLabel(system);
    var id = system.id || '';
    if (!label) return id;
    if (!id || label.toLowerCase() === String(id).toLowerCase()) return label;
    return label + ' (' + id + ')';
  }

  function designSystemSwatchColor(id) {
    if (!id) return '';
    var info = findDesignSystemInfo(id);
    var entries = designPaletteEntries(info);
    var brand = pickDesignRole(entries, /primary|brand|accent|tint/i) || entries[0] || null;
    return brand ? brand.value : '';
  }

  function designPreviewUrl(slug) {
    return '/design-preview/' + encodeURIComponent(slug) + '/index.html';
  }

  function loadDesigns(force) {
    if (!force && state.designs) return Promise.resolve(state.designs);
    if (state.designsPromise) return state.designsPromise;
    state.designsLoading = true;
    state.designsPromise = fetchJson('/api/designs').then(function (data) {
      state.designsLoading = false;
      state.designsPromise = null;
      state.designs = Array.isArray(data && data.designs) ? data.designs : [];
      state.designsError = null;
      return state.designs;
    }, function (error) {
      state.designsLoading = false;
      state.designsPromise = null;
      state.designsError = error;
      throw error;
    });
    return state.designsPromise;
  }

  function refreshDesignViews() {
    renderDesignList();
    if (state.view === 'design' && (state.designMode === 'ver' || designStage() === 'picker')) renderDesignDetail();
  }

  function renderDesignsRail() {
    var container = q('[data-list="designs"]');
    if (!container) return;
    container.textContent = '';
    if (state.designsError && !state.designs) {
      container.appendChild(el('p', { class: 'row--empty', text: state.designsError.message || 'No se pudieron leer los diseños.' }));
      return;
    }
    if (!state.designs) {
      container.appendChild(el('p', { class: 'loading', text: 'Leyendo mis diseños…' }));
      return;
    }
    if (!state.designs.length) {
      container.appendChild(el('p', { class: 'row--empty rail__empty', text: 'Todavía no tenés diseños.' }));
      return;
    }
    state.designs.forEach(function (design) {
      var active = state.designEditorSlug === design.slug;
      var swatch = designSystemSwatchColor(design.designSystem);
      var dot = el('span', { class: 'row__lead-dot' + (swatch ? '' : ' row__lead-dot--none'), 'aria-hidden': 'true' });
      if (swatch) dot.style.background = swatch;
      var systemLabel = design.designSystem ? designSystemName(design.designSystem) : 'sin sistema';
      container.appendChild(el('button', {
        type: 'button',
        class: 'row row--design row--design-mine',
        'aria-current': active ? 'true' : 'false',
        title: 'design/' + design.slug + '/ · ' + fmtDesignDate(design.updatedAt),
        onclick: function () { navigate('#/design/editor/' + encodeURIComponent(design.slug)); }
      }, [
        el('span', { class: 'row__lead' }, [dot]),
        el('span', { class: 'row__name', text: design.name || design.slug }),
        el('span', { class: 'row__meta row__meta-text', text: systemLabel })
      ]));
    });
  }

  function designSystemChip(systemId) {
    var hasSystem = !!systemId;
    var label = hasSystem ? designSystemName(systemId) : 'Sin sistema';
    var swatch = hasSystem ? designSystemSwatchColor(systemId) : '';
    var dot = el('span', { class: 'design-chip__dot' + (swatch ? '' : ' design-chip__dot--none'), 'aria-hidden': 'true' });
    if (swatch) dot.style.background = swatch;
    return el('span', {
      class: 'design-chip design-chip--system' + (hasSystem ? '' : ' design-chip--muted'),
      title: hasSystem ? 'Sistema de diseño: ' + label : 'Sin sistema de diseño'
    }, [
      dot,
      el('span', { class: 'design-chip__label', text: label })
    ]);
  }

  function designMineCard(design) {
    var card = el('article', { class: 'design-card design-card--mine', dataset: { designSlug: design.slug } });
    var media = el('div', { class: 'design-card__media design-card__media--mine', 'aria-hidden': 'true' });
    media.appendChild(el('div', { class: 'design-card__fallback' }, [
      el('span', {
        class: 'design-card__fallback-mark',
        text: String(design.name || design.slug || '?').slice(0, 1).toUpperCase()
      }),
      el('span', { class: 'design-card__fallback-label', text: 'Vista previa' })
    ]));
    var preview = el('iframe', {
      class: 'design-card__frame',
      src: designPreviewUrl(design.slug),
      title: 'Vista previa de ' + (design.name || design.slug),
      loading: 'lazy',
      tabindex: '-1',
      scrolling: 'no'
    });
    watchDesignPreviewFrame(preview);
    media.appendChild(preview);
    card.appendChild(media);
    card.appendChild(el('div', { class: 'design-card__body' }, [
      el('div', { class: 'design-card__head' }, [
        el('h3', { class: 'design-card__name', text: design.name || design.slug }),
        designSystemChip(design.designSystem)
      ]),
      el('time', {
        class: 'design-card__date',
        datetime: design.updatedAt || '',
        text: 'Actualizado ' + fmtDesignDate(design.updatedAt)
      }),
      el('p', { class: 'design-card__path', text: 'design/' + design.slug + '/' }),
      el('div', { class: 'design-card__actions design-card__actions--mine' }, [
        el('button', {
          type: 'button',
          class: 'btn btn--primary btn--sm',
          text: 'Abrir en editor',
          onclick: function () { navigate('#/design/editor/' + encodeURIComponent(design.slug)); }
        }),
        el('button', {
          type: 'button',
          class: 'btn btn--ghost btn--sm',
          text: 'Duplicar',
          onclick: function () { duplicateDesignEntry(design); }
        }),
        el('button', {
          type: 'button',
          class: 'btn btn--ghost btn--danger btn--sm design-card__delete',
          text: 'Borrar',
          onclick: function () { deleteDesignEntry(design); }
        })
      ])
    ]));
    return card;
  }

  function renderDesignNewForm() {
    var choices = designSystemChoices();
    var projectSystems = ((state.design || {}).project || {}).systems || [];
    var defaultSystem = projectSystems.length ? projectSystems[0].id : '';
    var nameInput = el('input', {
      class: 'design-input',
      type: 'text',
      name: 'name',
      placeholder: 'Mi landing',
      autocomplete: 'off',
      required: 'required',
      'aria-label': 'Nombre del diseño'
    });
    var systemSelect = el('select', { class: 'design-input', name: 'designSystem', 'aria-label': 'Sistema de diseño' });
    systemSelect.appendChild(el('option', { value: '', text: 'Sin sistema', title: 'Sin sistema de diseño' }));
    choices.forEach(function (system) {
      systemSelect.appendChild(el('option', { value: system.id, text: designSystemOptionLabel(system) }));
    });
    systemSelect.value = defaultSystem || '';
    if (systemSelect.value !== (defaultSystem || '')) systemSelect.value = '';
    var swatch = el('span', { class: 'design-swatch design-system-swatch', 'aria-hidden': 'true' });
    var applySwatch = function (value) {
      var color = value ? designSystemSwatchColor(value) : '';
      swatch.style.background = color || 'transparent';
    };
    applySwatch(systemSelect.value);
    systemSelect.addEventListener('change', function () { applySwatch(systemSelect.value); });
    var form = el('form', {
      class: 'design-new-form',
      dataset: { newDesignForm: '' },
      onsubmit: function (event) {
        event.preventDefault();
        submitDesignNewForm(nameInput.value, systemSelect.value);
      }
    }, [
      el('p', { class: 'design-new-form__title', text: 'Nuevo diseño' }),
      el('label', { class: 'design-field' }, [
        el('span', { class: 'design-field__label', text: 'Nombre' }),
        nameInput
      ]),
      el('label', { class: 'design-field' }, [
        el('span', { class: 'design-field__label', text: 'Sistema de diseño' }),
        el('span', { class: 'design-system-control' }, [swatch, systemSelect])
      ]),
      el('div', { class: 'design-new-form__actions' }, [
        el('button', { type: 'submit', class: 'btn btn--primary btn--sm', text: state.designNewBusy ? 'Creando…' : 'Crear diseño', disabled: state.designNewBusy ? 'disabled' : null }),
        el('button', {
          type: 'button',
          class: 'btn btn--ghost btn--sm',
          text: 'Cancelar',
          onclick: closeDesignNewForm
        })
      ])
    ]);
    if (state.designNewError) {
      form.appendChild(el('p', { class: 'design-new-form__error', role: 'alert', text: state.designNewError }));
    }
    return form;
  }

  function closeDesignNewForm() {
    state.designNewOpen = false;
    state.designNewError = null;
    renderDesignDetail();
  }

  function bindDesignNewDrawerKeys() {
    if (state.designNewEscBound) return;
    state.designNewEscBound = true;
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && state.designNewOpen) {
        event.preventDefault();
        closeDesignNewForm();
      }
    });
  }

  function renderDesignNewDrawer() {
    bindDesignNewDrawerKeys();
    var wrap = el('div', { class: 'design-drawer-wrap', dataset: { newDesignDrawer: '' } });
    wrap.appendChild(el('div', {
      class: 'design-drawer__scrim',
      'aria-hidden': 'true',
      onclick: closeDesignNewForm
    }));
    var drawer = el('aside', {
      class: 'design-drawer',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': 'Nuevo diseño'
    }, [renderDesignNewForm()]);
    wrap.appendChild(drawer);
    setTimeout(function () {
      var input = drawer.querySelector('input[name="name"]');
      if (input && typeof input.focus === 'function') input.focus();
    }, 0);
    return wrap;
  }

  function renderDesignPicker() {
    var section = el('section', { class: 'design-picker', 'data-design-picker': '' });
    var heading = el('header', { class: 'design-picker__head' }, [
      el('div', { class: 'design-picker__heading' }, [
        el('p', { class: 'doc-head__path', text: 'design/' }),
        el('h1', { class: 'design-picker__title', text: 'Editor de diseños' }),
        el('p', { class: 'design-picker__subtitle', text: 'Elegí un diseño para editar o creá uno nuevo.' })
      ]),
      el('button', {
        type: 'button',
        class: 'btn btn--primary',
        text: 'Nuevo diseño',
        'data-new-design': '',
        onclick: function () {
          state.designNewOpen = true;
          state.designNewError = null;
          renderDesignDetail();
        }
      })
    ]);
    section.appendChild(heading);
    if (state.designsActionError) {
      section.appendChild(el('p', { class: 'design-mine__error', role: 'alert', text: state.designsActionError }));
    }
    if (state.designsError && !state.designs) {
      section.appendChild(el('p', { class: 'design-mine__error', role: 'alert', text: state.designsError.message || 'No se pudieron leer los diseños.' }));
      return section;
    }
    if (!state.designs) {
      section.appendChild(el('p', { class: 'loading', text: 'Leyendo mis diseños…' }));
      if (!state.designsLoading) loadDesigns().then(refreshDesignViews, refreshDesignViews);
      return section;
    }
    if (!state.designs.length) {
      section.appendChild(el('div', { class: 'design-mine__empty design-picker__empty' }, [
        el('span', {
          class: 'design-mine__empty-icon',
          'aria-hidden': 'true',
          html: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9h17M8 4.5v15"/><path d="M12 12.5h5M12 15.5h3"/></svg>'
        }),
        el('p', { class: 'design-mine__empty-title', text: 'Todavía no tenés diseños' }),
        el('p', { class: 'design-mine__empty-text', text: 'Creá tu primer diseño para empezar a editarlo con bloques, estilos y el sistema de diseño del proyecto.' }),
        el('button', {
          type: 'button',
          class: 'btn btn--primary',
          text: 'Crear el primero',
          onclick: function () {
            state.designNewOpen = true;
            state.designNewError = null;
            renderDesignDetail();
          }
        })
      ]));
      if (state.designNewOpen) section.appendChild(renderDesignNewDrawer());
      return section;
    }
    if (state.designNewOpen) section.appendChild(renderDesignNewDrawer());
    var grid = el('div', { class: 'design-mine__grid design-picker__grid' });
    state.designs.forEach(function (design) { grid.appendChild(designMineCard(design)); });
    section.appendChild(grid);
    return section;
  }

  function renderDesignEditorLoadError(ed) {
    var container = q('[data-detail="design"]');
    if (!container) return;
    container.textContent = '';
    delete container.dataset.mode;
    var slug = ed && ed.slug ? ed.slug : '';
    var section = el('section', { class: 'design-picker', 'data-design-picker': '' }, [
      el('header', { class: 'design-picker__head' }, [
        el('div', { class: 'design-picker__heading' }, [
          el('p', { class: 'doc-head__path', text: slug ? 'design/' + slug + '/' : 'design/' }),
          el('h1', { class: 'design-picker__title', text: 'No se pudo abrir el diseño' })
        ])
      ]),
      emptyState({
        title: 'Ese diseño ya no está disponible',
        text: ed && ed.loadError && ed.loadError.message ? ed.loadError.message : 'No se pudo abrir el diseño.',
        hint: 'Volvé al selector para elegir otro diseño.'
      }),
      el('div', { class: 'design-picker__back' }, [
        el('button', {
          type: 'button',
          class: 'btn btn--primary',
          text: 'Volver al selector',
          onclick: function () {
            clearLastDesignSlug();
            navigate('#/design/editor');
          }
        })
      ])
    ]);
    container.appendChild(section);
    container.scrollTop = 0;
  }

  function submitDesignNewForm(name, systemId) {
    var trimmed = String(name || '').trim();
    if (!trimmed) {
      state.designNewError = 'Poné un nombre para el diseño.';
      renderDesignDetail();
      return;
    }
    state.designNewBusy = true;
    state.designNewError = null;
    renderDesignDetail();
    requestJson('/api/designs', {
      method: 'POST',
      body: { name: trimmed, designSystem: systemId ? systemId : null }
    }).then(function (created) {
      state.designNewBusy = false;
      state.designNewOpen = false;
      state.designNewError = null;
      loadDesigns(true).then(function () {}, function () {});
      if (created && created.slug) navigate('#/design/editor/' + encodeURIComponent(created.slug));
      else refreshDesignViews();
    }, function (error) {
      state.designNewBusy = false;
      state.designNewError = error && error.message ? error.message : 'No se pudo crear el diseño.';
      renderDesignDetail();
    });
  }

  function duplicateDesignEntry(design) {
    state.designsActionError = null;
    requestJson('/api/designs/duplicate', { method: 'POST', body: { slug: design.slug } }).then(function () {
      return loadDesigns(true).then(refreshDesignViews, refreshDesignViews);
    }, function (error) {
      state.designsActionError = error && error.message ? error.message : 'No se pudo duplicar el diseño.';
      refreshDesignViews();
    });
  }

  function deleteDesignEntry(design) {
    if (window.confirm && !window.confirm('¿Borrar el diseño "' + (design.name || design.slug) + '"? Esta acción no se puede deshacer.')) return;
    state.designsActionError = null;
    requestJson('/api/designs?slug=' + encodeURIComponent(design.slug), { method: 'DELETE', body: { slug: design.slug } }).then(function () {
      return loadDesigns(true).then(refreshDesignViews, refreshDesignViews);
    }, function (error) {
      state.designsActionError = error && error.message ? error.message : 'No se pudo borrar el diseño.';
      refreshDesignViews();
    });
  }

  function setDesignMode(mode) {
    navigate(mode === 'editor' ? '#/design/editor' : '#/design');
  }

  function resetEditorState(slug) {
    return {
      slug: slug || null,
      name: slug || '',
      designSystem: null,
      html: false,
      createdAt: null,
      updatedAt: null,
      blocks: [],
      screens: [],
      activeScreenId: null,
      viewport: 'desktop',
      leftCollapsed: false,
      saveState: 'saved',
      saveError: null,
      saveTimer: null,
      loading: true,
      loaded: false,
      loadError: null
    };
  }

  function fetchDesignFile(slug, path) {
    return fetchJson('/api/designs/file?slug=' + encodeURIComponent(slug) + '&path=' + encodeURIComponent(path));
  }

  function newEditorScreenId() {
    return 'pantalla-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function normalizeEditorScreens(rawScreens, fallbackBlocks) {
    var out = [];
    var seen = {};
    if (Array.isArray(rawScreens)) {
      rawScreens.forEach(function (entry, index) {
        if (!entry || typeof entry !== 'object') return;
        var id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : ('pantalla-' + (index + 1));
        var base = id;
        var suffix = 2;
        while (seen[id]) { id = base + '-' + suffix; suffix += 1; }
        seen[id] = true;
        var screen = {
          id: id,
          name: typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : ('Pantalla ' + (index + 1)),
          blocks: Array.isArray(entry.blocks) ? entry.blocks : []
        };
        if (typeof entry.group === 'string' && entry.group.trim()) screen.group = entry.group.trim();
        out.push(screen);
      });
    }
    if (!out.length) {
      out.push({
        id: 'inicio',
        name: 'Inicio',
        group: 'General',
        blocks: Array.isArray(fallbackBlocks) ? fallbackBlocks : []
      });
    }
    return out;
  }

  function activeEditorScreen(ed) {
    if (!ed || !Array.isArray(ed.screens) || !ed.screens.length) return null;
    var found = null;
    ed.screens.forEach(function (screen) { if (screen.id === ed.activeScreenId) found = screen; });
    return found || ed.screens[0];
  }

  function syncActiveScreenBlocks(ed) {
    var screen = activeEditorScreen(ed);
    if (screen) {
      screen.blocks = Array.isArray(ed.blocks) ? ed.blocks : [];
      ed.activeScreenId = screen.id;
    }
  }

  function setEditorActiveScreen(ed, screenId) {
    if (!ed) return;
    syncActiveScreenBlocks(ed);
    if (!Array.isArray(ed.screens) || !ed.screens.length) {
      ed.screens = normalizeEditorScreens([], ed.blocks);
    }
    var target = null;
    ed.screens.forEach(function (screen) { if (screen.id === screenId) target = screen; });
    if (!target) target = ed.screens[0];
    ed.activeScreenId = target.id;
    if (!Array.isArray(target.blocks)) target.blocks = [];
    ed.blocks = target.blocks;
  }

  function switchEditorScreen(ed, screenId) {
    if (!ed) return;
    setEditorActiveScreen(ed, screenId);
    markEditorDirty(ed);
    renderDesignEditor();
  }

  function addEditorScreen(ed) {
    if (!ed) return;
    syncActiveScreenBlocks(ed);
    var screen = {
      id: newEditorScreenId(),
      name: 'Pantalla ' + (ed.screens.length + 1),
      group: 'General',
      blocks: []
    };
    ed.screens.push(screen);
    ed.activeScreenId = screen.id;
    ed.blocks = screen.blocks;
    markEditorDirty(ed);
    renderDesignEditor();
  }

  function cloneScreensSnapshot(screens) {
    return JSON.parse(JSON.stringify(screens || []));
  }

  function editorScreensSnapshot(ed) {
    syncActiveScreenBlocks(ed);
    return cloneScreensSnapshot(ed.screens);
  }

  function allEditorBlocks(ed) {
    var out = [];
    if (!ed) return out;
    syncActiveScreenBlocks(ed);
    if (Array.isArray(ed.screens) && ed.screens.length) {
      ed.screens.forEach(function (screen) {
        (screen.blocks || []).forEach(function (block) { out.push(block); });
      });
    } else {
      (ed.blocks || []).forEach(function (block) { out.push(block); });
    }
    return out;
  }

  function editorCurrentSystem(ed) {
    if (!ed || !ed.designSystem) return null;
    return findDesignSystemInfo(ed.designSystem);
  }

  function ensureDesignEditorLoaded(slug) {
    if (!slug) {
      if (!state.editor || state.editor.slug !== null) state.editor = resetEditorState(null);
      renderDesignEditor();
      return;
    }
    if (state.editor && state.editor.slug === slug && (state.editor.loading || state.editor.loaded)) {
      renderDesignEditor();
      return;
    }
    var ed = resetEditorState(slug);
    state.editor = ed;
    renderDesignEditor();
    var designPromise = fetchDesignFile(slug, 'design.json').then(function (file) {
      return { ok: true, file: file };
    }, function (error) {
      return { ok: false, error: error };
    });
    var catalogPromise = loadDesign().then(function () { return null; }, function () { return null; });
    Promise.all([designPromise, catalogPromise]).then(function (results) {
      if (state.editor !== ed) return;
      var result = results[0];
      ed.loading = false;
      if (!result.ok) {
        ed.loadError = result.error;
        if (result.error && result.error.status === 404 && readLastDesignSlug() === slug) {
          clearLastDesignSlug();
        }
        renderDesignEditor();
        return;
      }
      try {
        var raw = result.file && typeof result.file.content === 'string' ? JSON.parse(result.file.content) : (result.file || {});
        var isHtml = raw.html === true;
        ed.html = isHtml;
        ed.name = typeof raw.title === 'string' && raw.title
          ? raw.title
          : (typeof raw.name === 'string' && raw.name ? raw.name : slug);
        ed.designSystem = typeof raw.designSystem === 'string' && raw.designSystem ? raw.designSystem : null;
        ed.createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
        ed.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;
        if (isHtml) {
          ed.blocks = [];
          ed.screens = [];
          ed.activeScreenId = null;
        } else {
          var storedBlocks = Array.isArray(raw.blocks) ? raw.blocks : [];
          ed.screens = normalizeEditorScreens(raw.screens, storedBlocks);
          var storedActive =
            typeof raw.activeScreenId === 'string' &&
            ed.screens.some(function (screen) { return screen.id === raw.activeScreenId; })
              ? raw.activeScreenId
              : ed.screens[0].id;
          ed.activeScreenId = storedActive;
          ed.screens.forEach(function (screen) { ensureDesignIds(screen.blocks || []); });
          var activeStored = activeEditorScreen(ed);
          ed.blocks = activeStored ? activeStored.blocks : storedBlocks;
          ensureDesignIds(ed.blocks);
        }
        ed.loaded = true;
        ed.loadError = null;
        ed.saveState = 'saved';
        ed.saveError = null;
        rememberLastDesignSlug(slug);
        renderDesignEditor();
      } catch (error) {
        ed.loadError = new Error('design.json no es JSON válido.');
        renderDesignEditor();
      }
    });
  }

  function refreshDesignEditorFromServer() {
    if (document.hidden || state.view !== 'design') return;
    var ed = state.editor;
    var activeEditor = !!(
      ed &&
      ed.slug &&
      ed.loaded &&
      state.designMode === 'editor' &&
      state.designEditorSlug === ed.slug
    );
    if (activeEditor && (ed.saveState !== 'saved' || ed.saveTimer)) return;
    fetchJson('/api/designs').then(function (data) {
      var designs = data && Array.isArray(data.designs) ? data.designs : [];
      state.designs = designs;
      if (state.designMode === 'ver') refreshDesignViews();
      if (
        !activeEditor ||
        state.view !== 'design' ||
        state.designMode !== 'editor' ||
        state.editor !== ed ||
        !ed.loaded ||
        ed.saveState !== 'saved' ||
        ed.saveTimer
      ) {
        return;
      }
      var summary = null;
      designs.forEach(function (entry) {
        if (entry && entry.slug === ed.slug) summary = entry;
      });
      if (!summary) return;
      var changed =
        summary.updatedAt !== ed.updatedAt ||
        summary.name !== ed.name ||
        (summary.designSystem || null) !== (ed.designSystem || null);
      if (!changed) return;
      state.editor = null;
      ensureDesignEditorLoaded(ed.slug);
    }, function () {});
  }

  function saveStateText(ed) {
    if (ed.saveState === 'error') return 'Error al guardar';
    if (ed.saveState === 'saving') return 'Guardando…';
    return 'Guardado';
  }

  function updateEditorSaveState(ed) {
    if (state.editor !== ed) return;
    var statusEl = q('[data-editor-save]');
    if (statusEl) {
      statusEl.textContent = saveStateText(ed);
      statusEl.dataset.state = ed.saveState || 'saved';
      statusEl.title = ed.saveError || '';
    }
    var errorEl = q('[data-editor-save-error]');
    if (errorEl) {
      var showError = ed.saveState === 'error' && ed.saveError;
      errorEl.hidden = !showError;
      errorEl.textContent = showError ? ed.saveError : '';
    }
  }

  function renderEditorToolbar(toolbar, ed) {
    var system = editorCurrentSystem(ed);
    var systemName = system ? designSystemLabel(system) : 'Sin sistema';
    var systemColor = designSystemSwatchColor(ed.designSystem);
    var backIcon = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5 5 8l4.5 4.5"/><path d="M5 8h7"/></svg>';
    var left = el('div', { class: 'design-editor__toolbar-group design-editor__toolbar-group--left' });
    left.appendChild(el('button', {
      type: 'button',
      class: 'btn btn--ghost design-editor__back',
      'aria-label': 'Volver a Mis diseños',
      title: 'Volver a Mis diseños',
      dataset: { editorBack: '' },
      onclick: function () {
        state.designNewOpen = false;
        state.designNewError = null;
        clearLastDesignSlug();
        navigate('#/design/editor');
      }
    }, [
      el('span', { class: 'design-editor__btn-icon', 'aria-hidden': 'true', html: backIcon })
    ]));
    left.appendChild(el('span', {
      class: 'design-editor__name-field design-editor__title',
      title: 'Nombre del diseño',
      'aria-label': 'Nombre del diseño',
      text: ed.name || ed.slug || 'Diseño'
    }));
    var chipDot = el('span', { class: 'design-chip__dot' + (systemColor ? '' : ' design-chip__dot--none'), 'aria-hidden': 'true' });
    if (systemColor) chipDot.style.background = systemColor;
    left.appendChild(el('span', { class: 'design-editor__system-chip design-chip design-chip--system', title: 'Sistema de diseño' }, [
      chipDot,
      el('span', { class: 'design-chip__label', text: systemName })
    ]));
    toolbar.appendChild(left);

    var center = el('div', { class: 'design-editor__toolbar-group design-editor__toolbar-group--center' });
    var viewportGroup = el('div', { class: 'design-editor__viewport', role: 'group', 'aria-label': 'Viewport' });
    [
      { id: 'desktop', label: 'Escritorio', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="2.5" width="12" height="8" rx="1.5"/><path d="M5.5 13.5h5M8 10.5v3"/></svg>' },
      { id: 'tablet', label: 'Tablet', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="1.5" width="10" height="13" rx="1.6"/><path d="M7 12.5h2"/></svg>' },
      { id: 'mobile', label: 'Móvil', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="4.5" y="1.5" width="7" height="13" rx="1.6"/><path d="M7.3 12.3h1.4"/></svg>' }
    ].forEach(function (viewport) {
      viewportGroup.appendChild(el('button', {
        type: 'button',
        class: 'design-editor__viewport-btn',
        'aria-pressed': ed.viewport === viewport.id ? 'true' : 'false',
        'aria-label': viewport.label,
        title: viewport.label,
        dataset: { editorViewport: viewport.id },
        onclick: function () {
          ed.viewport = viewport.id;
          renderDesignEditor();
        }
      }, [
        el('span', { class: 'design-editor__viewport-icon', 'aria-hidden': 'true', html: viewport.icon }),
        el('span', { class: 'design-editor__viewport-label', text: viewport.label })
      ]));
    });
    center.appendChild(viewportGroup);
    toolbar.appendChild(center);

    var right = el('div', { class: 'design-editor__toolbar-group design-editor__toolbar-group--right' });
    var saveEl = el('span', {
      class: 'design-editor__save',
      dataset: { editorSave: '' },
      text: saveStateText(ed)
    });
    saveEl.dataset.state = ed.saveState || 'saved';
    right.appendChild(saveEl);
    right.appendChild(el('span', {
      class: 'design-editor__save-error',
      role: 'alert',
      dataset: { editorSaveError: '' },
      hidden: ed.saveState === 'error' && ed.saveError ? null : 'hidden',
      text: ed.saveState === 'error' && ed.saveError ? ed.saveError : ''
    }));
    right.appendChild(el('a', {
      class: 'btn btn--primary design-editor__preview',
      href: '/design-preview/' + encodeURIComponent(ed.slug) + '/index.html',
      target: '_blank',
      rel: 'noopener',
      text: 'Abrir preview'
    }));
    toolbar.appendChild(right);
  }

  function renderDesignEditor() {
    var host = q('[data-design-editor]');
    if (!host) return;
    if (state.view !== 'design' || state.designMode !== 'editor' || !state.designEditorSlug) {
      host.hidden = true;
      if (state.view === 'design' && state.designMode === 'editor' && !state.designEditorSlug) {
        syncShell();
        renderDesignDetail();
      }
      return;
    }
    var ed = state.editor;
    if (ed && ed.slug === state.designEditorSlug && ed.loadError) {
      host.hidden = true;
      syncShell();
      renderDesignEditorLoadError(ed);
      return;
    }
    host.hidden = false;
    host.dataset.leftCollapsed = state.editor && state.editor.leftCollapsed ? 'true' : 'false';
    var toolbar = q('[data-editor-toolbar]', host);
    var left = q('[data-editor-left]', host);
    var canvasArea = q('[data-editor-canvas-area]', host);
    if (!toolbar || !left || !canvasArea) return;
    var scrollTop = canvasArea.scrollTop;
    toolbar.textContent = '';
    left.textContent = '';
    canvasArea.textContent = '';
    if (!ed || !ed.slug) {
      host.hidden = true;
      syncShell();
      renderDesignDetail();
      return;
    }
    renderEditorToolbar(toolbar, ed);
    if (ed.loading) {
      canvasArea.appendChild(el('p', { class: 'loading', text: 'Cargando diseño…' }));
      return;
    }
    if (ed.loadError) {
      canvasArea.appendChild(emptyState({
        title: 'No se pudo abrir el diseño',
        text: ed.loadError.message || 'Error desconocido.',
        hint: 'Volvé a Ver y probá de nuevo.'
      }));
      return;
    }
    renderEditorLeft(left, ed);
    renderEditorCanvas(canvasArea, ed);
    canvasArea.scrollTop = scrollTop;
    updateEditorSaveState(ed);
  }

  function clickHtmlNavEntry(entry) {
    var frame = document.querySelector('[data-design-canvas-frame]');
    if (!frame || !frame.contentDocument) return;
    try {
      var node = frame.contentDocument.querySelector(entry.selector);
      if (node && typeof node.click === 'function') node.click();
    } catch (error) {}
  }

  function isHtmlNavTrigger(node) {
    var tag = String(node.tagName || '').toLowerCase();
    if (tag === 'a' || tag === 'button') return true;
    var role = String(node.getAttribute('role') || '').toLowerCase();
    return role === 'button' || role === 'link' || role === 'tab';
  }

  function extractHtmlNavEntries(root) {
    var attrs = ['data-pv-target', 'data-nav', 'data-screen', 'data-fw-screen', 'data-page', 'data-view', 'data-section'];
    var attrSelector = attrs.map(function (name) { return '[' + name + ']'; }).join(',');
    var nodes = Array.prototype.slice.call(root.querySelectorAll(attrSelector)).filter(isHtmlNavTrigger);
    if (!nodes.length) {
      nodes = Array.prototype.slice.call(root.querySelectorAll('nav a[href], nav button, [role="navigation"] a[href], [role="navigation"] button, aside a[href], aside button'));
    }
    var entries = [];
    var seen = {};
    nodes.forEach(function (node) {
      var attr = '';
      for (var i = 0; i < attrs.length; i++) {
        if (node.hasAttribute(attrs[i])) { attr = attrs[i]; break; }
      }
      var target = attr ? String(node.getAttribute(attr) || '').trim() : '';
      var href = String(node.getAttribute('href') || '').trim();
      var value = attr ? target : href;
      if (!value || value.indexOf('"') !== -1) return;
      var key = (attr ? attr + ':' : 'href:') + value;
      if (seen[key]) return;
      seen[key] = true;
      var label = String(node.getAttribute('aria-label') || node.getAttribute('title') || node.textContent || '').replace(/\\s+/g, ' ').trim();
      if (!label) label = value;
      if (label.length > 48) label = label.slice(0, 47) + '…';
      entries.push({ key: key, label: label, selector: attr ? '[' + attr + '="' + value + '"]' : 'a[href="' + value + '"]' });
    });
    return entries;
  }

  function renderEditorScreensPanel(container, ed) {
    var panel = el('div', { class: 'design-panel design-screens-panel' });
    if (ed.html) {
      panel.appendChild(el('p', { class: 'design-panel__hint', text: 'Navegación del HTML del diseño. Tocá una entrada para abrirla en el canvas.' }));
      var navList = el('div', { class: 'design-screens__group', dataset: { editorHtmlNav: '' } });
      panel.appendChild(navList);
      container.appendChild(panel);
      var fillHtmlNav = function (entries) {
        navList.textContent = '';
        if (!entries.length) {
          panel.appendChild(el('p', { class: 'design-panel__hint design-screens__html-note', text: 'Este diseño HTML no tiene enlaces ni botones de navegación visibles.' }));
          return;
        }
        navList.appendChild(el('p', { class: 'design-screens__group-title', text: 'Pantallas en el HTML' }));
        var rows = [];
        entries.forEach(function (entry, index) {
          var row = el('button', {
            type: 'button',
            class: 'design-screen-row',
            title: entry.label,
            'aria-current': index === 0 ? 'true' : 'false',
            dataset: { htmlNavKey: entry.key, editorHtmlNavRow: '' },
            onclick: function () {
              rows.forEach(function (other) { other.setAttribute('aria-current', other === row ? 'true' : 'false'); });
              clickHtmlNavEntry(entry);
            }
          }, [
            el('span', { class: 'design-screen-row__name', text: entry.label })
          ]);
          rows.push(row);
          navList.appendChild(row);
        });
      };
      fetch(designPreviewUrl(ed.slug)).then(function (res) {
        return res && res.ok ? res.text() : '';
      }).then(function (html) {
        var entries = [];
        try {
          var doc = new DOMParser().parseFromString(html || '', 'text/html');
          entries = extractHtmlNavEntries(doc);
        } catch (error) {}
        fillHtmlNav(entries);
      }, function () { fillHtmlNav([]); });
      return;
    }
    panel.appendChild(el('p', { class: 'design-panel__hint', text: 'Pantallas del diseño. Tocá una para verla en el canvas.' }));
    panel.appendChild(el('button', {
      type: 'button',
      class: 'btn btn--ghost btn--sm design-screens__add',
      text: 'Nueva pantalla',
      'data-editor-add-screen': '',
      onclick: function () { addEditorScreen(ed); }
    }));
    var groups = [];
    var groupMap = {};
    (ed.screens || []).forEach(function (screen) {
      var groupName = screen.group || 'Pantallas';
      if (!groupMap[groupName]) {
        groupMap[groupName] = { name: groupName, screens: [] };
        groups.push(groupMap[groupName]);
      }
      groupMap[groupName].screens.push(screen);
    });
    groups.forEach(function (group) {
      var section = el('section', { class: 'design-screens__group' });
      section.appendChild(el('p', { class: 'design-screens__group-title', text: group.name }));
      group.screens.forEach(function (screen) {
        var active = screen.id === ed.activeScreenId;
        section.appendChild(el('button', {
          type: 'button',
          class: 'design-screen-row',
          'aria-current': active ? 'true' : 'false',
          title: screen.name || screen.id,
          dataset: { editorScreenId: screen.id },
          onclick: function () { switchEditorScreen(ed, screen.id); }
        }, [
          el('span', { class: 'design-screen-row__mark', 'aria-hidden': 'true', text: '–' }),
          el('span', { class: 'design-screen-row__name', text: screen.name || screen.id }),
          el('span', { class: 'design-screen-row__count', text: String((screen.blocks || []).length) })
        ]));
      });
      panel.appendChild(section);
    });
    container.appendChild(panel);
  }

  function renderEditorLeft(container, ed) {
    if (ed.leftCollapsed) {
      container.appendChild(el('button', {
        type: 'button',
        class: 'btn btn--ghost design-editor__panel-toggle design-editor__left-expand',
        'aria-label': 'Expandir panel de navegación',
        title: 'Expandir panel',
        'data-editor-left-toggle': '',
        text: '›',
        onclick: function () {
          ed.leftCollapsed = false;
          renderDesignEditor();
        }
      }));
      return;
    }
    var header = el('div', { class: 'design-editor__left-head' });
    header.appendChild(el('p', { class: 'design-editor__left-title', text: 'Navegación' }));
    header.appendChild(el('button', {
      type: 'button',
      class: 'btn btn--ghost design-editor__panel-toggle',
      'aria-label': 'Colapsar panel de navegación',
      title: 'Colapsar panel',
      'data-editor-left-toggle': '',
      text: '‹',
      onclick: function () {
        ed.leftCollapsed = true;
        renderDesignEditor();
      }
    }));
    container.appendChild(header);
    renderEditorScreensPanel(container, ed);
  }

  function previewActiveNavKey(doc) {
    var attrs = ['data-pv-target', 'data-nav', 'data-screen', 'data-fw-screen', 'data-page', 'data-view', 'data-section'];
    var selector = attrs.map(function (name) { return '[' + name + ']'; }).join(',');
    var nodes = Array.prototype.slice.call(doc.querySelectorAll(selector)).filter(isHtmlNavTrigger);
    if (!nodes.length) {
      nodes = Array.prototype.slice.call(doc.querySelectorAll('nav a[href], nav button, [role="navigation"] a[href], [role="navigation"] button, aside a[href], aside button'));
    }
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var cur = node.getAttribute('aria-current');
      var active = (cur !== null && cur !== 'false') || node.getAttribute('aria-selected') === 'true' || node.getAttribute('aria-pressed') === 'true' || (node.classList && (node.classList.contains('is-active') || node.classList.contains('active')));
      if (!active) continue;
      for (var j = 0; j < attrs.length; j++) {
        if (node.hasAttribute(attrs[j])) {
          return (attrs[j] + ':') + String(node.getAttribute(attrs[j]) || '').trim();
        }
      }
      var href = String(node.getAttribute('href') || '').trim();
      return href ? 'href:' + href : '';
    }
    return '';
  }

  function syncHtmlNavRows(frame) {
    var doc = frame && frame.contentDocument;
    if (!doc) return;
    var key = '';
    try { key = previewActiveNavKey(doc); } catch (error) {}
    if (!key) return;
    var rows = document.querySelectorAll('[data-editor-html-nav-row]');
    Array.prototype.forEach.call(rows, function (row) {
      row.setAttribute('aria-current', row.getAttribute('data-html-nav-key') === key ? 'true' : 'false');
    });
  }

  function bindPreviewNavSync(frame) {
    var doc = frame && frame.contentDocument;
    if (!doc || doc.__fwNavSyncBound) return;
    doc.__fwNavSyncBound = true;
    doc.addEventListener('click', function () {
      setTimeout(function () { syncHtmlNavRows(frame); }, 0);
    }, true);
    try {
      var observer = new MutationObserver(function () { syncHtmlNavRows(frame); });
      observer.observe(doc.body, { subtree: true, attributes: true, attributeFilter: ['class', 'aria-current', 'aria-selected', 'aria-pressed'] });
    } catch (error) {}
  }

  function syncPreviewActiveScreen(frame, ed) {
    if (!ed || !ed.activeScreenId) return;
    try {
      var win = frame.contentWindow;
      var screenId = String(ed.activeScreenId).replace(/[^a-zA-Z0-9_-]/g, '');
      if (win && typeof win.fwPreviewShowScreen === 'function') { win.fwPreviewShowScreen(screenId); return; }
      var doc = frame.contentDocument;
      if (!doc) return;
      var target = doc.querySelector('[data-pv-target="' + screenId + '"]');
      if (target && typeof target.click === 'function') target.click();
    } catch (error) {}
  }

  function renderEditorCanvas(container, ed) {
    var frame = el('div', { class: 'design-canvas__frame', dataset: { viewport: ed.viewport || 'desktop' } });
    frame.style.width = DESIGN_VIEWPORT_WIDTHS[ed.viewport || 'desktop'] || '100%';
    var iframe = el('iframe', {
      class: 'design-canvas__iframe',
      src: designPreviewUrl(ed.slug),
      title: (ed.name || ed.slug || 'Diseño') + ' · preview',
      dataset: { designCanvasFrame: '' }
    });
    iframe.addEventListener('load', function () {
      syncPreviewActiveScreen(iframe, ed);
      bindPreviewNavSync(iframe);
      syncHtmlNavRows(iframe);
    });
    frame.appendChild(iframe);
    container.appendChild(frame);
  }

  function markEditorDirty(ed) {
    ed.saveState = 'saving';
    ed.saveError = null;
    updateEditorSaveState(ed);
    if (ed.saveTimer) clearTimeout(ed.saveTimer);
    ed.saveTimer = setTimeout(function () {
      ed.saveTimer = null;
      saveEditor(ed);
    }, 500);
  }

  function saveEditor(ed) {
    if (!ed || !ed.slug || !ed.loaded) return;
    if (ed.html) {
      ed.saveState = 'saved';
      ed.saveError = null;
      updateEditorSaveState(ed);
      return;
    }
    ed.saveState = 'saving';
    ed.saveError = null;
    updateEditorSaveState(ed);
    var now = new Date().toISOString();
    syncActiveScreenBlocks(ed);
    var screensSnapshot = cloneScreensSnapshot(ed.screens);
    var allBlocks = allEditorBlocks(ed);
    var documentJson = {
      name: ed.name || ed.slug,
      designSystem: ed.designSystem || null,
      createdAt: ed.createdAt || now,
      updatedAt: now,
      blocks: ed.blocks,
      screens: screensSnapshot,
      activeScreenId: ed.activeScreenId
    };
    var files = [
      { path: 'index.html', content: generateDesignHtml(ed.slug, ed.name || ed.slug, ed.blocks, screensSnapshot, ed.activeScreenId) },
      { path: 'styles.css', content: designExportCss(editorCurrentSystem(ed), allBlocks) },
      { path: 'design.json', content: JSON.stringify(documentJson, null, 2) + NL }
    ];
    var chain = Promise.resolve();
    files.forEach(function (file) {
      chain = chain.then(function () {
        return requestJson('/api/designs/file', {
          method: 'PUT',
          body: { slug: ed.slug, path: file.path, content: file.content }
        });
      });
    });
    chain.then(function () {
      ed.saveState = 'saved';
      ed.saveError = null;
      ed.updatedAt = now;
      if (state.designs) {
        state.designs.forEach(function (entry) {
          if (entry.slug === ed.slug) {
            entry.name = ed.name || entry.name;
            entry.designSystem = ed.designSystem || null;
            entry.updatedAt = now;
          }
        });
      }
      updateEditorSaveState(ed);
      if (state.view === 'design' && state.designMode === 'ver') refreshDesignViews();
    }, function (error) {
      ed.saveState = 'error';
      ed.saveError = error && error.message ? error.message : 'No se pudo guardar.';
      updateEditorSaveState(ed);
    });
  }

  function loadSpecDoc() {
    if (!state.specPath) {
      state.doc = null;
      renderSpecDoc();
      return;
    }
    var path = state.specPath;
    if (fileKind(path) === 'image') {
      loadSpecs().then(function (specs) {
        if (state.specPath !== path) return;
        var node = findSpecNode(specs.tree, path);
        if (!node || node.type !== 'file') {
          state.doc = null;
          renderSpecDoc();
          var missing = q('[data-detail="specs"]');
          if (missing) {
            missing.textContent = '';
            renderError(missing, new Error('No existe la imagen ' + path + ' en specs/.'));
          }
          return;
        }
        state.doc = {
          path: node.path,
          absolutePath: (specs.root ? specs.root + '/' : '') + node.path,
          title: node.name,
          bytes: node.bytes,
          modified: node.modified,
          headings: []
        };
        renderSpecDoc();
        renderSpecTree();
      }, function (error) {
        if (state.specPath !== path) return;
        state.doc = null;
        renderSpecDoc();
        var failed = q('[data-detail="specs"]');
        if (failed) {
          failed.textContent = '';
          renderError(failed, error);
        }
      });
      return;
    }
    fetchJson('/api/specs/file?path=' + encodeURIComponent(path)).then(function (doc) {
      if (state.specPath !== path) return;
      state.doc = doc;
      renderSpecDoc();
      renderSpecTree();
    }, function (error) {
      if (state.specPath !== path) return;
      state.doc = null;
      renderSpecDoc();
      var container = q('[data-detail="specs"]');
      if (container) {
        container.textContent = '';
        renderError(container, error);
      }
    });
  }

  function render() {
    syncShell();
    if (state.view === 'skills') {
      renderSkillList();
      renderSkillDetail();
      return;
    }
    if (state.view === 'design') {
      renderDesignList();
      if (state.designMode === 'editor' && state.designEditorSlug) renderDesignEditor();
      else renderDesignDetail();
      return;
    }
    renderSpecTree();
    renderSpecDoc();
  }

  function bootSkills() {
    loadSkills().then(function () {
      renderSkillList();
      renderSkillDetail();
      syncShell();
    }, function (error) {
      var list = q('[data-list="skills"]');
      var detail = q('[data-detail="skills"]');
      if (list) { list.textContent = ''; renderError(list, error); }
      if (detail) { detail.textContent = ''; renderError(detail, error); }
    });
  }

  function bootSpecs() {
    loadSpecs().then(function (specs) {
      renderSpecTree();
      syncShell();
      if (!state.specPath && specs.found) {
        var firstFile = null;
        var walk = function (nodes) {
          (nodes || []).forEach(function (node) {
            if (firstFile) return;
            if (node.type === 'file') { firstFile = node; return; }
            walk(node.children);
          });
        };
        walk(specs.tree);
        if (firstFile) state.specPath = firstFile.path;
      }
      loadSpecDoc();
    }, function (error) {
      var list = q('[data-list="specs"]');
      var detail = q('[data-detail="specs"]');
      if (list) { list.textContent = ''; renderError(list, error); }
      if (detail) { detail.textContent = ''; renderError(detail, error); }
    });
  }

  function bootDesign() {
    var finish = function () {
      renderDesignList();
      if (state.view === 'design') {
        if (state.designMode === 'editor' && state.designEditorSlug) renderDesignEditor();
        else renderDesignDetail();
      }
      syncShell();
    };
    loadDesign().then(finish, finish);
    loadDesigns().then(finish, finish);
  }

  function boot() {
    applyTheme(currentTheme());

    var toggle = q('[data-theme-toggle]');
    if (toggle) toggle.addEventListener('click', toggleTheme);

    var drawerToggle = q('[data-drawer-toggle]');
    if (drawerToggle) {
      drawerToggle.addEventListener('click', function () {
        setDrawer(!state.drawerOpen);
      });
    }

    var scrim = q('[data-drawer-scrim]');
    if (scrim) {
      scrim.addEventListener('click', function () {
        closeDrawer({ restoreFocus: true });
      });
    }

    if (window.matchMedia) {
      var desktop = window.matchMedia('(min-width: 821px)');
      var onViewportChange = function () {
        if (desktop.matches) closeDrawer();
      };
      if (desktop.addEventListener) desktop.addEventListener('change', onViewportChange);
    }

    qa('[data-view]').forEach(function (tab) {
      tab.addEventListener('click', function () { navigate('#/' + tab.dataset.view); });
    });
    qa('[data-design-mode-button]').forEach(function (button) {
      button.addEventListener('click', function () { setDesignMode(button.dataset.designModeButton); });
    });
    var railNew = q('[data-design-rail-new]');
    if (railNew) {
      railNew.addEventListener('click', function () {
        state.designNewOpen = true;
        state.designNewError = null;
        if (state.view === 'design' && state.designMode === 'ver') renderDesignDetail();
        else if (state.view === 'design' && state.designMode === 'editor' && designStage() === 'picker') renderDesignDetail();
        else render();
      });
    }
    var viewSelect = q('[data-view-select]');
    if (viewSelect) {
      viewSelect.addEventListener('change', function () {
        if (viewSelect.value) navigate('#/' + viewSelect.value);
      });
    }

    qa('[data-scope]').forEach(function (button) {
      button.addEventListener('click', function () { setScope(button.dataset.scope); });
    });

    qa('[data-search]').forEach(function (input) {
      input.addEventListener('input', function () {
        state.filter[input.dataset.search] = input.value;
        if (input.dataset.search === 'skills') {
          renderSkillList();
          return;
        }
        renderSpecTree();
      });
    });

    document.addEventListener('keydown', function (event) {
      var target = event.target;
      var typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (event.key === '/' && !typing) {
        event.preventDefault();
        var input = q('[data-search="' + state.view + '"]');
        if (input) input.focus();
        return;
      }
      if (event.key === 'Escape' && state.drawerOpen) {
        event.preventDefault();
        closeDrawer({ restoreFocus: true });
        return;
      }
      if (event.key === 'Escape' && typing) {
        if (state.view === 'design' && state.designMode === 'editor') {
          target.blur();
          return;
        }
        target.value = '';
        state.filter[state.view] = '';
        render();
        target.blur();
        return;
      }
      if (event.key === 'Escape' && state.reading) {
        event.preventDefault();
        navigate('#/skills');
        return;
      }
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 't') { toggleTheme(); return; }
      if (event.key === '1') { navigate('#/specs'); return; }
      if (event.key === '2') { navigate('#/skills'); return; }
      if (event.key === '3') { navigate('#/design'); return; }
    });

    ['specs', 'skills'].forEach(function (view) {
      var pane = q('[data-detail="' + view + '"]');
      if (!pane) return;
      var pendingSync = false;
      pane.addEventListener('scroll', function () {
        if (pendingSync) return;
        pendingSync = true;
        var run = function () {
          pendingSync = false;
          syncToc(view);
        };
        if (window.requestAnimationFrame) window.requestAnimationFrame(run);
        else run();
      });
    });

    window.addEventListener('hashchange', route);
    window.addEventListener('focus', refreshDesignEditorFromServer);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) refreshDesignEditorFromServer();
    });

    route();
    bootSkills();
    bootSpecs();
    bootDesign();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
`;
