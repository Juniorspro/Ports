// Configuración de JBuddyX: todo sale de variables de entorno (.env), con valores por defecto.

const num = (v, d) => (v === undefined || v === '' ? d : Number(v));
const list = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);

// Tareas de Discord. `period` = cada cuánto se reinicia ('day' o 'week'), `goal` = cuántas veces hay que hacerla.
export function buildTasks(env = process.env) {
  return [
    {
      id: 'daily_messages',
      period: 'day',
      goal: num(env.DAILY_MESSAGE_GOAL, 20),
      blueRays: num(env.RAYS_DAILY_MESSAGES, 10),
      title: 'Chat in the community',
      how: 'Send {goal} real messages in the server today',
    },
    {
      id: 'daily_checkin',
      period: 'day',
      goal: 1,
      blueRays: num(env.RAYS_DAILY_CHECKIN, 5),
      title: 'Daily check-in',
      how: 'Use /checkin in the JBuddys channel',
    },
    {
      id: 'weekly_screenshot',
      period: 'week',
      goal: 1,
      blueRays: num(env.RAYS_WEEKLY_SCREENSHOT, 30),
      title: 'Show your JBuddy',
      how: 'Post a screenshot of your JBuddy in the JBuddys channel',
    },
    {
      id: 'weekly_creation',
      period: 'week',
      goal: 1,
      blueRays: num(env.RAYS_WEEKLY_CREATION, 30),
      title: 'Share a Rezona creation',
      how: 'Post a link to something you made on Rezona in the JBuddys channel',
    },
  ];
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
    premium: {
      tasksPerReward: num(env.PREMIUM_EVERY_TASKS, 30),
      raysPerReward: num(env.PREMIUM_RAYS, 3),
    },
    tasks: buildTasks(env),
  };
}
