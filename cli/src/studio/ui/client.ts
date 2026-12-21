/** Browser client for the read-only studio: specs tree and reader, skills rail and skill detail pane. */
export const CLIENT_JS = `
(function () {
  'use strict';

  var THEME_KEY = 'fwinit:theme';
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
      } else {
        state.designCatalog = false;
        state.designProjectSystem = null;
        state.designProjectDashboard = null;
        state.designSystem = parts[1] || null;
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
        var metaChildren = [el('span', { class: 'badge badge--project', text: 'proyecto' })];
        if (dashboards.length) {
          metaChildren.push(el('span', { class: 'badge badge--muted', text: String(dashboards.length) + ' dash' }));
        }
        var isDefaultProject = index === 0 && !state.designCatalog && !state.designSystem && !state.designProjectSystem;
        projectHost.appendChild(el('button', {
          type: 'button',
          class: 'row row--design row--design-project',
          'aria-current': state.designProjectSystem === system.id || isDefaultProject ? 'true' : 'false',
          title: 'design-system/' + system.id + '/',
          onclick: function () { navigate(designProjectHash(system.id)); }
        }, [
          el('span', { class: 'row__name', text: system.name }),
          el('span', { class: 'row__meta' }, metaChildren)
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
      el('span', { class: 'row__name', text: 'Todos' }),
      el('span', { class: 'row__meta', text: String(systems.length) })
    ]));
    systems.forEach(function (system) {
      container.appendChild(el('button', {
        type: 'button',
        class: 'row row--design',
        'aria-current': state.designSystem === system.id ? 'true' : 'false',
        title: system.title || system.description || system.name,
        onclick: function () { navigate(designHash(system.id)); }
      }, [
        el('span', { class: 'row__name', text: system.name }),
        el('span', {
          class: 'row__meta',
          text: system.galleryAvailable ? system.id : system.id + ' · sin galería'
        })
      ]));
    });
  }

  function designCardPreview(src, label) {
    return el('div', { class: 'design-card__media', 'aria-hidden': 'true' }, [
      el('iframe', {
        class: 'design-card__frame',
        src: src,
        title: label,
        loading: 'lazy',
        tabindex: '-1'
      })
    ]);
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
        el('button', {
          type: 'button',
          class: 'btn',
          text: 'Volver a los sistemas',
          onclick: function () { navigate('#/design/todos'); }
        }),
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
        text: system.galleryPath || ('material-web/design/' + system.id + '-gallery/')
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
          hint: 'No se encontró el HTML de la galería en material-web/design/' + system.id + '-gallery/.'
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

  function renderDesignDetail() {
    var container = q('[data-detail="design"]');
    if (!container) return;
    container.textContent = '';
    delete container.dataset.mode;
    if (state.designError) {
      renderError(container, state.designError);
      return;
    }
    var report = state.design;
    if (!report) {
      container.appendChild(el('p', { class: 'loading', text: 'Leyendo los sistemas de diseño…' }));
      return;
    }
    if (state.designProjectSystem) {
      renderProjectDesignDetail(container, report, state.designProjectSystem);
      return;
    }
    var defaultProject = ((report.project || {}).systems || [])[0];
    if (!state.designCatalog && !state.designSystem && defaultProject) {
      renderProjectDesignDetail(container, report, defaultProject.id);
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
        renderDesignGallery(container, system);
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
    container.appendChild(el('header', { class: 'design-head' }, [
      el('p', { class: 'doc-head__path', text: 'material-web/design/' }),
      el('h1', { class: 'doc-head__title', text: 'Sistemas de diseño' }),
      el('div', { class: 'doc-head__stats' }, [
        el('span', {
          text: String(projectSystems.length) + ' del proyecto · ' + String(systems.length) + ' del catálogo del repo'
        })
      ])
    ]));
    if (!projectSystems.length) {
      container.appendChild(el('div', { class: 'design-hint' }, [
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
    container.appendChild(grid);
    container.scrollTop = 0;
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
      renderDesignDetail();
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
    loadDesign().then(function () {
      renderDesignList();
      renderDesignDetail();
      syncShell();
    }, function () {
      renderDesignList();
      renderDesignDetail();
      syncShell();
    });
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

    route();
    bootSkills();
    bootSpecs();
    bootDesign();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
`;
