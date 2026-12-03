import test from 'node:test';
import assert from 'node:assert/strict';
import { createAssistant, AskLimiter, buildSystemPrompt, fitDiscord, questionFromMention } from '../src/assistant.js';

const T0 = Date.parse('2026-12-03T10:00:00Z');

test('el prompt lleva el lore y las reglas para no inventar', () => {
  const p = buildSystemPrompt('Blue rays come from missions.');
  assert.match(p, /<lore>\nBlue rays come from missions\.\n<\/lore>/);
  assert.match(p, /Never invent/);
  assert.match(p, /same language/);
});

test('la respuesta se recorta para entrar en Discord', () => {
  const long = 'This is a sentence. '.repeat(200);
  const out = fitDiscord(long);
  assert.ok(out.length <= 1902);
  assert.ok(out.endsWith('…'));
  assert.equal(fitDiscord('  short  '), 'short');
});

test('saca la mención al bot de la pregunta', () => {
  assert.equal(questionFromMention('<@123> what are   blue rays?', '123'), 'what are blue rays?');
  assert.equal(questionFromMention('hey <@!123>', '123'), 'hey');
});

test('límite por persona y por día', () => {
  const l = new AskLimiter({ perUser: 2, perUserMinutes: 10, perDay: 3 });
  assert.equal(l.check('a', T0).ok, true);
  assert.equal(l.check('a', T0 + 1000).ok, true);
  const third = l.check('a', T0 + 2000);
  assert.equal(third.reason, 'user-limit');
  assert.equal(third.retryMinutes, 10);
  assert.equal(l.check('b', T0).ok, true);
  assert.equal(l.check('c', T0).reason, 'daily-limit');
  assert.equal(l.check('c', T0 + 86400000).ok, true); // otro día
});

test('el asistente pasa la pregunta al proveedor y maneja sus errores', async () => {
  const seen = [];
  const ok = createAssistant({
    lore: 'Silver coins come from minigames.',
    complete: async ({ system, question }) => {
      seen.push({ system, question });
      return 'From minigames!';
    },
  });
  const r = await ok.ask('u1', '  where do silver coins come from? ', T0);
  assert.deepEqual(r, { ok: true, content: 'From minigames!' });
  assert.equal(seen[0].question, 'where do silver coins come from?');
  assert.match(seen[0].system, /Silver coins come from minigames\./);
  assert.equal((await ok.ask('u1', '', T0)).ok, false);

  const broken = createAssistant({ lore: 'x', complete: async () => { throw new Error('boom'); } });
  const b = await broken.ask('u1', 'hello?', T0);
  assert.equal(b.ok, false);
  assert.match(b.content, /offline/);
});

test('Workers AI: manda system + pregunta y lee result.response', async () => {
  const { createProvider } = await import('../src/ai-providers.js');
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, json: async () => ({ success: true, result: { response: 'Hi!' } }) };
  };
  const complete = createProvider(
    { provider: 'cloudflare', cloudflareAccountId: 'acc1', cloudflareApiToken: 'tok', model: '' },
    fetchImpl,
  );
  assert.equal(await complete({ system: 'S', question: 'Q' }), 'Hi!');
  assert.equal(calls[0].url, 'https://api.cloudflare.com/client/v4/accounts/acc1/ai/run/@cf/meta/llama-3.1-8b-instruct-fp8');
  assert.equal(calls[0].init.headers.authorization, 'Bearer tok');
  assert.deepEqual(JSON.parse(calls[0].init.body).messages, [
    { role: 'system', content: 'S' },
    { role: 'user', content: 'Q' },
  ]);
  assert.throws(() => createProvider({ provider: 'cloudflare' }), /CLOUDFLARE_ACCOUNT_ID/);
  assert.throws(() => createProvider({ provider: 'nope' }), /no existe/);
});
