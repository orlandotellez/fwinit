/* Barbería La Navaja · chrome compartido, tema, filtros y bottom sheet de acciones */
(function () {
  var PAGES = [
    { id: 'turnos', href: 'index.html', label: 'Turnos', icon: 'i-calendar', title: 'Panel', sub: 'Viernes 14 de marzo · Barbería La Navaja', search: 'Buscar turno, cliente o barbero' },
    { id: 'clientes', href: 'clientes.html', label: 'Clientes', icon: 'i-users', title: 'Clientes', sub: '248 clientes · 14 nuevos este mes', search: 'Buscar cliente por nombre o teléfono' },
    { id: 'equipo', href: 'equipo.html', label: 'Equipo', icon: 'i-scissors', title: 'Equipo', sub: '5 barberos · 4 activos hoy', search: 'Buscar barbero' },
    { id: 'servicios', href: 'servicios.html', label: 'Servicios', icon: 'i-tag', title: 'Servicios', sub: '8 servicios activos · 4 categorías', search: 'Buscar servicio' },
    { id: 'caja', href: 'caja.html', label: 'Caja', icon: 'i-wallet', title: 'Caja', sub: 'Viernes 14 de marzo · Turno mañana', search: 'Buscar movimiento' },
    { id: 'ajustes', href: 'ajustes.html', label: 'Ajustes', icon: 'i-settings', title: 'Ajustes', sub: 'Perfil del negocio y preferencias', search: 'Buscar ajuste' }
  ];

  var ACTIONS = [
    { id: 'turno', icon: 'i-calendar', tone: '', title: 'Nuevo turno', sub: 'Agendar un cliente en la agenda', msg: 'Turno creado para el sábado a las 10:00.' },
    { id: 'cliente', icon: 'i-user', tone: 'secondary', title: 'Agregar cliente', sub: 'Ficha nueva con teléfono y cumpleaños', msg: 'Cliente agregado a la ficha.' },
    { id: 'cobrar', icon: 'i-wallet', tone: 'tertiary', title: 'Cobrar servicio', sub: 'Registrar el pago en caja', msg: 'Pago registrado en caja.' },
    { id: 'gasto', icon: 'i-card', tone: '', title: 'Cargar gasto', sub: 'Insumos, alquiler o servicios', msg: 'Gasto cargado en caja.' },
    { id: 'barbero', icon: 'i-scissors', tone: 'secondary', title: 'Agregar barbero', sub: 'Sumar al equipo con sus horarios', msg: 'Invitación enviada al nuevo barbero.' },
    { id: 'servicio', icon: 'i-tag', tone: 'tertiary', title: 'Nuevo servicio', sub: 'Precio, duración y categoría', msg: 'Servicio creado y publicado.' }
  ];

  function icon(name, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#' + name + '"/></svg>';
  }

  var root = document.documentElement;
  var content = document.querySelector('main.content');
  if (!content) { return; }

  var pageId = document.body.dataset.page || 'turnos';
  var current = PAGES.filter(function (p) { return p.id === pageId; })[0] || PAGES[0];
  var secondary = PAGES[PAGES.length - 1];

  function railLink(page) {
    var active = page.id === current.id ? ' aria-current="page"' : '';
    return '<a class="rail-item" href="' + page.href + '"' + active + '>' +
      '<span class="rail-ind">' + icon(page.icon) + '</span>' +
      '<span class="rail-label">' + page.label + '</span></a>';
  }

  function bottomLink(page) {
    var active = page.id === current.id ? ' aria-current="page"' : '';
    return '<a class="bottom-item" href="' + page.href + '"' + active + '>' +
      '<span class="bottom-ind">' + icon(page.icon) + '</span>' +
      '<span class="bottom-label">' + page.label + '</span></a>';
  }

  var railHTML =
    '<nav class="rail" aria-label="Secciones del panel">' +
      '<a class="rail-logo" href="index.html" aria-label="Barbería La Navaja">' + icon('i-scissors') + '</a>' +
      PAGES.slice(0, 5).map(railLink).join('') +
      '<span class="rail-spacer"></span>' +
      railLink(secondary) +
      '<a class="rail-avatar" href="ajustes.html" aria-label="Perfil y ajustes">NS</a>' +
    '</nav>';

  var topbarHTML =
    '<header class="topbar">' +
      '<button class="icon-btn" type="button" id="menu-toggle" aria-label="Abrir menú de páginas" aria-controls="drawer" aria-expanded="false">' + icon('i-menu') + '</button>' +
      '<div class="topbar-title"><h1>' + current.title + '</h1><p>' + current.sub + '</p></div>' +
      '<label class="search">' + icon('i-search', 'ic-sm') +
        '<span class="visually-hidden">' + current.search + '</span>' +
        '<input id="search" type="search" placeholder="' + current.search + '" autocomplete="off">' +
        '<kbd>Ctrl K</kbd>' +
      '</label>' +
      '<div class="topbar-actions">' +
        '<button class="icon-btn" type="button" aria-label="Notificaciones, 3 sin leer">' + icon('i-bell') + '<span class="badge">3</span></button>' +
        '<button class="icon-btn" type="button" id="theme-toggle" aria-label="Cambiar tema">' + icon('i-moon') + '</button>' +
        '<a class="avatar" href="ajustes.html" aria-label="Perfil y ajustes">NS</a>' +
      '</div>' +
    '</header>';

  content.insertAdjacentHTML('beforebegin', '<div class="app">' + railHTML + '<div class="main">' + topbarHTML + '</div></div>');
  document.querySelector('.app > .main').appendChild(content);

  var bottomHTML =
    '<nav class="bottom-nav" aria-label="Navegación principal">' +
      PAGES.slice(0, 2).map(bottomLink).join('') +
      '<span class="bottom-gap" aria-hidden="true"></span>' +
      [PAGES[2], PAGES[4]].map(bottomLink).join('') +
    '</nav>' +
    '<button class="fab-nav" type="button" id="fab-nav" aria-label="Acciones rápidas" aria-haspopup="dialog" aria-controls="sheet">' + icon('i-plus') + '</button>' +
    '<button class="fab-extended" type="button" id="fab-desktop" aria-haspopup="dialog" aria-controls="sheet">' + icon('i-plus') + 'Acciones rápidas</button>' +
    '<div class="scrim" id="scrim" hidden></div>' +
    '<section class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" hidden>' +
      '<span class="sheet-handle" aria-hidden="true"></span>' +
      '<div class="sheet-head">' +
        '<div><h2 id="sheet-title">¿Qué querés hacer?</h2><p>Elegí una acción rápida para la barbería.</p></div>' +
        '<button class="icon-btn sheet-close" type="button" id="sheet-close" aria-label="Cerrar">' + icon('i-close') + '</button>' +
      '</div>' +
      '<div class="sheet-list">' +
        ACTIONS.map(function (a) {
          return '<button class="sheet-item" type="button" data-action="' + a.id + '" data-snack="' + a.msg + '">' +
            '<span class="sheet-icon' + (a.tone ? ' ' + a.tone : '') + '">' + icon(a.icon) + '</span>' +
            '<span class="sheet-text"><span class="sheet-title">' + a.title + '</span><span class="sheet-sub">' + a.sub + '</span></span>' +
            '</button>';
        }).join('') +
        '<p class="sheet-cap">Más secciones</p>' +
        '<a class="sheet-item" href="servicios.html">' +
          '<span class="sheet-icon secondary">' + icon('i-tag') + '</span>' +
          '<span class="sheet-text"><span class="sheet-title">Servicios</span><span class="sheet-sub">Carta, precios y duración</span></span>' +
        '</a>' +
        '<a class="sheet-item" href="ajustes.html">' +
          '<span class="sheet-icon">' + icon('i-settings') + '</span>' +
          '<span class="sheet-text"><span class="sheet-title">Ajustes</span><span class="sheet-sub">Perfil del negocio y preferencias</span></span>' +
        '</a>' +
      '</div>' +
    '</section>' +
    '<div class="drawer-scrim" id="drawer-scrim" hidden></div>' +
    '<aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" hidden>' +
      '<div class="drawer-head">' +
        '<span class="drawer-logo" aria-hidden="true">' + icon('i-scissors') + '</span>' +
        '<div><h2 id="drawer-title">Barbería La Navaja</h2><p>Av. Rivadavia 4820, CABA</p></div>' +
      '</div>' +
      '<nav class="drawer-nav" aria-label="Todas las páginas">' +
        PAGES.map(function (p) {
          var active = p.id === current.id ? ' aria-current="page"' : '';
          return '<a class="drawer-item" href="' + p.href + '"' + active + '>' + icon(p.icon) +
            '<span>' + p.label + '</span>' +
            (p.id === 'turnos' ? '<span class="drawer-count">24 hoy</span>' : '') +
            '</a>';
        }).join('') +
      '</nav>' +
      '<div class="drawer-foot">' +
        '<div class="drawer-divider"></div>' +
        '<div class="drawer-user">' +
          '<span class="avatar" aria-hidden="true">NS</span>' +
          '<span class="drawer-user-text"><strong>Nicolás Suárez</strong><small>Administrador</small></span>' +
        '</div>' +
      '</div>' +
    '</aside>' +
    '<div class="snackbar" id="snackbar" role="status" hidden>' +
      '<span id="snackbar-text"></span>' +
      '<button type="button" id="snackbar-action">Cerrar</button>' +
    '</div>';

  document.body.insertAdjacentHTML('beforeend', bottomHTML);

  var search = document.getElementById('search');
  var themeIcon = document.querySelector('#theme-toggle use');
  var themeButton = document.getElementById('theme-toggle');
  var snackbar = document.getElementById('snackbar');
  var snackbarText = document.getElementById('snackbar-text');
  var snackbarTimer = null;

  function showSnackbar(message) {
    snackbarText.textContent = message;
    snackbar.hidden = false;
    clearTimeout(snackbarTimer);
    snackbarTimer = setTimeout(function () { snackbar.hidden = true; }, 4500);
  }

  document.getElementById('snackbar-action').addEventListener('click', function () {
    clearTimeout(snackbarTimer);
    snackbar.hidden = true;
  });

  function resolveTheme(pref) {
    if (pref === 'auto') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return pref;
  }

  function setTheme(pref, persist) {
    var resolved = resolveTheme(pref);
    root.dataset.theme = resolved;
    if (themeIcon) { themeIcon.setAttribute('href', resolved === 'dark' ? '#i-sun' : '#i-moon'); }
    if (themeButton) { themeButton.setAttribute('aria-label', resolved === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro'); }
    document.querySelectorAll('[data-theme-btn]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.themeBtn === pref));
    });
    document.querySelectorAll('input[name="theme-radio"]').forEach(function (input) {
      input.checked = input.value === pref;
    });
    if (persist) { try { localStorage.setItem('barberia-theme-v2', pref); } catch (e) {} }
  }

  var storedTheme = 'auto';
  try { storedTheme = localStorage.getItem('barberia-theme-v2') || 'auto'; } catch (e) {}
  setTheme(storedTheme);

  function setColor(color, persist) {
    root.dataset.color = color;
    document.querySelectorAll('[data-color-btn]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.colorBtn === color));
    });
    if (persist) { try { localStorage.setItem('barberia-color-v2', color); } catch (e) {} }
  }

  var storedColor = 'rosa';
  try { storedColor = localStorage.getItem('barberia-color-v2') || 'rosa'; } catch (e) {}
  setColor(storedColor);

  document.querySelectorAll('[data-color-btn]').forEach(function (button) {
    button.addEventListener('click', function () { setColor(button.dataset.colorBtn, true); });
  });

  document.querySelectorAll('[data-theme-btn]').forEach(function (button) {
    button.addEventListener('click', function () { setTheme(button.dataset.themeBtn, true); });
  });
  document.querySelectorAll('input[name="theme-radio"]').forEach(function (input) {
    input.addEventListener('change', function () { setTheme(input.value, true); });
  });
  if (themeButton) {
    themeButton.addEventListener('click', function () {
      setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
    });
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    var stored = 'auto';
    try { stored = localStorage.getItem('barberia-theme-v2') || 'auto'; } catch (e) {}
    if (stored === 'auto') { setTheme('auto'); }
  });

  var activeFilter = 'todos';

  function applyFilters() {
    var query = search ? search.value.trim().toLowerCase() : '';
    var visible = 0;
    var total = 0;
    document.querySelectorAll('[data-filter-item]').forEach(function (item) {
      total++;
      var tags = (item.dataset.tags || '').split(' ');
      var matchQuery = !query || item.textContent.toLowerCase().indexOf(query) !== -1;
      var matchTag = activeFilter === 'todos' || tags.indexOf(activeFilter) !== -1;
      var show = matchQuery && matchTag;
      item.hidden = !show;
      if (show) { visible++; }
    });
    document.querySelectorAll('[data-filter-empty]').forEach(function (empty) { empty.hidden = visible > 0; });
    document.querySelectorAll('[data-filter-count]').forEach(function (counter) {
      counter.textContent = visible + ' de ' + total + (counter.dataset.unit ? ' ' + counter.dataset.unit : '');
    });
  }

  if (search) {
    search.addEventListener('input', applyFilters);
  }

  document.querySelectorAll('[data-filter]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      activeFilter = chip.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(function (other) {
        other.classList.toggle('is-active', other === chip);
      });
      applyFilters();
    });
  });

  document.addEventListener('keydown', function (event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (search) { search.focus(); search.select(); }
    }
  });

  var periodChips = document.querySelectorAll('[data-period]');
  var total = document.getElementById('chart-total');
  var delta = document.getElementById('chart-delta');
  var sub = document.getElementById('chart-sub');
  if (periodChips.length && total) {
    periodChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        periodChips.forEach(function (other) { other.classList.toggle('is-active', other === chip); });
        total.textContent = chip.dataset.total;
        delta.textContent = chip.dataset.delta;
        sub.textContent = chip.dataset.sub;
      });
    });
  }

  var barbers = Array.prototype.slice.call(document.querySelectorAll('[data-barber]'));
  var teamCount = document.getElementById('team-count');
  if (barbers.length && teamCount) {
    var syncTeam = function () {
      var active = barbers.filter(function (input) { return input.checked; }).length;
      teamCount.textContent = active + ' de ' + barbers.length + ' barberos activos';
    };
    barbers.forEach(function (input) { input.addEventListener('change', syncTeam); });
    syncTeam();
  }

  document.querySelectorAll('[data-snack]').forEach(function (button) {
    button.addEventListener('click', function () { showSnackbar(button.dataset.snack); });
  });

  var scrim = document.getElementById('scrim');
  var sheet = document.getElementById('sheet');
  var sheetClose = document.getElementById('sheet-close');
  var lastFocus = null;
  var closeTimer = null;

  function openSheet() {
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    scrim.hidden = false;
    sheet.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      scrim.classList.add('open');
      sheet.classList.add('open');
    });
    var firstItem = sheet.querySelector('.sheet-item');
    if (firstItem) { setTimeout(function () { firstItem.focus(); }, 60); }
  }

  function closeSheet() {
    scrim.classList.remove('open');
    sheet.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
    closeTimer = setTimeout(function () {
      sheet.hidden = true;
      scrim.hidden = true;
    }, 320);
  }

  document.querySelectorAll('#fab-nav, #fab-desktop').forEach(function (button) {
    button.addEventListener('click', openSheet);
  });
  if (sheetClose) { sheetClose.addEventListener('click', closeSheet); }
  if (scrim) { scrim.addEventListener('click', closeSheet); }

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') { return; }
    if (sheet && !sheet.hidden) { closeSheet(); }
    if (drawer && !drawer.hidden) { closeDrawer(); }
  });

  function trapFocus(container, event) {
    if (event.key !== 'Tab' || !container) { return; }
    var focusables = Array.prototype.filter.call(
      container.querySelectorAll('button, [href], input'),
      function (el) { return !el.disabled && el.offsetParent !== null; }
    );
    if (!focusables.length) { return; }
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  var drawer = document.getElementById('drawer');
  var drawerScrim = document.getElementById('drawer-scrim');
  var menuToggle = document.getElementById('menu-toggle');
  var drawerTimer = null;
  var drawerFocus = null;

  function openDrawer() {
    clearTimeout(drawerTimer);
    drawerFocus = document.activeElement;
    drawerScrim.hidden = false;
    drawer.hidden = false;
    menuToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      drawerScrim.classList.add('open');
      drawer.classList.add('open');
    });
    var firstItem = drawer.querySelector('.drawer-item');
    if (firstItem) { setTimeout(function () { firstItem.focus(); }, 60); }
  }

  function closeDrawer() {
    drawerScrim.classList.remove('open');
    drawer.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (drawerFocus && drawerFocus.focus) { drawerFocus.focus(); }
    drawerTimer = setTimeout(function () {
      drawer.hidden = true;
      drawerScrim.hidden = true;
    }, 320);
  }

  if (menuToggle && drawer) {
    menuToggle.addEventListener('click', function () {
      if (drawer.hidden) { openDrawer(); } else { closeDrawer(); }
    });
    drawerScrim.addEventListener('click', closeDrawer);
    drawer.addEventListener('keydown', function (event) { trapFocus(drawer, event); });
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (event) {
      if (event.matches && drawer && !drawer.hidden) { closeDrawer(); }
    });
  }

  if (sheet) {

    sheet.addEventListener('keydown', function (event) { trapFocus(sheet, event); });

    sheet.querySelectorAll('.sheet-item[data-snack]').forEach(function (item) {
      item.addEventListener('click', function () {
        var message = item.dataset.snack || 'Listo.';
        closeSheet();
        showSnackbar(message);
      });
    });
  }

  applyFilters();
})();
