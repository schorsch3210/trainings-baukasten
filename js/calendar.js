// Kalender: Training senden, eigene Einträge auflisten, ändern, verschieben und löschen.
import * as api from './api.js';
import { carbsForEvent } from './carbs-ui.js';
import { getWorkout, loadWorkout, renewUid } from './builder.js';
import { getKey, h, run, show } from './dom.js';
import { formatDuration } from './edit.js';
import { totalSeconds, validate } from './model.js';
import * as plan from './plan.js';
import { showTab } from './shell.js';

const LINKS = 'calendar-links';
const OLD_LAST = 'test-event-id';
const $ = (id) => document.getElementById(id);

let ride = null;
let events = [];
let links = loadLinks();
let moving = null; // Eintrag, dessen Datum gerade geändert wird

function loadLinks() {
  let result = {};
  try {
    result = JSON.parse(localStorage.getItem(LINKS)) ?? {};
  } catch { /* unlesbar: neu beginnen */ }
  const old = Number(localStorage.getItem(OLD_LAST)); // aus der ersten Testseite
  if (old) result[`alt-${old}`] = { eventId: old };
  localStorage.removeItem(OLD_LAST);
  localStorage.setItem(LINKS, JSON.stringify(result));
  return result;
}

function saveLinks(next) {
  links = next;
  localStorage.setItem(LINKS, JSON.stringify(links));
}

const pushErrorText = (event) => [event.push_errors ?? []].flat().map((x) => [x.service, x.message].filter(Boolean).join(': ')).join(' / ');

// --- Senden -----------------------------------------------------------------

async function save(workout, date) {
  const full = plan.createBody(workout, date, carbsForEvent(workout, ride.ftp));
  const link = links[workout.uid];
  if (link) {
    try {
      const { uid, external_id, ...body } = full;
      return { event: await api.updateEvent(getKey(), link.eventId, body), text: 'Eintrag geändert' };
    } catch (e) {
      if (e.status !== 404) throw e; // Eintrag wurde in Intervals.icu gelöscht: neu anlegen
    }
  }
  return { event: await api.createEvent(getKey(), full), text: 'Training gespeichert' };
}

async function send() {
  const workout = structuredClone(getWorkout());
  const date = $('date').value;
  if (workout.target === 'POWER' && !ride.ftp) throw new Error('Trage zuerst deinen FTP in Intervals.icu ein und lade die Werte neu.');
  if (workout.target === 'HR' && !ride.lthr) throw new Error('Trage zuerst deinen Schwellenpuls in Intervals.icu ein und lade die Werte neu.');
  if (date < plan.isoDate(new Date())) throw new Error('Das Datum liegt in der Vergangenheit.');

  show('send-message', 'Sende …');
  const { event, text } = await save(workout, date);
  saveLinks({ ...links, [workout.uid]: { eventId: event.id, date, workout } });
  updateSendArea();
  const done = `${text}: ${plan.formatDate(date)}.`;
  await reload().catch(() => {}); // Die Liste ist nur Beiwerk, gespeichert ist schon.

  if (event.moving_time !== totalSeconds(workout)) {
    show('send-message', `${done} Intervals.icu hat die Blöcke aber nicht wie erwartet erkannt. Bitte sieh dir das Training dort an.`, 'bad');
    return;
  }
  show('send-message', `${done} Prüfe die Weitergabe an dein Gerät …`);
  await new Promise((r) => setTimeout(r, 8000));
  let checked;
  try {
    checked = await api.getEvent(getKey(), event.id);
  } catch {
    show('send-message', `${done} Ob es an dein Gerät weitergegeben wurde, konnte nicht geprüft werden.`, 'bad');
    return;
  }
  const problem = pushErrorText(checked);
  if (problem) show('send-message', `${done} Die Weitergabe meldet aber: ${problem}`, 'bad');
  else show('send-message', `${done} Kein Fehler gemeldet. Synchronisiere jetzt deinen Radcomputer oder deine Uhr.`, 'good');
}

// Zeigt an, ob das Training im Baukasten schon im Kalender steht.
export function updateSendArea() {
  const workout = getWorkout();
  const link = links[workout.uid];
  $('send-what').textContent = validate(workout).length
    ? 'Das Training hat noch Fehler. Sie stehen im Baukasten über den Blöcken.'
    : `${workout.name} · ${formatDuration(totalSeconds(workout))}`;
  $('send').textContent = link ? 'Änderungen speichern' : 'Training senden';
  $('send-copy').hidden = !link;
  $('linked').textContent = link?.date
    ? `Dieses Training steht am ${plan.formatDate(link.date)} im Kalender. Speichern ändert diesen Eintrag.`
    : '';
}

