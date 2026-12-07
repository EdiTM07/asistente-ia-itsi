import { createIngestionService } from './ingestion.service.js';

/**
 * Public factory for the `ingestion` module.
 * @param {{ embeddingProvider: import('../../core/ports/embedding-provider.port.js').EmbeddingProvider }} deps
 */
export function createIngestionModule({ embeddingProvider }) {
  const service = createIngestionService({ embeddingProvider });
  return { service };
}
