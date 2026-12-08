import { describe, it, expect, vi } from 'vitest';
import { createWebhookNotifierAdapter } from '../../../src/infrastructure/notifications/webhook-notifier.adapter.js';

describe('createWebhookNotifierAdapter', () => {
  it('sends JSON POST with X-API-KEY header and returns ok=true on 2xx', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    });
    const notifier = createWebhookNotifierAdapter({
      defaultUrl: 'http://n8n:5678/webhook/itsi-ticket',
      defaultSecret: 'secret-123',
      fetchImpl,
    });

    const res = await notifier.send({ ticket_code: 'ITSI-2026-0001' });
    expect(res).toEqual({ ok: true, status: 200 });
    expect(fetchImpl).toHaveBeenCalledWith(
      'http://n8n:5678/webhook/itsi-ticket',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': 'secret-123',
        },
      }),
    );
  });

  it('returns ok=false with descriptive error on HTTP 500 or missing URL', async () => {
    const noUrl = createWebhookNotifierAdapter({});
    const noUrlRes = await noUrl.send({ ticket_code: 'ITSI-2026-0001' });
    expect(noUrlRes.ok).toBe(false);
    expect(noUrlRes.error).toMatch(/URL de webhook/);

    const failFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => 'Internal error',
    });
    const failing = createWebhookNotifierAdapter({
      defaultUrl: 'http://n8n:5678/webhook/itsi-ticket',
      fetchImpl: failFetch,
    });
    const failRes = await failing.send({ ticket_code: 'ITSI-2026-0001' });
    expect(failRes.ok).toBe(false);
    expect(failRes.status).toBe(500);
    expect(failRes.error).toContain('HTTP 500');
  });
});
