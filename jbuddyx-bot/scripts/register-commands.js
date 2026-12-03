// Registra los comandos de barra en el servidor de Rezona. Se corre una vez (y cada vez que cambien los comandos).

import { REST, Routes } from 'discord.js';
import { loadConfig } from '../src/config.js';
import { commandData } from '../src/commands.js';

const config = loadConfig();
for (const key of ['token', 'clientId', 'guildId']) {
  if (!config[key]) {
    console.error(`Falta ${key} en el .env (DISCORD_TOKEN, DISCORD_CLIENT_ID y DISCORD_GUILD_ID).`);
    process.exit(1);
  }
}

const rest = new REST().setToken(config.token);
await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body: commandData });
console.log(`Listo: ${commandData.length} comandos registrados en el servidor.`);
