import { RateLimitedError } from '../../../core/errors/index.js';

const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Creates a strict login attempt tracker keyed by client IP + normalized email.
 * Blocks further attempts with 429 RATE_LIMITED after `maxAttempts` failed logins within `windowMs`.
 * @param {{ maxAttempts?: number, windowMs?: number, now?: () => number }} [options]
 */
export function createLoginRateLimiter({
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
  windowMs = DEFAULT_WINDOW_MS,
  now = () => Date.now(),
} = {}) {
  /** @type {Map<string, { count: number, resetAt: number }>} */
  const attempts = new Map();

  function buildKey(ip, email) {
    const cleanIp = (ip || 'unknown').trim();
    const cleanEmail = (email || '').trim().toLowerCase();
    return `${cleanIp}::${cleanEmail}`;
  }

  function getEntry(key) {
    const current = attempts.get(key);
    if (!current) {
      return null;
    }
    if (current.resetAt <= now()) {
      attempts.delete(key);
      return null;
    }
    return current;
  }

  return {
    /**
     * Checks if the IP+email pair is currently blocked and throws `RateLimitedError` if so.
     * @param {string} ip
     * @param {string} email
     */
    assertAllowed(ip, email) {
      const entry = getEntry(buildKey(ip, email));
      if (entry && entry.count >= maxAttempts) {
        throw new RateLimitedError(
          'Demasiados intentos fallidos de inicio de sesión. Intente nuevamente en 15 minutos.',
        );
      }
    },

    /**
     * Records a failed login attempt for the IP+email pair.
     * @param {string} ip
     * @param {string} email
     */
    recordFailure(ip, email) {
      const key = buildKey(ip, email);
      const entry = getEntry(key);
      if (!entry) {
        attempts.set(key, { count: 1, resetAt: now() + windowMs });
      } else {
        entry.count += 1;
      }
    },

    /**
     * Resets failed attempts after a successful login.
     * @param {string} ip
     * @param {string} email
     */
    recordSuccess(ip, email) {
      attempts.delete(buildKey(ip, email));
    },

    /**
     * Clears all stored counters (for testing).
     */
    reset() {
      attempts.clear();
    },
  };
}

/**
 * Creates a chat rate limiter enforcing max requests per window by client IP and by sessionId.
 * Reads the dynamic limit via `getLimit()` (from `app_settings.rate_limit_chat_per_window`).
 * @param {{ getLimit: () => Promise<number>, windowMs?: number, now?: () => number }} options
 */
export function createChatRateLimiter({
  getLimit,
  windowMs = 10 * 60 * 1000,
  now = () => Date.now(),
}) {
  /** @type {Map<string, { count: number, resetAt: number }>} */
  const buckets = new Map();

  function consumeKey(key, limit) {
    const current = buckets.get(key);
    if (!current || current.resetAt <= now()) {
      buckets.set(key, { count: 1, resetAt: now() + windowMs });
      return true;
    }
    if (current.count >= limit) {
      return false;
    }
    current.count += 1;
    return true;
  }

  return {
    /**
     * Express middleware checking IP and sessionId against the configured chat window limit.
     * @param {import('express').Request} req
     * @param {import('express').Response} _res
     * @param {import('express').NextFunction} next
     */
    async middleware(req, _res, next) {
      try {
        const limit = Math.max(1, Number(await getLimit()) || 20);
        const ip = (req.ip || 'unknown').trim();
        const sessionId =
          typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : 'anon';

        const ipOk = consumeKey(`ip::${ip}`, limit);
        const sessionOk = consumeKey(`session::${sessionId}`, limit);

        if (!ipOk || !sessionOk) {
          return next(
            new RateLimitedError(
              'Has alcanzado el límite temporal de consultas. Por favor intenta nuevamente en unos minutos.',
            ),
          );
        }
        return next();
      } catch (err) {
        return next(err);
      }
    },

    reset() {
      buckets.clear();
    },
  };
}
