import test from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, weekKey } from '../src/periods.js';

const at = (iso) => Date.parse(iso);

test('el día se corta según el huso configurado', () => {
  assert.equal(dayKey(at('2026-12-03T23:30:00Z')), '2026-12-03');
  assert.equal(dayKey(at('2026-12-03T23:30:00Z'), 480), '2026-12-04'); // Hong Kong
  assert.equal(dayKey(at('2026-12-04T01:00:00Z'), -180), '2026-12-03'); // Argentina
});

test('semana ISO, incluidos los cambios de año', () => {
  assert.equal(weekKey(at('2026-12-03T12:00:00Z')), '2026-W49');
  assert.equal(weekKey(at('2026-11-30T00:00:00Z')), '2026-W49'); // lunes
  assert.equal(weekKey(at('2026-12-06T23:59:00Z')), '2026-W49'); // domingo
  assert.equal(weekKey(at('2027-01-01T12:00:00Z')), '2026-W53');
  assert.equal(weekKey(at('2027-01-04T12:00:00Z')), '2027-W01');
  assert.equal(weekKey(at('2024-12-30T12:00:00Z')), '2025-W01');
});
