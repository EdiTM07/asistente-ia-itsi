import { createIngestionService } from './ingestion.service.js';
import { createBulkRepository } from './bulk.repository.js';
import { createBulkService } from './bulk.service.js';
import { createBulkController } from './bulk.controller.js';
import { createBulkRouter } from './bulk.routes.js';

/**
 * Public factory for the `ingestion` module (single extraction/chunking + bulk batch orchestration).
 * @param {{
 *   embeddingProvider: import('../../core/ports/embedding-provider.port.js').EmbeddingProvider,
 *   db?: import('pg').Pool,
 *   fileStorage?: import('../../core/ports/file-storage.port.js').FileStorage,
 *   jobQueue?: { enqueue: (name: string, run: () => Promise<void>) => void },
 *   auditService?: { record: (entry: object) => Promise<void> },
 *   logger?: import('pino').Logger,
 *   adminMiddlewares?: import('express').RequestHandler[],
 *   maxUploadMb?: number
 * }} deps
 */
export function createIngestionModule({ embeddingProvider, llmProvider = null }) {
  const service = createIngestionService({ embeddingProvider, llmProvider });

  /**
   * Wires bulk batch routes and service once `documentsService` is available in `container.js`.
   */
  function createBulk({
    db,
    documentsService,
    fileStorage,
    jobQueue,
    auditService,
    logger,
    adminMiddlewares = [],
    maxUploadMb = 20,
  }) {
    const bulkRepository = createBulkRepository({ db });
    const bulkService = createBulkService({
      bulkRepository,
      ingestionService: service,
      documentsService,
      fileStorage,
      jobQueue,
      auditService,
      logger,
    });
    const bulkController = createBulkController({ bulkService });
    const bulkRouter = createBulkRouter({ bulkController, adminMiddlewares, maxUploadMb });

    return { router: bulkRouter, service: bulkService };
  }

  return { service, createBulk };
}
