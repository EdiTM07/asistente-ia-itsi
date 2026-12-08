const DEFAULT_TIMEOUT_MS = 8000;

/**
 * Creates a webhook notifier adapter sending JSON POST requests with `X-API-KEY` header
 * and an explicit timeout (default 8s). Never throws unhandled errors; returns `{ ok, status?, error? }`.
 * @param {{
 *   defaultUrl?: string,
 *   defaultSecret?: string,
 *   defaultTimeoutMs?: number,
 *   fetchImpl?: typeof fetch
 * }} [config]
 * @returns {import('../../core/ports/notifier.port.js').Notifier}
 */
export function createWebhookNotifierAdapter({
  defaultUrl = '',
  defaultSecret = '',
  defaultTimeoutMs = DEFAULT_TIMEOUT_MS,
  fetchImpl = globalThis.fetch,
} = {}) {
  return {
    async send(payload, options = {}) {
      const targetUrl = (options.url || defaultUrl || '').trim();
      if (!targetUrl) {
        return {
          ok: false,
          error: 'No hay URL de webhook configurada (N8N_WEBHOOK_URL / settings.webhook_url).',
        };
      }

      const secret = options.secret ?? defaultSecret ?? '';
      const timeoutMs = Number(options.timeoutMs || defaultTimeoutMs || DEFAULT_TIMEOUT_MS);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        /** @type {Record<string, string>} */
        const headers = {
          'Content-Type': 'application/json',
        };
        if (secret) {
          headers['X-API-KEY'] = secret;
        }

        const res = await fetchImpl(targetUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (res.ok) {
          return { ok: true, status: res.status };
        }

        const text = await res.text().catch(() => '');
        return {
          ok: false,
          status: res.status,
          error: `Webhook respondió HTTP ${res.status}${text ? `: ${text.slice(0, 160)}` : ''}`,
        };
      } catch (err) {
        const message =
          err?.name === 'AbortError'
            ? `Tiempo de espera agotado (${timeoutMs} ms)`
            : err?.message || 'Error de conexión con el webhook';
        return { ok: false, error: message };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
