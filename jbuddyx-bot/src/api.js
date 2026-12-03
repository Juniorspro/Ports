// Conexión con tu fuente de datos de JBuddys (la que hacés vos).
// Si JBUDDYS_API_URL está vacío, el bot funciona en modo prueba: acepta cualquier código sin verificarlo
// y deja todo guardado en su SQLite hasta que conectes la API.

export function createApi({ url = '', key = '', fetchImpl = globalThis.fetch } = {}) {
  const enabled = Boolean(url);

  async function post(path, body) {
    const res = await fetchImpl(url + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  // Manda algo y devuelve true si tu API respondió bien (sin modo prueba ni reintentos).
  async function send(path, body) {
    if (!enabled) return true;
    try {
      return (await post(path, body)).ok;
    } catch {
      return false;
    }
  }

  return {
    enabled,

    // Verifica el código que da JBuddys en Rezona al tocar "misión de Discord".
    // Tu API responde { ok: true, ownerName } o { ok: false, error: "invalid-code" | "used-code" | "expired-code" | "already-linked" }.
    async register(code, discordId, discordName) {
      if (!enabled) return { ok: true, ownerName: null, verified: false };
      try {
        const r = await post('/discord/register', { code, discordId, discordName });
        if (r.ok && r.data.ok !== false) return { ok: true, ownerName: r.data.ownerName || null, verified: true };
        return { ok: false, reason: r.data.error || `http-${r.status}` };
      } catch {
        return { ok: false, reason: 'api-unreachable' };
      }
    },

    // Avisa que alguien usó /unlink, para que tu fuente de datos lo desvincule también.
    unregister: (discordId) => send('/discord/unregister', { discordId }),

    // Avisa que alguien completó una misión en Discord (para sumar los rayos en su JBuddy).
    reportCompletion: (c) =>
      send('/discord/task-completed', {
        completionId: c.id,
        discordId: c.discord_id,
        taskId: c.task_id,
        periodKey: c.period_key,
        blueRays: c.blue_rays,
        premiumRays: c.premium_rays,
        at: c.at,
      }),

    // Manda cuántos mensajes lleva cada jugador que escribió desde el último envío.
    reportActivity: (activity) => send('/discord/activity', activity),
  };
}
