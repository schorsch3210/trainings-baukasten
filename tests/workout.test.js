import test from 'node:test';
import assert from 'node:assert/strict';
import { START_WORKOUT, checkSetup } from '../js/workout.js';
import { totalSeconds, validate } from '../js/model.js';
import { authHeader, errorText } from '../js/api.js';
import { addDays, isoDate } from '../js/plan.js';

test('morgen funktioniert über Monats- und Jahresende', () => {
  assert.equal(isoDate(addDays(new Date(2026, 11, 31, 23, 30), 1)), '2027-01-01');
  assert.equal(isoDate(addDays(new Date(2028, 1, 28), 1)), '2028-02-29');
});

test('Beispieltraining ist gültig', () => {
  assert.equal(totalSeconds(START_WORKOUT), 21 * 60);
  assert.deepEqual(validate(START_WORKOUT), []);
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
