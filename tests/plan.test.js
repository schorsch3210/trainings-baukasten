import test from 'node:test';
import assert from 'node:assert/strict';
import * as p from '../js/plan.js';
import { toText, validate } from '../js/model.js';
import { TEMPLATES, buildTemplate } from '../js/templates.js';
import { START_WORKOUT } from '../js/workout.js';

const uid = 'baukasten-1';
const event = (extra = {}) => ({ id: 5, uid, name: 'T', start_date_local: '2026-12-24T00:00:00', description: '- 10m 75%', target: 'POWER', type: 'Ride', ...extra });

test('Text lesen ergibt wieder denselben Text, für alle Vorlagen', () => {
  for (const steering of [{ target: 'POWER', unit: '%' }, { target: 'POWER', unit: 'W', ftp: 200 }, { target: 'HR', unit: '%' }]) {
    for (const t of TEMPLATES) for (const v of t.variants) {
      const w = buildTemplate(t, v, steering);
      const parsed = p.parseText(toText(w));
      assert.equal(toText(parsed), toText(w), w.name);
      assert.deepEqual([parsed.target, parsed.unit], [w.target, w.unit]);
      assert.deepEqual(validate({ ...parsed, name: 'x' }), []);
    }
  }
  assert.equal(toText(p.parseText(toText(START_WORKOUT))), toText(START_WORKOUT));
});

test('fremde oder unklare Texte werden abgelehnt', () => {
  for (const text of ['', undefined, 'Warmup\n- 10m 50%', '- 10m Z2', '- 10m 50%\n- 5m 150w', '- 10m ramp 50-70%', '- 5km 80%']) assert.equal(p.parseText(text), null);
});

test('wiederherstellen: gemerkte Fassung nur bei unverändertem Text', () => {
  const links = { [uid]: { eventId: 5, date: '2026-12-24', workout: START_WORKOUT } };
  const same = p.restoreWorkout(event({ description: toText(START_WORKOUT).replaceAll('\n', '\r\n') }), links);
  assert.equal(same.blocks[0].type, 'ramp');
  assert.equal(same.uid, uid);
  assert.equal(same.name, 'T');
  const changed = p.restoreWorkout(event(), links);
  assert.deepEqual(changed.blocks, [{ type: 'step', seconds: 600, low: 75, high: 75 }]);
  assert.equal(p.restoreWorkout(event({ description: 'frei' }), links), null);
});

test('nur eigene Einträge, nach Datum sortiert', () => {
  const list = [
    event({ id: 1, uid: 'fremd' }),
    event({ id: 2, start_date_local: '2027-01-05T00:00:00' }),
    event({ id: 3, uid: 'vom-server', external_id: 'baukasten-3' }),
    event({ id: 4, uid: 'alt' }),
    event({ id: 6, category: 'NOTE' }),
  ];
  assert.deepEqual(p.ownEvents(list, { alt: { eventId: 4 } }).map((e) => e.id), [3, 4, 2]);
});

test('Abgleich vergisst Gelöschtes und übernimmt neue Daten', () => {
  const links = { [uid]: { eventId: 5, date: '2026-12-20', workout: START_WORKOUT }, 'baukasten-2': { eventId: 9, date: '2026-12-21' } };
  assert.deepEqual(p.syncLinks(links, [event()]), { [uid]: { eventId: 5, date: '2026-12-24', workout: START_WORKOUT } });
});

test('Daten für Anlegen und Verschieben', () => {
  const body = p.createBody({ ...START_WORKOUT, uid }, '2026-12-24');
  assert.deepEqual([body.uid, body.external_id, body.start_date_local], [uid, uid, '2026-12-24T00:00:00']);
  const moved = p.moveBody(event({ start_date_local: '2026-12-24T07:30:00' }), '2026-12-31');
  assert.equal(moved.start_date_local, '2026-12-31T07:30:00');
  assert.equal(moved.description, '- 10m 75%');
  assert.deepEqual(p.listRange(new Date(2026, 11, 22)), { oldest: '2026-12-22', newest: '2027-12-22' });
  assert.match(p.newUid(), /^baukasten-[0-9a-f-]{36}$/);
});
