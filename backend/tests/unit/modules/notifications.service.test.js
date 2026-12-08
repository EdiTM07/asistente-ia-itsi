import { describe, it, expect, vi } from 'vitest';
import { createNotificationService } from '../../../src/modules/notifications/notification.service.js';
import { createLogger } from '../../../src/infrastructure/logger/logger.js';

describe('notification.service', () => {
  it('retries up to 3 times with backoff and stops once delivery succeeds', async () => {
    const delays = [];
    const notifier = {
      send: vi
        .fn()
        .mockResolvedValueOnce({ ok: false, error: 'timeout' })
        .mockResolvedValueOnce({ ok: true, status: 200 }),
    };
    const settingsService = {
      getAll: vi.fn().mockResolvedValue({
        webhook_url: 'http://n8n:5678/webhook/itsi-ticket',
        webhook_timeout_ms: 8000,
      }),
    };
    const onAttempt = vi.fn().mockResolvedValue(undefined);

    const service = createNotificationService({
      notifier,
      settingsService,
      logger: createLogger({ nodeEnv: 'test' }),
      maxAttempts: 3,
      baseDelayMs: 50,
      sleep: async (ms) => {
        delays.push(ms);
      },
    });

    const result = await service.notifyTicket({
      ticket: {
        ticketCode: 'ITSI-2026-0001',
        suggestedArea: 'Secretaría',
        summary: 'Consulta de matrícula',
        contactName: 'Ana',
        contactInfo: 'ana@itsi.edu.ec',
        status: 'abierto',
        createdAt: '2026-12-07T18:00:00.000Z',
      },
      onAttempt,
    });

    expect(result).toEqual({ ok: true, attempts: 2, lastError: null });
    expect(onAttempt).toHaveBeenCalledTimes(2);
    expect(delays).toEqual([50]);
  });
});
