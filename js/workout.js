import { ramp, repeat, step } from './model.js';

// Reine Logik ohne Oberfläche, damit sie automatisch getestet werden kann.

export function rideSettings(athlete) {
  return (athlete.sportSettings ?? []).find((s) => s.types?.includes('Ride')) ?? null;
}

// Geräte, die Trainings aus Intervals.icu bekommen. „sends“ zählt nur, wenn das Gerät auch verbunden ist.
function devices(athlete) {
  return [
    { name: 'Wahoo', connected: athlete.wahoo_user_id, sends: athlete.wahoo_upload_workouts },
    { name: 'Garmin', connected: athlete.icu_garmin_training || athlete.icu_garmin_health, sends: athlete.icu_garmin_upload_workouts },
  ].filter((d) => d.connected);
}

// Prüft, ob in Intervals.icu alles für die Übertragung vorbereitet ist.
export function checkSetup(athlete) {
  const ride = rideSettings(athlete);
  const connected = devices(athlete);
  const sending = connected.filter((d) => d.sends);
  const names = (list) => list.map((d) => d.name).join(' und ');
  const item = (label, ok, value, hint) => ({ label, ok: Boolean(ok), text: ok ? value : hint });
  return [
    item('FTP', ride?.ftp, `${ride?.ftp} W`, 'Fehlt. In Intervals.icu unter Einstellungen beim Radfahren eintragen.'),
    item('Schwellenpuls (LTHR)', ride?.lthr, `${ride?.lthr} bpm`, 'Fehlt. Nur für Puls-Trainings nötig.'),
    item('Maximalpuls', ride?.max_hr, `${ride?.max_hr} bpm`, 'Fehlt. Nur für Puls-Trainings nötig.'),
    item('Pulszonen', ride?.hr_zones?.length, `${ride?.hr_zones?.length} Zonen`, 'Fehlen. Nur für Puls-Trainings nötig.'),
    item('Radcomputer / Uhr verbunden', connected.length, `Ja, ${names(connected)}`, 'Weder Wahoo noch Garmin gefunden. In den Intervals.icu-Einstellungen verbinden.'),
    item('Trainings an Gerät senden', sending.length, `Eingeschaltet für ${names(sending)}`, `Ausgeschaltet. In den Intervals.icu-Einstellungen bei ${names(connected) || 'deinem Gerät'} „Geplante Trainingseinheiten hochladen“ (englisch: „Upload planned workouts“) ankreuzen.`),
  ];
}

// Beispiel beim ersten Start. Zeigt, was der Baukasten kann.
export const START_WORKOUT = {
  name: 'Beispiel: 2 × 3 × 30/30',
  target: 'POWER',
  unit: '%',
  blocks: [
    ramp(300, 40, 70, { label: 'Einfahren' }),
    repeat(2, repeat(3, step(30, 110), step(30, 50)), step(120, 50, 50, { label: 'Pause' })),
    step(180, 80, 80, { cadence: { low: 85, high: 95 }, label: 'Tempo' }),
    step(180, 45, 45, { label: 'Ausfahren' }),
  ],
};
