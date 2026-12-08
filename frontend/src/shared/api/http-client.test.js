import { describe, it, expect, vi } from 'vitest';
import { createHttpClient, onApiUnauthorized } from './http-client.js';
import { ApiError } from './api-error.js';

describe('httpClient', () => {
  it('sends credentials=include and adds X-Requested-With header on mutating requests', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });
    const client = createHttpClient({ baseUrl: '/api/v1', fetchImpl });

    const res = await client.post('/admin/settings', { similarity_threshold: 0.6 });

    expect(res).toEqual({ ok: true });
    expect(fetchImpl).toHaveBeenCalledWith(
      '/api/v1/admin/settings',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        }),
      }),
    );
  });

  it('parses section 8.1 error envelopes into ApiError and notifies listeners on 401', async () => {
    const on401 = vi.fn();
    const unsub = onApiUnauthorized(on401);

    const fetchImpl = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Sesión expirada.',
          requestId: 'req-123',
        },
      }),
    });
    const client = createHttpClient({ baseUrl: '/api/v1', fetchImpl });

    try {
      await expect(client.get('/admin/tickets')).rejects.toMatchObject({
        name: 'ApiError',
        status: 401,
        code: 'UNAUTHENTICATED',
        message: 'Sesión expirada.',
        requestId: 'req-123',
      });
      expect(on401).toHaveBeenCalledTimes(1);
    } finally {
      unsub();
    }
  });

  it('throws ApiError with NETWORK_ERROR when fetch rejects', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const client = createHttpClient({ baseUrl: '/api/v1', fetchImpl });

    await expect(client.get('/health')).rejects.toBeInstanceOf(ApiError);
  });
});
