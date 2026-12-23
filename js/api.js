// Verbindung zu Intervals.icu. Athlet "0" bedeutet: der Besitzer des Schlüssels.
const BASE = 'https://intervals.icu/api/v1/athlete/0';

export function authHeader(key) {
  return 'Basic ' + btoa(`API_KEY:${key}`);
}

export function errorText(status) {
  if (status === 401 || status === 403) return 'Der Schlüssel wurde nicht akzeptiert. Bitte prüfe ihn in den Intervals.icu-Einstellungen.';
  if (status === 404) return 'Der Eintrag wurde in Intervals.icu nicht gefunden.';
  if (status === 429) return 'Zu viele Anfragen. Bitte warte kurz und versuche es erneut.';
  return `Intervals.icu hat mit Fehler ${status} geantwortet.`;
}

async function request(key, path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        Authorization: authHeader(key),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'omit',
    });
  } catch {
    throw new Error('Intervals.icu ist nicht erreichbar. Bitte prüfe deine Internetverbindung.');
  }
  if (!res.ok) {
    const error = new Error(errorText(res.status));
    error.status = res.status;
    throw error;
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export const getAthlete = (key) => request(key, '');
export const listEvents = (key, { oldest, newest }) => request(key, `/events?${new URLSearchParams({ oldest, newest, category: 'WORKOUT' })}`);
// Gibt es schon einen Eintrag mit derselben uid, wird er geändert statt doppelt angelegt.
export const createEvent = (key, event) => request(key, '/events?upsertOnUid=true', { method: 'POST', body: event });
export const updateEvent = (key, id, event) => request(key, `/events/${encodeURIComponent(id)}`, { method: 'PUT', body: event });
export const getEvent = (key, id) => request(key, `/events/${encodeURIComponent(id)}`);
export const deleteEvent = (key, id) => request(key, `/events/${encodeURIComponent(id)}`, { method: 'DELETE' });

// Trainingsbibliothek
export const listFolders = (key) => request(key, '/folders');
export const createFolder = (key, folder) => request(key, '/folders', { method: 'POST', body: folder });
export const listWorkouts = (key, folderId) => request(key, `/folders/${encodeURIComponent(folderId)}/workouts`);
export const createWorkout = (key, workout) => request(key, '/workouts', { method: 'POST', body: workout });
export const updateWorkout = (key, id, workout) => request(key, `/workouts/${encodeURIComponent(id)}`, { method: 'PUT', body: workout });
export const deleteWorkout = (key, id) => request(key, `/workouts/${encodeURIComponent(id)}`, { method: 'DELETE' });
