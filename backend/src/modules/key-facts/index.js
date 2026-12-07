import { createKeyFactRepository } from './key-fact.repository.js';
import { createKeyFactService } from './key-fact.service.js';
import { createKeyFactController } from './key-fact.controller.js';
import { createKeyFactRouter } from './key-fact.routes.js';

/**
 * Public factory for the `key-facts` module.
 * @param {{
 *   db: import('pg').Pool,
 *   embeddingProvider: import('../../core/ports/embedding-provider.port.js').EmbeddingProvider,
 *   ingestionService: ReturnType<import('../ingestion/index.js').createIngestionModule>['service'],
 *   auditService: { record: (entry: object) => Promise<void> },
 *   adminMiddlewares?: import('express').RequestHandler[],
 *   maxUploadMb?: number
 * }} deps
 */
export function createKeyFactsModule({
  db,
  embeddingProvider,
  ingestionService,
  auditService,
  adminMiddlewares = [],
  maxUploadMb = 20,
}) {
  const keyFactRepository = createKeyFactRepository({ db });
  const service = createKeyFactService({
    keyFactRepository,
    embeddingProvider,
    ingestionService,
    auditService,
  });
  const controller = createKeyFactController({ keyFactService: service });
  const router = createKeyFactRouter({
    keyFactController: controller,
    adminMiddlewares,
    maxUploadMb,
  });

  return { router, service };
}
