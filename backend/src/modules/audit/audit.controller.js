import { sendOk } from '../../shared/http/responses.js';

/**
 * Creates HTTP handlers for audit log queries (`/admin/audit`).
 * @param {{ auditService: ReturnType<import('./audit.service.js').createAuditService> }} deps
 */
export function createAuditController({ auditService }) {
  return {
    async list(req, res, next) {
      try {
        const entries = await auditService.listRecent(req.validated.query);
        return sendOk(res, { entries });
      } catch (err) {
        return next(err);
      }
    },
  };
}
