import { describe, it, expect, vi } from 'vitest';
import { withRetry } from '../../../src/infrastructure/ai/resilience/with-retry.js';
import { fallbackChain } from '../../../src/infrastructure/ai/resilience/fallback-chain.js';

describe('withRetry', () => {
  it('retries on 429 and 503 with exponential backoff and resolves when a retry succeeds', async () => {
    const delays = [];
    const sleep = vi.fn(async (ms) => {
      delays.push(ms);
    });

    const fn = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('rate limited'), { status: 429 }))
      .mockRejectedValueOnce(Object.assign(new Error('unavailable'), { status: 503 }))
      .mockResolvedValueOnce('ok');

    const result = await withRetry(fn, { retries: 2, baseDelayMs: 100, timeoutMs: 5000, sleep });

    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(3);
    expect(delays).toEqual([100, 200]);
  });

  it('does not retry on non-retryable errors like 400', async () => {
    const sleep = vi.fn();
    const fn = vi.fn().mockRejectedValue(Object.assign(new Error('bad request'), { status: 400 }));

    await expect(withRetry(fn, { retries: 2, baseDelayMs: 50, sleep })).rejects.toThrow(
      'bad request',
    );
    expect(fn).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it('retries on timeout and throws when retries are exhausted', async () => {
    const sleep = vi.fn().mockResolvedValue(undefined);
    const fn = vi.fn(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve('late'), 200);
        }),
    );

    await expect(
      withRetry(fn, { retries: 1, baseDelayMs: 10, timeoutMs: 25, sleep }),
    ).rejects.toThrow(/timed out/i);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});

describe('fallbackChain', () => {
  it('falls back to the secondary candidate when primary fails', async () => {
    const onFallback = vi.fn();
    const callFn = vi
      .fn()
      .mockRejectedValueOnce(new Error('primary failed'))
      .mockResolvedValueOnce('fallback-ok');

    const res = await fallbackChain(['primary-model', 'fallback-model'], callFn, { onFallback });

    expect(res).toEqual({
      result: 'fallback-ok',
      candidate: 'fallback-model',
      usedFallback: true,
      index: 1,
    });
    expect(onFallback).toHaveBeenCalledTimes(1);
  });
});
