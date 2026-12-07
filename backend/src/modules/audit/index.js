import { createAuditRepository } from './audit.repository.js';
import { createAuditService } from './audit.service.js';

/**
 * Public factory for the `audit` module.
 * @param {{ db: import('pg').Pool, logger: import('pino').Logger }} deps
 */
export function createAuditModule({ db, logger }) {
  const auditRepository = createAuditRepository({ db });
  const service = createAuditService({ auditRepository, logger });
  return { service };
}
