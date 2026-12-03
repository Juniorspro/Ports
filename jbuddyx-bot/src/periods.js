// Claves de período: el día ("2026-12-03") y la semana ISO ("2026-W49"),
// con el corte en la zona horaria configurada (minutos respecto de UTC).

const DAY = 86400000;

export function dayKey(now, offsetMinutes = 0) {
  return new Date(now + offsetMinutes * 60000).toISOString().slice(0, 10);
}

export function weekKey(now, offsetMinutes = 0) {
  const d = new Date(now + offsetMinutes * 60000);
  const today = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY;
  const year = new Date(monday + 3 * DAY).getUTCFullYear(); // el año ISO lo decide el jueves
  const jan4 = Date.UTC(year, 0, 4);
  const week1Monday = jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * DAY;
  const week = Math.round((monday - week1Monday) / (7 * DAY)) + 1;
  return `${year}-W${String(week).padStart(2, '0')}`;
}

// 'day' = hoy, 'week' = esta semana, 'once' = una sola vez (no se reinicia nunca).
export function periodKey(period, now, offsetMinutes = 0) {
  if (period === 'once') return 'once';
  return period === 'week' ? weekKey(now, offsetMinutes) : dayKey(now, offsetMinutes);
}
