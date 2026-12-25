// Verhalten als Handy-App: untere Leiste mit Bereichen, Installation, Start ohne Internet.
const buttons = [...document.querySelectorAll('#tabs button')];
const positions = {}; // jeder Bereich merkt sich, wie weit gescrollt war

const NO_OFFER = 'Der Browser bietet die Installation gerade nicht an. Vielleicht ist der Workout-Planer schon installiert. Sonst öffne das Menü des Browsers (drei Punkte oben rechts) und suche dort „installieren“.';
const APPLE_HINT = 'Auf iPhone und iPad geht es so: Öffne diese Seite in Safari, tippe auf „Teilen“ und dann auf „Zum Home-Bildschirm“.';
// Neuere iPads geben sich als Mac aus, haben aber einen Touchscreen.
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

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

  // Der Knopf fehlt nur in der installierten App.
  const install = document.getElementById('install');
  const hint = document.getElementById('install-hint');
  install.hidden = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  install.addEventListener('click', async () => {
    const offer = window.installOffer; // siehe install.js, gilt nur einmal
    window.installOffer = null;
    hint.textContent = '';
    if (offer) await offer.prompt();
    else hint.textContent = isApple() ? APPLE_HINT : NO_OFFER;
  });
  window.addEventListener('appinstalled', () => { install.hidden = true; hint.textContent = ''; });

  navigator.serviceWorker?.register('sw.js').catch(() => {}); // Ohne geht alles, nur nicht offline.
}
