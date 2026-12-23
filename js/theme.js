// Helle oder dunkle Ansicht. Wird vor dem Anzeigen der Seite geladen, damit nichts aufblitzt.
(() => {
  const KEY = 'theme';
  const root = document.documentElement;
  const saved = localStorage.getItem(KEY);
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const current = ['light', 'dark'].includes(saved) ? saved : 'auto';
  root.dataset.theme = current;

  // Farbe der Statusleiste am Handy
  const paintBar = () => {
    const dark = root.dataset.theme === 'dark' || (root.dataset.theme === 'auto' && system.matches);
    document.querySelector('meta[name=theme-color]').content = dark ? '#141018' : '#f4f4fa';
  };
  paintBar();
  system.addEventListener('change', paintBar);

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('theme');
    select.value = current;
    select.addEventListener('change', () => {
      root.dataset.theme = select.value;
      localStorage.setItem(KEY, select.value);
      paintBar();
    });
  });
})();
