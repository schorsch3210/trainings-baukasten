// Verhalten als Handy-App: untere Leiste mit Bereichen, Installation, Start ohne Internet.
const buttons = [...document.querySelectorAll('#tabs button')];
const positions = {}; // jeder Bereich merkt sich, wie weit gescrollt war

export function showTab(name, { top = false } = {}) {
  const before = document.body.dataset.tab;
  positions[before] = window.scrollY;
  document.body.dataset.tab = name;
  for (const b of buttons) {
    if (b.dataset.tab === name) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  if (name === 'more') document.getElementById('settings').open = true;
  // Auf breiten Bildschirmen sind alle Bereiche sichtbar, dort bleibt die Seite stehen.
  if (getComputedStyle(document.getElementById('tabs')).display === 'none') return;
  window.scrollTo(0, top || before === name ? 0 : positions[name] ?? 0);
}

export function initShell() {
  for (const b of buttons) b.addEventListener('click', () => showTab(b.dataset.tab));
  document.getElementById('to-calendar').addEventListener('click', () => showTab('calendar', { top: true }));

  // Chrome und Edge melden, wenn die App installiert werden kann.
  const install = document.getElementById('install');
  let prompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    prompt = e;
    install.hidden = false;
  });
  install.addEventListener('click', () => {
    prompt?.prompt();
    prompt = null;
    install.hidden = true;
  });
  window.addEventListener('appinstalled', () => { install.hidden = true; });

  navigator.serviceWorker?.register('sw.js').catch(() => {}); // Ohne geht alles, nur nicht offline.
}
