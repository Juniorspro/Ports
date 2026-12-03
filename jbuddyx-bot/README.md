# JBuddyX

Bot de Discord para el evento JBuddys en el servidor de Rezona. Cuenta los mensajes y las misiones
de los jugadores en Discord y les da **rayos azules**, y cada 30 misiones, **3 rayos premium**.

## Cómo se registra un jugador

1. En **JBuddys** (en Rezona), toca **Misión de Discord** y el juego le da un código.
2. En el servidor de Discord escribe `/jxb código`.
3. El bot verifica el código con tu fuente de datos y lo registra. Desde ahí cuenta sus mensajes y misiones.

Nadie se cuenta sin registrarse. Si alguien prueba 5 códigos malos, tiene que esperar 15 minutos.

## Misiones por defecto

| Misión | Dónde | Cada cuánto | Rayos azules |
| --- | --- | --- | --- |
| Mandar 20 mensajes de verdad | Cualquier canal (o los que elijas) | Diaria | 10 |
| `/checkin` | Canal de JBuddys | Diaria | 5 |
| Publicar una captura de tu JBuddy | Canal de JBuddys | Semanal | 30 |
| Compartir un link de algo hecho en Rezona | Canal de JBuddys | Semanal | 30 |

Todos los números se cambian en el `.env`, sin tocar el código. Para usar tu propia lista,
mirá [Tu lista de misiones](#tu-lista-de-misiones).

**Mensajes:** el bot cuenta cuántos mensajes de verdad manda cada jugador registrado: hoy, esta semana y en total.
Se ven con `/jbuddy` y se mandan a tu fuente de datos cada minuto.

**Filtro contra spam** (para que no llenen el Discord de Rezona): un mensaje cuenta solo si tiene al menos
8 letras, no es una letra repetida, no es igual al anterior y pasaron 30 segundos desde el último que contó.
Además hay un tope de 200 mensajes contados por persona por día.

**Comandos:**

| Comando | Qué hace |
| --- | --- |
| `/jxb código` | Te registra con el código de JBuddys (Misión de Discord) |
| `/tasks` | Tus misiones de Discord, con el progreso |
| `/jbuddy` | Tus mensajes (hoy, semana, total), tus rayos y cuántas misiones faltan para los premium |
| `/checkin` | El check-in diario |
| `/leaderboard` | Los 10 que más misiones completaron |
| `/unlink` | Deja de contarte y borra tus datos del bot |
| `/ask pregunta` | Le preguntás cualquier cosa sobre JBuddys y contesta con el lore (también si lo mencionás en el canal de JBuddys) |

## Privacidad

- Solo cuenta a quienes se registran con `/jxb`. A los demás miembros no los mira.
- El código se escribe en un comando de barra: nadie más del canal lo ve.
- **Nunca guarda el texto de los mensajes.** Para detectar mensajes repetidos usa una huella corta, solo en memoria.
- `/unlink` borra todo lo de esa persona.
- `/ask` manda la pregunta al proveedor de IA (Cloudflare Workers AI) para contestarla. No se guardan preguntas ni respuestas.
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

## 5. Conectarlo con tu fuente de datos de JBuddys

Mientras `JBUDDYS_API_URL` esté vacío, el bot funciona en **modo prueba**: `/jxb` acepta cualquier código
sin verificarlo y todo queda guardado solo en el bot. Cuando tengas tu fuente de datos, completá
`JBUDDYS_API_URL` y `JBUDDYS_API_KEY`, y tu API tiene que responder estos cuatro llamados
(el bot manda la clave como `Authorization: Bearer <JBUDDYS_API_KEY>`):

**`POST /discord/register`**: verifica el código que dio JBuddys al tocar *Misión de Discord*.

```json
// el bot manda
{ "code": "AB12CD", "discordId": "123456789", "discordName": "junior" }
// tu API responde
{ "ok": true, "ownerName": "Junior" }          // código bueno: queda registrado
{ "ok": false, "error": "invalid-code" }       // no existe (con estado 400)
{ "ok": false, "error": "used-code" }          // ya se usó
{ "ok": false, "error": "expired-code" }       // venció
{ "ok": false, "error": "already-linked" }     // esa cuenta de JBuddys ya tiene otro Discord
```

Conviene que cada código sirva **una sola vez** y venza en unos minutos.

**`POST /discord/unregister`**: alguien usó `/unlink`. El bot manda `{ "discordId": "123456789" }`.

**`POST /discord/activity`**: cada minuto, cuántos mensajes lleva cada jugador que escribió.

```json
{
  "day": "2026-12-03",
  "players": [
    { "discordId": "123456789", "messagesToday": 12, "messagesWeek": 40, "messagesTotal": 310 }
  ]
}
```

Son totales, no sumas: si llega dos veces lo mismo, solo hay que guardar el último valor.

**`POST /discord/task-completed`**: avisa que alguien completó una misión, para sumar los rayos en su JBuddy.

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

> Los rayos premium que calcula el bot cuentan solo las misiones de Discord. Si el total de 30 misiones
> tiene que sumar también las de Rezona, conviene que ese cálculo lo haga tu fuente de datos.

## /ask: preguntas sobre el lore

JBuddyX contesta preguntas sobre JBuddys usando **solo** lo que está en el lore. Si algo no está, dice que no lo sabe.

1. Copiá `lore.example.md` como `lore.md` y completalo (o poné el texto en `LORE_TEXT`).
   `lore.md` no se sube al repo: todo lo que pongas ahí el bot se lo puede contar a cualquiera del servidor.
2. En Cloudflare: **My Profile → API Tokens → Create Token**, con permiso *Workers AI*. Copiá también tu *Account ID*.
3. En el `.env`: `AI_PROVIDER=cloudflare`, `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_API_TOKEN`.
4. `npm run register` (para que aparezca `/ask`) y `npm start`.

La cuota gratis de Workers AI es de 10.000 *neurons* por día: alcanza para unas cuantas centenas de preguntas cortas.
Por eso hay límites: 5 preguntas cada 10 minutos por persona y 300 por día en total (se cambian en el `.env`).
En el canal de JBuddys la respuesta es pública; en otros canales la ve solo quien preguntó.

## Tu lista de misiones

Las misiones se pueden poner en un archivo JSON, sin tocar el código: copiá `missions.example.json`,
cambialo y poné su ruta en `MISSIONS_FILE` en el `.env`. Cada misión tiene:

| Campo | Qué es |
| --- | --- |
| `id` | Nombre interno, en minúsculas y con `_` (llega a tu API como `taskId`) |
| `type` | `messages` (mandar mensajes), `checkin`, `image` (imagen en el canal de JBuddys) o `rezona_link` (link de rezona.ai en el canal de JBuddys) |
| `period` | `day`, `week` u `once` (una sola vez) |
| `goal` | Cuántas veces hay que hacerla |
| `blueRays` | Rayos azules que da |
| `title` y `how` | Lo que ve el jugador en `/tasks` (`{goal}` se reemplaza por la meta) |

Si el archivo tiene un error, el bot no arranca y dice qué misión está mal.

## Archivos

| Archivo | Para qué |
| --- | --- |
| `src/index.js` | Arranca el bot y conecta los eventos de Discord |
| `src/engine.js` | Cuenta los mensajes y decide qué misiones avanzan o se completan |
| `src/attempts.js` | Frena a quien prueba códigos al azar en `/jxb` |
| `src/assistant.js` | `/ask`: arma el prompt con el lore, recorta la respuesta y pone los límites |
| `src/ai-providers.js` | Proveedores de IA (por ahora Cloudflare Workers AI) |
| `lore.example.md` | Plantilla del lore |
| `src/antispam.js` | Filtro contra spam |
| `src/store.js` | Base de datos SQLite del bot |
| `src/api.js` | Conexión con tu base de datos de JBuddys |
| `src/commands.js` | Comandos y sus respuestas |
| `src/config.js` | Misiones, rayos y ajustes (desde el `.env` o `MISSIONS_FILE`) |
| `missions.example.json` | Ejemplo de lista de misiones |
| `scripts/register-commands.js` | Registra los comandos en el servidor |
| `test/` | Pruebas (`npm test`) |
