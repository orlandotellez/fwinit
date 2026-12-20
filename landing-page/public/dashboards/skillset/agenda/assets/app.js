/* Theme toggle, navigation dialogs, and segmented control behavior. */
function wireDialog(trigger, dialog) {
  if (!trigger || !dialog) return;
  trigger.addEventListener('click', () => {
    dialog.showModal();
    trigger.setAttribute('aria-expanded', 'true');
  });
  dialog.addEventListener('close', () => {
    trigger.setAttribute('aria-expanded', 'false');
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  for (const button of dialog.querySelectorAll('[data-close]')) {
    button.addEventListener('click', () => dialog.close());
  }
}

wireDialog(document.querySelector('[data-menu-open]'), document.querySelector('[data-menu-drawer]'));
wireDialog(document.querySelector('[data-quick-open]'), document.querySelector('[data-quick-sheet]'));

const root = document.documentElement;
const themeToggles = document.querySelectorAll('[data-theme-toggle]');

function syncThemeControls() {
  const isDark = root.dataset.theme === 'dark';
  for (const toggle of themeToggles) {
    toggle.setAttribute('aria-pressed', String(isDark));
    toggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', isDark ? '#0c0c0e' : '#f1f1f2');
}

for (const toggle of themeToggles) {
  toggle.addEventListener('click', () => {
    const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = nextTheme;
    try {
      localStorage.setItem('skillset-theme', nextTheme);
    } catch {}
    syncThemeControls();
  });
}
syncThemeControls();

for (const group of document.querySelectorAll('.segmented')) {
  const options = group.querySelectorAll('.segmented__option');
  group.addEventListener('click', (event) => {
    const selected = event.target.closest('.segmented__option');
    if (!selected) return;
    for (const option of options) {
      const active = option === selected;
      option.classList.toggle('is-active', active);
      option.setAttribute('aria-pressed', String(active));
    }
  });
}

/* Selector de color de tema y de modo claro/oscuro/automático (página de ajustes). */
(() => {
  const root = document.documentElement;
  const accents = ['neutro', 'rosa', 'azul', 'verde', 'ambar', 'purpura', 'rojo'];
  const modes = ['light', 'dark', 'auto'];

  function readAccent() {
    try {
      const stored = localStorage.getItem('skillset-accent');
      return accents.includes(stored) ? stored : 'neutro';
    } catch {
      return 'neutro';
    }
  }

  function syncAccentControls(name) {
    for (const button of document.querySelectorAll('[data-accent-option]')) {
      const active = button.dataset.accentOption === name;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }

  function applyAccent(name, persist) {
    root.dataset.accent = name;
    syncAccentControls(name);
    if (persist) {
      try {
        localStorage.setItem('skillset-accent', name);
      } catch {}
    }
  }

  function readMode() {
    try {
      const stored = localStorage.getItem('skillset-mode');
      return modes.includes(stored) ? stored : null;
    } catch {
      return null;
    }
  }

  function syncModeControls(mode) {
    for (const button of document.querySelectorAll('[data-mode-option]')) {
      const active = button.dataset.modeOption === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }

  function applyMode(mode, persist) {
    const theme = mode === 'auto' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode;
    root.dataset.theme = theme;
    syncModeControls(mode);
    syncThemeControls();
    if (persist) {
      try {
        localStorage.setItem('skillset-mode', mode);
      } catch {}
    }
  }

  applyAccent(readAccent(), false);
  for (const button of document.querySelectorAll('[data-accent-option]')) {
    button.addEventListener('click', () => applyAccent(button.dataset.accentOption, true));
  }

  const savedMode = readMode();
  if (savedMode) {
    applyMode(savedMode, false);
  } else {
    syncModeControls(root.dataset.theme === 'dark' ? 'dark' : 'light');
  }

  for (const button of document.querySelectorAll('[data-mode-option]')) {
    button.addEventListener('click', () => applyMode(button.dataset.modeOption, true));
  }

  for (const toggle of themeToggles) {
    toggle.addEventListener('click', () => {
      applyMode(root.dataset.theme === 'dark' ? 'dark' : 'light', true);
    });
  }

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (readMode() === 'auto') {
      applyMode('auto', false);
    }
  });
})();
