import { EMBEDDING_DIMENSIONS } from '../../config/constants.js';
import { UpstreamError } from '../../core/errors/index.js';
import { withRetry } from './resilience/with-retry.js';

const DEFAULT_CONCURRENCY = 3;

/**
 * Validates exact vector dimensionality and returns an L2-normalized copy.
 * @param {unknown} values
 * @param {number} expectedDimensions
 * @returns {number[]}
 */
export function validateAndNormalizeVector(values, expectedDimensions) {
  if (!Array.isArray(values) || values.length !== expectedDimensions) {
    const actual = Array.isArray(values) ? values.length : 'non-array';
    throw new UpstreamError(
      `Dimensión de embedding inválida: se esperaban ${expectedDimensions} valores y se recibieron ${actual}.`,
    );
  }

  let sumSq = 0;
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new UpstreamError('El vector de embedding contiene valores no numéricos.');
    }
    sumSq += v * v;
  }

  if (sumSq === 0) {
    throw new UpstreamError('El vector de embedding devuelto tiene norma cero.');
  }

  const norm = Math.sqrt(sumSq);
  return values.map((v) => v / norm);
}

/**
 * Runs async tasks with bounded concurrency preserving input order.
 * @template T, R
 * @param {T[]} items
 * @param {number} concurrency
 * @param {(item: T, index: number) => Promise<R>} worker
 * @returns {Promise<R[]>}
 */
async function mapWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(items[current], current);
    }
  }

  const workerCount = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return results;
}

/**
 * Creates the Gemini embedding adapter implementing `EmbeddingProvider` (768 dims, normalized, bounded concurrency).
 * @param {{
 *   client: import('@google/genai').GoogleGenAI | null,
 *   modelName: string,
 *   dimensions?: number,
 *   concurrency?: number,
 *   retryOptions?: { retries?: number, baseDelayMs?: number, timeoutMs?: number, sleep?: (ms: number) => Promise<void> }
 * }} deps
 * @returns {import('../../core/ports/embedding-provider.port.js').EmbeddingProvider}
 */
export function createGeminiEmbeddingAdapter({
  client,
  modelName,
  dimensions = EMBEDDING_DIMENSIONS,
  concurrency = DEFAULT_CONCURRENCY,
  retryOptions = {},
}) {
  return {
    dimensions,
    modelName,

    async embed(texts, { taskType }) {
      if (!client) {
        throw new UpstreamError('La clave de API de IA (GEMINI_API_KEY) no está configurada.');
      }
      if (!Array.isArray(texts) || texts.length === 0) {
        return [];
      }

      try {
        return await mapWithConcurrency(texts, concurrency, async (text) => {
          const response = await withRetry(
            () =>
              client.models.embedContent({
                model: modelName,
                contents: text,
                config: {
                  taskType,
                  outputDimensionality: dimensions,
                },
              }),
            {
              retries: 2,
              baseDelayMs: 400,
              timeoutMs: 20_000,
              ...retryOptions,
            },
          );

          const rawValues = response?.embeddings?.[0]?.values ?? response?.embedding?.values;
          return validateAndNormalizeVector(rawValues, dimensions);
        });
      } catch (err) {
        if (err instanceof UpstreamError) {
          throw err;
        }
        throw new UpstreamError(
          'No se pudieron generar los embeddings con el servicio de IA.',
          err,
        );
      }
    },
  };
}
