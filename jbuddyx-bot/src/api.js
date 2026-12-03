// Conexión opcional con tu base de datos de JBuddys (la que hacés vos).
// Si JBUDDYS_API_URL está vacío, el bot funciona en modo prueba: vincula sin verificar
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

  return {
    enabled,

    // Verifica el código de vinculación que muestra el juego JBuddys.
    // Respuesta esperada de tu API: { ok: true, ownerName: "nombre" } o { ok: false, error: "invalid-code" }.
    async verifyLink(code, discordId, discordName) {
      if (!enabled) return { ok: true, ownerName: null, verified: false };
      try {
        const r = await post('/discord/link', { code, discordId, discordName });
        if (r.ok && r.data.ok !== false) return { ok: true, ownerName: r.data.ownerName || null, verified: true };
        return { ok: false, reason: r.data.error || `http-${r.status}` };
      } catch (err) {
        return { ok: false, reason: 'api-unreachable' };
      }
    },

    // Avisa a tu API que alguien completó una tarea en Discord (para sumar los rayos en su JBuddy).
    async reportCompletion(completion) {
      if (!enabled) return true;
      try {
        const r = await post('/discord/task-completed', {
          completionId: completion.id,
          discordId: completion.discord_id,
          taskId: completion.task_id,
          periodKey: completion.period_key,
          blueRays: completion.blue_rays,
          premiumRays: completion.premium_rays,
          at: completion.at,
        });
        return r.ok;
      } catch {
        return false;
      }
    },
  };
}
