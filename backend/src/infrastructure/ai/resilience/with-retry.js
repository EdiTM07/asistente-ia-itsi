/**
 * Extracts an HTTP status code from an arbitrary SDK or network error.
 * @param {unknown} err
 * @returns {number | null}
 */
function getStatusCode(err) {
  if (!err || typeof err !== 'object') {
    return null;
  }
  const candidate = /** @type {{ status?: unknown, statusCode?: unknown }} */ (err);
  if (typeof candidate.status === 'number') {
    return candidate.status;
  }
  if (typeof candidate.statusCode === 'number') {
    return candidate.statusCode;
  }
  return null;
}

/**
 * Determines whether an error should be retried based on HTTP status or timeout.
 * @param {unknown} err
 * @param {number[]} retryOn
 * @returns {boolean}
 */
function isRetryableError(err, retryOn) {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const e = /** @type {{ name?: string, code?: string }} */ (err);
  if (e.name === 'TimeoutError' || e.code === 'TIMEOUT' || e.code === 'ETIMEDOUT') {
    return true;
  }
  const status = getStatusCode(err);
  return status !== null && retryOn.includes(status);
}

/**
 * Runs a promise-returning function with an explicit timeout.
 * @template T
 * @param {() => Promise<T>} fn
 * @param {number} timeoutMs
 * @returns {Promise<T>}
 */
async function runWithTimeout(fn, timeoutMs) {
  if (!timeoutMs || timeoutMs <= 0) {
    return fn();
  }
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error(`Operation timed out after ${timeoutMs}ms`);
      err.name = 'TimeoutError';
      reject(err);
    }, timeoutMs);
  });

  try {
    return await Promise.race([fn(), timeoutPromise]);
  } finally {
    clearTimeout(timerId);
  }
}

/**
 * Default async sleep helper.
 * @param {number} ms
 * @returns {Promise<void>}
 */
function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retries an async operation with exponential backoff on retryable errors (default 429, 503, timeout).
 * @template T
 * @param {() => Promise<T>} fn
 * @param {{ retries?: number, baseDelayMs?: number, timeoutMs?: number, retryOn?: number[], sleep?: (ms: number) => Promise<void> }} [options]
 * @returns {Promise<T>}
 */
export async function withRetry(
  fn,
  {
    retries = 2,
    baseDelayMs = 400,
    timeoutMs = 20_000,
    retryOn = [429, 503],
    sleep = defaultSleep,
  } = {},
) {
  let attempt = 0;
  for (;;) {
    try {
      return await runWithTimeout(fn, timeoutMs);
    } catch (err) {
      if (attempt >= retries || !isRetryableError(err, retryOn)) {
        throw err;
      }
      const delayMs = baseDelayMs * 2 ** attempt;
      attempt += 1;
      await sleep(delayMs);
    }
  }
}
