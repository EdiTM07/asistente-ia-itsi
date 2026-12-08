import { createAuditRepository } from './audit.repository.js';
import { createAuditService } from './audit.service.js';
import { createAuditController } from './audit.controller.js';
import { createAuditRouter } from './audit.routes.js';

/**
 * Public factory for the `audit` module.
 * @param {{ db: import('pg').Pool, logger: import('pino').Logger, adminMiddlewares?: import('express').RequestHandler[] }} deps
 */
export function createAuditModule({ db, logger, adminMiddlewares = [] }) {
  const auditRepository = createAuditRepository({ db });
  const service = createAuditService({ auditRepository, logger });
  const controller = createAuditController({ auditService: service });
  const router = createAuditRouter({ auditController: controller, adminMiddlewares });
  return { router, service };
}
