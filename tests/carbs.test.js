import test from 'node:test';
import assert from 'node:assert/strict';
import { carbPlan, carbText, recommend } from '../js/carbs.js';
import { fromLibrary, libraryBody } from '../js/library.js';
import { step, repeat, toText, validate } from '../js/model.js';
import { createBody, restoreWorkout } from '../js/plan.js';
import { TEMPLATES, buildTemplate } from '../js/templates.js';

const ride = (minutes, percent, extra = {}) => ({ name: 'x', uid: 'baukasten-1', target: 'POWER', unit: '%', blocks: [step(minutes * 60, percent)], ...extra });
const all = TEMPLATES.flatMap((t) => t.variants.map((v) => buildTemplate(t, v, { target: 'POWER', unit: '%' })));

test('Empfehlung steigt mit Dauer und Intensität', () => {
  assert.equal(recommend(59, 95), 0);
  assert.equal(recommend(60, 50), 0);
  assert.equal(recommend(120, 65), 30);
  assert.equal(recommend(120, 77), 45);
  assert.equal(recommend(120, 87), 60);
  assert.equal(recommend(300, 95), 90);
  const minutes = [30, 60, 90, 150, 180, 181, 300];
  const levels = [50, 65, 75, 85];
  for (const [i, m] of minutes.entries()) for (const [k, l] of levels.entries()) {
    if (i) assert.ok(recommend(m, l) >= recommend(minutes[i - 1], l));
    if (k) assert.ok(recommend(m, l) >= recommend(m, levels[k - 1]));
  }
});

test('Empfehlung steigt ab 60 Minuten ohne grosse Sprünge, in runden Werten', () => {
  for (let i = 60; i <= 100; i++) for (let m = 61; m <= 300; m++) {
    assert.ok(recommend(m, i) - recommend(m - 1, i) <= 5);
    assert.equal(recommend(m, i) % 5, 0);
  }
});

test('Zeitplan ergibt die Gesamtmenge und liegt im Training', () => {
  const list = [...all, ...[61, 77, 95, 133, 250, 700].flatMap((m) => [5, 20, 33, 90, 120].map((carbs) => ride(m, 70, { carbs }))), ride(5, 70, { carbs: 120 })];
  for (const w of list) {
    const plan = carbPlan(w, 200);
    const minutes = w.blocks.length === 1 && w.uid ? w.blocks[0].seconds / 60 : Infinity;
    assert.equal(plan.times.reduce((n, t) => n + t.grams, 0), plan.total);
    plan.times.forEach((t, i) => {
      assert.ok(t.grams > 0 && Number.isInteger(t.minute) && t.minute < minutes, `${w.name} ${minutes} ${JSON.stringify(plan)}`);
      if (i) assert.ok(t.minute > plan.times[i - 1].minute);
    });
  }
});

test('gegessen wird möglichst in den Pausen', () => {
  const w = ride(0, 0, { blocks: [repeat(6, step(900, 95), step(300, 50))] }); // Pause ab Minute 15, 35, ...
  assert.deepEqual(carbPlan(w).times.map((t) => t.minute), [15, 35, 55, 75, 95, 115]);
});

test('Watt und Prozent ergeben dasselbe, ohne FTP gibt es keinen Plan', () => {
  const watts = { ...ride(120, 0), unit: 'W', blocks: [step(7200, 160)] };
  assert.deepEqual(carbPlan(watts, 200), carbPlan(ride(120, 80)));
  assert.equal(carbPlan(watts), null);
});

test('Text in der Beschreibung stört das Wiederherstellen nicht', () => {
  for (const w of all) {
    const workout = { ...w, uid: 'baukasten-1' };
    const plan = carbPlan(workout, 200);
    const body = createBody(workout, '2027-01-01', { perHour: plan.perHour, text: carbText(plan) });
    assert.equal(body.carbs_per_hour, plan.perHour);
    const back = restoreWorkout({ id: 1, ...body }, {});
    assert.equal(toText(back), toText(workout));
    assert.equal(back.carbs, plan.perHour || undefined);
    const known = restoreWorkout({ id: 1, ...body }, { 'baukasten-1': { eventId: 1, workout } });
    assert.deepEqual(known.blocks, workout.blocks);
  }
  const text = `${toText(all[5])}\n\nVerpflegung: eigene Notiz`;
  assert.equal(restoreWorkout({ id: 1, uid: 'baukasten-1', name: 'x', description: text }, {}), null);
});

test('eigener Wert: geprüft und in der Bibliothek erhalten', () => {
  assert.equal(carbPlan(ride(120, 80, { carbs: 50 })).total, 100);
  assert.equal(carbPlan(ride(120, 80, { carbs: 0 })).total, 0);
  assert.equal(validate(ride(60, 70, { carbs: 200 })).length, 1);
  assert.equal(validate(ride(60, 70, { carbs: NaN })).length, 1);
  assert.equal(fromLibrary({ id: 1, ...libraryBody(ride(60, 70, { carbs: 50 }), 1) }).carbs, 50);
  assert.equal(fromLibrary({ id: 1, ...libraryBody(ride(60, 70), 1) }).carbs, undefined);
});
