import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
import { Store } from '../src/store.js';
import { AntiSpam } from '../src/antispam.js';
import { TaskEngine } from '../src/engine.js';
import { createApi } from '../src/api.js';
import { handleCommand } from '../src/commands.js';

const JB = 'jbuddys-channel';
const T0 = Date.parse('2026-12-03T10:00:00Z');

function setup(api = createApi()) {
  const config = loadConfig({ JBUDDYS_CHANNEL_ID: JB });
  const store = new Store(':memory:');
  const antispam = new AntiSpam(config.antispam);
  const engine = new TaskEngine({ store, antispam, config });
  const run = (name, extra = {}) =>
    handleCommand(name, { userId: 'u1', userName: 'junior', channelId: JB, now: T0, engine, store, api, antispam, ...extra });
  return { store, run };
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

test('sin vincular, los comandos piden /link', async () => {
  const { run } = setup();
  for (const name of ['tasks', 'jbuddy', 'checkin', 'unlink']) {
    const r = await run(name);
    assert.match(r.content, /\/link/);
    assert.equal(r.ephemeral, true);
  }
});

test('modo prueba: /link vincula sin verificar y /tasks muestra el progreso', async () => {
  const { run, store } = setup();
  const r = await run('link', { options: { code: 'ABC123' } });
  assert.match(r.content, /test mode/);
  assert.equal(store.getPlayer('u1').verified, 0);
  await run('checkin');
  const t = await run('tasks');
  assert.match(t.content, /Daily check-in\*\* \(today, done/);
  assert.match(t.content, /Chat in the community\*\* \(today, 0\/20/);
  const j = await run('jbuddy');
  assert.match(j.content, /Blue rays: \*\*5\*\*/);
  assert.match(j.content, /Next premium rays in \*\*29\*\* tasks/);
});

test('con API: verifica el código y reporta las tareas', async () => {
  const { api, calls } = fakeApi({
    '/discord/link': { status: 200, body: { ok: true, ownerName: 'Junior' } },
    '/discord/task-completed': { status: 200, body: { ok: true } },
  });
  const { run, store } = setup(api);
  const r = await run('link', { options: { code: 'GOOD' } });
  assert.match(r.content, /Junior/);
  assert.equal(store.getPlayer('u1').verified, 1);
  assert.equal(calls[0].auth, 'Bearer secret');
  assert.deepEqual(calls[0].body, { code: 'GOOD', discordId: 'u1', discordName: 'junior' });
  await run('checkin');
  const [pending] = store.unsyncedCompletions();
  assert.equal(await api.reportCompletion(pending), true);
  assert.equal(calls[1].body.taskId, 'daily_checkin');
  assert.equal(calls[1].body.blueRays, 5);
});

test('con API: un código malo no vincula', async () => {
  const { api } = fakeApi({ '/discord/link': { status: 400, body: { ok: false, error: 'invalid-code' } } });
  const { run, store } = setup(api);
  const r = await run('link', { options: { code: 'BAD' } });
  assert.match(r.content, /not valid/);
  assert.equal(store.getPlayer('u1'), null);
});

test('/unlink borra los datos y /leaderboard no notifica a nadie', async () => {
  const { run, store } = setup();
  await run('link', { options: { code: 'X' } });
  await run('checkin');
  const lb = await run('leaderboard');
  assert.match(lb.content, /1\. <@u1>: 1 tasks/);
  const u = await run('unlink');
  assert.match(u.content, /deleted/);
  assert.equal(store.getPlayer('u1'), null);
});
