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
    toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 2200);
  }

  function resolveMode(mode) {
    return mode === 'auto' ? (query.matches ? 'dark' : 'light') : mode;
  }

  function setMode(mode, persist) {
    root.dataset.mode = mode;
    root.dataset.theme = resolveMode(mode);
    document.querySelectorAll('[data-mode-option]').forEach(function (btn) {
      var active = btn.dataset.modeOption === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (persist) { try { localStorage.setItem('skeleton-mode', mode); } catch (e) {} }
  }

  function setAccent(accent, persist) {
    if (!accent || accent === 'neutro') {
      root.removeAttribute('data-accent');
      accent = 'neutro';
    } else {
      root.dataset.accent = accent;
    }
    document.querySelectorAll('[data-accent-option]').forEach(function (dot) {
      dot.setAttribute('aria-pressed', String(dot.dataset.accentOption === accent));
    });
    if (persist) { try { localStorage.setItem('skeleton-accent', accent); } catch (e) {} }
  }

  function setTone(tone, persist) {
    root.dataset.tone = tone;
    if (persist) { try { localStorage.setItem('skeleton-tone', tone); } catch (e) {} }
    document.querySelectorAll('[data-tone-option]').forEach(function (dot) {
      dot.setAttribute('aria-pressed', String(dot.dataset.toneOption === tone));
    });
    document.querySelectorAll('[data-tone-seg]').forEach(function (btn) {
      var active = btn.dataset.toneSeg === tone;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  document.querySelectorAll('[data-mode-option]').forEach(function (btn) {
    btn.addEventListener('click', function () { setMode(btn.dataset.modeOption, true); });
  });
  document.querySelectorAll('[data-accent-option]').forEach(function (dot) {
    dot.addEventListener('click', function () { setAccent(dot.dataset.accentOption, true); });
  });
  document.querySelectorAll('[data-tone-option]').forEach(function (dot) {
    dot.addEventListener('click', function () { setTone(dot.dataset.toneOption, true); });
  });
  document.querySelectorAll('[data-tone-seg]').forEach(function (btn) {
    btn.addEventListener('click', function () { setTone(btn.dataset.toneSeg, true); });
  });

  document.querySelectorAll('.seg').forEach(function (group) {
    group.querySelectorAll('.seg__b').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.hasAttribute('data-tone-seg') || btn.hasAttribute('data-mode-option')) { return; }
        group.querySelectorAll('.seg__b').forEach(function (other) {
          other.classList.remove('is-active');
          other.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-pressed', 'true');
        showToast('Período: ' + btn.textContent);
      });
    });
  });

  document.querySelectorAll('.chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var group = chip.parentNode;
      group.querySelectorAll('.chip').forEach(function (other) { other.classList.remove('is-active'); });
      chip.classList.add('is-active');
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
      if ((root.dataset.mode || 'dark') === 'auto') { setMode('auto', false); }
    });
  }

  var storedMode = 'dark';
  var storedAccent = 'neutro';
  var storedTone = 'grafito';
  try {
    storedMode = localStorage.getItem('skeleton-mode') || 'dark';
    storedAccent = localStorage.getItem('skeleton-accent') || 'neutro';
    storedTone = localStorage.getItem('skeleton-tone') || 'grafito';
  } catch (e) {}
  setMode(storedMode, false);
  setAccent(storedAccent, false);
  setTone(storedTone, false);
})();
