// Motor de tareas: recibe lo que pasa en Discord y decide qué tareas avanzan o se completan.
// Solo cuenta a quienes se vincularon con /link (es opcional y se puede deshacer con /unlink).

import { periodKey } from './periods.js';

const REZONA_LINK = /https?:\/\/([\w-]+\.)*rezona\.ai(\/|\b)/i;

export class TaskEngine {
  constructor({ store, antispam, config, onCompleted = () => {} }) {
    this.store = store;
    this.antispam = antispam;
    this.config = config;
    this.onCompleted = onCompleted;
  }

  task(id) {
    return this.config.tasks.find((t) => t.id === id) || null;
  }

  isCountedChannel(channelId) {
    const ids = this.config.countedChannelIds;
    return ids.length === 0 || ids.includes(channelId);
  }

  // Avanza una tarea; si se completa, la registra y avisa.
  advance(userId, taskId, amount, now, cap) {
    const t = this.task(taskId);
    if (!t) return null;
    const key = periodKey(t.period, now, this.config.resetUtcOffsetMinutes);
    const r = this.store.addProgress(userId, t.id, key, amount, now, t.goal, cap);
    if (!r.completedNow) return null;
    const rec = this.store.recordCompletion(
      userId,
      t.id,
      key,
      t.blueRays,
      this.config.premium.tasksPerReward,
      this.config.premium.raysPerReward,
      now,
    );
    const completion = { userId, taskId: t.id, title: t.title, periodKey: key, at: now, ...rec };
    this.onCompleted(completion);
    return completion;
  }

  // Un mensaje nuevo en el servidor. Devuelve las tareas que se completaron con él.
  handleMessage({ userId, channelId, content, hasImage = false, now = Date.now() }) {
    if (!this.store.getPlayer(userId)) return [];
    const done = [];
    if (this.isCountedChannel(channelId) && this.antispam.check(userId, content, now).ok) {
      const c = this.advance(userId, 'daily_messages', 1, now, this.config.antispam.dailyMessageCap);
      if (c) done.push(c);
    }
    if (this.config.jbuddysChannelId && channelId === this.config.jbuddysChannelId) {
      if (hasImage) {
        const c = this.advance(userId, 'weekly_screenshot', 1, now);
        if (c) done.push(c);
      }
      if (REZONA_LINK.test(content || '')) {
        const c = this.advance(userId, 'weekly_creation', 1, now);
        if (c) done.push(c);
      }
    }
    return done;
  }

  checkin(userId, channelId, now = Date.now()) {
    if (!this.store.getPlayer(userId)) return { ok: false, reason: 'not-linked' };
    if (this.config.jbuddysChannelId && channelId !== this.config.jbuddysChannelId) {
      return { ok: false, reason: 'wrong-channel' };
    }
    const c = this.advance(userId, 'daily_checkin', 1, now);
    return c ? { ok: true, completion: c } : { ok: false, reason: 'already-done' };
  }

  status(userId, now = Date.now()) {
    const player = this.store.getPlayer(userId);
    if (!player) return null;
    const tasks = this.config.tasks.map((t) => {
      const row = this.store.getProgress(userId, t.id, periodKey(t.period, now, this.config.resetUtcOffsetMinutes));
      return { ...t, count: Math.min(row ? row.count : 0, t.goal), done: Boolean(row && row.completed_at) };
    });
    const every = this.config.premium.tasksPerReward;
    return { player, tasks, nextPremiumIn: every > 0 ? every - (player.tasks_total % every) : null };
  }
}
