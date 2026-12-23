// Oberfläche für „Eigene Trainings“: speichern, laden, ändern und löschen.
import * as api from './api.js';
import { getWorkout, loadWorkout, setLibraryId } from './builder.js';
import { getKey, h, run, show } from './dom.js';
import { formatDuration } from './edit.js';
import { FOLDER, findFolder, fromLibrary, libraryBody, nameTaken, sortEntries } from './library.js';
import { estimateLoad, totalSeconds } from './model.js';

const $ = (id) => document.getElementById(id);

let ride = null;
let folder = null;
let entries = [];

const linkedEntry = () => entries.find((e) => e.id === getWorkout().libraryId);

async function reload() {
  folder = findFolder(await api.listFolders(getKey()));
  entries = folder ? sortEntries(await api.listWorkouts(getKey(), folder.id)) : [];
  renderList();
  updateLibrary();
}

export async function refreshLibrary() {
  try {
    await reload();
    show('own-message', '');
  } catch (e) {
    show('own-message', `Deine Trainings konnten nicht geladen werden. ${e.message}`, 'bad');
  }
}

// --- Speichern --------------------------------------------------------------

async function save(asNew) {
  const workout = structuredClone(getWorkout());
  libraryBody(workout); // meldet Fehler im Training, bevor etwas gesendet wird
  show('library-message', 'Speichere …');
  await reload(); // Vielleicht wurde am anderen Gerät etwas geändert.

  const existing = asNew ? null : entries.find((e) => e.id === workout.libraryId);
  if (nameTaken(workout.name, entries, existing?.id)) {
    throw new Error(`„${workout.name.trim()}“ gibt es in „Eigene Trainings“ schon. Bitte ändere oben den Namen.`);
  }
  folder ??= await api.createFolder(getKey(), { type: 'FOLDER', name: FOLDER });
  const body = libraryBody(workout, folder.id);
  const entry = existing
    ? await api.updateWorkout(getKey(), existing.id, body)
    : await api.createWorkout(getKey(), body);

  setLibraryId(workout.uid, entry.id);
  // Gespeichert ist schon. Klappt das Neuladen nicht, wird die Liste von Hand ergänzt.
  await reload().catch(() => {
    entries = sortEntries([...entries.filter((e) => e.id !== entry.id), entry]);
    renderList();
    updateLibrary();
  });
  const done = `„${workout.name.trim()}“ ${existing ? 'geändert' : 'gespeichert'}.`;
  if (entry.moving_time !== totalSeconds(workout)) {
    show('library-message', `${done} Intervals.icu hat die Blöcke aber nicht wie erwartet erkannt. Bitte sieh dir das Training dort an.`, 'bad');
  } else {
    show('library-message', `${done} Du findest es oben unter „Vorlage wählen“.`, 'good');
  }
}

// Zeigt an, ob das Training im Baukasten schon in „Eigene Trainings“ steht.
export function updateLibrary() {
  const entry = linkedEntry();
  $('library-update').hidden = !entry;
  $('library-create').textContent = entry ? 'Als neues Training speichern' : 'In „Eigene Trainings“ speichern';
  $('library-linked').textContent = entry ? `Gehört zu „${entry.name}“ in „Eigene Trainings“. Für eine zweite Fassung ändere oben den Namen.` : '';
}

// --- Liste ------------------------------------------------------------------

function renderList() {
  $('own-note').textContent = !ride ? 'Verbinde dich mit Intervals.icu, um eigene Trainings zu speichern und zu laden.'
    : entries.length ? '' : 'Noch keine. Baue ein Training und speichere es unter den Blöcken.';
  $('own-list').replaceChildren(...entries.map(row));
}

function row(entry) {
  const workout = fromLibrary(entry);
  const load = workout && estimateLoad(workout, ride?.ftp);
  const details = workout && [
    formatDuration(totalSeconds(workout)),
    load && `${workout.target === 'HR' ? '~' : ''}${load.tss} TSS`,
    workout.target === 'HR' ? 'nach Puls' : 'nach Watt',
  ].filter(Boolean).join(' · ');
  return h('li', {},
    workout
      ? h('button', { type: 'button', class: 'small variant', onclick: () => open(entry) }, h('strong', {}, entry.name), h('span', {}, details))
      : h('div', { class: 'what' }, h('strong', {}, entry.name), h('span', {}, 'In Intervals.icu verändert, deshalb hier nicht ladbar.')),
    h('button', { type: 'button', class: 'small', 'aria-label': `„${entry.name}“ löschen`, onclick: (e) => remove(entry, e.currentTarget) }, 'Löschen'));
}

function open(entry) {
  $('templates').open = false;
  show('library-message', '');
  loadWorkout(fromLibrary(entry), `„${entry.name}“ geladen. Mit „Rückgängig“ holst du das vorherige Training zurück.`);
  $('templates').querySelector('summary').focus();
}

function remove(entry, button) {
  if (!confirm(`„${entry.name}“ endgültig aus „Eigene Trainings“ löschen? Geplante Trainings im Kalender bleiben erhalten.`)) return;
  run(button, 'own-message', async () => {
    try {
      await api.deleteWorkout(getKey(), entry.id);
    } catch (e) {
      if (e.status !== 404) throw e; // Schon weg ist auch in Ordnung.
    }
    entries = entries.filter((e) => e.id !== entry.id);
    renderList();
    updateLibrary();
    show('own-message', `„${entry.name}“ gelöscht.`, 'good');
  });
}

// --- Start ------------------------------------------------------------------

export function setLibraryRide(value) {
  ride = value;
  if (!ride) {
    folder = null;
    entries = [];
    show('own-message', '');
    show('library-message', '');
  }
  $('library-save').hidden = !ride;
  renderList();
  updateLibrary();
}

export function initLibrary() {
  const buttons = [$('library-update'), $('library-create')];
  for (const button of buttons) {
    button.addEventListener('click', () => {
      // Beide Knöpfe sperren, damit nichts doppelt gespeichert wird.
      for (const b of buttons) b.disabled = true;
      run(button, 'library-message', () => save(button === $('library-create')))
        .finally(() => { for (const b of buttons) b.disabled = false; });
    });
  }
}
