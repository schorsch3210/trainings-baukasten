// Bibliothek „Eigene Trainings“: reine Logik. Die Trainings liegen in Intervals.icu
// in einem eigenen Ordner, damit PC und Handy dieselben sehen.
import { toEvent, validate } from './model.js';
import { newUid, parseText } from './plan.js';

export const FOLDER = 'Trainings-Baukasten';

// Falls es den Ordner doppelt gibt, zählt auf allen Geräten der ältere.
export const findFolder = (folders) => (folders ?? [])
  .filter((f) => f.type === 'FOLDER' && f.name?.trim() === FOLDER)
  .sort((a, b) => a.id - b.id)[0] ?? null;

export function libraryBody(workout, folderId) {
  const { type, name, target, description } = toEvent(workout, '');
  return { folder_id: folderId, type, name, target, description, carbs_per_hour: workout.carbs === undefined ? null : Math.round(workout.carbs) };
}

// Umbenennen: alles andere wird unverändert mitgeschickt, damit nichts verloren geht.
export function renameBody(entry, name) {
  const { folder_id, type, target, description, carbs_per_hour = null } = entry;
  return { folder_id, type, target, description, carbs_per_hour, name: name.trim() };
}

// Macht aus einem Bibliothekseintrag ein Training für den Baukasten. Es bekommt eine neue uid,
// damit es keinen bestehenden Kalendereintrag ändert. null, wenn der Text nicht lesbar ist.
export function fromLibrary(entry) {
  const parsed = parseText(entry.description ?? '');
  if (!parsed) return null;
  const workout = { name: entry.name ?? '', ...parsed, uid: newUid(), libraryId: entry.id };
  if (Number.isFinite(entry.carbs_per_hour)) workout.carbs = entry.carbs_per_hour;
  return validate(workout).length ? null : workout;
}

export const sortEntries = (entries) => [...(entries ?? [])].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'de', { numeric: true }));

const key = (name = '') => name.trim().toLocaleLowerCase('de');
export const nameTaken = (name, entries, exceptId) => entries.some((e) => e.id !== exceptId && key(e.name) === key(name));
