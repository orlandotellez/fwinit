(function () {
  var root = document.documentElement;
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function showToast(message) {
    if (!toast) { return; }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 1900);
  }

  function setAccent(accent, persist) {
    if (!accent || accent === 'azul') {
      root.removeAttribute('data-accent');
      accent = 'azul';
    } else {
      root.dataset.accent = accent;
    }
    document.querySelectorAll('[data-accent-option]').forEach(function (dot) {
      dot.setAttribute('aria-pressed', String(dot.dataset.accentOption === accent));
    });
    if (persist) { try { localStorage.setItem('console-accent', accent); } catch (e) {} }
  }

  document.querySelectorAll('[data-accent-option]').forEach(function (dot) {
    dot.addEventListener('click', function () { setAccent(dot.dataset.accentOption, true); });
  });

  document.querySelectorAll('[data-group]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      var sub = btn.nextElementSibling;
      if (sub && sub.classList.contains('subnav')) { sub.hidden = open; }
    });
  });

  document.querySelectorAll('.tabs').forEach(function (group) {
    group.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        group.querySelectorAll('button').forEach(function (other) { other.classList.remove('is-active'); });
        btn.classList.add('is-active');
      });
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
    btn.addEventListener('click', function () { openDialog('drawer'); });
  });
  document.querySelectorAll('[data-open-sheet]').forEach(function (btn) {
    btn.addEventListener('click', function () { openDialog('sheet'); });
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

  var stored = 'azul';
  try { stored = localStorage.getItem('console-accent') || 'azul'; } catch (e) {}
  setAccent(stored, false);
})();
