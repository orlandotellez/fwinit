window.HIG_CONFIG = {"brand": {"name": "Depósito Central", "sub": "Panel HIG", "logo": "i-box"}, "user": {"initials": "LF", "name": "Lucía Fernández", "role": "Encargada de depósito"}, "pages": [{"file": "index.html", "id": "inventario", "label": "Inventario", "icon": "i-box", "nav_title": "Inventario", "nav_sub": "Viernes 14 de marzo · Depósito Central"}, {"file": "productos.html", "id": "productos", "label": "Productos", "icon": "i-tag", "nav_title": "Productos", "nav_sub": "184 activos · 7 bajo mínimo"}, {"file": "movimientos.html", "id": "movimientos", "label": "Movimientos", "icon": "i-repeat", "nav_title": "Movimientos", "nav_sub": "Entradas, salidas y ajustes de hoy"}, {"file": "proveedores.html", "id": "proveedores", "label": "Proveedores", "icon": "i-truck", "nav_title": "Proveedores", "nav_sub": "5 proveedores · 4 activos"}, {"file": "ordenes.html", "id": "ordenes", "label": "Órdenes", "icon": "i-clipboard", "nav_title": "Órdenes de compra", "nav_sub": "4 abiertas · $1.240.000 por recibir"}, {"file": "ajustes.html", "id": "ajustes", "label": "Ajustes", "icon": "i-settings", "nav_title": "Ajustes", "nav_sub": "Datos del depósito y preferencias"}], "bottom": ["inventario", "productos", null, "movimientos", "proveedores"], "actions": [{"icon": "i-arrow-down", "tone": "green", "title": "Registrar entrada", "sub": "Ingreso de mercadería a depósito", "msg": "Entrada registrada: +24 unidades."}, {"icon": "i-arrow-up", "tone": "red", "title": "Registrar salida", "sub": "Venta, transferencia o consumo", "msg": "Salida registrada: −6 unidades."}, {"icon": "i-box", "tone": "", "title": "Nuevo producto", "sub": "SKU, categoría, precio y mínimo", "msg": "Producto creado y publicado en el catálogo."}, {"icon": "i-clipboard", "tone": "indigo", "title": "Nueva orden de compra", "sub": "Pedir reposición a un proveedor", "msg": "Orden OC-2295 creada para TechSupply."}, {"icon": "i-truck", "tone": "teal", "title": "Agregar proveedor", "sub": "Contacto, rubro y plazo de entrega", "msg": "Proveedor agregado a la lista."}, {"icon": "i-edit", "tone": "orange", "title": "Ajuste de inventario", "sub": "Corregir cantidades por conteo físico", "msg": "Ajuste de inventario registrado."}], "extra": [{"href": "ordenes.html", "icon": "i-clipboard", "tone": "indigo", "title": "Órdenes", "sub": "Órdenes de compra y reposición"}, {"href": "ajustes.html", "icon": "i-settings", "tone": "gray", "title": "Ajustes", "sub": "Datos del depósito"}]};
(function () {
  var cfg = window.HIG_CONFIG || {};
  var root = document.documentElement;

  function read(key, fallback) { try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; } }
  function write(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }
  function resolved(pref) { return pref === 'auto' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref; }

  function applyTheme(pref, persist) {
    root.dataset.theme = resolved(pref);
    document.querySelectorAll('[data-theme-btn]').forEach(function (button) {
      var on = button.dataset.themeBtn === pref;
      button.classList.toggle('is-active', on);
      button.setAttribute('aria-pressed', String(on));
    });
    if (persist) { write('hig-theme-v1', pref); }
  }

  function applyAccent(name, persist) {
    root.dataset.accent = name;
    document.querySelectorAll('[data-accent-btn]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.accentBtn === name));
    });
    if (persist) { write('hig-accent-v1', name); }
  }

  applyTheme(read('hig-theme-v1', 'auto'), false);
  applyAccent(read('hig-accent-v1', 'blue'), false);

  document.querySelectorAll('[data-theme-btn]').forEach(function (button) {
    button.addEventListener('click', function () { applyTheme(button.dataset.themeBtn, true); });
  });
  document.querySelectorAll('[data-accent-btn]').forEach(function (button) {
    button.addEventListener('click', function () { applyAccent(button.dataset.accentBtn, true); });
  });

  var activeFilter = 'todos';

  function applyFilters() {
    var search = document.getElementById('search');
    var query = search ? search.value.trim().toLowerCase() : '';
    var visible = 0;
    var total = 0;
    document.querySelectorAll('[data-filter-item]').forEach(function (item) {
      total += 1;
      var tags = (item.dataset.tags || '').split(' ');
      var matchQuery = !query || item.textContent.toLowerCase().indexOf(query) !== -1;
      var matchTag = activeFilter === 'todos' || tags.indexOf(activeFilter) !== -1;
      var show = matchQuery && matchTag;
      item.hidden = !show;
      if (show) { visible += 1; }
    });
    document.querySelectorAll('[data-filter-empty]').forEach(function (empty) { empty.hidden = visible > 0; });
    document.querySelectorAll('[data-filter-count]').forEach(function (counter) {
      counter.textContent = visible + ' de ' + total + (counter.dataset.unit ? ' ' + counter.dataset.unit : '');
    });
  }

  document.querySelectorAll('[data-filter]').forEach(function (button) {
    button.addEventListener('click', function () {
      activeFilter = button.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(function (other) {
        other.classList.toggle('is-active', other === button);
        other.setAttribute('aria-pressed', String(other === button));
      });
      applyFilters();
    });
  });

  var searchField = document.getElementById('search');
  if (searchField) { searchField.addEventListener('input', applyFilters); }

  var periods = document.querySelectorAll('[data-period]');
  if (periods.length) {
    periods.forEach(function (button) {
      button.addEventListener('click', function () {
        periods.forEach(function (other) {
          other.classList.toggle('is-active', other === button);
          other.setAttribute('aria-pressed', String(other === button));
        });
        var total = document.getElementById('chart-total');
        var delta = document.getElementById('chart-delta');
        var sub = document.getElementById('chart-sub');
        if (total) { total.textContent = button.dataset.total; }
        if (delta) { delta.textContent = button.dataset.delta; }
        if (sub) { sub.textContent = button.dataset.sub; }
      });
    });
  }

  var switches = Array.prototype.slice.call(document.querySelectorAll('[data-count-switch]'));
  var counterEl = document.getElementById('count-switch-label');
  if (switches.length && counterEl) {
    var sync = function () {
      var on = switches.filter(function (input) { return input.checked; }).length;
      counterEl.textContent = on + ' de ' + switches.length + ' ' + (counterEl.dataset.unit || 'activos');
    };
    switches.forEach(function (input) { input.addEventListener('change', sync); });
    sync();
  }

  applyFilters();

  var PAGES = cfg.pages || [];
  var BOTTOM = cfg.bottom || [];
  var ACTIONS = cfg.actions || [];
  var EXTRA = cfg.extra || [];
  var current = document.body.dataset.page || (PAGES[0] && PAGES[0].id) || '';

  function byId(id) {
    return PAGES.filter(function (page) { return page.id === id; })[0];
  }
  function glyph(name) {
    return '<svg class="ic" aria-hidden="true"><use href="#' + name + '"/></svg>';
  }
  var chevron = '<svg class="ic ic-sm chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>';

  function tabLink(page) {
    if (!page) { return '<span class="tab-gap" aria-hidden="true"></span>'; }
    var active = page.id === current ? ' aria-current="page"' : '';
    return '<a class="tab" href="' + page.href + '"' + active + '>' + glyph(page.icon) + page.label + '</a>';
  }

  var nav = document.querySelector('.nav');
  if (nav && cfg.hideMenu !== true && !document.getElementById('menu-btn')) {
    nav.insertAdjacentHTML('afterbegin', '<button class="nav-icon menu-btn" type="button" id="menu-btn" aria-label="Abrir menú de secciones" aria-controls="drawer" aria-expanded="false">' + glyph('i-menu') + '</button>');
  }

  var drawerItems = PAGES.map(function (page) {
    var active = page.id === current ? ' aria-current="page"' : '';
    return '<a class="drawer-item" href="' + page.href + '"' + active + '>' + glyph(page.icon) + '<span>' + page.label + '</span></a>';
  }).join('');

  var actionRows = ACTIONS.map(function (action) {
    return '<button class="row has-icon sheet-row" type="button" data-action-msg="' + action.msg + '">' +
      '<span class="row-icon ' + (action.tone || '') + '" aria-hidden="true">' + glyph(action.icon) + '</span>' +
      '<span class="row-text"><span class="row-title">' + action.title + '</span><span class="row-sub">' + action.sub + '</span></span>' +
      chevron + '</button>';
  }).join('');

  var extraRows = EXTRA.map(function (item) {
    return '<a class="row has-icon sheet-row" href="' + item.href + '"><span class="row-icon ' + (item.tone || '') + '" aria-hidden="true">' + glyph(item.icon) + '</span>' +
      '<span class="row-text"><span class="row-title">' + item.title + '</span><span class="row-sub">' + item.sub + '</span></span>' + chevron + '</a>';
  }).join('');

  if (!document.getElementById('drawer')) {
    var extraBlock = extraRows
      ? '<div class="section-header"><h2>Más secciones</h2></div><div class="list sheet-list">' + extraRows + '</div>'
      : '';
    document.body.insertAdjacentHTML('beforeend',
      '<nav class="tabbar" aria-label="Secciones">' + BOTTOM.map(function (id) { return tabLink(id ? byId(id) : null); }).join('') + '</nav>' +
      '<button class="fab" type="button" id="fab" aria-label="Acciones rápidas" aria-haspopup="dialog" aria-controls="sheet">' + glyph('i-plus') + '</button>' +
      '<button class="fab-desktop" type="button" id="fab-desktop" aria-haspopup="dialog" aria-controls="sheet">' + glyph('i-plus') + 'Acciones rápidas</button>' +
      '<div class="scrim" id="drawer-scrim" hidden></div>' +
      '<aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" hidden>' +
        '<div class="drawer-head"><span class="sidebar-brand-mark" aria-hidden="true">' + glyph(cfg.brand.logo) + '</span><div><strong id="drawer-title">' + cfg.brand.name + '</strong><span class="footnote">' + cfg.brand.sub + '</span></div></div>' +
        '<p class="drawer-label">Secciones</p>' + drawerItems +
        '<span class="drawer-spacer"></span>' +
        '<div class="drawer-foot"><span class="avatar" aria-hidden="true">' + cfg.user.initials + '</span><span class="row-text"><span class="row-title" style="font-size:15px">' + cfg.user.name + '</span><span class="row-sub">' + cfg.user.role + '</span></span></div>' +
      '</aside>' +
      '<div class="scrim" id="sheet-scrim" hidden></div>' +
      '<section class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" hidden>' +
        '<span class="sheet-grabber" aria-hidden="true"></span>' +
        '<div class="sheet-head"><h2 id="sheet-title">¿Qué querés hacer?</h2><button class="nav-icon" type="button" id="sheet-close" aria-label="Cerrar">' + glyph('i-close') + '</button></div>' +
        '<div class="list sheet-list">' + actionRows + '</div>' + extraBlock +
      '</section>' +
      '<div class="toast" id="toast" hidden></div>'
    );
  }

  var drawer = document.getElementById('drawer');
  var drawerScrim = document.getElementById('drawer-scrim');
  var menuBtn = document.getElementById('menu-btn');
  var sheet = document.getElementById('sheet');
  var sheetScrim = document.getElementById('sheet-scrim');
  var fab = document.getElementById('fab');
  var fabDesktop = document.getElementById('fab-desktop');
  var sheetClose = document.getElementById('sheet-close');
  var toast = document.getElementById('toast');
  var timers = {};
  var lastFocus = null;

  function lockScroll(on) { document.body.style.overflow = on ? 'hidden' : ''; }

  function openPanel(panel, scrim, focusEl) {
    clearTimeout(timers[panel.id]);
    lastFocus = document.activeElement;
    scrim.hidden = false;
    panel.hidden = false;
    lockScroll(true);
    requestAnimationFrame(function () {
      scrim.classList.add('open');
      panel.classList.add('open');
    });
    if (focusEl) { setTimeout(function () { focusEl.focus(); }, 60); }
  }

  function closePanel(panel, scrim) {
    scrim.classList.remove('open');
    panel.classList.remove('open');
    lockScroll(false);
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
    timers[panel.id] = setTimeout(function () { panel.hidden = true; scrim.hidden = true; }, 320);
  }

  function showToast(message) {
    if (!toast) { return; }
    toast.textContent = message;
    toast.hidden = false;
    requestAnimationFrame(function () { toast.classList.add('show'); });
    clearTimeout(timers.toast);
    timers.toast = setTimeout(function () {
      toast.classList.remove('show');
      setTimeout(function () { toast.hidden = true; }, 220);
    }, 2600);
  }

  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      if (drawer.hidden) { openPanel(drawer, drawerScrim, drawer.querySelector('.drawer-item')); }
      else { closePanel(drawer, drawerScrim); }
    });
    drawerScrim.addEventListener('click', function () { closePanel(drawer, drawerScrim); });
  }

  [fab, fabDesktop].forEach(function (button) {
    if (button) { button.addEventListener('click', function () { openPanel(sheet, sheetScrim, sheetClose); }); }
  });
  if (sheetClose) { sheetClose.addEventListener('click', function () { closePanel(sheet, sheetScrim); }); }
  if (sheetScrim) { sheetScrim.addEventListener('click', function () { closePanel(sheet, sheetScrim); }); }

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') { return; }
    if (drawer && !drawer.hidden) { closePanel(drawer, drawerScrim); }
    if (sheet && !sheet.hidden) { closePanel(sheet, sheetScrim); }
  });

  document.querySelectorAll('[data-action-msg]').forEach(function (button) {
    button.addEventListener('click', function () {
      closePanel(sheet, sheetScrim);
      showToast(button.dataset.actionMsg);
    });
  });
})();
