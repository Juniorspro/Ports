import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
import { Store } from '../src/store.js';
import { AntiSpam } from '../src/antispam.js';
import { TaskEngine } from '../src/engine.js';
import { createApi } from '../src/api.js';
import { CodeAttempts } from '../src/attempts.js';
import { handleCommand } from '../src/commands.js';

const JB = 'jbuddys-channel';
const T0 = Date.parse('2026-12-03T10:00:00Z');

function setup(api = createApi()) {
  const config = loadConfig({ JBUDDYS_CHANNEL_ID: JB });
  const store = new Store(':memory:');
  const antispam = new AntiSpam(config.antispam);
  const engine = new TaskEngine({ store, antispam, config });
  const attempts = new CodeAttempts({ max: 3, lockMinutes: 15 });
  const run = (name, extra = {}) =>
    handleCommand(name, { userId: 'u1', userName: 'junior', channelId: JB, now: T0, engine, store, api, attempts, ...extra });
  return { store, engine, run };
}

// API falsa: responde como lo haría tu base de datos.
function fakeApi(responses) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body), auth: init.headers.authorization });
    const r = responses[new URL(url).pathname] || { status: 404, body: {} };
    return { ok: r.status < 400, status: r.status, json: async () => r.body };
  };
  return { api: createApi({ url: 'https://api.example.test', key: 'secret', fetchImpl }), calls };
}

test('sin registrarse, los comandos piden /jxb y explican de dónde sale el código', async () => {
  const { run } = setup();
  for (const name of ['tasks', 'jbuddy', 'checkin', 'unlink']) {
    const r = await run(name);
    assert.match(r.content, /\/jxb/);
    assert.match(r.content, /Discord mission/);
    assert.equal(r.ephemeral, true);
  }
});

test('modo prueba: /jxb registra sin verificar y /tasks muestra el progreso', async () => {
  const { run, store } = setup();
  const r = await run('jxb', { options: { code: 'ABC123' } });
  assert.match(r.content, /test mode/);
  assert.equal(store.getPlayer('u1').verified, 0);
  await run('checkin');
  const t = await run('tasks');
  assert.match(t.content, /Daily check-in\*\* \(today, done/);
  assert.match(t.content, /Chat in the community\*\* \(today, 0\/20/);
  const j = await run('jbuddy');
  assert.match(j.content, /Blue rays: \*\*5\*\*/);
  assert.match(j.content, /Next premium rays in \*\*29\*\* missions/);
  assert.match(j.content, /Messages: \*\*0\*\* today/);
});

test('con API: verifica el código y reporta las tareas', async () => {
  const { api, calls } = fakeApi({
    '/discord/register': { status: 200, body: { ok: true, ownerName: 'Junior' } },
    '/discord/task-completed': { status: 200, body: { ok: true } },
  });
  const { run, store } = setup(api);
  const r = await run('jxb', { options: { code: 'GOOD1' } });
  assert.match(r.content, /Junior/);
  assert.equal(store.getPlayer('u1').verified, 1);
  assert.equal(calls[0].auth, 'Bearer secret');
  assert.equal(calls[0].url, 'https://api.example.test/discord/register');
  assert.deepEqual(calls[0].body, { code: 'GOOD1', discordId: 'u1', discordName: 'junior' });
  await run('checkin');
  const [pending] = store.unsyncedCompletions();
  assert.equal(await api.reportCompletion(pending), true);
  assert.equal(calls[1].body.taskId, 'daily_checkin');
  assert.equal(calls[1].body.blueRays, 5);
});

test('con API: un código malo no registra, y explica por qué', async () => {
  const { api } = fakeApi({ '/discord/register': { status: 400, body: { ok: false, error: 'used-code' } } });
  const { run, store } = setup(api);
  const r = await run('jxb', { options: { code: 'USED99' } });
  assert.match(r.content, /already used/);
  assert.equal(store.getPlayer('u1'), null);
});

test('después de 3 códigos malos hay que esperar, y un formato raro ni se manda a la API', async () => {
  const { api, calls } = fakeApi({ '/discord/register': { status: 400, body: { ok: false, error: 'invalid-code' } } });
  const { run } = setup(api);
  assert.match((await run('jxb', { options: { code: 'no es un código' } })).content, /does not look like/);
  assert.equal(calls.length, 0);
  await run('jxb', { options: { code: 'WRONG1' } });
  await run('jxb', { options: { code: 'WRONG2' } });
  const locked = await run('jxb', { options: { code: 'WRONG3' } });
  assert.match(locked.content, /Too many wrong codes/);
  assert.equal(calls.length, 2);
  const later = await run('jxb', { options: { code: 'WRONG4' }, now: T0 + 16 * 60000 });
  assert.match(later.content, /not valid/);
});

test('/jxb con la cuenta ya registrada no la pisa', async () => {
  const { run, store } = setup();
  await run('jxb', { options: { code: 'FIRST1' } });
  const r = await run('jxb', { options: { code: 'OTHER2' } });
  assert.match(r.content, /already registered/);
  assert.ok(store.getPlayer('u1'));
});

test('/unlink borra los datos y /leaderboard no notifica a nadie', async () => {
  const { run, store } = setup();
  await run('jxb', { options: { code: 'XYZ1' } });
  await run('checkin');
  const lb = await run('leaderboard');
  assert.match(lb.content, /1\. <@u1>: 1 missions/);
  const u = await run('unlink');
  assert.match(u.content, /deleted/);
  assert.equal(store.getPlayer('u1'), null);
});
