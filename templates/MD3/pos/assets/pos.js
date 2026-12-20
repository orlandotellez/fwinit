/* Punto de venta · ticket, totales y hoja de cobro */
(function () {
  var catalog = {};
  document.querySelectorAll('.pos-item').forEach(function (item) {
    catalog[item.dataset.id] = { name: item.dataset.name, price: Number(item.dataset.price) };
  });
  catalog.libre = { name: 'Producto libre', price: 5000 };

  var cart = { degradado: 1, 'cera-mate': 1 };
  var discount = 0;
  var ticketNumber = 4822;
  var activeMethod = 'Efectivo';
  var received = 0;

  var linesEl = document.getElementById('cart-lines');
  var emptyEl = document.getElementById('cart-empty');
  var subtotalEl = document.getElementById('cart-subtotal');
  var totalEl = document.getElementById('cart-total');
  var discountRow = document.getElementById('discount-row');
  var discountEl = document.getElementById('cart-discount');
  var countEl = document.getElementById('cart-count');
  var ticketTitle = document.getElementById('cart-title');
  var payBtn = document.getElementById('pay-btn');
  var payFab = document.getElementById('pay-fab');
  var paySheet = document.getElementById('pay-sheet');
  var payScrim = document.getElementById('pay-scrim');
  var payClose = document.getElementById('pay-close');
  var payConfirm = document.getElementById('pay-confirm');
  var payTotal = document.getElementById('pay-total');
  var paySub = document.getElementById('pay-sub');
  var payChange = document.getElementById('pay-change');
  var receivedBlock = document.getElementById('received-block');
  var receivedChips = document.querySelectorAll('[data-received]');
  var methods = document.querySelectorAll('.pay-method');

  function money(value) {
    return '$' + Math.round(value).toLocaleString('es-AR');
  }

  function cartIds() {
    return Object.keys(cart).filter(function (id) { return cart[id] > 0 && catalog[id]; });
  }

  function totals() {
    var subtotal = 0;
    var count = 0;
    cartIds().forEach(function (id) {
      subtotal += catalog[id].price * cart[id];
      count += cart[id];
    });
    var off = Math.round(subtotal * discount / 100);
    return { subtotal: subtotal, count: count, off: off, total: subtotal - off };
  }

  function syncCards() {
    document.querySelectorAll('.pos-item').forEach(function (item) {
      var qty = cart[item.dataset.id] || 0;
      var badge = item.querySelector('.pos-item-badge');
      item.classList.toggle('is-added', qty > 0);
      if (qty > 0) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'pos-item-badge';
          item.appendChild(badge);
        }
        badge.textContent = qty;
      } else if (badge) {
        badge.remove();
      }
    });
  }

  function updateChange() {
    var t = totals();
    if (activeMethod !== 'Efectivo') {
      payChange.innerHTML = 'Cobro exacto con <strong>' + activeMethod + '</strong>.';
      return;
    }
    if (!received) {
      payChange.innerHTML = 'Cobro exacto. <strong>Vuelto $0</strong>';
      return;
    }
    var change = Math.max(0, received - t.total);
    payChange.innerHTML = 'Recibido <strong>' + money(received) + '</strong> · Vuelto <strong>' + money(change) + '</strong>';
  }

  function render() {
    var ids = cartIds();
    var t = totals();

    if (ticketTitle) { ticketTitle.textContent = 'Ticket #' + ticketNumber; }

    if (!ids.length) {
      linesEl.innerHTML = '';
      emptyEl.hidden = false;
    } else {
      emptyEl.hidden = true;
      linesEl.innerHTML = ids.map(function (id) {
        var product = catalog[id];
        var qty = cart[id];
        return '<div class="cart-line">' +
          '<span class="cart-line-text">' +
            '<span class="cart-line-name">' + product.name + '</span>' +
            '<span class="cart-line-unit">' + money(product.price) + ' c/u</span>' +
          '</span>' +
          '<span class="qty">' +
            '<button type="button" data-dec="' + id + '" aria-label="Quitar una unidad de ' + product.name + '"><svg class="ic ic-xs" aria-hidden="true"><use href="#i-minus"/></svg></button>' +
            '<span>' + qty + '</span>' +
            '<button type="button" data-inc="' + id + '" aria-label="Agregar una unidad de ' + product.name + '"><svg class="ic ic-xs" aria-hidden="true"><use href="#i-plus"/></svg></button>' +
          '</span>' +
          '<span class="cart-line-total">' + money(product.price * qty) + '</span>' +
        '</div>';
      }).join('');
    }

    subtotalEl.textContent = money(t.subtotal);
    totalEl.textContent = money(t.total);
    discountRow.hidden = discount === 0;
    discountEl.textContent = '−' + money(t.off);
    countEl.textContent = t.count + (t.count === 1 ? ' ítem' : ' ítems');
    var label = t.count ? 'Cobrar ' + money(t.total) : 'Cobrar';
    payBtn.textContent = label;
    payBtn.disabled = !t.count;
    payFab.textContent = label;
    payFab.disabled = !t.count;
    payTotal.textContent = money(t.total);
    paySub.textContent = t.count + (t.count === 1 ? ' ítem' : ' ítems') + ' · Ticket #' + ticketNumber;

    syncCards();
    updateChange();
  }

  function addItem(id, delta) {
    if (!catalog[id]) { return; }
    cart[id] = Math.max(0, (cart[id] || 0) + delta);
    if (cart[id] === 0) { delete cart[id]; }
    render();
  }

  document.addEventListener('click', function (event) {
    var card = event.target.closest('.pos-item');
    if (card) { addItem(card.dataset.id, 1); return; }
    var inc = event.target.closest('[data-inc]');
    if (inc) { addItem(inc.dataset.inc, 1); return; }
    var dec = event.target.closest('[data-dec]');
    if (dec) { addItem(dec.dataset.dec, -1); return; }
  });

  document.querySelectorAll('[data-action]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (button.dataset.action === 'venta') {
        cart = {};
        discount = 0;
        render();
      }
      if (button.dataset.action === 'descuento') {
        discount = 10;
        render();
      }
      if (button.dataset.action === 'libre') {
        addItem('libre', 1);
      }
      if (button.dataset.action === 'escanear') {
        addItem('cable-usb-c', 1);
      }
    });
  });

  function openPay() {
    if (!totals().count) { return; }
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    payScrim.hidden = false;
    paySheet.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      payScrim.classList.add('open');
      paySheet.classList.add('open');
    });
    setTimeout(function () {
      var first = paySheet.querySelector('.pay-method');
      if (first) { first.focus(); }
    }, 60);
  }

  function closePay() {
    payScrim.classList.remove('open');
    paySheet.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
    closeTimer = setTimeout(function () {
      paySheet.hidden = true;
      payScrim.hidden = true;
    }, 320);
  }

  var lastFocus = null;
  var closeTimer = null;

  payBtn.addEventListener('click', openPay);
  payFab.addEventListener('click', openPay);
  payClose.addEventListener('click', closePay);
  payScrim.addEventListener('click', closePay);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !paySheet.hidden) { closePay(); }
  });

  methods.forEach(function (method) {
    method.addEventListener('click', function () {
      activeMethod = method.dataset.method;
      methods.forEach(function (other) { other.setAttribute('aria-pressed', String(other === method)); });
      receivedBlock.hidden = activeMethod !== 'Efectivo';
      received = 0;
      receivedChips.forEach(function (chip, index) { chip.classList.toggle('is-active', index === 0); });
      updateChange();
    });
  });

  receivedChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      receivedChips.forEach(function (other) { other.classList.toggle('is-active', other === chip); });
      received = Number(chip.dataset.received) || 0;
      updateChange();
    });
  });

  payConfirm.addEventListener('click', function () {
    var t = totals();
    if (!t.count) { return; }
    var change = activeMethod === 'Efectivo' && received ? Math.max(0, received - t.total) : 0;
    var message = 'Venta #' + ticketNumber + ' cobrada · ' + money(t.total) + ' · ' + activeMethod +
      (change ? ' · Vuelto ' + money(change) : '');
    ticketNumber += 1;
    cart = {};
    discount = 0;
    received = 0;
    receivedChips.forEach(function (chip, index) { chip.classList.toggle('is-active', index === 0); });
    closePay();
    render();
    if (window.appSnack) { window.appSnack(message); }
  });

  render();
})();
