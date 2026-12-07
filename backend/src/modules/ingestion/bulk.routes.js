import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import { createBulkUpload } from '../../shared/http/middlewares/upload.js';
import { batchIdParamsSchema } from './bulk.schemas.js';

/**
 * Defines admin routes for bulk ingestion (`/admin/documents/bulk/*`).
 * Must be mounted before `/admin/documents/:id` so `/bulk` is not matched as `:id`.
 * @param {{
 *   bulkController: ReturnType<import('./bulk.controller.js').createBulkController>,
 *   adminMiddlewares: import('express').RequestHandler[],
 *   maxUploadMb: number
 * }} deps
 */
export function createBulkRouter({ bulkController, adminMiddlewares, maxUploadMb }) {
  const router = Router();
  const bulkUpload = createBulkUpload({ maxUploadMb });

  router.post(
    '/admin/documents/bulk/preview',
    ...adminMiddlewares,
    bulkUpload,
    bulkController.preview,
  );
  router.post('/admin/documents/bulk', ...adminMiddlewares, bulkUpload, bulkController.startBatch);
  router.get(
    '/admin/documents/bulk/:batchId',
    ...adminMiddlewares,
    validate({ params: batchIdParamsSchema }),
    bulkController.getStatus,
  );
  router.get(
    '/admin/documents/bulk/:batchId/report.csv',
    ...adminMiddlewares,
    validate({ params: batchIdParamsSchema }),
    bulkController.downloadReport,
  );
  router.post(
    '/admin/documents/bulk/:batchId/retry-failed',
    ...adminMiddlewares,
    validate({ params: batchIdParamsSchema }),
    bulkController.retryFailed,
  );

  return router;
}