// --- Liste ------------------------------------------------------------------

async function reload() {
  const all = await api.listEvents(getKey(), plan.listRange());
  events = plan.ownEvents(all, links);
  saveLinks(plan.syncLinks(links, all));
  updateSendArea();
  renderList();
}

// Lädt die Liste neu und meldet Fehler im Kalenderbereich.
export async function refreshCalendar() {
  try {
    await reload();
    show('calendar-message', '');
  } catch (e) {
    show('calendar-message', `Die Liste konnte nicht geladen werden. ${e.message}`, 'bad');
  }
}

function renderList() {
  $('calendar-empty').hidden = events.length > 0;
  $('calendar-list').replaceChildren(...events.map(row));
}

function row(event) {
  const problem = pushErrorText(event);
  const workout = plan.restoreWorkout(event, links);
  const details = [
    event.moving_time && formatDuration(event.moving_time),
    event.icu_training_load && `${event.icu_training_load} TSS`,
    event.target === 'HR' ? 'nach Puls' : 'nach Watt',
    event.carbs_per_hour > 0 && `${event.carbs_per_hour} g Kohlenhydrate/h`,
  ].filter(Boolean).join(' · ');
  const button = (label, action, props) => h('button', { type: 'button', class: 'small', onclick: (e) => action(e.currentTarget), ...props }, label);

  return h('li', {},
    h('div', { class: 'what' },
      h('strong', {}, plan.formatDate(plan.eventDate(event))),
      event.name,
      h('span', {}, details),
      problem && h('span', { class: 'bad' }, `Weitergabe: ${problem}`),
      !workout && h('span', {}, 'In Intervals.icu verändert, deshalb hier nicht bearbeitbar.')),
    h('div', { class: 'row' },
      button('Bearbeiten', () => editEvent(event, workout), { disabled: !workout }),
      button('Verschieben', () => { moving = moving === event.id ? null : event.id; renderList(); }, { 'aria-expanded': String(moving === event.id) }),
      button('Löschen', (b) => removeEvent(event, b))),
    moving === event.id && moveForm(event));
}

function editEvent(event, workout) {
  loadWorkout(workout, `„${event.name}“ aus dem Kalender geladen. Speichere deine Änderungen danach im Bereich „In den Kalender senden“.`);
  $('date').value = plan.eventDate(event);
  show('send-message', '');
  showTab('training', { top: true });
  $('builder').scrollIntoView();
  $('name').focus({ preventScroll: true });
}

function moveForm(event) {
  const input = h('input', { type: 'date', required: true, min: plan.isoDate(new Date()), value: plan.eventDate(event), 'aria-label': 'Neues Datum' });
  const button = h('button', {}, 'Datum speichern');
  return h('form', {
    class: 'move',
    onsubmit: (e) => {
      e.preventDefault();
      run(button, 'calendar-message', async () => {
        await api.updateEvent(getKey(), event.id, plan.moveBody(event, input.value));
        moving = null;
        await reload();
        if (links[getWorkout().uid]?.eventId === event.id) $('date').value = input.value;
        show('calendar-message', `„${event.name}“ verschoben auf ${plan.formatDate(input.value)}.`, 'good');
      });
    },
  }, input, button);
}

function removeEvent(event, button) {
  if (!confirm(`„${event.name}“ am ${plan.formatDate(plan.eventDate(event))} aus dem Kalender löschen?`)) return;
  run(button, 'calendar-message', async () => {
    try {
      await api.deleteEvent(getKey(), event.id);
    } catch (e) {
      if (e.status !== 404) throw e; // Schon weg ist auch in Ordnung.
    }
    await reload();
    show('calendar-message', `„${event.name}“ gelöscht. Im Baukasten bleibt ein geladenes Training erhalten.`, 'good');
  });
}

// --- Start ------------------------------------------------------------------

export function setCalendarRide(value) {
  ride = value;
  if (!ride) {
    events = [];
    renderList();
  }
}

export function initCalendar() {
  $('date').value = plan.isoDate(plan.addDays(new Date(), 1));
  $('date').min = plan.isoDate(new Date());
  $('send-form').addEventListener('submit', (e) => {
    e.preventDefault();
    // Beide Knöpfe sperren, damit kein zweites Senden dazwischenkommt.
    if (e.submitter === $('send-copy')) renewUid();
    $('send-copy').disabled = true;
    run($('send'), 'send-message', send).finally(() => { $('send-copy').disabled = false; });
  });
  $('calendar-refresh').addEventListener('click', () => run($('calendar-refresh'), 'calendar-message', refreshCalendar));
  updateSendArea();
}
