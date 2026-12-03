// Configuración de JBuddyX: todo sale de variables de entorno (.env), con valores por defecto.

import { readFileSync } from 'node:fs';

const num = (v, d) => (v === undefined || v === '' ? d : Number(v));
const list = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);

// Qué tiene que hacer el jugador para avanzar una misión.
//   messages    : mandar mensajes de verdad (pasan el filtro contra spam) en los canales que cuentan
//   checkin     : usar /checkin en el canal de JBuddys
//   image       : publicar una imagen en el canal de JBuddys
//   rezona_link : publicar un link de rezona.ai en el canal de JBuddys
export const MISSION_TYPES = ['messages', 'checkin', 'image', 'rezona_link'];
// Cada cuánto se reinicia: 'day', 'week' o 'once' (una sola vez).
export const PERIODS = ['day', 'week', 'once'];

// Misiones por defecto. Se reemplazan todas con un archivo JSON (MISSIONS_FILE).
export function defaultMissions(env = process.env) {
  return [
    {
      id: 'daily_messages',
      type: 'messages',
      period: 'day',
      goal: num(env.DAILY_MESSAGE_GOAL, 20),
      blueRays: num(env.RAYS_DAILY_MESSAGES, 10),
      title: 'Chat in the community',
      how: 'Send {goal} real messages in the server today',
    },
    {
      id: 'daily_checkin',
      type: 'checkin',
      period: 'day',
      goal: 1,
      blueRays: num(env.RAYS_DAILY_CHECKIN, 5),
      title: 'Daily check-in',
      how: 'Use /checkin in the JBuddys channel',
    },
    {
      id: 'weekly_screenshot',
      type: 'image',
      period: 'week',
      goal: 1,
      blueRays: num(env.RAYS_WEEKLY_SCREENSHOT, 30),
      title: 'Show your JBuddy',
      how: 'Post a screenshot of your JBuddy in the JBuddys channel',
    },
    {
      id: 'weekly_creation',
      type: 'rezona_link',
      period: 'week',
      goal: 1,
      blueRays: num(env.RAYS_WEEKLY_CREATION, 30),
      title: 'Share a Rezona creation',
      how: 'Post a link to something you made on Rezona in the JBuddys channel',
    },
  ];
}

// Revisa la lista de misiones y avisa con un error claro si algo está mal escrito.
export function validateMissions(missions) {
  if (!Array.isArray(missions) || missions.length === 0) throw new Error('La lista de misiones está vacía.');
  const seen = new Set();
  return missions.map((m, i) => {
    const where = `Misión ${i + 1}${m && m.id ? ` (${m.id})` : ''}`;
    if (!m || typeof m !== 'object') throw new Error(`${where}: no es un objeto.`);
    if (!/^[a-z0-9_]{1,40}$/.test(m.id || '')) throw new Error(`${where}: "id" tiene que ser minúsculas, números o _.`);
    if (seen.has(m.id)) throw new Error(`${where}: el id está repetido.`);
    seen.add(m.id);
    if (!MISSION_TYPES.includes(m.type)) throw new Error(`${where}: "type" tiene que ser uno de ${MISSION_TYPES.join(', ')}.`);
    const period = m.period || 'day';
    if (!PERIODS.includes(period)) throw new Error(`${where}: "period" tiene que ser uno de ${PERIODS.join(', ')}.`);
    const goal = Number(m.goal ?? 1);
    const blueRays = Number(m.blueRays ?? 0);
    if (!Number.isInteger(goal) || goal < 1) throw new Error(`${where}: "goal" tiene que ser un número entero desde 1.`);
    if (!Number.isInteger(blueRays) || blueRays < 0) throw new Error(`${where}: "blueRays" tiene que ser un número entero.`);
    if (!m.title) throw new Error(`${where}: falta "title".`);
    return { id: m.id, type: m.type, period, goal, blueRays, title: String(m.title), how: String(m.how || '') };
  });
}

export function loadMissions(env = process.env, readFile = readFileSync) {
  if (!env.MISSIONS_FILE) return defaultMissions(env);
  let raw;
  try {
    raw = JSON.parse(readFile(env.MISSIONS_FILE, 'utf8'));
  } catch (err) {
    throw new Error(`No pude leer MISSIONS_FILE (${env.MISSIONS_FILE}): ${err.message}`);
  }
  return validateMissions(Array.isArray(raw) ? raw : raw.missions);
}

export function loadConfig(env = process.env) {
  return {
    token: env.DISCORD_TOKEN || '',
    clientId: env.DISCORD_CLIENT_ID || '',
    guildId: env.DISCORD_GUILD_ID || '',
    jbuddysChannelId: env.JBUDDYS_CHANNEL_ID || '',
    countedChannelIds: list(env.COUNTED_CHANNEL_IDS),
    dbPath: env.DB_PATH || './data/jbuddyx.db',
    apiUrl: (env.JBUDDYS_API_URL || '').replace(/\/+$/, ''),
    apiKey: env.JBUDDYS_API_KEY || '',
    resetUtcOffsetMinutes: num(env.RESET_UTC_OFFSET_MINUTES, 0),
    announceCompletions: (env.ANNOUNCE_COMPLETIONS || 'true') !== 'false',
    antispam: {
      minLength: num(env.MIN_MESSAGE_LENGTH, 8),
      minUniqueChars: num(env.MIN_UNIQUE_CHARS, 4),
      cooldownSeconds: num(env.MESSAGE_COOLDOWN_SECONDS, 30),
      dailyMessageCap: num(env.DAILY_MESSAGE_CAP, 200),
    },
    // Contra quien prueba códigos al azar: después de N códigos malos, espera X minutos.
    codeAttempts: {
      max: num(env.CODE_MAX_ATTEMPTS, 5),
      lockMinutes: num(env.CODE_LOCK_MINUTES, 15),
    },
    premium: {
      tasksPerReward: num(env.PREMIUM_EVERY_TASKS, 30),
      raysPerReward: num(env.PREMIUM_RAYS, 3),
    },
    // /ask: la IA que contesta sobre el lore de JBuddys. Sin AI_PROVIDER, /ask queda apagado.
    ai: {
      provider: (env.AI_PROVIDER || '').toLowerCase(),
      model: env.AI_MODEL || '',
      loreFile: env.LORE_FILE || './lore.md',
      loreText: env.LORE_TEXT || '', // el lore como texto, si no querés que esté en el repo
      cloudflareAccountId: env.CLOUDFLARE_ACCOUNT_ID || '',
      cloudflareApiToken: env.CLOUDFLARE_API_TOKEN || '',
      perUser: num(env.ASK_PER_USER, 5),
      perUserMinutes: num(env.ASK_PER_USER_MINUTES, 10),
      perDay: num(env.ASK_PER_DAY, 300),
    },
    tasks: loadMissions(env),
  };
}
