// Helle oder dunkle Ansicht. Wird vor dem Anzeigen der Seite geladen, damit nichts aufblitzt.
(() => {
  const KEY = 'theme';
  const root = document.documentElement;
  const saved = localStorage.getItem(KEY);
  const current = ['light', 'dark'].includes(saved) ? saved : 'auto';
  root.dataset.theme = current;

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('theme');
    select.value = current;
    select.addEventListener('change', () => {
      root.dataset.theme = select.value;
      localStorage.setItem(KEY, select.value);
    });
  });
})();
