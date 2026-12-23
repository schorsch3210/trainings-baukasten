// Start der App und Verbindung zu Intervals.icu.
import * as api from './api.js';
import { initBuilder, setRide } from './builder.js';
import { initCalendar, refreshCalendar, setCalendarRide, updateSendArea } from './calendar.js';
import { initLibrary, refreshLibrary, setLibraryRide, updateLibrary } from './library-ui.js';
import { initCarbs, setCarbsRide, updateCarbs } from './carbs-ui.js';
import { getKey, h, run, show } from './dom.js';
import { initShell } from './shell.js';
import { checkSetup, rideSettings } from './workout.js';

const $ = (id) => document.getElementById(id);

function setConnection(ride) {
  setRide(ride);
  setCalendarRide(ride);
  setLibraryRide(ride);
  setCarbsRide(ride);
  $('login').hidden = Boolean(ride);
  for (const id of ['connected', 'send-section', 'calendar']) $(id).hidden = !ride;
}

async function connect(key) {
  show('login-message', 'Verbinde …');
  const athlete = await api.getAthlete(key);
  localStorage.setItem('intervals-key', key);
  const checks = checkSetup(athlete);
  if (checks.some((c) => !c.ok)) $('settings').open = true;
  $('checks').replaceChildren(...checks.map((c) => h('li', { class: c.ok ? 'ok' : 'missing' }, h('strong', {}, c.label), h('span', {}, c.text))));
  show('login-message', '');
  setConnection(rideSettings(athlete) ?? {});
  await Promise.all([refreshCalendar(), refreshLibrary()]);
}

$('login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const key = $('key').value.trim();
  if (!key) return;
  run($('connect'), 'login-message', async () => {
    await connect(key);
    $('key').value = '';
  });
});

$('refresh').addEventListener('click', () => run($('refresh'), 'connected-message', async () => {
  await connect(getKey());
  show('connected-message', 'Werte neu geladen.', 'good');
}));

$('logout').addEventListener('click', () => {
  localStorage.removeItem('intervals-key');
  show('connected-message', '');
  show('send-message', '');
  show('calendar-message', '');
  setConnection(null);
});

initBuilder(() => { updateSendArea(); updateLibrary(); updateCarbs(); });
initCalendar();
initLibrary();
initCarbs();
initShell();
const saved = getKey();
if (saved) {
  // Das Eingabefeld erscheint nur, wenn die gespeicherte Verbindung nicht klappt.
  run($('connect'), 'login-message', () => connect(saved)).then(() => { $('login').hidden = !$('connected').hidden; });
} else {
  setConnection(null);
}
