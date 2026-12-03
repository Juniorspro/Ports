import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
import { Store } from '../src/store.js';
import { AntiSpam } from '../src/antispam.js';
import { TaskEngine } from '../src/engine.js';

const JB = 'jbuddys-channel';
const DAY = 86400000;
const T0 = Date.parse('2026-12-03T10:00:00Z');

function setup(env = {}) {
  const config = loadConfig({
    JBUDDYS_CHANNEL_ID: JB,
    DAILY_MESSAGE_GOAL: '3',
    MESSAGE_COOLDOWN_SECONDS: '0',
    DAILY_MESSAGE_CAP: '5',
    ...env,
  });
  const store = new Store(':memory:');
  const antispam = new AntiSpam(config.antispam);
  const completed = [];
  const engine = new TaskEngine({ store, antispam, config, onCompleted: (c) => completed.push(c) });
  return { config, store, engine, completed };
}

const msg = (engine, text, now, extra = {}) =>
  engine.handleMessage({ userId: 'u1', channelId: 'general', content: text, now, ...extra });

test('no cuenta a quien no se vinculó', () => {
  const { engine, store } = setup();
  for (let i = 0; i < 5; i++) msg(engine, `real message number ${i}`, T0 + i);
  assert.equal(store.getPlayer('u1'), null);
});

test('la tarea de mensajes se completa una sola vez por día y se reinicia al día siguiente', () => {
  const { engine, store, completed } = setup();
  store.linkPlayer('u1', 'Junior', true, T0);
  const done = [];
  for (let i = 0; i < 6; i++) done.push(...msg(engine, `real message number ${i}`, T0 + i * 1000));
  assert.equal(done.length, 1);
  assert.equal(done[0].taskId, 'daily_messages');
  assert.equal(done[0].blueRays, 10);
  assert.equal(completed.length, 1);
  assert.equal(store.getProgress('u1', 'daily_messages', '2026-12-03').count, 5); // tope diario
  const tomorrow = [];
  for (let i = 0; i < 3; i++) tomorrow.push(...msg(engine, `new day message ${i}`, T0 + DAY + i * 1000));
  assert.equal(tomorrow.length, 1);
  assert.equal(store.getPlayer('u1').blue_rays, 20);
});

test('captura y link de Rezona en el canal de JBuddys: una vez por semana', () => {
  const { engine, store } = setup();
  store.linkPlayer('u1', 'Junior', true, T0);
  const a = msg(engine, 'look at my buddy', T0, { channelId: JB, hasImage: true });
  assert.ok(a.some((c) => c.taskId === 'weekly_screenshot'));
  const b = msg(engine, 'again my buddy here', T0 + DAY, { channelId: JB, hasImage: true });
  assert.ok(!b.some((c) => c.taskId === 'weekly_screenshot')); // misma semana
  const c = msg(engine, 'made this https://rezona.ai/game/abc', T0 + 2000, { channelId: JB });
  assert.ok(c.some((x) => x.taskId === 'weekly_creation'));
  const d = msg(engine, 'image outside https://rezona.ai/x', T0 + 3000, { channelId: 'general', hasImage: true });
  assert.ok(!d.some((x) => x.taskId === 'weekly_screenshot' || x.taskId === 'weekly_creation'));
});

test('check-in: solo en el canal de JBuddys y una vez por día', () => {
  const { engine, store } = setup();
  assert.equal(engine.checkin('u1', JB, T0).reason, 'not-linked');
  store.linkPlayer('u1', 'Junior', true, T0);
  assert.equal(engine.checkin('u1', 'general', T0).reason, 'wrong-channel');
  assert.equal(engine.checkin('u1', JB, T0).ok, true);
  assert.equal(engine.checkin('u1', JB, T0 + 1000).reason, 'already-done');
  assert.equal(engine.checkin('u1', JB, T0 + DAY).ok, true);
});

test('rayos premium: 3 cada N tareas', () => {
  const { engine, store } = setup({ PREMIUM_EVERY_TASKS: '2', PREMIUM_RAYS: '3' });
  store.linkPlayer('u1', 'Junior', true, T0);
  const first = engine.checkin('u1', JB, T0).completion;
  assert.equal(first.premiumRays, 0);
  const second = engine.checkin('u1', JB, T0 + DAY).completion;
  assert.equal(second.premiumRays, 3);
  assert.equal(store.getPlayer('u1').premium_rays, 3);
  assert.equal(engine.status('u1', T0 + DAY).nextPremiumIn, 2);
});

test('unlink borra todo lo del usuario', () => {
  const { engine, store } = setup();
  store.linkPlayer('u1', 'Junior', true, T0);
  engine.checkin('u1', JB, T0);
  store.unlinkPlayer('u1');
  assert.equal(store.getPlayer('u1'), null);
  assert.equal(store.getProgress('u1', 'daily_checkin', '2026-12-03'), null);
  assert.equal(store.unsyncedCompletions().length, 0);
});
