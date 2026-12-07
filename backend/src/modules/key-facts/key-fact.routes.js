import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import {
  ALLOWED_CSV_EXTENSIONS,
  createSingleFileUpload,
} from '../../shared/http/middlewares/upload.js';
import {
  createKeyFactBodySchema,
  keyFactIdParamsSchema,
  updateKeyFactBodySchema,
} from './key-fact.schemas.js';

/**
 * Defines admin routes for key facts (`/admin/key-facts`).
 * @param {{
 *   keyFactController: ReturnType<import('./key-fact.controller.js').createKeyFactController>,
 *   adminMiddlewares: import('express').RequestHandler[],
 *   maxUploadMb: number
 * }} deps
 */
export function createKeyFactRouter({ keyFactController, adminMiddlewares, maxUploadMb }) {
  const router = Router();
  const uploadCsv = createSingleFileUpload({
    fieldName: 'file',
    maxUploadMb,
    allowedExtensions: ALLOWED_CSV_EXTENSIONS,
  });

  router.get('/admin/key-facts', ...adminMiddlewares, keyFactController.list);
  router.post(
    '/admin/key-facts',
    ...adminMiddlewares,
    validate({ body: createKeyFactBodySchema }),
    keyFactController.create,
  );
  router.post(
    '/admin/key-facts/import',
    ...adminMiddlewares,
    uploadCsv,
    keyFactController.importCsv,
  );
  router.patch(
    '/admin/key-facts/:id',
    ...adminMiddlewares,
    validate({ params: keyFactIdParamsSchema, body: updateKeyFactBodySchema }),
    keyFactController.update,
  );
  router.delete(
    '/admin/key-facts/:id',
    ...adminMiddlewares,
    validate({ params: keyFactIdParamsSchema }),
    keyFactController.remove,
  );

  return router;
}
