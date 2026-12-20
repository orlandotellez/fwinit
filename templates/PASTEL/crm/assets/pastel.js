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
    if (persist) { try { localStorage.setItem('barberia-theme-v2', pref); } catch (e) {} }
  }

  function setColor(color, persist) {
    root.dataset.color = color;
    document.querySelectorAll('[data-color-option]').forEach(function (dot) {
      dot.setAttribute('aria-pressed', String(dot.dataset.colorOption === color));
    });
    if (persist) { try { localStorage.setItem('barberia-color-v2', color); } catch (e) {} }
  }

  document.querySelectorAll('[data-mode-option]').forEach(function (btn) {
    btn.addEventListener('click', function () { setMode(btn.dataset.modeOption, true); });
  });
  document.querySelectorAll('[data-color-option]').forEach(function (dot) {
    dot.addEventListener('click', function () { setColor(dot.dataset.colorOption, true); });
  });

  document.querySelectorAll('.pick').forEach(function (pick) {
    pick.addEventListener('click', function () {
      pick.classList.toggle('is-active');
    });
  });

  document.querySelectorAll('.toggle').forEach(function (toggle) {
    toggle.addEventListener('click', function () {
      var on = toggle.getAttribute('aria-checked') === 'true';
      toggle.setAttribute('aria-checked', String(!on));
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
  var storedColor = 'rosa';
  try {
    storedMode = localStorage.getItem('barberia-theme-v2') || 'auto';
    storedColor = localStorage.getItem('barberia-color-v2') || 'rosa';
  } catch (e) {}
  setMode(storedMode, false);
  setColor(storedColor, false);
})();
