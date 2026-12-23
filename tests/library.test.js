import test from 'node:test';
import assert from 'node:assert/strict';
import * as lib from '../js/library.js';
import { ramp, repeat, step, toText } from '../js/model.js';
import { parseText } from '../js/plan.js';
import { TEMPLATES, buildTemplate } from '../js/templates.js';
import { START_WORKOUT } from '../js/workout.js';

const tidy = (value) => JSON.parse(JSON.stringify(value));
const reload = (workout) => lib.fromLibrary({ id: 7, ...lib.libraryBody(workout, 1) });

test('speichern und laden erhält die Blöcke samt Rampen und Verschachtelung', () => {
  for (const steering of [{ target: 'POWER', unit: '%' }, { target: 'POWER', unit: 'W', ftp: 200 }, { target: 'HR', unit: '%' }]) {
    for (const t of TEMPLATES) for (const v of t.variants) {
      const w = buildTemplate(t, v, steering);
      const back = reload(w);
      assert.equal(toText(back), toText(w), w.name);
      assert.deepEqual(tidy(back.blocks), tidy(w.blocks), w.name);
      assert.deepEqual([back.name, back.target, back.unit, back.libraryId], [w.name, w.target, w.unit, 7]);
    }
  }
  assert.deepEqual(tidy(reload(START_WORKOUT).blocks), tidy(START_WORKOUT.blocks));
});

test('Rampe mit Trittfrequenz in einer Wiederholung und Kommazahlen', () => {
  const blocks = [step(90, 62.5, 67.5), repeat(3, ramp(300, 60, 90, { cadence: { low: 80, high: 90 } }), step(60, 50))];
  assert.deepEqual(tidy(reload({ name: 'x', target: 'POWER', unit: '%', blocks }).blocks), tidy(blocks));
});

test('gleiche oder unregelmässige Blöcke werden nicht zur Rampe', () => {
  for (const values of [[75, 75, 75], [60, 80, 70], [50, 60, 90]]) {
    const parsed = parseText(values.map((v) => `- 1m ${v}%`).join('\n'));
    assert.deepEqual(parsed.blocks.map((b) => b.type), ['step', 'step', 'step']);
  }
});

test('unlesbare Einträge ergeben null, jedes Laden eine neue uid', () => {
  assert.equal(lib.fromLibrary({ id: 1, name: 'x', description: 'frei' }), null);
  assert.equal(lib.fromLibrary({ id: 1, name: 'x' }), null);
  assert.notEqual(reload(START_WORKOUT).uid, reload(START_WORKOUT).uid);
});

test('Ordner finden, Namen prüfen, sortieren', () => {
  const name = lib.FOLDER;
  assert.equal(lib.findFolder([{ id: 9, type: 'FOLDER', name }, { id: 2, type: 'PLAN', name }, { id: 4, type: 'FOLDER', name }]).id, 4);
  assert.equal(lib.findFolder([]), null);
  const entries = lib.sortEntries([{ id: 1, name: 'Tempo 10' }, { id: 2, name: 'Tempo 9' }]);
  assert.deepEqual(entries.map((e) => e.id), [2, 1]);
  assert.equal(lib.nameTaken(' tempo 9 ', entries), true);
  assert.equal(lib.nameTaken('Tempo 9', entries, 2), false);
});

test('fehlerhafte Trainings werden nicht gespeichert', () => {
  assert.throws(() => lib.libraryBody({ name: '', target: 'POWER', unit: '%', blocks: [] }, 1), /Namen/);
});

test('umbenennen ändert nur den Namen', () => {
  const entry = { id: 3, folder_id: 1, type: 'Ride', name: 'Alt', target: 'POWER', description: '- 10m 60%', carbs_per_hour: 40, moving_time: 600 };
  assert.deepEqual(lib.renameBody(entry, '  Neu '), { folder_id: 1, type: 'Ride', name: 'Neu', target: 'POWER', description: '- 10m 60%', carbs_per_hour: 40 });
  assert.equal(lib.renameBody({ ...entry, carbs_per_hour: undefined }, 'Neu').carbs_per_hour, null);
});
