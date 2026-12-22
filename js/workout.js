import { ramp, repeat, step } from './model.js';

// Reine Logik ohne Oberfläche, damit sie automatisch getestet werden kann.

export function tomorrow(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function rideSettings(athlete) {
  return (athlete.sportSettings ?? []).find((s) => s.types?.includes('Ride')) ?? null;
}

// Prüft, ob in Intervals.icu alles für die Übertragung vorbereitet ist.
export function checkSetup(athlete) {
  const ride = rideSettings(athlete);
  const item = (label, ok, value, hint) => ({ label, ok: Boolean(ok), text: ok ? value : hint });
  return [
    item('FTP', ride?.ftp, `${ride?.ftp} W`, 'Fehlt. In Intervals.icu unter Einstellungen beim Radfahren eintragen.'),
    item('Schwellenpuls (LTHR)', ride?.lthr, `${ride?.lthr} bpm`, 'Fehlt. Nur für Puls-Trainings nötig.'),
    item('Maximalpuls', ride?.max_hr, `${ride?.max_hr} bpm`, 'Fehlt. Nur für Puls-Trainings nötig.'),
    item('Pulszonen', ride?.hr_zones?.length, `${ride?.hr_zones?.length} Zonen`, 'Fehlen. Nur für Puls-Trainings nötig.'),
    item('Wahoo verbunden', athlete.wahoo_user_id, 'Ja', 'Keine Verbindung gefunden. In den Intervals.icu-Einstellungen bei Wahoo verbinden.'),
    item('Trainings an Wahoo senden', athlete.wahoo_upload_workouts, 'Eingeschaltet', 'Ausgeschaltet. In den Intervals.icu-Einstellungen bei Wahoo "Upload planned workouts" ankreuzen.'),
  ];
}

const easy = (warm, hard, rest) => [step(180, ...warm), repeat(2, step(60, ...hard), step(60, ...rest)), step(180, ...warm)];

export const TEST_WORKOUTS = {
  power: { name: 'App-Test Watt', target: 'POWER', unit: '%', blocks: easy([50], [75], [55]) },
  hr: { name: 'App-Test Puls', target: 'HR', unit: '%', blocks: easy([65, 75], [75, 85], [65, 75]) },
  // Enthält alles, was das Modell kann: Rampe, verschachtelte Wiederholung, Bereich, Trittfrequenz, Bezeichnung.
  complex: {
    name: 'App-Test Umfangreich',
    target: 'POWER',
    unit: '%',
    blocks: [
      ramp(300, 40, 70, { label: 'Einfahren' }),
      repeat(2, repeat(3, step(30, 110), step(30, 50)), step(120, 50, 50, { label: 'Pause' })),
      step(180, 75, 80, { cadence: { low: 85, high: 95 }, label: 'Tempo' }),
      step(180, 45, 45, { label: 'Ausfahren' }),
    ],
  },
};
