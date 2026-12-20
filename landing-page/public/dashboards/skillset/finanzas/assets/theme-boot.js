/* Aplica tema, modo y color de acento antes del primer pintado. */
(() => {
  const root = document.documentElement;
  try {
    const accent = localStorage.getItem('skillset-accent');
    root.dataset.accent = ['neutro', 'rosa', 'azul', 'verde', 'ambar', 'purpura', 'rojo'].includes(accent) ? accent : 'neutro';
    const mode = localStorage.getItem('skillset-mode');
    const stored = localStorage.getItem('skillset-theme');
    let theme;
    if (mode === 'light' || mode === 'dark') theme = mode;
    else if (mode === 'auto') theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    else if (stored === 'light' || stored === 'dark') theme = stored;
    else theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    root.dataset.theme = theme;
  } catch {
    root.dataset.theme = 'light';
    root.dataset.accent = 'neutro';
  }
})();
