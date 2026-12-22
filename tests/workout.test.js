import test from 'node:test';
import assert from 'node:assert/strict';
import { TEST_WORKOUTS, checkSetup, tomorrow } from '../js/workout.js';
import { toText, totalSeconds, validate } from '../js/model.js';
import { authHeader, errorText } from '../js/api.js';

test('morgen funktioniert über Monats- und Jahresende', () => {
  assert.equal(tomorrow(new Date(2026, 11, 31, 23, 30)), '2027-01-01');
  assert.equal(tomorrow(new Date(2028, 1, 28)), '2028-02-29');
});

test('Testtrainings sind gültig und richtig übersetzt', () => {
  assert.equal(toText(TEST_WORKOUTS.power), '- 3m 50%\n\n2x\n- 1m 75%\n- 1m 55%\n\n- 3m 50%');
  assert.match(toText(TEST_WORKOUTS.hr), /^- 3m 65-75% LTHR\n/);
  assert.equal(totalSeconds(TEST_WORKOUTS.complex), 21 * 60);
  for (const w of Object.values(TEST_WORKOUTS)) assert.deepEqual(validate(w), []);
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
