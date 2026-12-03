import test from 'node:test';
import assert from 'node:assert/strict';
import { AntiSpam } from '../src/antispam.js';

test('rechaza mensajes cortos, repetitivos y repetidos; respeta la pausa', () => {
  const a = new AntiSpam({ minLength: 8, minUniqueChars: 4, cooldownSeconds: 30 });
  const t0 = 1_000_000;
  assert.equal(a.check('u', 'hola', t0).reason, 'too-short');
  assert.equal(a.check('u', 'aaaaaaaaaaaa', t0).reason, 'low-variety');
  assert.equal(a.check('u', 'https://rezona.ai/x <@123>', t0).reason, 'too-short'); // links y menciones no cuentan
  assert.equal(a.check('u', 'my jbuddy is so cute today', t0).ok, true);
  assert.equal(a.check('u', 'My JBuddy is   so cute today', t0 + 60_000).reason, 'repeat');
  assert.equal(a.check('u', 'who wants to battle later', t0 + 10_000).reason, 'cooldown');
  assert.equal(a.check('u', 'who wants to battle later', t0 + 31_000).ok, true);
  assert.equal(a.check('otro', 'my jbuddy is so cute today', t0).ok, true); // cada usuario por separado
});

test('forget borra la huella del usuario', () => {
  const a = new AntiSpam({ cooldownSeconds: 30 });
  a.check('u', 'first real message', 0);
  a.forget('u');
  assert.equal(a.check('u', 'first real message', 1000).ok, true);
});
