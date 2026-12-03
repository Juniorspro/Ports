// JBuddyX: arranca el bot, escucha mensajes y comandos, y anuncia las misiones completadas.

import { Client, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import { loadConfig } from './config.js';
import { Store } from './store.js';
import { AntiSpam } from './antispam.js';
import { TaskEngine } from './engine.js';
import { createApi } from './api.js';
import { CodeAttempts } from './attempts.js';
import { handleCommand, completionLine } from './commands.js';

const config = loadConfig();
if (!config.token) {
  console.error('Falta DISCORD_TOKEN en el archivo .env');
  process.exit(1);
}

const store = new Store(config.dbPath);
const antispam = new AntiSpam(config.antispam);
const api = createApi({ url: config.apiUrl, key: config.apiKey });
const attempts = new CodeAttempts(config.codeAttempts);
const announcements = [];
const engine = new TaskEngine({ store, antispam, config, onCompleted: (c) => announcements.push(c) });

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});

const isOurGuild = (guildId) => !config.guildId || guildId === config.guildId;

// Anuncia en el canal de JBuddys las tareas completadas, sin notificar a nadie con la mención.
async function flushAnnouncements() {
  if (!config.announceCompletions || !config.jbuddysChannelId) {
    announcements.length = 0;
    return;
  }
  const channel = await client.channels.fetch(config.jbuddysChannelId).catch(() => null);
  while (announcements.length) {
    const c = announcements.shift();
    if (channel) {
      await channel
        .send({ content: completionLine(c, `<@${c.userId}>`), allowedMentions: { parse: [] } })
        .catch((err) => console.error('No pude anunciar:', err.message));
    }
  }
}

// Manda a tu API las misiones que todavía no se sincronizaron (reintenta cada minuto).
async function syncCompletions() {
  if (!api.enabled) return;
  for (const c of store.unsyncedCompletions(50)) {
    if (await api.reportCompletion(c)) store.markSynced(c.id);
    else break;
  }
}

// Manda a tu API cuántos mensajes lleva cada jugador que escribió en el último minuto.
async function syncActivity() {
  if (!api.enabled) return;
  const activity = engine.takeActivity(Date.now());
  if (activity.players.length && !(await api.reportActivity(activity))) engine.requeueActivity(activity);
}

client.once(Events.ClientReady, (c) => {
  console.log(`JBuddyX conectado como ${c.user.tag}. API ${api.enabled ? 'conectada' : 'en modo prueba'}.`);
  setInterval(() => {
    syncCompletions().catch((err) => console.error('Sync:', err.message));
    syncActivity().catch((err) => console.error('Actividad:', err.message));
  }, 60000);
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot || !message.inGuild() || !isOurGuild(message.guildId)) return;
  const hasImage = message.attachments.some((a) => (a.contentType || '').startsWith('image/'));
  const done = engine.handleMessage({
    userId: message.author.id,
    channelId: message.channelId,
    content: message.content,
    hasImage,
    now: message.createdTimestamp,
  });
  if (done.length) {
    await flushAnnouncements();
    syncCompletions().catch(() => {});
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || !isOurGuild(interaction.guildId)) return;
  try {
    const reply = await handleCommand(interaction.commandName, {
      userId: interaction.user.id,
      userName: interaction.user.username,
      channelId: interaction.channelId,
      options: { code: interaction.options.getString('code') },
      engine,
      store,
      api,
      attempts,
    });
    await interaction.reply({
      content: reply.content,
      flags: reply.ephemeral ? MessageFlags.Ephemeral : undefined,
      allowedMentions: { parse: [] },
    });
    // /checkin ya muestra su propio mensaje: no se repite el anuncio.
    if (interaction.commandName === 'checkin') announcements.length = 0;
    await flushAnnouncements();
    syncCompletions().catch(() => {});
  } catch (err) {
    console.error(`Error en /${interaction.commandName}:`, err);
    const msg = { content: 'Something went wrong. Please try again.', flags: MessageFlags.Ephemeral };
    if (interaction.replied || interaction.deferred) await interaction.followUp(msg).catch(() => {});
    else await interaction.reply(msg).catch(() => {});
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    client.destroy();
    store.close();
    process.exit(0);
  });
}

client.login(config.token);
