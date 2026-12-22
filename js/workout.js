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

export const TEST_MINUTES = 10;

// Kurzes, lockeres Testtraining: 10 Minuten.
export function testWorkout(date, target) {
  const hr = target === 'HR';
  const step = (min, power, pulse) => `- ${min}m ${hr ? `${pulse}% LTHR` : `${power}%`}`;
  return {
    category: 'WORKOUT',
    type: 'Ride',
    start_date_local: `${date}T00:00:00`,
    name: hr ? 'App-Test Puls' : 'App-Test Watt',
    target: hr ? 'HR' : 'POWER',
    description: [
      step(3, 50, '65-75'),
      '',
      '2x',
      step(1, 75, '75-85'),
      step(1, 55, '65-75'),
      '',
      step(3, 50, '65-75'),
    ].join('\n'),
  };
}
