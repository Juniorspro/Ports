// Base de datos local del bot (SQLite incluido en Node 22.5+).
// Guarda quién se registró, cuántos mensajes mandó, el progreso de cada misión por período
// y las misiones completadas. Nunca guarda el texto de los mensajes.

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS players (
  discord_id   TEXT PRIMARY KEY,
  owner_name   TEXT,
  verified     INTEGER NOT NULL DEFAULT 0,
  linked_at    INTEGER NOT NULL,
  blue_rays    INTEGER NOT NULL DEFAULT 0,
  premium_rays INTEGER NOT NULL DEFAULT 0,
  tasks_total  INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS progress (
  discord_id   TEXT NOT NULL,
  task_id      TEXT NOT NULL,
  period_key   TEXT NOT NULL,
  count        INTEGER NOT NULL DEFAULT 0,
  completed_at INTEGER,
  PRIMARY KEY (discord_id, task_id, period_key)
);
CREATE TABLE IF NOT EXISTS completions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  discord_id   TEXT NOT NULL,
  task_id      TEXT NOT NULL,
  period_key   TEXT NOT NULL,
  blue_rays    INTEGER NOT NULL,
  premium_rays INTEGER NOT NULL,
  at           INTEGER NOT NULL,
  synced       INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS completions_unsynced ON completions (synced, id);
CREATE TABLE IF NOT EXISTS counters (
  discord_id   TEXT NOT NULL,
  metric       TEXT NOT NULL,
  period_key   TEXT NOT NULL,
  count        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (discord_id, metric, period_key)
);
`;

export class Store {
  constructor(path = ':memory:') {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    if (path !== ':memory:') this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec(SCHEMA);
  }

  getPlayer(discordId) {
    return this.db.prepare('SELECT * FROM players WHERE discord_id = ?').get(discordId) || null;
  }

  linkPlayer(discordId, ownerName, verified, now) {
    this.db
      .prepare(
        `INSERT INTO players (discord_id, owner_name, verified, linked_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(discord_id) DO UPDATE SET owner_name = excluded.owner_name, verified = excluded.verified, linked_at = excluded.linked_at`,
      )
      .run(discordId, ownerName, verified ? 1 : 0, now);
    return this.getPlayer(discordId);
  }

  // Borra todo lo de un usuario (comando /unlink).
  unlinkPlayer(discordId) {
    this.transaction(() => {
      for (const table of ['progress', 'completions', 'counters', 'players']) {
        this.db.prepare(`DELETE FROM ${table} WHERE discord_id = ?`).run(discordId);
      }
    });
  }

  getProgress(discordId, taskId, periodKey) {
    return (
      this.db
        .prepare('SELECT * FROM progress WHERE discord_id = ? AND task_id = ? AND period_key = ?')
        .get(discordId, taskId, periodKey) || null
    );
  }

  // Suma progreso. Devuelve si la tarea se completó justo ahora (una sola vez por período).
  addProgress(discordId, taskId, periodKey, amount, now, goal, cap = Infinity) {
    const row = this.getProgress(discordId, taskId, periodKey);
    const count = row ? row.count : 0;
    if (count >= cap) return { count, completedNow: false, capped: true };
    const next = count + amount;
    const completedNow = !(row && row.completed_at) && next >= goal;
    const completedAt = row && row.completed_at ? row.completed_at : completedNow ? now : null;
    this.db
      .prepare(
        `INSERT INTO progress (discord_id, task_id, period_key, count, completed_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(discord_id, task_id, period_key) DO UPDATE SET count = excluded.count, completed_at = excluded.completed_at`,
      )
      .run(discordId, taskId, periodKey, next, completedAt);
    return { count: next, completedNow, capped: false };
  }

  // Registra una tarea completada: suma rayos azules y, cada N tareas, rayos premium.
  recordCompletion(discordId, taskId, periodKey, blueRays, premiumEvery, premiumRays, now) {
    return this.transaction(() => {
      this.db
        .prepare('UPDATE players SET blue_rays = blue_rays + ?, tasks_total = tasks_total + 1 WHERE discord_id = ?')
        .run(blueRays, discordId);
      const { tasks_total: tasksTotal } = this.db
        .prepare('SELECT tasks_total FROM players WHERE discord_id = ?')
        .get(discordId);
      const premium = premiumEvery > 0 && tasksTotal % premiumEvery === 0 ? premiumRays : 0;
      if (premium) {
        this.db.prepare('UPDATE players SET premium_rays = premium_rays + ? WHERE discord_id = ?').run(premium, discordId);
      }
      const { lastInsertRowid } = this.db
        .prepare(
          'INSERT INTO completions (discord_id, task_id, period_key, blue_rays, premium_rays, at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(discordId, taskId, periodKey, blueRays, premium, now);
      return { completionId: Number(lastInsertRowid), blueRays, premiumRays: premium, tasksTotal };
    });
  }

  // Contadores (por ejemplo mensajes): una fila por período ('2026-12-03', '2026-W49' o 'all').
  getCounter(discordId, metric, periodKey) {
    const row = this.db
      .prepare('SELECT count FROM counters WHERE discord_id = ? AND metric = ? AND period_key = ?')
      .get(discordId, metric, periodKey);
    return row ? row.count : 0;
  }

  bumpCounters(discordId, metric, periodKeys, amount = 1) {
    const stmt = this.db.prepare(
      `INSERT INTO counters (discord_id, metric, period_key, count) VALUES (?, ?, ?, ?)
       ON CONFLICT(discord_id, metric, period_key) DO UPDATE SET count = count + excluded.count`,
    );
    this.transaction(() => {
      for (const key of periodKeys) stmt.run(discordId, metric, key, amount);
    });
  }

  leaderboard(limit = 10) {
    return this.db
      .prepare(
        'SELECT discord_id, owner_name, tasks_total, blue_rays, premium_rays FROM players ORDER BY tasks_total DESC, blue_rays DESC LIMIT ?',
      )
      .all(limit);
  }

  unsyncedCompletions(limit = 50) {
    return this.db.prepare('SELECT * FROM completions WHERE synced = 0 ORDER BY id LIMIT ?').all(limit);
  }

  markSynced(id) {
    this.db.prepare('UPDATE completions SET synced = 1 WHERE id = ?').run(id);
  }

  transaction(fn) {
    this.db.exec('BEGIN');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  close() {
    this.db.close();
  }
}
