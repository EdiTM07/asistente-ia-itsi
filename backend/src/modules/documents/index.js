import { createDocumentRepository } from './document.repository.js';
import { createDocumentService } from './document.service.js';
import { createDocumentController } from './document.controller.js';
import { createDocumentRouter } from './document.routes.js';

/**
 * Public factory for the `documents` module.
 * @param {{
 *   db: import('pg').Pool,
 *   ingestionService: ReturnType<import('../ingestion/index.js').createIngestionModule>['service'],
 *   fileStorage: import('../../core/ports/file-storage.port.js').FileStorage,
 *   runInTransaction: <T>(fn: (tx: import('pg').PoolClient) => Promise<T>) => Promise<T>,
 *   auditService: { record: (entry: object) => Promise<void> },
 *   adminMiddlewares?: import('express').RequestHandler[],
 *   maxUploadMb?: number
 * }} deps
 */
export function createDocumentsModule({
  db,
  ingestionService,
  fileStorage,
  runInTransaction,
  auditService,
  adminMiddlewares = [],
  maxUploadMb = 20,
}) {
  const documentRepository = createDocumentRepository({ db });
  const service = createDocumentService({
    documentRepository,
    ingestionService,
    fileStorage,
    runInTransaction,
    auditService,
  });
  const controller = createDocumentController({ documentService: service });
  const router = createDocumentRouter({
    documentController: controller,
    adminMiddlewares,
    maxUploadMb,
  });

  return { router, service };
}
