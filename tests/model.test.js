import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateLoad, flatten, ramp, rampToSteps, repeat, safeLabel, step, toEvent, toText, totalSeconds, validate } from '../js/model.js';

const workout = (blocks, extra = {}) => ({ name: 'Test', target: 'POWER', unit: '%', blocks, ...extra });

test('einfache Blöcke in Prozent, Watt und Puls', () => {
  assert.equal(toText(workout([step(600, 65, 75)])), '- 10m 65-75%');
  assert.equal(toText(workout([step(90, 250)], { unit: 'W' })), '- 1m30 250w');
  assert.equal(toText(workout([step(30, 80, 85)], { target: 'HR' })), '- 30s 80-85% LTHR');
});

test('Trittfrequenz und Bezeichnung', () => {
  const b = step(300, 90, 90, { cadence: { low: 85, high: 95 }, label: 'Kraft' });
  assert.equal(toText(workout([b])), '- Kraft 5m 90% 85-95rpm');
});

test('gefährliche Zeichen und Schlüsselwörter in Bezeichnungen werden entfernt', () => {
  assert.equal(safeLabel('Block 2: 10m 90%\n- ramp locker'), 'Block m - locker');
  assert.equal(safeLabel('Überhöhte Übung'), 'Überhöhte Übung');
  assert.equal(safeLabel(undefined), '');
});

test('Wiederholungen stehen in eigenen Abschnitten', () => {
  const w = workout([step(600, 55), repeat(4, step(480, 95), step(180, 50)), step(300, 50)]);
  assert.equal(toText(w), '- 10m 55%\n\n4x\n- 8m 95%\n- 3m 50%\n\n- 5m 50%');
  assert.equal(totalSeconds(w), 600 + 4 * 660 + 300);
});

test('verschachtelte Wiederholungen werden ausgeschrieben', () => {
  const w = workout([repeat(2, repeat(3, step(30, 120), step(30, 50)), step(120, 50))]);
  const part = '3x\n- 30s 120%\n- 30s 50%\n\n- 2m 50%';
  assert.equal(toText(w), `${part}\n\n${part}`);
  assert.equal(totalSeconds(w), 600);
  assert.equal(flatten(w.blocks).length, 14);
});

test('Rampen werden zu Stufen mit gleicher Gesamtdauer', () => {
  const steps = rampToSteps(ramp(300, 40, 80));
  assert.deepEqual(steps.map((s) => s.low), [40, 50, 60, 70, 80]);
  for (const seconds of [20, 61, 95, 333, 1201]) {
    assert.equal(rampToSteps(ramp(seconds, 100, 50)).reduce((n, s) => n + s.seconds, 0), seconds);
  }
});

test('Belastung: eine Stunde an der Schwelle ist 100 TSS', () => {
  assert.deepEqual(estimateLoad(workout([step(3600, 100)])), { tss: 100, intensity: 100 });
  assert.deepEqual(estimateLoad(workout([step(3600, 125)], { unit: 'W' }), 250), { tss: 25, intensity: 50 });
  assert.equal(estimateLoad(workout([step(3600, 125)], { unit: 'W' }), undefined), null);
  assert.deepEqual(estimateLoad(workout([step(3600, 100)], { target: 'HR' })), { tss: 100, intensity: 100 });
  assert.deepEqual(estimateLoad(workout([])), { tss: 0, intensity: 0 });
});

test('Belastung: lange Intervalle zählen mehr als gleichmässiges Fahren', () => {
  const even = estimateLoad(workout([step(3600, 75)]));
  const hard = estimateLoad(workout([repeat(6, step(300, 100), step(300, 50))]));
  assert.ok(hard.tss > even.tss);
});

test('Prüfung meldet Fehler verständlich', () => {
  assert.deepEqual(validate(workout([step(600, 75)])), []);
  assert.match(validate(workout([]))[0], /keine Blöcke/);
  assert.match(validate(workout([step(600, 75)], { name: ' ' }))[0], /Namen/);
  assert.match(validate(workout([step(2, 75)]))[0], /Dauer/);
  assert.match(validate(workout([step(60, 900)]))[0], /zwischen 20 und 300/);
  assert.match(validate(workout([step(60, NaN)]))[0], /Ziel/);
  assert.match(validate(workout([step(60, 80, 70)]))[0], /unteren?/);
  assert.match(validate(workout([repeat(2, step(60, 80), step(1, 80))]))[0], /^Block 1\.2:/);
  assert.match(validate(workout([repeat(1, step(60, 80))]))[0], /Wiederholungen/);
  assert.match(validate(workout([repeat(2, repeat(2, repeat(2, step(60, 80))))]))[0], /ineinander/);
  assert.match(validate(workout([step(60, 80, 80, { cadence: { low: 5, high: 90 } })]))[0], /Trittfrequenz/);
  assert.equal(validate(workout([step(60, 80)], { target: 'HR', unit: 'W' })).length, 1);
  assert.match(validate(workout([step(13 * 3600, 60)]))[0], /12 Stunden/);
});

test('Kalendereintrag', () => {
  assert.deepEqual(toEvent(workout([step(600, 75)]), '2026-12-24'), {
    category: 'WORKOUT', type: 'Ride', start_date_local: '2026-12-24T00:00:00',
    name: 'Test', target: 'POWER', description: '- 10m 75%',
  });
  assert.throws(() => toEvent(workout([]), '2026-12-24'), /keine Blöcke/);
});
