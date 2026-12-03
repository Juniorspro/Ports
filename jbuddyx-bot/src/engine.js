// Motor de misiones: recibe lo que pasa en Discord y decide qué misiones avanzan o se completan.
// Solo cuenta a quienes se registraron con /jxb (y se puede deshacer con /unlink).

import { periodKey, dayKey, weekKey } from './periods.js';

const REZONA_LINK = /https?:\/\/([\w-]+\.)*rezona\.ai(\/|\b)/i;

export class TaskEngine {
  constructor({ store, antispam, config, onCompleted = () => {} }) {
    this.store = store;
    this.antispam = antispam;
    this.config = config;
    this.onCompleted = onCompleted;
    this.dirty = new Set(); // usuarios con mensajes nuevos que todavía no se mandaron a tu API
  }

  missionsOfType(type) {
    return this.config.tasks.filter((t) => t.type === type);
  }

  isCountedChannel(channelId) {
    const ids = this.config.countedChannelIds;
    return ids.length === 0 || ids.includes(channelId);
  }

  isJbuddysChannel(channelId) {
    return Boolean(this.config.jbuddysChannelId) && channelId === this.config.jbuddysChannelId;
  }

  // Avanza una misión; si se completa, la registra y avisa.
  advance(userId, t, amount, now) {
    const key = periodKey(t.period, now, this.config.resetUtcOffsetMinutes);
    const r = this.store.addProgress(userId, t.id, key, amount, now, t.goal);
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

  advanceType(userId, type, now) {
    return this.missionsOfType(type)
      .map((t) => this.advance(userId, t, 1, now))
      .filter(Boolean);
  }

  // Cuenta un mensaje de verdad: hoy, esta semana y el total. Respeta el tope diario.
  countMessage(userId, now) {
    const offset = this.config.resetUtcOffsetMinutes;
    const today = dayKey(now, offset);
    if (this.store.getCounter(userId, 'messages', today) >= this.config.antispam.dailyMessageCap) return false;
    this.store.bumpCounters(userId, 'messages', [today, weekKey(now, offset), 'all']);
    this.dirty.add(userId);
    return true;
  }

  // Un mensaje nuevo en el servidor. Devuelve las misiones que se completaron con él.
  handleMessage({ userId, channelId, content, hasImage = false, now = Date.now() }) {
    if (!this.store.getPlayer(userId)) return [];
    const done = [];
    if (this.isCountedChannel(channelId) && this.antispam.check(userId, content, now).ok && this.countMessage(userId, now)) {
      done.push(...this.advanceType(userId, 'messages', now));
    }
    if (this.isJbuddysChannel(channelId)) {
      if (hasImage) done.push(...this.advanceType(userId, 'image', now));
      if (REZONA_LINK.test(content || '')) done.push(...this.advanceType(userId, 'rezona_link', now));
    }
    return done;
  }

  checkin(userId, channelId, now = Date.now()) {
    if (!this.store.getPlayer(userId)) return { ok: false, reason: 'not-linked' };
    if (this.config.jbuddysChannelId && !this.isJbuddysChannel(channelId)) return { ok: false, reason: 'wrong-channel' };
    const completions = this.advanceType(userId, 'checkin', now);
    return completions.length ? { ok: true, completions } : { ok: false, reason: 'already-done' };
  }

  messageStats(userId, now = Date.now()) {
    const offset = this.config.resetUtcOffsetMinutes;
    return {
      today: this.store.getCounter(userId, 'messages', dayKey(now, offset)),
      week: this.store.getCounter(userId, 'messages', weekKey(now, offset)),
      total: this.store.getCounter(userId, 'messages', 'all'),
    };
  }

  // Lo que se le manda a tu API: los mensajes de quienes escribieron desde el último envío.
  // Si el envío falla, hay que devolverlos con requeueActivity().
  takeActivity(now = Date.now(), limit = 100) {
    const users = [...this.dirty].slice(0, limit);
    for (const u of users) this.dirty.delete(u);
    const day = dayKey(now, this.config.resetUtcOffsetMinutes);
    const players = users
      .filter((u) => this.store.getPlayer(u))
      .map((discordId) => {
        const s = this.messageStats(discordId, now);
        return { discordId, messagesToday: s.today, messagesWeek: s.week, messagesTotal: s.total };
      });
    return { day, players };
  }

  requeueActivity(activity) {
    for (const p of activity.players) this.dirty.add(p.discordId);
  }

  forget(userId) {
    this.dirty.delete(userId);
    this.antispam.forget(userId);
  }

  status(userId, now = Date.now()) {
    const player = this.store.getPlayer(userId);
    if (!player) return null;
    const tasks = this.config.tasks.map((t) => {
      const row = this.store.getProgress(userId, t.id, periodKey(t.period, now, this.config.resetUtcOffsetMinutes));
      return { ...t, count: Math.min(row ? row.count : 0, t.goal), done: Boolean(row && row.completed_at) };
    });
    const every = this.config.premium.tasksPerReward;
    return {
      player,
      tasks,
      messages: this.messageStats(userId, now),
      nextPremiumIn: every > 0 ? every - (player.tasks_total % every) : null,
    };
  }
}
