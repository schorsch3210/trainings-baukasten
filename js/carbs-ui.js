// Oberfläche für die Kohlenhydrate: Empfehlung, eigener Wert und Zeitplan.
import { getWorkout, setCarbs } from './builder.js';
import { carbPlan, carbText } from './carbs.js';
import { h } from './dom.js';
import { formatDuration } from './edit.js';
import { validate } from './model.js';

const IN_TEXT = 'carbs-in-text';
const $ = (id) => document.getElementById(id);
let ride = null;

// Angaben für den Kalendereintrag. ftp stammt aus Intervals.icu.
export function carbsForEvent(workout, ftp) {
  const plan = carbPlan(workout, ftp);
  if (!plan) return {};
  return { perHour: plan.perHour, text: $('carbs-in-text').checked ? carbText(plan) : '' };
}

function advice({ perHour, total }) {
  if (!total) return 'Für dieses Training brauchst du unterwegs keine Kohlenhydrate. Trinken nicht vergessen.';
  if (perHour > 60) return 'Über 60 g pro Stunde klappt nur mit einer Mischung aus Glukose und Fruktose. Taste dich langsam an solche Mengen heran.';
  return 'Zum Vergleich: Ein Gel hat meist 20 bis 30 g, eine Banane etwa 25 g. Genaueres steht auf der Packung.';
}

export function updateCarbs() {
  const workout = getWorkout();
  const plan = validate(workout).length ? null : carbPlan(workout, ride?.ftp);
  const input = $('carbs');
  // Eine ungültige Eingabe bleibt stehen, damit man sie verbessern kann.
  const invalid = workout.carbs !== undefined && !Number.isFinite(workout.carbs);
  if (input !== document.activeElement && !invalid) input.value = workout.carbs ?? '';
  input.placeholder = plan ? plan.recommended : '';
  $('carbs-recommended').textContent = plan ? `${plan.recommended} g/h` : '–';
  $('carbs-total').textContent = plan ? `${plan.total} g` : '–';
  $('carbs-advice').textContent = plan ? advice(plan) : '';
  $('carbs-schedule').hidden = !plan?.total;
  $('carbs-times').replaceChildren(...(plan?.times ?? []).map((t) => h('li', {},
    h('span', {}, `Nach ${formatDuration(t.minute * 60)}`), h('strong', {}, `${t.grams} g`))));
}

export function setCarbsRide(value) {
  ride = value;
  updateCarbs();
}

export function initCarbs() {
  $('carbs').addEventListener('input', (e) => {
    const text = e.target.value.trim();
    setCarbs(text ? Number(text.replace(',', '.')) : undefined);
  });
  $('carbs-in-text').checked = localStorage.getItem(IN_TEXT) === 'true';
  $('carbs-in-text').addEventListener('change', (e) => localStorage.setItem(IN_TEXT, e.target.checked));
  updateCarbs();
}
