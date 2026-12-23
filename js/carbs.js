// Kohlenhydrate: Empfehlung pro Stunde und Zeitplan, reine Logik.
// Allgemeine Richtwerte für gesunde Erwachsene, keine medizinische Beratung.
import { estimateLoad, flatten, totalSeconds } from './model.js';

const MIN = 60;

// Gramm pro Stunde nach Dauer: [locker, mittel, hart]
const TABLE = [
  { below: 60, grams: [0, 0, 0] },
  { below: 90, grams: [20, 30, 40] },
  { below: 150, grams: [30, 45, 60] },
  { below: 181, grams: [45, 60, 60] },
  { below: Infinity, grams: [60, 75, 90] },
];

export function recommend(minutes, intensity) {
  if (intensity < 60 && minutes < 90) return 0; // reine Erholungsfahrt
  const level = intensity < 72 ? 0 : intensity < 82 ? 1 : 2;
  return TABLE.find((row) => minutes < row.below).grams[level];
}

const EASY = { POWER: 75, HR: 85 }; // Prozent vom FTP bzw. Schwellenpuls

// Minuten, die ganz in einem lockeren Abschnitt von mindestens einer Minute liegen.
function easyMinutes(workout, ftp) {
  const scale = workout.unit === 'W' ? ftp / 100 : 1;
  const result = new Set();
  let start = 0;
  for (const s of flatten(workout.blocks)) {
    const end = start + s.seconds;
    if ((s.low + s.high) / 2 / scale <= EASY[workout.target]) {
      for (let m = Math.ceil(start / MIN); (m + 1) * MIN <= end; m++) result.add(m);
    }
    start = end;
  }
  return result;
}

// Verteilt die Gesamtmenge in 5-Gramm-Portionen. Gegessen wird möglichst in lockeren Abschnitten.
function schedule(workout, ftp, minutes, total) {
  const every = (total / minutes) * 60 < 25 ? 30 : 20;
  const times = [];
  for (let t = every / 2; t <= Math.max(minutes - 10, every / 2); t += every) times.push(t);
  const count = Math.min(times.length, Math.round(total / 5));
  const easy = easyMinutes(workout, ftp);
  const result = [];
  let given = 0;
  for (let i = 0; i < count; i++) {
    const sum = Math.round((total * (i + 1)) / count / 5) * 5;
    let minute = times[i];
    for (let shift = 0; shift <= 7; shift++) {
      const found = [minute - shift, minute + shift].find((m) => easy.has(m));
      if (found !== undefined) { minute = found; break; }
    }
    result.push({ minute, grams: sum - given });
    given = sum;
  }
  return result;
}

// Liefert { recommended, perHour, total, times: [{ minute, grams }] }, oder null ohne FTP bei Watt-Angaben.
// workout.carbs ist ein eigener Wert in Gramm pro Stunde und ersetzt die Empfehlung.
export function carbPlan(workout, ftp) {
  const load = estimateLoad(workout, ftp);
  const minutes = totalSeconds(workout) / MIN;
  if (!load || !minutes) return null;
  const recommended = recommend(minutes, load.intensity);
  const perHour = workout.carbs ?? recommended;
  const total = Math.round((perHour * minutes) / 60 / 5) * 5;
  return { recommended, perHour, total, times: total ? schedule(workout, ftp, minutes, total) : [] };
}

// Text für die Trainingsbeschreibung. Keine Zeile beginnt mit "-", sonst wäre sie für Intervals.icu ein Block.
export function carbText({ perHour, total, times }) {
  if (!total) return '';
  return `Verpflegung: ${perHour} g Kohlenhydrate pro Stunde, gesamt ${total} g.\n`
    + `Nach ${times.map((t) => `${t.minute} min ${t.grams} g`).join(', ')}.`;
}

const TEXT = /\n\nVerpflegung: \d+ g Kohlenhydrate pro Stunde, gesamt \d+ g\.\nNach [\d ming,]+\.$/;
export const withoutCarbText = (text) => text.replace(TEXT, '');
