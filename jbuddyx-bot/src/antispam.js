// Filtro contra spam: decide si un mensaje cuenta para la tarea de mensajes.
// No guarda el texto: solo una huella corta del último mensaje de cada usuario, en memoria.

import { createHash } from 'node:crypto';

export class AntiSpam {
  constructor({ minLength = 8, minUniqueChars = 4, cooldownSeconds = 30 } = {}) {
    this.minLength = minLength;
    this.minUniqueChars = minUniqueChars;
    this.cooldownMs = cooldownSeconds * 1000;
    this.state = new Map(); // userId -> { hash, at } del último mensaje que contó
  }

  // Saca links, emojis personalizados y menciones; deja letras y espacios comparables.
  static normalize(text) {
    return (text || '')
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/<a?:\w+:\d+>/g, ' ')
      .replace(/<[@#&!]+\d+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  check(userId, text, now) {
    const norm = AntiSpam.normalize(text);
    const letters = norm.replace(/\s/g, '');
    if (letters.length < this.minLength) return { ok: false, reason: 'too-short' };
    if (new Set(letters).size < this.minUniqueChars) return { ok: false, reason: 'low-variety' };
    const hash = createHash('sha256').update(norm).digest('hex').slice(0, 16);
    const prev = this.state.get(userId);
    if (prev && prev.hash === hash) return { ok: false, reason: 'repeat' };
    if (prev && now - prev.at < this.cooldownMs) return { ok: false, reason: 'cooldown' };
    this.state.set(userId, { hash, at: now });
    return { ok: true };
  }

  forget(userId) {
    this.state.delete(userId);
  }
}
