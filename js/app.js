import * as api from './api.js';
import { getWorkout, initBuilder, setRide } from './builder.js';
import { toEvent, totalSeconds } from './model.js';
import { checkSetup, rideSettings, tomorrow } from './workout.js';

const KEY = 'intervals-key';
const LAST = 'test-event-id'; // zuletzt gesendetes Training
const $ = (id) => document.getElementById(id);
let ride = null;

function show(id, text, kind = '') {
  $(id).textContent = text;
  $(id).className = `message ${kind}`;
}

// Sperrt den Knopf, solange die Anfrage läuft, und zeigt Fehler verständlich an.
async function run(button, messageId, action) {
  button.disabled = true;
  try {
    await action();
  } catch (e) {
    show(messageId, e.message, 'bad');
  } finally {
    button.disabled = false;
  }
}

function render() {
  const connected = Boolean(ride);
  $('login').hidden = connected;
  $('connected').hidden = !connected;
  $('send-section').hidden = !connected;
  $('delete').hidden = !localStorage.getItem(LAST);
}

async function connect(key) {
  show('login-message', 'Verbinde …');
  const athlete = await api.getAthlete(key);
  localStorage.setItem(KEY, key);
  ride = rideSettings(athlete) ?? {};
  setRide(ride);
  const checks = checkSetup(athlete);
  if (checks.some((c) => !c.ok)) $('settings').open = true;
  $('checks').replaceChildren(...checks.map((c) => {
    const li = document.createElement('li');
    li.className = c.ok ? 'ok' : 'missing';
    const label = document.createElement('strong');
    label.textContent = c.label;
    const text = document.createElement('span');
    text.textContent = c.text;
    li.append(label, text);
    return li;
  }));
  show('login-message', '');
  render();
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
  await connect(localStorage.getItem(KEY));
  show('connected-message', 'Werte neu geladen.', 'good');
}));

$('logout').addEventListener('click', () => {
  localStorage.removeItem(KEY);
  ride = null;
  setRide(null);
  show('connected-message', '');
  show('send-message', '');
  render();
});

$('send-form').addEventListener('submit', (e) => {
  e.preventDefault();
  run($('send'), 'send-message', async () => {
    const key = localStorage.getItem(KEY);
    const workout = getWorkout();
    if (workout.target === 'POWER' && !ride.ftp) throw new Error('Trage zuerst deinen FTP in Intervals.icu ein und lade die Werte neu.');
    if (workout.target === 'HR' && !ride.lthr) throw new Error('Trage zuerst deinen Schwellenpuls in Intervals.icu ein und lade die Werte neu.');
    show('send-message', 'Sende …');
    const event = await api.createEvent(key, toEvent(workout, $('date').value));
    localStorage.setItem(LAST, event.id);
    render();
    if (event.moving_time !== totalSeconds(workout)) {
      show('send-message', 'Gespeichert, aber Intervals.icu hat die Blöcke nicht wie erwartet erkannt. Bitte sieh dir das Training im Kalender an.', 'bad');
      return;
    }
    show('send-message', 'In Intervals.icu gespeichert. Prüfe die Weitergabe an Wahoo …');
    await new Promise((r) => setTimeout(r, 8000));
    let saved;
    try {
      saved = await api.getEvent(key, event.id);
    } catch {
      show('send-message', 'In Intervals.icu gespeichert. Ob es an Wahoo weitergegeben wurde, konnte nicht geprüft werden.', 'bad');
      return;
    }
    const errors = [saved.push_errors ?? []].flat();
    if (errors.length) {
      const text = errors.map((x) => [x.service, x.message].filter(Boolean).join(': ')).join(' / ');
      show('send-message', `In Intervals.icu gespeichert, aber die Weitergabe meldet: ${text}`, 'bad');
    } else {
      show('send-message', 'In Intervals.icu gespeichert, kein Fehler gemeldet. Synchronisiere jetzt den ROAM und sieh nach, ob das Training dort erscheint.', 'good');
    }
  });
});

$('delete').addEventListener('click', () => run($('delete'), 'send-message', async () => {
  try {
    await api.deleteEvent(localStorage.getItem(KEY), localStorage.getItem(LAST));
  } catch (e) {
    if (e.status !== 404) throw e; // Schon weg ist auch in Ordnung.
  }
  localStorage.removeItem(LAST);
  show('send-message', 'Training aus dem Kalender gelöscht.', 'good');
  render();
}));

$('date').value = tomorrow();
initBuilder();
const saved = localStorage.getItem(KEY);
if (saved) run($('connect'), 'login-message', () => connect(saved)).then(render);
else render();
