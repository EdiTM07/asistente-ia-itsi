const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_BASE_DELAY_MS = 500;

/**
 * Formats an ISO timestamp in `America/Guayaquil` (`-05:00`) for webhook payloads (section 8.5).
 * @param {string | Date} dateInput
 * @returns {string}
 */
function formatGuayaquilIso(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(String(dateInput));
  const shifted = new Date(date.getTime() - 5 * 60 * 60 * 1000);
  return `${shifted.toISOString().slice(0, 19)}-05:00`;
}

/**
 * Default async delay helper.
 * @param {number} ms
 * @returns {Promise<void>}
 */
function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates the notifications service orchestrating webhook delivery with exponential retries.
 * @param {{
 *   notifier: import('../../core/ports/notifier.port.js').Notifier,
 *   settingsService: { getAll: () => Promise<Record<string, unknown>> },
 *   logger: import('pino').Logger,
 *   defaultWebhookUrl?: string,
 *   defaultWebhookSecret?: string,
 *   maxAttempts?: number,
 *   baseDelayMs?: number,
 *   sleep?: (ms: number) => Promise<void>
 * }} deps
 */
export function createNotificationService({
  notifier,
  settingsService,
  logger,
  defaultWebhookUrl = '',
  defaultWebhookSecret = '',
  maxAttempts = DEFAULT_MAX_RETRIES,
  baseDelayMs = DEFAULT_BASE_DELAY_MS,
  sleep = defaultSleep,
}) {
  async function resolveWebhookConfig() {
    const settings = await settingsService.getAll();
    const url = String(settings.webhook_url || '').trim() || defaultWebhookUrl;
    const timeoutMs = Number(settings.webhook_timeout_ms || 8000);
    return { url, secret: defaultWebhookSecret, timeoutMs };
  }

  return {
    /**
     * Sends a ticket notification to the configured webhook with up to `maxAttempts` retries.
     * Calls `onAttempt({ ok, error })` after each attempt so the caller can persist attempt count/state.
     * @param {{
     *   ticket: { ticketCode: string, suggestedArea: string, summary: string, contactName: string | null, contactInfo: string | null, status: string, createdAt: string },
     *   onAttempt?: (res: { ok: boolean, error?: string }) => Promise<void>,
     *   singleAttempt?: boolean
     * }} input
     * @returns {Promise<{ ok: boolean, attempts: number, lastError: string | null }>}
     */
    async notifyTicket({ ticket, onAttempt, singleAttempt = false }) {
      const config = await resolveWebhookConfig();
      const payload = {
        ticket_code: ticket.ticketCode,
        suggested_area: ticket.suggestedArea,
        summary: ticket.summary,
        contact_name: ticket.contactName || '',
        contact_info: ticket.contactInfo || '',
        status: ticket.status,
        created_at: formatGuayaquilIso(ticket.createdAt),
      };

      const limit = singleAttempt ? 1 : Math.max(1, maxAttempts);
      let lastError = null;

      for (let attempt = 1; attempt <= limit; attempt += 1) {
        const result = await notifier.send(payload, config);
        if (onAttempt) {
          await onAttempt({ ok: result.ok, error: result.error });
        }

        if (result.ok) {
          return { ok: true, attempts: attempt, lastError: null };
        }

        lastError = result.error || 'Error desconocido al notificar';
        logger.warn(
          { ticketCode: ticket.ticketCode, attempt, limit, error: lastError },
          'Ticket webhook notification attempt failed',
        );

        if (attempt < limit) {
          await sleep(baseDelayMs * 2 ** (attempt - 1));
        }
      }

      return { ok: false, attempts: limit, lastError };
    },

    /**
     * Sends a synthetic test notification payload to verify n8n webhook connectivity.
     */
    async sendTestNotification() {
      const config = await resolveWebhookConfig();
      const payload = {
        ticket_code: 'ITSI-0000-TEST',
        suggested_area: 'Secretaría',
        summary:
          'Notificación de prueba enviada desde el panel de administración del Asistente ITSI.',
        contact_name: 'Prueba de Sistema',
        contact_info: 'prueba@itsi.edu.ec',
        status: 'abierto',
        created_at: formatGuayaquilIso(new Date()),
        is_test: true,
      };
      return notifier.send(payload, config);
    },
  };
}
