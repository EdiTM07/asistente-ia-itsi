import { describe, it, expect } from 'vitest';
import { createLoginRateLimiter } from '../../../src/shared/http/middlewares/rate-limiters.js';
import { RateLimitedError } from '../../../src/core/errors/index.js';

describe('createLoginRateLimiter', () => {
  it('blocks after maxAttempts failures and resets after success or window expiry', () => {
    let currentTime = 1000;
    const limiter = createLoginRateLimiter({
      maxAttempts: 5,
      windowMs: 60_000,
      now: () => currentTime,
    });

    for (let i = 0; i < 5; i += 1) {
      expect(() => limiter.assertAllowed('127.0.0.1', 'admin@itsi.edu.ec')).not.toThrow();
      limiter.recordFailure('127.0.0.1', 'ADMIN@itsi.edu.ec');
    }

    expect(() => limiter.assertAllowed('127.0.0.1', 'admin@itsi.edu.ec')).toThrow(RateLimitedError);

    // Different email is unaffected
    expect(() => limiter.assertAllowed('127.0.0.1', 'other@itsi.edu.ec')).not.toThrow();

    // Window expires -> allowed again
    currentTime += 61_000;
    expect(() => limiter.assertAllowed('127.0.0.1', 'admin@itsi.edu.ec')).not.toThrow();

    // Record failure then success -> resets counter
    limiter.recordFailure('127.0.0.1', 'admin@itsi.edu.ec');
    limiter.recordSuccess('127.0.0.1', 'admin@itsi.edu.ec');
    for (let i = 0; i < 5; i += 1) {
      expect(() => limiter.assertAllowed('127.0.0.1', 'admin@itsi.edu.ec')).not.toThrow();
      limiter.recordFailure('127.0.0.1', 'admin@itsi.edu.ec');
    }
  });
});
