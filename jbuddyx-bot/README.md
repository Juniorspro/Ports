# JBuddyX

Bot de Discord para el evento JBuddys en el servidor de Rezona. Cuenta las tareas de los jugadores
en Discord y les da **rayos azules**, y cada 30 tareas, **3 rayos premium**.

## Qué hace

| Tarea | Dónde | Cada cuánto | Rayos azules (por defecto) |
| --- | --- | --- | --- |
| Mandar 20 mensajes de verdad | Cualquier canal (o los que elijas) | Diaria | 10 |
| `/checkin` | Canal de JBuddys | Diaria | 5 |
| Publicar una captura de tu JBuddy | Canal de JBuddys | Semanal | 30 |
| Compartir un link de algo hecho en Rezona | Canal de JBuddys | Semanal | 30 |

Todos los números se cambian en el `.env`, sin tocar el código.

**Filtro contra spam** (para que no llenen el Discord de Rezona): un mensaje cuenta solo si tiene al menos
8 letras, no es una letra repetida, no es igual al anterior y pasaron 30 segundos desde el último que contó.
Además hay un tope de 200 mensajes contados por día.

**Comandos:**

| Comando | Qué hace |
| --- | --- |
| `/link código` | Vincula tu Discord con tu JBuddy (el código lo muestra el juego JBuddys) |
| `/tasks` | Tus tareas de hoy y de la semana, con el progreso |
| `/jbuddy` | Tus rayos y cuántas tareas faltan para los premium |
| `/checkin` | El check-in diario |
| `/leaderboard` | Los 10 que más tareas completaron |
| `/unlink` | Deja de contarte y borra tus datos del bot |

## Privacidad

- Solo cuenta a quienes usan `/link`. A los demás miembros no los mira.
- **Nunca guarda el texto de los mensajes.** Para detectar mensajes repetidos usa una huella corta, solo en memoria.
- `/unlink` borra todo lo de esa persona.
- Conviene sumar una línea en las reglas del canal de JBuddys explicando esto.

## 1. Crear el bot en Discord

1. Entrá a <https://discord.com/developers/applications> → **New Application** → nombre `JBuddyX`.
2. En **Bot**: copiá el **token** (va en el `.env`, nunca en un chat ni en el repo) y activá
   **Message Content Intent**. Sin esa opción el bot no puede revisar los mensajes contra el spam.
3. En **OAuth2 → URL Generator**: marcá `bot` y `applications.commands`, y estos tres permisos:
   *View Channels*, *Send Messages* y *Read Message History*. No necesita más.
4. Copiá el link que se genera y pasáselo al equipo de comunidad de Rezona: son ellos los que lo agregan al servidor.

## 2. Configurar

```bash
cp .env.example .env
```

Completá en el `.env`:

- `DISCORD_TOKEN`: el token del paso 1.
- `DISCORD_CLIENT_ID`: el *Application ID* (en **General Information**).
- `DISCORD_GUILD_ID` y `JBUDDYS_CHANNEL_ID`: activá el modo desarrollador en Discord
  (Ajustes → Avanzado), clic derecho en el servidor y en el canal → **Copiar ID**.
- `RESET_UTC_OFFSET_MINUTES`: a qué hora se reinicia el día (0 = medianoche UTC, 480 = Hong Kong).

## 3. Correr

Necesita **Node 22.5 o más nuevo** (usa la base de datos SQLite que ya viene con Node).

```bash
npm install
npm run register   # registra los comandos en el servidor (una vez, o cuando cambien)
npm start          # prende el bot
npm test           # corre las pruebas
```

## 4. Dejarlo prendido 24/7

El bot tiene que estar siempre conectado a Discord, así que necesita una compu o servidor prendido todo el tiempo:

- **Para probar:** tu propia compu con `npm start`.
- **Para el lanzamiento:** un servidor chico (VPS) o un servicio que corra procesos de Node siempre
  prendidos (Railway, Render como *Background Worker*, Fly.io). Cloudflare Workers **no** sirve para esto,
  porque no mantiene la conexión abierta con Discord.
- La base de datos queda en `data/jbuddyx.db`: el servidor que elijas tiene que guardar ese archivo
  entre reinicios (un disco persistente).

## 5. Conectarlo con tu base de datos de JBuddys

Mientras `JBUDDYS_API_URL` esté vacío, el bot funciona en **modo prueba**: `/link` acepta cualquier código
sin verificarlo y todo queda guardado solo en el bot. Cuando tengas tu base de datos, completá
`JBUDDYS_API_URL` y `JBUDDYS_API_KEY`, y tu API tiene que responder estos dos llamados
(el bot manda la clave como `Authorization: Bearer <JBUDDYS_API_KEY>`):

**`POST /discord/link`**: verifica el código de vinculación que muestra el juego.

```json
// el bot manda
{ "code": "AB12CD", "discordId": "123456789", "discordName": "junior" }
// tu API responde
{ "ok": true, "ownerName": "Junior" }        // código válido
{ "ok": false, "error": "invalid-code" }     // código inválido (con estado 400)
```

**`POST /discord/task-completed`**: avisa que alguien completó una tarea, para sumar los rayos en su JBuddy.

```json
{
  "completionId": 42,
  "discordId": "123456789",
  "taskId": "daily_messages",
  "periodKey": "2026-12-03",
  "blueRays": 10,
  "premiumRays": 0,
  "at": 1796290000000
}
```

Si tu API no responde, el bot guarda las tareas pendientes y las vuelve a mandar cada minuto.
Usá `completionId` para no sumar dos veces la misma tarea.

> Los rayos premium que calcula el bot cuentan solo las tareas de Discord. Si el total de 30 tareas
> tiene que sumar también las de Rezona, conviene que ese cálculo lo haga tu base de datos.

## Archivos

| Archivo | Para qué |
| --- | --- |
| `src/index.js` | Arranca el bot y conecta los eventos de Discord |
| `src/engine.js` | Decide qué tareas avanzan o se completan |
| `src/antispam.js` | Filtro contra spam |
| `src/store.js` | Base de datos SQLite del bot |
| `src/api.js` | Conexión con tu base de datos de JBuddys |
| `src/commands.js` | Comandos y sus respuestas |
| `src/config.js` | Tareas, rayos y ajustes (desde el `.env`) |
| `scripts/register-commands.js` | Registra los comandos en el servidor |
| `test/` | Pruebas (`npm test`) |
