// Proveedores de IA para /ask. Cada uno devuelve `complete({ system, question })` -> texto.
//   cloudflare: Workers AI (tiene una cuota gratis por día). Necesita CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN.

const CLOUDFLARE_DEFAULT_MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8';

export function cloudflareProvider({ accountId, apiToken, model = CLOUDFLARE_DEFAULT_MODEL, fetchImpl = globalThis.fetch }) {
  if (!accountId || !apiToken) throw new Error('Para AI_PROVIDER=cloudflare faltan CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN.');
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${model}`;
  return async function complete({ system, question }) {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiToken}` },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: question },
        ],
        max_tokens: 400,
      }),
      signal: AbortSignal.timeout(20000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
      const why = (data.errors && data.errors[0] && data.errors[0].message) || `http-${res.status}`;
      throw new Error(`Workers AI: ${why}`);
    }
    return data.result && typeof data.result.response === 'string' ? data.result.response : '';
  };
}

export function createProvider(ai, fetchImpl = globalThis.fetch) {
  switch (ai.provider) {
    case 'cloudflare':
      return cloudflareProvider({
        accountId: ai.cloudflareAccountId,
        apiToken: ai.cloudflareApiToken,
        model: ai.model || CLOUDFLARE_DEFAULT_MODEL,
        fetchImpl,
      });
    default:
      throw new Error(`AI_PROVIDER "${ai.provider}" no existe. Opciones: cloudflare.`);
  }
}
