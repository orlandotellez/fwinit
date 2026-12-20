/* HIG barbershop shared behavior: theme/accent preferences, segmented filters, search and chart period */
(function () {
  var root = document.documentElement;

  function read(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }
  function resolved(pref) {
    return pref === 'auto' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref;
  }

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

  var barberSwitches = Array.prototype.slice.call(document.querySelectorAll('[data-barber]'));
  var teamCount = document.getElementById('team-count');
  if (barberSwitches.length && teamCount) {
    var syncTeam = function () {
      var active = barberSwitches.filter(function (input) { return input.checked; }).length;
      teamCount.textContent = active + ' de ' + barberSwitches.length + ' barberos activos';
    };
    barberSwitches.forEach(function (input) { input.addEventListener('change', syncTeam); });
    syncTeam();
  }

  applyFilters();

  var PAGES = [
    { id: 'hoy', href: 'index.html', label: 'Hoy', icon: 'i-calendar' },
    { id: 'clientes', href: 'clientes.html', label: 'Clientes', icon: 'i-users' },
    { id: 'equipo', href: 'equipo.html', label: 'Equipo', icon: 'i-scissors' },
    { id: 'servicios', href: 'servicios.html', label: 'Servicios', icon: 'i-tag' },
    { id: 'caja', href: 'caja.html', label: 'Caja', icon: 'i-wallet' },
    { id: 'ajustes', href: 'ajustes.html', label: 'Ajustes', icon: 'i-settings' }
  ];
  var ACTIONS = [
    { icon: 'i-plus', tone: '', title: 'Nuevo turno', sub: 'Agendar un cliente en la agenda', msg: 'Turno creado para el sábado a las 10:00.' },
    { icon: 'i-user', tone: 'green', title: 'Agregar cliente', sub: 'Ficha nueva con teléfono', msg: 'Cliente agregado a la ficha.' },
    { icon: 'i-wallet', tone: '', title: 'Cobrar servicio', sub: 'Registrar el pago en caja', msg: 'Pago registrado en caja.' },
    { icon: 'i-card', tone: 'red', title: 'Cargar gasto', sub: 'Insumos, alquiler o servicios', msg: 'Gasto cargado en caja.' },
    { icon: 'i-scissors', tone: 'orange', title: 'Agregar barbero', sub: 'Sumar al equipo con horarios', msg: 'Invitación enviada al nuevo barbero.' },
    { icon: 'i-tag', tone: 'purple', title: 'Nuevo servicio', sub: 'Precio, duración y categoría', msg: 'Servicio creado y publicado.' }
  ];

  var current = document.body.dataset.page || 'hoy';
  function glyph(name) {
    return '<svg class="ic" aria-hidden="true"><use href="#' + name + '"/></svg>';
  }
  var chevron = '<svg class="ic ic-sm chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>';

  function tabLink(page) {
    var active = page.id === current ? ' aria-current="page"' : '';
    return '<a class="tab" href="' + page.href + '"' + active + '>' + glyph(page.icon) + page.label + '</a>';
  }

  var nav = document.querySelector('.nav');
  if (nav && !document.getElementById('menu-btn')) {
    nav.insertAdjacentHTML('afterbegin', '<button class="nav-icon menu-btn" type="button" id="menu-btn" aria-label="Abrir menú de secciones" aria-controls="drawer" aria-expanded="false">' + glyph('i-menu') + '</button>');
  }

  var drawerItems = PAGES.map(function (page) {
    var active = page.id === current ? ' aria-current="page"' : '';
    return '<a class="drawer-item" href="' + page.href + '"' + active + '>' + glyph(page.icon) + '<span>' + page.label + '</span></a>';
  }).join('');

  var actionRows = ACTIONS.map(function (action) {
    return '<button class="row has-icon sheet-row" type="button" data-action-msg="' + action.msg + '">' +
      '<span class="row-icon ' + action.tone + '" aria-hidden="true">' + glyph(action.icon) + '</span>' +
      '<span class="row-text"><span class="row-title">' + action.title + '</span><span class="row-sub">' + action.sub + '</span></span>' +
      chevron + '</button>';
  }).join('');

  if (!document.getElementById('drawer')) {
    document.body.insertAdjacentHTML('beforeend',
      '<nav class="tabbar" aria-label="Secciones">' +
        PAGES.slice(0, 2).map(tabLink).join('') +
        '<span class="tab-gap" aria-hidden="true"></span>' +
        [PAGES[2], PAGES[4]].map(tabLink).join('') +
      '</nav>' +
      '<button class="fab" type="button" id="fab" aria-label="Acciones rápidas" aria-haspopup="dialog" aria-controls="sheet">' + glyph('i-plus') + '</button>' +
      '<button class="fab-desktop" type="button" id="fab-desktop" aria-haspopup="dialog" aria-controls="sheet">' + glyph('i-plus') + 'Acciones rápidas</button>' +
      '<div class="scrim" id="drawer-scrim" hidden></div>' +
      '<aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" hidden>' +
        '<div class="drawer-head"><span class="sidebar-brand-mark" aria-hidden="true">' + glyph('i-scissors') + '</span><div><strong id="drawer-title">Barbería La Navaja</strong><span class="footnote">Panel HIG</span></div></div>' +
        '<p class="drawer-label">Secciones</p>' + drawerItems +
        '<span class="drawer-spacer"></span>' +
        '<div class="drawer-foot"><span class="avatar" aria-hidden="true">NS</span><span class="row-text"><span class="row-title" style="font-size:15px">Nicolás Suárez</span><span class="row-sub">Encargado · turno mañana</span></span></div>' +
      '</aside>' +
      '<div class="scrim" id="sheet-scrim" hidden></div>' +
      '<section class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" hidden>' +
        '<span class="sheet-grabber" aria-hidden="true"></span>' +
        '<div class="sheet-head"><h2 id="sheet-title">¿Qué querés hacer?</h2><button class="nav-icon" type="button" id="sheet-close" aria-label="Cerrar">' + glyph('i-close') + '</button></div>' +
        '<div class="list sheet-list">' + actionRows + '</div>' +
        '<div class="section-header"><h2>Más secciones</h2></div>' +
        '<div class="list sheet-list">' +
          '<a class="row has-icon sheet-row" href="servicios.html"><span class="row-icon purple" aria-hidden="true">' + glyph('i-tag') + '</span><span class="row-text"><span class="row-title">Servicios</span><span class="row-sub">Carta y precios</span></span>' + chevron + '</a>' +
          '<a class="row has-icon sheet-row" href="ajustes.html"><span class="row-icon gray" aria-hidden="true">' + glyph('i-settings') + '</span><span class="row-text"><span class="row-title">Ajustes</span><span class="row-sub">Apariencia y negocio</span></span>' + chevron + '</a>' +
        '</div>' +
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
