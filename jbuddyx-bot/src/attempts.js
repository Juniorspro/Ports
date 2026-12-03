// Frena a quien prueba códigos al azar en /jxb: después de `max` códigos malos seguidos,
// tiene que esperar `lockMinutes`. Vive solo en memoria.

export class CodeAttempts {
  constructor({ max = 5, lockMinutes = 15 } = {}) {
    this.max = max;
    this.lockMs = lockMinutes * 60000;
    this.state = new Map(); // userId -> { fails, lockedUntil }
  }

  // Minutos que le faltan para poder probar de nuevo (0 = puede probar).
  lockedFor(userId, now) {
    const s = this.state.get(userId);
    if (!s || !s.lockedUntil || now >= s.lockedUntil) return 0;
    return Math.ceil((s.lockedUntil - now) / 60000);
  }

  fail(userId, now) {
    const s = this.state.get(userId) || { fails: 0, lockedUntil: 0 };
    if (s.lockedUntil && now >= s.lockedUntil) Object.assign(s, { fails: 0, lockedUntil: 0 });
    s.fails += 1;
    if (s.fails >= this.max) s.lockedUntil = now + this.lockMs;
    this.state.set(userId, s);
  }

  success(userId) {
    this.state.delete(userId);
  }
}
