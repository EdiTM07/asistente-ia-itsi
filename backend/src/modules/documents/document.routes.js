import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import { createBulkUpload, createSingleFileUpload } from '../../shared/http/middlewares/upload.js';
import {
  documentIdParamsSchema,
  listDocumentsQuerySchema,
  undoVersionBodySchema,
  updateDocumentStatusBodySchema,
} from './document.schemas.js';

/**
 * Defines admin routes for document management and downloadable templates.
 * @param {{
 *   documentController: ReturnType<import('./document.controller.js').createDocumentController>,
 *   adminMiddlewares: import('express').RequestHandler[],
 *   maxUploadMb: number
 * }} deps
 */
export function createDocumentRouter({ documentController, adminMiddlewares, maxUploadMb }) {
  const router = Router();
  const uploadSingle = createSingleFileUpload({ fieldName: 'file', maxUploadMb });
  const uploadPreview = createBulkUpload({ maxUploadMb });

  router.get(
    '/admin/templates/document.docx',
    ...adminMiddlewares,
    documentController.downloadWordTemplate,
  );
  router.get(
    '/admin/templates/document.md',
    ...adminMiddlewares,
    documentController.downloadDocumentTemplate,
  );
  router.get(
    '/admin/templates/manifest.csv',
    ...adminMiddlewares,
    documentController.downloadManifestTemplate,
  );

  router.post(
    '/admin/documents/preview',
    ...adminMiddlewares,
    uploadPreview,
    documentController.preview,
  );
  router.get(
    '/admin/documents',
    ...adminMiddlewares,
    validate({ query: listDocumentsQuerySchema }),
    documentController.list,
  );
  router.post('/admin/documents', ...adminMiddlewares, uploadSingle, documentController.upload);
  router.get(
    '/admin/documents/:id',
    ...adminMiddlewares,
    validate({ params: documentIdParamsSchema }),
    documentController.getById,
  );
  router.get(
    '/admin/documents/:id/chunks',
    ...adminMiddlewares,
    validate({ params: documentIdParamsSchema }),
    documentController.getChunks,
  );
  router.patch(
    '/admin/documents/:id/status',
    ...adminMiddlewares,
    validate({ params: documentIdParamsSchema, body: updateDocumentStatusBodySchema }),
    documentController.updateStatus,
  );
  router.post(
    '/admin/documents/:id/undo-version',
    ...adminMiddlewares,
    validate({ params: documentIdParamsSchema, body: undoVersionBodySchema }),
    documentController.undoVersion,
  );
  router.post(
    '/admin/documents/:id/extract-key-facts',
    ...adminMiddlewares,
    validate({ params: documentIdParamsSchema }),
    documentController.extractKeyFacts,
  );
  router.delete(
    '/admin/documents/:id',
    ...adminMiddlewares,
    validate({ params: documentIdParamsSchema }),
    documentController.remove,
  );
  router.post(
    '/admin/documents/:id/reprocess',
    ...adminMiddlewares,
    validate({ params: documentIdParamsSchema }),
    documentController.reprocess,
  );

  return router;
}
