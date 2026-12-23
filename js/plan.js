// Verbindung zwischen Trainings im Baukasten und Einträgen im Kalender: reine Logik.
// Jedes Training hat eine eindeutige Kennung (uid). Damit erkennt die App ihre eigenen
// Einträge wieder und ändert sie, statt sie doppelt anzulegen.
import { withoutCarbText } from './carbs.js';
import { ramp, rampToSteps, repeat, toEvent, toText, validate } from './model.js';

const PREFIX = 'baukasten-';
const LIST_DAYS = 365;

export const newUid = () => PREFIX + crypto.randomUUID();

export function isoDate(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
export const listRange = (now = new Date()) => ({ oldest: isoDate(now), newest: isoDate(addDays(now, LIST_DAYS)) });
export const eventDate = (event) => event.start_date_local.slice(0, 10);

export function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
}

// carbs: { perHour, text }, der Text kommt unter die Blöcke in die Beschreibung.
export function createBody(workout, date, { perHour, text } = {}) {
  const event = toEvent(workout, date);
  if (text) event.description += `\n\n${text}`;
  if (perHour !== undefined) event.carbs_per_hour = Math.round(perHour);
  return { ...event, uid: workout.uid, external_id: workout.uid };
}

export const moveBody = (event, date) => ({
  category: 'WORKOUT',
  type: event.type ?? 'Ride',
  name: event.name,
  description: event.description,
  target: event.target,
  start_date_local: date + (event.start_date_local.slice(10) || 'T00:00:00'),
});

// --- Gemerkte Einträge ------------------------------------------------------
// links: { [uid]: { eventId, date, workout } }

export function findUid(event, links) {
  const known = Object.keys(links).find((uid) => links[uid].eventId === event.id);
  return known ?? [event.uid, event.external_id].find((id) => id?.startsWith(PREFIX)) ?? null;
}

export function ownEvents(events, links) {
  return events
    .filter((e) => (e.category ?? 'WORKOUT') === 'WORKOUT' && findUid(e, links))
    .sort((a, b) => a.start_date_local.localeCompare(b.start_date_local) || a.id - b.id);
}

// Gleicht das Gemerkte mit dem Kalender ab: Gelöschtes vergessen, verschobene Daten übernehmen.
export function syncLinks(links, events) {
  const result = {};
  for (const event of ownEvents(events, links)) {
    const uid = findUid(event, links);
    result[uid] = { ...links[uid], eventId: event.id, date: eventDate(event) };
  }
  return result;
}

// --- Training aus einem Kalendereintrag wiederherstellen ----------------------

const LINE = /^- (?:([^\d]+?) )?(?:(\d+)m(\d+)?|(\d+)s) (\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?(w|% LTHR|%)(?: (\d+)(?:-(\d+))?rpm)?$/;
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clean = (text) => withoutCarbText((text ?? '').replace(/\r/g, '').split('\n').map((l) => l.trim()).join('\n').trim());

// Rampen stehen im Text als einzelne Stufen. Hier werden sie wieder zu einer Rampe.
function findRamps(blocks) {
  const result = [];
  for (let i = 0; i < blocks.length;) {
    let found = null;
    for (let count = Math.min(10, blocks.length - i); count >= 3 && !found; count--) {
      const steps = blocks.slice(i, i + count);
      if (steps.some((s) => s.type !== 'step') || steps[0].low === steps.at(-1).low) continue;
      const { label, cadence } = steps[0];
      const candidate = ramp(steps.reduce((sum, s) => sum + s.seconds, 0), steps[0].low, steps.at(-1).low, { ...(label && { label }), ...(cadence && { cadence }) });
      const text = (list) => toText({ target: 'POWER', unit: '%', blocks: list });
      if (text(rampToSteps(candidate)) === text(steps)) found = { block: candidate, count };
    }
    result.push(found?.block ?? blocks[i]);
    i += found?.count ?? 1;
  }
  return result;
}

// Verschachtelte Wiederholungen stehen ausgeschrieben im Text. Hier werden sie wieder zusammengefasst.
function findRepeats(blocks) {
  const result = [];
  for (let i = 0; i < blocks.length;) {
    let best = null;
    for (let length = 1; i + 2 * length <= blocks.length; length++) {
      const part = blocks.slice(i, i + length);
      if (!part.some((b) => b.type === 'repeat')) continue;
      let times = 1;
      while (times < 50 && equal(part, blocks.slice(i + times * length, i + (times + 1) * length))) times++;
      if (times > 1 && times * length > (best?.count ?? 0)) best = { block: repeat(times, ...part), count: times * length };
    }
    result.push(best?.block ?? blocks[i]);
    i += best?.count ?? 1;
  }
  return result;
}

// Nur wenn danach genau derselbe Text entsteht, bleibt das Training gleich.
function rebuild(workout) {
  const inner = workout.blocks.map((b) => (b.type === 'repeat' ? { ...b, blocks: findRamps(b.blocks) } : b));
  const result = { ...workout, blocks: findRepeats(findRamps(inner)) };
  return toText(result) === toText(workout) ? result : workout;
}

// Liest das Textformat der App. Alles Unbekannte ergibt null, damit nichts verloren geht.
export function parseText(text) {
  const blocks = [];
  let unit = null;
  let group = null;
  for (const line of clean(text).split('\n')) {
    if (!line) { group = null; continue; }
    const times = line.match(/^(\d+)x$/);
    if (times) {
      blocks.push(group = { type: 'repeat', times: Number(times[1]), blocks: [] });
      continue;
    }
    const m = line.match(LINE);
    if (!m || (unit && unit !== m[7])) return null;
    unit = m[7];
    const block = {
      type: 'step',
      seconds: m[4] ? Number(m[4]) : Number(m[2]) * 60 + Number(m[3] ?? 0),
      low: Number(m[5]),
      high: Number(m[6] ?? m[5]),
    };
    if (m[1]) block.label = m[1];
    if (m[8]) block.cadence = { low: Number(m[8]), high: Number(m[9] ?? m[8]) };
    (group?.blocks ?? blocks).push(block);
  }
  if (!unit) return null;
  return rebuild({ target: unit === '% LTHR' ? 'HR' : 'POWER', unit: unit === 'w' ? 'W' : '%', blocks });
}

// Bevorzugt die gemerkte Fassung, weil nur sie die Blöcke ganz genau kennt (z. B. Zahlen in Bezeichnungen).
// Wurde der Eintrag in Intervals.icu geändert, zählt der Text aus dem Kalender.
export function restoreWorkout(event, links) {
  const uid = findUid(event, links) ?? newUid();
  const stored = links[uid]?.workout;
  if (stored && toText(stored) === clean(event.description)) return { ...stored, name: event.name, uid };
  const parsed = parseText(event.description);
  if (!parsed) return null;
  const workout = { name: event.name, ...parsed, uid, ...(event.carbs_per_hour > 0 && { carbs: event.carbs_per_hour }) };
  return validate(workout).length ? null : workout;
}
