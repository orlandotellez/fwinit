/* Restaurante · salón de mesas con comandas y KDS de cocina con timers */
(function () {
  function money(value) { return '$' + Math.round(value).toLocaleString('es-AR'); }

  var QUICK = [
    { n: 'Milanesa napolitana', p: 12900 },
    { n: 'Bife de chorizo', p: 16800 },
    { n: 'Ravioles caseros', p: 11200 },
    { n: 'Ensalada César', p: 8400 },
    { n: 'Papas fritas', p: 5200 },
    { n: 'Flan casero', p: 4800 }
  ];

  /* ---------- Salón ---------- */
  var hall = document.getElementById('hall');
  if (hall) {
    var STATE_LABEL = { libre: 'Libre', ocupada: 'Ocupada', cuenta: 'Cuenta' };
    var tables = [
      { id: 1, seats: 2, state: 'ocupada', since: 24, items: [{ n: 'Milanesa napolitana', p: 12900, q: 1 }, { n: 'Agua sin gas', p: 2400, q: 1 }] },
      { id: 2, seats: 2, state: 'libre', since: 0, items: [] },
      { id: 3, seats: 4, state: 'ocupada', since: 12, items: [{ n: 'Bife de chorizo', p: 16800, q: 1 }, { n: 'Papas fritas', p: 5200, q: 2 }] },
      { id: 4, seats: 4, state: 'cuenta', since: 58, items: [{ n: 'Ravioles caseros', p: 11200, q: 1 }, { n: 'Ensalada César', p: 8400, q: 1 }, { n: 'Flan casero', p: 4800, q: 2 }] },
      { id: 5, seats: 2, state: 'libre', since: 0, items: [] },
      { id: 6, seats: 6, state: 'ocupada', since: 7, items: [{ n: 'Parrillada para 2', p: 24500, q: 1 }, { n: 'Vino de la casa', p: 6900, q: 1 }] },
      { id: 7, seats: 2, state: 'libre', since: 0, items: [] },
      { id: 8, seats: 4, state: 'ocupada', since: 33, items: [{ n: 'Ravioles caseros', p: 11200, q: 1 }, { n: 'Ensalada César', p: 8400, q: 1 }] },
      { id: 9, seats: 2, state: 'ocupada', since: 5, items: [{ n: 'Milanesa napolitana', p: 12900, q: 1 }] },
      { id: 10, seats: 4, state: 'libre', since: 0, items: [] },
      { id: 11, seats: 2, state: 'ocupada', since: 18, items: [{ n: 'Provoleta', p: 7900, q: 1 }, { n: 'Bife de chorizo', p: 16800, q: 1 }] },
      { id: 12, seats: 6, state: 'cuenta', since: 71, items: [{ n: 'Tarta de manzana', p: 5600, q: 1 }, { n: 'Helado de chocolate', p: 4900, q: 1 }] }
    ];

    var sheet = document.getElementById('table-sheet');
    var scrim = document.getElementById('table-scrim');
    var closeBtn = document.getElementById('table-close');
    var sheetTitle = document.getElementById('table-title');
    var sheetSub = document.getElementById('table-sub');
    var itemsEl = document.getElementById('table-items');
    var emptyEl = document.getElementById('table-empty');
    var totalEl = document.getElementById('table-total');
    var quickEl = document.getElementById('table-quick');
    var sendBtn = document.getElementById('table-send');
    var billBtn = document.getElementById('table-bill');
    var payBtn = document.getElementById('table-pay');
    var current = null;
    var lastFocus = null;
    var closeTimer = null;

    function tableTotal(table) {
      return table.items.reduce(function (sum, item) { return sum + item.p * item.q; }, 0);
    }

    function renderHall() {
      hall.innerHTML = tables.map(function (table) {
        var meta = table.seats + ' com.' + (table.state === 'libre' ? '' : ' · ' + table.since + ' min');
        var total = table.state === 'libre' ? 'Disponible' : money(tableTotal(table));
        return '<button class="table" type="button" data-id="' + table.id + '" data-state="' + table.state + '" ' +
          'aria-label="Mesa ' + table.id + ', ' + STATE_LABEL[table.state] + '">' +
          '<span class="table-state">' + STATE_LABEL[table.state] + '</span>' +
          '<span class="table-name">Mesa ' + table.id + '</span>' +
          '<span class="table-meta">' + meta + '</span>' +
          '<span class="table-total">' + total + '</span>' +
          '</button>';
      }).join('');
    }

    function renderSheet() {
      if (!current) { return; }
      sheetTitle.textContent = 'Mesa ' + current.id;
      sheetSub.textContent = current.seats + ' comensales · ' + STATE_LABEL[current.state] + (current.state === 'libre' ? '' : ' · ' + current.since + ' min');
      if (!current.items.length) {
        itemsEl.innerHTML = '';
        emptyEl.hidden = false;
      } else {
        emptyEl.hidden = true;
        itemsEl.innerHTML = current.items.map(function (item, index) {
          return '<div class="cart-line">' +
            '<span class="cart-line-text">' +
              '<span class="cart-line-name">' + item.n + '</span>' +
              '<span class="cart-line-unit">' + item.q + ' × ' + money(item.p) + '</span>' +
            '</span>' +
            '<span class="qty">' +
              '<button type="button" data-table-dec="' + index + '" aria-label="Quitar una unidad de ' + item.n + '"><svg class="ic ic-xs" aria-hidden="true"><use href="#i-minus"/></svg></button>' +
              '<span>' + item.q + '</span>' +
              '<button type="button" data-table-inc="' + index + '" aria-label="Agregar una unidad de ' + item.n + '"><svg class="ic ic-xs" aria-hidden="true"><use href="#i-plus"/></svg></button>' +
            '</span>' +
            '<span class="cart-line-total">' + money(item.p * item.q) + '</span>' +
          '</div>';
        }).join('');
      }
      totalEl.textContent = money(tableTotal(current));
      quickEl.innerHTML = QUICK.map(function (dish) {
        return '<button class="quick-item" type="button" data-dish="' + dish.n + '">' +
          '<svg class="ic ic-sm" aria-hidden="true"><use href="#i-plus"/></svg>' +
          '<span>' + dish.n + '</span><span class="quick-price">' + money(dish.p) + '</span></button>';
      }).join('');
      billBtn.disabled = current.state === 'libre';
      payBtn.disabled = current.state === 'libre';
    }

    function openTable(id) {
      current = tables.filter(function (table) { return table.id === id; })[0];
      renderSheet();
      clearTimeout(closeTimer);
      lastFocus = document.activeElement;
      scrim.hidden = false;
      sheet.hidden = false;
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(function () {
        scrim.classList.add('open');
        sheet.classList.add('open');
      });
    }

    function closeTable() {
      scrim.classList.remove('open');
      sheet.classList.remove('open');
      document.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
      closeTimer = setTimeout(function () {
        sheet.hidden = true;
        scrim.hidden = true;
      }, 320);
    }

    hall.addEventListener('click', function (event) {
      var tile = event.target.closest('.table');
      if (tile) { openTable(Number(tile.dataset.id)); }
    });

    sheet.addEventListener('click', function (event) {
      var dish = event.target.closest('[data-dish]');
      if (dish) {
        if (current.state === 'libre') { current.state = 'ocupada'; current.since = 1; }
        var match = QUICK.filter(function (item) { return item.n === dish.dataset.dish; })[0];
        var line = current.items.filter(function (item) { return item.n === dish.dataset.dish; })[0];
        if (line) { line.q += 1; } else { current.items.push({ n: match.n, p: match.p, q: 1 }); }
        renderHall();
        renderSheet();
        return;
      }
      var inc = event.target.closest('[data-table-inc]');
      if (inc) { current.items[Number(inc.dataset.tableInc)].q += 1; renderHall(); renderSheet(); return; }
      var dec = event.target.closest('[data-table-dec]');
      if (dec) {
        var item = current.items[Number(dec.dataset.tableDec)];
        item.q -= 1;
        if (item.q <= 0) { current.items.splice(Number(dec.dataset.tableDec), 1); }
        renderHall();
        renderSheet();
      }
    });

    sendBtn.addEventListener('click', function () {
      if (!current) { return; }
      closeTable();
      if (window.appSnack) { window.appSnack('Comanda de Mesa ' + current.id + ' enviada a cocina.'); }
    });

    billBtn.addEventListener('click', function () {
      if (!current) { return; }
      current.state = 'cuenta';
      renderHall();
      closeTable();
      if (window.appSnack) { window.appSnack('Cuenta pedida para Mesa ' + current.id + ' · ' + money(tableTotal(current))); }
    });

    payBtn.addEventListener('click', function () {
      if (!current) { return; }
      var total = tableTotal(current);
      var label = 'Mesa ' + current.id;
      current.state = 'libre';
      current.items = [];
      current.since = 0;
      renderHall();
      closeTable();
      if (window.appSnack) { window.appSnack(label + ' cobrada · ' + money(total)); }
    });

    closeBtn.addEventListener('click', closeTable);
    scrim.addEventListener('click', closeTable);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !sheet.hidden) { closeTable(); }
    });

    renderHall();
  }

  /* ---------- Cocina (KDS) ---------- */
  var kds = document.getElementById('kds');
  if (kds) {
    var COLUMNS = [
      { id: 'nuevo', title: 'Nuevas', action: 'Empezar', next: 'prep' },
      { id: 'prep', title: 'En preparación', action: 'Listo', next: 'listo' },
      { id: 'listo', title: 'Listas', action: 'Entregar', next: null }
    ];
    var LATE_MS = 10 * 60 * 1000;
    var now = Date.now();
    var tickets = [
      { id: 'C-201', mesa: 'Mesa 3', items: ['Bife de chorizo (jugoso)', 'Papas fritas', 'Ensalada mixta'], note: 'Papas sin sal', state: 'nuevo', started: now - 2 * 60000 },
      { id: 'C-202', mesa: 'Mesa 9', items: ['Milanesa napolitana', 'Agua sin gas'], state: 'nuevo', started: now - 4 * 60000 },
      { id: 'C-203', mesa: 'Mesa 6', items: ['Parrillada para 2', 'Vino de la casa'], note: 'Parrillada bien cocida', state: 'prep', started: now - 9 * 60000 },
      { id: 'C-204', mesa: 'Mesa 8', items: ['Ravioles caseros', 'Ensalada César'], state: 'prep', started: now - 14 * 60000 },
      { id: 'C-205', mesa: 'Mesa 11', items: ['Provoleta', 'Bife de chorizo'], state: 'prep', started: now - 6 * 60000 },
      { id: 'C-206', mesa: 'Mesa 4', items: ['Flan casero', 'Café cortado'], state: 'listo', started: now - 1 * 60000 },
      { id: 'C-207', mesa: 'Mesa 12', items: ['Tarta de manzana', 'Helado de chocolate'], state: 'listo', started: now - 3 * 60000 }
    ];

    function elapsed(started) {
      var diff = Math.max(0, Date.now() - started);
      var seconds = Math.floor(diff / 1000);
      var minutes = Math.floor(seconds / 60);
      return (minutes < 10 ? '0' : '') + minutes + ':' + (seconds % 60 < 10 ? '0' : '') + (seconds % 60);
    }

    function renderKds() {
      kds.innerHTML = COLUMNS.map(function (column) {
        var list = tickets.filter(function (ticket) { return ticket.state === column.id; });
        var cards = list.map(function (ticket) {
          var late = ticket.state !== 'listo' && (Date.now() - ticket.started) > LATE_MS;
          return '<article class="kds-card' + (late ? ' is-late' : '') + '" data-id="' + ticket.id + '">' +
            '<div class="kds-top">' +
              '<span class="kds-table">' + ticket.mesa + ' · ' + ticket.id + '</span>' +
              '<span class="kds-time" data-started="' + ticket.started + '">' + elapsed(ticket.started) + '</span>' +
            '</div>' +
            '<ul class="kds-items">' + ticket.items.map(function (item) { return '<li>' + item + '</li>'; }).join('') + '</ul>' +
            (ticket.note ? '<p class="kds-note">Nota: ' + ticket.note + '</p>' : '') +
            '<button class="btn ' + (column.next ? 'btn-tonal' : 'btn-filled') + '" type="button" data-advance="' + ticket.id + '">' + column.action + '</button>' +
          '</article>';
        }).join('');
        return '<section class="kds-col" aria-label="' + column.title + '">' +
          '<div class="kds-col-head"><h2>' + column.title + '</h2><span class="kds-count">' + list.length + '</span></div>' +
          (cards || '<p class="kds-empty">Sin comandas</p>') +
        '</section>';
      }).join('');
    }

    function advance(id) {
      var ticket = tickets.filter(function (item) { return item.id === id; })[0];
      if (!ticket) { return; }
      var column = COLUMNS.filter(function (item) { return item.id === ticket.state; })[0];
      if (!column || !column.next) {
        tickets = tickets.filter(function (item) { return item.id !== id; });
        if (window.appSnack) { window.appSnack('Comanda ' + id + ' entregada a ' + ticket.mesa + '.'); }
      } else {
        ticket.state = column.next;
        if (window.appSnack) {
          window.appSnack(column.next === 'prep' ? 'Comanda ' + id + ' en preparación.' : 'Comanda ' + id + ' lista para entregar.');
        }
      }
      renderKds();
    }

    kds.addEventListener('click', function (event) {
      var button = event.target.closest('[data-advance]');
      if (button) { advance(button.dataset.advance); }
    });

    setInterval(function () {
      kds.querySelectorAll('.kds-time').forEach(function (label) {
        var started = Number(label.dataset.started);
        label.textContent = elapsed(started);
        var card = label.closest('.kds-card');
        if (card && card.querySelector('[data-advance]').textContent !== 'Entregar') {
          card.classList.toggle('is-late', (Date.now() - started) > LATE_MS);
        }
      });
    }, 1000);

    renderKds();
  }
})();
