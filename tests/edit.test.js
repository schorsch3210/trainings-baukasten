import test from 'node:test';
import assert from 'node:assert/strict';
import { ramp, repeat, step, totalSeconds, validate } from '../js/model.js';
import * as e from '../js/edit.js';

const A = step(60, 50, 50, { label: 'A' });
const B = step(60, 60, 60, { label: 'B' });
const C = step(60, 70, 70, { label: 'C' });
const D = step(60, 80, 80, { label: 'D' });
const show = (blocks) => blocks.map((b) => (b.type === 'repeat' ? `${b.times}(${show(b.blocks)})` : b.label ?? '?')).join('');
const w = (blocks, extra = {}) => ({ name: 'T', target: 'POWER', unit: '%', blocks, ...extra });

test('einfügen, ersetzen, kopieren und löschen lassen das Original unverändert', () => {
  const list = [A, repeat(3, B, C)];
  assert.equal(show(e.insertAt(list, [1, 2], D)), 'A3(BCD)');
  assert.equal(show(e.replaceAt(list, [1, 0], D)), 'A3(DC)');
  assert.equal(show(e.duplicateAt(list, [1])), 'A3(BC)3(BC)');
  assert.equal(show(e.removeAt(list, [1, 0])), 'A3(C)');
  assert.equal(show(e.removeAt([A, repeat(3, B)], [1, 0])), 'A');
  assert.equal(show(list), 'A3(BC)');
});

test('verschieben: Ergebnis und neuer Pfad passen immer zusammen', () => {
  const cases = [
    [[A, B], [0], 1, 'BA'],
    [[A, B], [0], -1, 'AB'],
    [[A, B], [1], 1, 'AB'],
    [[A, repeat(2, B, C), D], [0], 1, '2(ABC)D'],
    [[A, repeat(2, B, C), D], [2], -1, 'A2(BCD)'],
    [[A, repeat(2, B, C), D], [1, 0], -1, 'AB2(C)D'],
    [[A, repeat(2, B, C), D], [1, 1], 1, 'A2(B)CD'],
    [[A, repeat(2, B), D], [1, 0], 1, 'ABD'],
    [[A, repeat(2, B), D], [1, 0], -1, 'ABD'],
    [[A, repeat(2, B, C), D], [1], -1, '2(BC)AD'],
    [[repeat(2, repeat(3, A), B)], [0, 0], -1, '3(A)2(B)'],
    [[repeat(2, repeat(3, A), B)], [0, 0, 0], 1, '2(AB)'],
  ];
  for (const [blocks, path, direction, expected] of cases) {
    const moved = e.getAt(blocks, path);
    const result = e.move(blocks, path, direction);
    assert.equal(show(result.blocks), expected);
    assert.equal(show([e.getAt(result.blocks, result.path)]), show([moved]));
  }
});

test('Wiederholung bilden und auflösen, höchstens zwei Ebenen', () => {
  const wrapped = e.wrapAt([A, B], [1], 4);
  assert.equal(show(wrapped), 'A4(B)');
  assert.equal(show(e.unwrapAt(wrapped, [1])), 'AB');
  assert.equal(e.canWrap(wrapped, [1]), true);
  assert.equal(e.canWrap(wrapped, [1, 0]), true);
  const nested = [repeat(2, repeat(3, A), B)];
  assert.equal(e.canWrap(nested, [0]), false);
  assert.equal(e.canWrap(nested, [0, 0]), false);
  assert.equal(e.canWrap(nested, [0, 0, 0]), false);
  for (const path of [[1], [1, 0]]) assert.deepEqual(validate(w(e.wrapAt(wrapped, path))), []);
});

test('umrechnen zwischen Prozent, Watt und Puls', () => {
  const start = w([step(600, 65, 75), repeat(2, ramp(60, 50, 100))]);
  const watts = e.convertUnit(start, 'W', 200);
  assert.deepEqual([watts.blocks[0].low, watts.blocks[0].high, watts.blocks[1].blocks[0].to], [130, 150, 200]);
  assert.deepEqual(e.convertUnit(watts, '%', 200), start);
  const hr = e.convertTarget(watts, 'HR', 200);
  assert.equal(hr.unit, '%');
  assert.equal(hr.blocks[1].blocks[0].to, 95);
  assert.deepEqual(validate(hr), []);
  assert.deepEqual(validate(e.convertTarget(hr, 'POWER', 200)), []);
});

test('Zonen aus Intervals.icu oder Standardwerte', () => {
  assert.deepEqual(e.zoneBounds('POWER', { power_zones: [50, 70, 85, 100, 115, 140, 999] }), [50, 70, 85, 100, 115, 140]);
  assert.deepEqual(e.zoneBounds('POWER', {}), [55, 75, 90, 105, 120, 150]);
  assert.deepEqual(e.zoneBounds('HR', { lthr: 200, hr_zones: [150, 180, 200] }), [75, 90, 100]);
  assert.equal(e.zoneBounds('HR', { hr_zones: [150, 180, 200] }).length, 6);
  const bounds = e.zoneBounds('POWER');
  assert.deepEqual([40, 55, 56, 100, 160].map((p) => e.zoneOf(p, bounds)), [1, 1, 2, 4, 7]);
});

test('Abschnitte für die Grafik sind lückenlos und kennen ihre Herkunft', () => {
  const workout = w([ramp(300, 40, 80), repeat(2, repeat(3, step(30, 120), step(30, 50)), step(120, 50))]);
  const list = e.segments(workout, { ftp: 200 });
  let time = 0;
  for (const s of list) { assert.equal(s.start, time); time += s.seconds; }
  assert.equal(time, totalSeconds(workout));
  assert.deepEqual(list.at(-1).path, [1, 1]);
  assert.equal(e.zoneTimes(list).reduce((n, z) => n + z.seconds, 0), time);
});

test('Texte', () => {
  assert.deepEqual([30, 90, 600, 3600, 3930, NaN].map(e.formatDuration), ['30 s', '1:30 min', '10 min', '1:00 h', '1:05:30 h', '?']);
  assert.equal(e.describeTarget(step(60, 65, 75), w([]), { ftp: 200 }), '130–150 W (65–75 %)');
  assert.equal(e.describeTarget(step(60, 250), w([], { unit: 'W' }), { ftp: 200 }), '250 W (125 %)');
  assert.equal(e.describeTarget(ramp(60, 40, 70), w([]), null), '40 → 70 %');
  assert.equal(e.describeTarget(step(60, 100), w([], { target: 'HR' }), { lthr: 167 }), '167 bpm (100 %)');
  assert.equal(e.describeTarget(step(60, NaN), w([]), null), 'Ziel fehlt');
  assert.equal(e.describeCadence({ cadence: { low: 85, high: 95 } }), '85–95 U/min');
});
