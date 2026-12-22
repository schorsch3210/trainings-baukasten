import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSetup, testWorkout, tomorrow } from '../js/workout.js';
import { authHeader, errorText } from '../js/api.js';

test('morgen funktioniert über Monats- und Jahresende', () => {
  assert.equal(tomorrow(new Date(2026, 11, 31, 23, 30)), '2027-01-01');
  assert.equal(tomorrow(new Date(2028, 1, 28)), '2028-02-29');
});

test('Watt-Training enthält nur Wattziele', () => {
  const w = testWorkout('2026-12-24', 'POWER');
  assert.equal(w.start_date_local, '2026-12-24T00:00:00');
  assert.equal(w.target, 'POWER');
  assert.equal(w.description, '- 3m 50%\n\n2x\n- 1m 75%\n- 1m 55%\n\n- 3m 50%');
});

test('Puls-Training enthält in jedem Block ein Pulsziel', () => {
  const w = testWorkout('2026-12-24', 'HR');
  assert.equal(w.target, 'HR');
  const steps = w.description.split('\n').filter((l) => l.startsWith('-'));
  assert.equal(steps.length, 4);
  assert.ok(steps.every((l) => l.endsWith('% LTHR')));
});

test('Prüfung erkennt vollständige und fehlende Einstellungen', () => {
  const ok = checkSetup({
    wahoo_user_id: '1', wahoo_upload_workouts: true,
    sportSettings: [{ types: ['Run'], ftp: 1 }, { types: ['Ride'], ftp: 250, lthr: 165, max_hr: 185, hr_zones: [1, 2] }],
  });
  assert.ok(ok.every((c) => c.ok));
  assert.equal(ok[0].text, '250 W');
  assert.ok(checkSetup({}).every((c) => !c.ok));
});

test('Anmeldung und Fehlermeldungen', () => {
  assert.equal(authHeader('abc'), 'Basic ' + Buffer.from('API_KEY:abc').toString('base64'));
  assert.match(errorText(403), /Schlüssel/);
});
