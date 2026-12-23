// Kohlenhydrate: Empfehlung pro Stunde und Zeitplan, reine Logik.
// Allgemeine Richtwerte für gesunde Erwachsene, keine medizinische Beratung.
import { estimateLoad, flatten, totalSeconds } from './model.js';

const MIN = 60;

// Stützwerte in Gramm pro Stunde. Dazwischen steigen die Werte gleichmässig an.
const INTENSITIES = [65, 77, 87]; // locker, mittel, hart
const TABLE = [
  [60, [20, 30, 40]],
  [90, [25, 40, 50]],
  [120, [30, 45, 60]],
  [180, [45, 60, 75]],
  [240, [60, 75, 90]],
];

// Wert an der Stelle x zwischen den Punkten [x, y], ausserhalb gilt der äusserste Punkt.
function between(points, x) {
  const i = points.findIndex(([px]) => x <= px);
  if (i < 0) return points.at(-1)[1];
  if (i === 0) return points[0][1];
  const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

export function recommend(minutes, intensity) {
  if (minutes < 60 || (intensity < 60 && minutes < 90)) return 0; // kurz oder reine Erholungsfahrt
  const grams = between(INTENSITIES.map((level, k) => [level, between(TABLE.map(([m, row]) => [m, row[k]]), minutes)]), intensity);
  return Math.round(grams / 5) * 5;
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
