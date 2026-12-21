/* Cajora: interacciones de los dashboards (temas, toasts, diálogos, pestañas, filtros y búsqueda). */
(function () {
  var root = document.documentElement;
  var accentNames = {
    verde: 'Verde',
    zafiro: 'Zafiro',
    turquesa: 'Turquesa',
    ambar: 'Ámbar',
    purpura: 'Púrpura',
    carmesi: 'Carmesí',
    grafito: 'Grafito'
  };

  function setAccent(name) {
    if (!Object.prototype.hasOwnProperty.call(accentNames, name)) name = 'verde';
    if (name === 'verde') root.removeAttribute('data-accent');
    else root.setAttribute('data-accent', name);
    try { localStorage.setItem('cajora-accent', name); } catch (e) {}
    document.querySelectorAll('[data-accent-option]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-accent-option') === name));
    });
    var label = document.querySelector('[data-current-theme]');
    if (label) label.textContent = 'Oscuro · ' + accentNames[name];
  }

  document.querySelectorAll('[data-accent-option]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setAccent(btn.getAttribute('data-accent-option'));
    });
  });

  var toastBox = document.querySelector('[data-toast-box]');
  var toastTimer = null;
  function showToast(text) {
    if (!toastBox) return;
    toastBox.textContent = text;
    toastBox.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastBox.classList.remove('is-visible');
    }, 2000);
  }

  document.querySelectorAll('[data-toast]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      showToast(btn.getAttribute('data-toast'));
    });
  });

  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  document.querySelectorAll('[data-open-drawer]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openDialog(document.getElementById('drawer'));
    });
  });

  document.querySelectorAll('[data-open-sheet]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openDialog(document.getElementById('sheet'));
    });
  });

  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      closeDialog(btn.closest('dialog'));
    });
  });

  document.querySelectorAll('dialog').forEach(function (dialog) {
    dialog.addEventListener('click', function (ev) {
      if (ev.target === dialog) closeDialog(dialog);
    });
  });

  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    list.addEventListener('click', function (ev) {
      var tab = ev.target.closest('[role="tab"]');
      if (!tab) return;
      list.querySelectorAll('[role="tab"]').forEach(function (item) {
        var selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        var panel = document.getElementById(item.getAttribute('aria-controls'));
        if (panel) panel.hidden = !selected;
      });
    });
  });

  function applyFilter() {
    var active = [];
    document.querySelectorAll('[data-chip-group] [data-chip][data-filter-value]').forEach(function (chip) {
      if (chip.getAttribute('aria-pressed') === 'true') {
        var value = (chip.getAttribute('data-filter-value') || '').trim();
        if (value && value !== 'all') active.push(value);
      }
    });
    var queries = [];
    document.querySelectorAll('[data-search]').forEach(function (input) {
      var query = (input.value || '').trim().toLowerCase();
      if (query) queries.push(query);
    });
    document.querySelectorAll('[data-tag]').forEach(function (el) {
      var tokens = (el.getAttribute('data-tag') || '').split(/[\s,]+/).filter(Boolean);
      var hide = false;
      active.forEach(function (value) {
        if (tokens.indexOf(value) === -1) hide = true;
      });
      if (!hide && queries.length) {
        var text = (el.textContent || '').toLowerCase();
        queries.forEach(function (query) {
          if (text.indexOf(query) === -1) hide = true;
        });
      }
      el.hidden = hide;
    });
  }

  document.querySelectorAll('[data-chip-group]').forEach(function (group) {
    group.addEventListener('click', function (ev) {
      var chip = ev.target.closest('[data-chip]');
      if (!chip) return;
      group.querySelectorAll('[data-chip]').forEach(function (item) {
        item.setAttribute('aria-pressed', String(item === chip));
      });
      if (chip.hasAttribute('data-filter-value')) applyFilter();
    });
  });

  document.querySelectorAll('[data-search]').forEach(function (input) {
    input.addEventListener('input', applyFilter);
  });

  var stored = 'verde';
  try { stored = localStorage.getItem('cajora-accent') || 'verde'; } catch (e) {}
  setAccent(stored);
  applyFilter();
})();
