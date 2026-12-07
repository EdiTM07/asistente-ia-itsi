import { UpstreamError } from '../../../core/errors/index.js';

/**
 * Executes an async call across an ordered list of candidates (e.g. primary model → fallback model).
 * Returns the first successful result along with whether a fallback candidate was used.
 * @template TItem, TResult
 * @param {TItem[]} candidates
 * @param {(candidate: TItem, index: number) => Promise<TResult>} callFn
 * @param {{ onFallback?: (err: unknown, failedCandidate: TItem, nextCandidate: TItem) => void }} [options]
 * @returns {Promise<{ result: TResult, candidate: TItem, usedFallback: boolean, index: number }>}
 */
export async function fallbackChain(candidates, callFn, { onFallback } = {}) {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    throw new UpstreamError('No hay modelos de IA configurados para procesar la solicitud.');
  }

  let lastError;
  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    try {
      const result = await callFn(candidate, index);
      return {
        result,
        candidate,
        usedFallback: index > 0,
        index,
      };
    } catch (err) {
      lastError = err;
      const nextCandidate = candidates[index + 1];
      if (nextCandidate !== undefined && onFallback) {
        onFallback(err, candidate, nextCandidate);
      }
    }
  }

  throw lastError;
}
