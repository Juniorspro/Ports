// Comandos de barra (/jxb, /tasks, ...) y sus respuestas.
// Los manejadores no tocan Discord directamente: devuelven { content, ephemeral }, así se pueden probar.

import { SlashCommandBuilder } from 'discord.js';

export const commandData = [
  new SlashCommandBuilder()
    .setName('jxb')
    .setDescription('Register with the Discord code from JBuddys on Rezona')
    .addStringOption((o) =>
      o
        .setName('code')
        .setDescription('In JBuddys on Rezona, tap "Discord mission" to get it')
        .setRequired(true)
        .setMaxLength(64),
    ),
  new SlashCommandBuilder().setName('unlink').setDescription('Stop JBuddyX tracking and delete your JBuddyX data'),
  new SlashCommandBuilder().setName('checkin').setDescription('Daily check-in for your JBuddy'),
  new SlashCommandBuilder().setName('tasks').setDescription('See your Discord missions and progress'),
  new SlashCommandBuilder().setName('jbuddy').setDescription('See your rays and your message count'),
  new SlashCommandBuilder().setName('leaderboard').setDescription('Top JBuddys players by missions completed'),
  new SlashCommandBuilder()
    .setName('ask')
    .setDescription('Ask JBuddyX anything about JBuddys')
    .addStringOption((o) =>
      o.setName('question').setDescription('Your question about JBuddys').setRequired(true).setMaxLength(500),
    ),
].map((c) => c.toJSON());

const HOW_TO_GET_CODE = 'Open **JBuddys** on Rezona, tap **Discord mission** to get your code, then use `/jxb code`.';
const NOT_LINKED = `You are not registered yet. ${HOW_TO_GET_CODE}`;
const CODE_FORMAT = /^[A-Za-z0-9_-]{4,64}$/;

const REGISTER_ERRORS = {
  'invalid-code': 'That code is not valid. Check it and try again.',
  'used-code': 'That code was already used. Get a new one in JBuddys.',
  'expired-code': 'That code expired. Get a new one in JBuddys.',
  'already-linked': 'That JBuddys account is already registered with another Discord account.',
  'api-unreachable': 'The JBuddys server did not answer. Try again in a minute.',
};

export function completionLine(c, mention = 'You') {
  const premium = c.premiumRays ? ` and **${c.premiumRays} premium rays**` : '';
  return `${mention} completed **${c.title}**: +${c.blueRays} blue rays${premium}.`;
}

const WHEN = { day: 'today', week: 'this week', once: 'one time' };

async function register(ctx) {
  const { userId, userName, options = {}, now, store, api, attempts } = ctx;
  const player = store.getPlayer(userId);
  if (player) {
    const who = player.owner_name ? ` as **${player.owner_name}**` : '';
    return { content: `You are already registered${who}. To use another code, use \`/unlink\` first.`, ephemeral: true };
  }
  const wait = attempts ? attempts.lockedFor(userId, now) : 0;
  if (wait) return { content: `Too many wrong codes. Try again in ${wait} min.`, ephemeral: true };

  const code = String(options.code || '').trim();
  if (!CODE_FORMAT.test(code)) {
    attempts?.fail(userId, now);
    return { content: `That does not look like a JBuddys code. ${HOW_TO_GET_CODE}`, ephemeral: true };
  }
  const r = await api.register(code, userId, userName);
  if (!r.ok) {
    if (r.reason !== 'api-unreachable') attempts?.fail(userId, now);
    return { content: REGISTER_ERRORS[r.reason] || REGISTER_ERRORS['invalid-code'], ephemeral: true };
  }
  attempts?.success(userId);
  store.linkPlayer(userId, r.ownerName, r.verified, now);
  const who = r.ownerName ? ` with **${r.ownerName}**'s JBuddy` : '';
  const test = r.verified ? '' : ' (test mode: the code was not checked with JBuddys yet)';
  return {
    content: `Registered${who}${test}. From now on JBuddyX counts your messages and Discord missions. Use \`/tasks\` to see them, or \`/unlink\` to stop.`,
    ephemeral: true,
  };
}

export async function handleCommand(name, ctx) {
  const { userId, userName, channelId, now = Date.now(), engine, store, api, assistant, config } = ctx;
  ctx = { ...ctx, now };

  switch (name) {
    case 'jxb':
      return register(ctx);

    case 'unlink': {
      if (!store.getPlayer(userId)) return { content: NOT_LINKED, ephemeral: true };
      store.unlinkPlayer(userId);
      engine.forget(userId);
      await api.unregister(userId);
      return { content: 'Unlinked. JBuddyX stopped counting your activity and deleted your JBuddyX data.', ephemeral: true };
    }

    case 'checkin': {
      const r = engine.checkin(userId, channelId, now);
      if (r.ok) return { content: r.completions.map((c) => completionLine(c)).join('\n'), ephemeral: false };
      if (r.reason === 'not-linked') return { content: NOT_LINKED, ephemeral: true };
      if (r.reason === 'wrong-channel') return { content: 'Use `/checkin` in the JBuddys channel.', ephemeral: true };
      return { content: 'You already checked in. Come back later.', ephemeral: true };
    }

    case 'tasks': {
      const s = engine.status(userId, now);
      if (!s) return { content: NOT_LINKED, ephemeral: true };
      const lines = s.tasks.map((t) => {
        const how = t.how.replace('{goal}', String(t.goal));
        const state = t.done ? 'done' : `${t.count}/${t.goal}`;
        return `- **${t.title}** (${WHEN[t.period]}, ${state}, +${t.blueRays} blue rays)${how ? `: ${how}` : ''}`;
      });
      return { content: ['**Your JBuddys missions on Discord**', ...lines].join('\n'), ephemeral: true };
    }

    case 'jbuddy': {
      const s = engine.status(userId, now);
      if (!s) return { content: NOT_LINKED, ephemeral: true };
      const p = s.player;
      const m = s.messages;
      const next = s.nextPremiumIn === null ? '' : `\nNext premium rays in **${s.nextPremiumIn}** missions.`;
      return {
        content:
          `**${p.owner_name || userName}**\n` +
          `Messages: **${m.today}** today, **${m.week}** this week, **${m.total}** total\n` +
          `Blue rays: **${p.blue_rays}**\nPremium rays: **${p.premium_rays}**\n` +
          `Missions done on Discord: **${p.tasks_total}**${next}`,
        ephemeral: true,
      };
    }

    case 'leaderboard': {
      const rows = store.leaderboard(10);
      if (rows.length === 0) return { content: 'No JBuddys missions completed yet.', ephemeral: false };
      const lines = rows.map((r, i) => `${i + 1}. <@${r.discord_id}>: ${r.tasks_total} missions, ${r.blue_rays} blue rays`);
      return { content: ['**JBuddys leaderboard**', ...lines].join('\n'), ephemeral: false };
    }

    case 'ask': {
      if (!assistant) return { content: 'Questions are not turned on yet.', ephemeral: true };
      const r = await assistant.ask(userId, ctx.options?.question, now);
      // En el canal de JBuddys la respuesta es pública (sirve para todos); en otros canales, solo para quien preguntó.
      const inJbuddys = !config?.jbuddysChannelId || channelId === config.jbuddysChannelId;
      return { content: r.content, ephemeral: !r.ok || !inJbuddys };
    }

    default:
      return { content: 'Unknown command.', ephemeral: true };
  }
}
