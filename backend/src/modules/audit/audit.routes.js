import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import { listAuditQuerySchema } from './audit.schemas.js';

/**
 * Defines admin routes for audit logs (`/admin/audit`).
 * @param {{
 *   auditController: ReturnType<import('./audit.controller.js').createAuditController>,
 *   adminMiddlewares: import('express').RequestHandler[]
 * }} deps
 */
export function createAuditRouter({ auditController, adminMiddlewares }) {
  const router = Router();
  router.get(
    '/admin/audit',
    ...adminMiddlewares,
    validate({ query: listAuditQuerySchema }),
    auditController.list,
  );
  return router;
}
