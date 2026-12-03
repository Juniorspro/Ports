// Comandos de barra (/link, /tasks, ...) y sus respuestas.
// Los manejadores no tocan Discord directamente: devuelven { content, ephemeral }, así se pueden probar.

import { SlashCommandBuilder } from 'discord.js';

export const commandData = [
  new SlashCommandBuilder()
    .setName('link')
    .setDescription('Link your Discord account to your JBuddy')
    .addStringOption((o) =>
      o.setName('code').setDescription('The Discord code shown in the JBuddys game').setRequired(true).setMaxLength(64),
    ),
  new SlashCommandBuilder().setName('unlink').setDescription('Stop JBuddyX tracking and delete your JBuddyX data'),
  new SlashCommandBuilder().setName('checkin').setDescription('Daily check-in for your JBuddy'),
  new SlashCommandBuilder().setName('tasks').setDescription('See your JBuddys tasks and progress'),
  new SlashCommandBuilder().setName('jbuddy').setDescription('See your rays and how close you are to premium rays'),
  new SlashCommandBuilder().setName('leaderboard').setDescription('Top JBuddys players by tasks completed'),
].map((c) => c.toJSON());

const NOT_LINKED = 'You are not linked yet. Open the JBuddys game on Rezona, copy your Discord code and use `/link`.';

export function completionLine(c, mention = 'You') {
  const premium = c.premiumRays ? ` and **${c.premiumRays} premium rays**` : '';
  return `${mention} completed **${c.title}**: +${c.blueRays} blue rays${premium}.`;
}

export async function handleCommand(name, ctx) {
  const { userId, userName, channelId, options = {}, now = Date.now(), engine, store, api, antispam } = ctx;

  switch (name) {
    case 'link': {
      const code = String(options.code || '').trim();
      if (!code) return { content: 'Please add the code from the JBuddys game.', ephemeral: true };
      const r = await api.verifyLink(code, userId, userName);
      if (!r.ok) {
        const why = r.reason === 'api-unreachable' ? 'The JBuddys server did not answer. Try again in a minute.' : 'That code is not valid.';
        return { content: why, ephemeral: true };
      }
      store.linkPlayer(userId, r.ownerName, r.verified, now);
      const who = r.ownerName ? ` to **${r.ownerName}**'s JBuddy` : '';
      const test = r.verified ? '' : ' (test mode: not verified with the JBuddys server yet)';
      return {
        content: `Linked${who}${test}. JBuddyX now counts your JBuddys tasks here. Use \`/tasks\` to see them, or \`/unlink\` to stop.`,
        ephemeral: true,
      };
    }

    case 'unlink': {
      if (!store.getPlayer(userId)) return { content: NOT_LINKED, ephemeral: true };
      store.unlinkPlayer(userId);
      antispam?.forget(userId);
      return { content: 'Unlinked. JBuddyX stopped counting your activity and deleted your JBuddyX data.', ephemeral: true };
    }

    case 'checkin': {
      const r = engine.checkin(userId, channelId, now);
      if (r.ok) return { content: completionLine(r.completion), ephemeral: false };
      if (r.reason === 'not-linked') return { content: NOT_LINKED, ephemeral: true };
      if (r.reason === 'wrong-channel') return { content: 'Use `/checkin` in the JBuddys channel.', ephemeral: true };
      return { content: 'You already checked in today. Come back tomorrow.', ephemeral: true };
    }

    case 'tasks': {
      const s = engine.status(userId, now);
      if (!s) return { content: NOT_LINKED, ephemeral: true };
      const lines = s.tasks.map((t) => {
        const how = t.how.replace('{goal}', String(t.goal));
        const state = t.done ? 'done' : `${t.count}/${t.goal}`;
        const when = t.period === 'week' ? 'this week' : 'today';
        return `- **${t.title}** (${when}, ${state}, +${t.blueRays} blue rays): ${how}`;
      });
      return { content: ['**Your JBuddys tasks on Discord**', ...lines].join('\n'), ephemeral: true };
    }

    case 'jbuddy': {
      const s = engine.status(userId, now);
      if (!s) return { content: NOT_LINKED, ephemeral: true };
      const p = s.player;
      const next = s.nextPremiumIn === null ? '' : `\nNext premium rays in **${s.nextPremiumIn}** tasks.`;
      return {
        content: `**${p.owner_name || userName}**\nBlue rays: **${p.blue_rays}**\nPremium rays: **${p.premium_rays}**\nTasks done on Discord: **${p.tasks_total}**${next}`,
        ephemeral: true,
      };
    }

    case 'leaderboard': {
      const rows = store.leaderboard(10);
      if (rows.length === 0) return { content: 'No JBuddys tasks completed yet.', ephemeral: false };
      const lines = rows.map((r, i) => `${i + 1}. <@${r.discord_id}>: ${r.tasks_total} tasks, ${r.blue_rays} blue rays`);
      return { content: ['**JBuddys leaderboard**', ...lines].join('\n'), ephemeral: false };
    }

    default:
      return { content: 'Unknown command.', ephemeral: true };
  }
}
