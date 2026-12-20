(function () {
  var root = document.documentElement;
  var toast = document.getElementById('toast');
  var toastTimer = null;
  var query = window.matchMedia('(prefers-color-scheme: dark)');

  function showToast(message) {
    if (!toast) { return; }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 2000);
  }

  function resolveTheme(pref) {
    return pref === 'auto' ? (query.matches ? 'dark' : 'light') : pref;
  }

  function setMode(pref, persist) {
    root.dataset.theme = resolveTheme(pref);
    root.dataset.mode = pref;
    document.querySelectorAll('[data-mode-option]').forEach(function (btn) {
      var active = btn.dataset.modeOption === pref;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (persist) { try { localStorage.setItem('fluent-theme', pref); } catch (e) {} }
  }

  function setBrand(brand, persist) {
    root.dataset.brand = brand;
    document.querySelectorAll('[data-brand-option]').forEach(function (dot) {
      dot.setAttribute('aria-pressed', String(dot.dataset.brandOption === brand));
    });
    if (persist) { try { localStorage.setItem('fluent-brand', brand); } catch (e) {} }
  }

  document.querySelectorAll('[data-mode-option]').forEach(function (btn) {
    btn.addEventListener('click', function () { setMode(btn.dataset.modeOption, true); });
  });
  document.querySelectorAll('[data-brand-option]').forEach(function (dot) {
    dot.addEventListener('click', function () { setBrand(dot.dataset.brandOption, true); });
  });

  document.querySelectorAll('.ftabs').forEach(function (group) {
    group.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        group.querySelectorAll('button').forEach(function (other) { other.classList.remove('is-active'); });
        btn.classList.add('is-active');
      });
    });
  });

  document.querySelectorAll('.fswitch').forEach(function (sw) {
    sw.addEventListener('click', function () {
      var on = sw.getAttribute('aria-checked') === 'true';
      sw.setAttribute('aria-checked', String(!on));
    });
  });

  document.querySelectorAll('[data-acc]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      var panel = btn.nextElementSibling;
      if (panel && panel.classList.contains('facc__panel')) { panel.hidden = open; }
    });
  });

  function openDialog(id) {
    var dialog = document.getElementById(id);
    if (!dialog) { return; }
    document.querySelectorAll('dialog[open]').forEach(function (other) { other.close(); });
    if (dialog.showModal) { dialog.showModal(); } else { dialog.setAttribute('open', ''); }
  }
  document.querySelectorAll('[data-open-menu]').forEach(function (btn) {
    btn.addEventListener('click', function () { openDialog('menu-drawer'); });
  });
  document.querySelectorAll('[data-open-sheet]').forEach(function (btn) {
    btn.addEventListener('click', function () { openDialog('quick-sheet'); });
  });
  document.querySelectorAll('dialog').forEach(function (dialog) {
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) { dialog.close(); }
    });
    dialog.querySelectorAll('[data-close]').forEach(function (btn) {
      btn.addEventListener('click', function () { dialog.close(); });
    });
  });
  document.querySelectorAll('[data-toast]').forEach(function (btn) {
    btn.addEventListener('click', function () { showToast(btn.dataset.toast); });
  });

  if (query.addEventListener) {
    query.addEventListener('change', function () {
      if ((root.dataset.mode || 'auto') === 'auto') { setMode('auto', false); }
    });
  }

  var storedMode = 'auto';
  var storedBrand = 'web';
  try {
    storedMode = localStorage.getItem('fluent-theme') || 'auto';
    storedBrand = localStorage.getItem('fluent-brand') || 'web';
  } catch (e) {}
  setMode(storedMode, false);
  setBrand(storedBrand, false);
})();
