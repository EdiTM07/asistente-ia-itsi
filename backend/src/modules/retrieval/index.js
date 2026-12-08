import { createRetrievalRepository } from './retrieval.repository.js';
import { createRetrievalService } from './retrieval.service.js';

/**
 * Public factory for the `retrieval` module.
 * @param {{
 *   db: import('pg').Pool,
 *   embeddingProvider: import('../../core/ports/embedding-provider.port.js').EmbeddingProvider,
 *   settingsService: { getAll: () => Promise<Record<string, unknown>> }
 * }} deps
 */
export function createRetrievalModule({ db, embeddingProvider, settingsService }) {
  const retrievalRepository = createRetrievalRepository({ db });
  const service = createRetrievalService({
    retrievalRepository,
    embeddingProvider,
    settingsService,
  });
  return { service };
}
