/**
 * Creates the audit service for recording and querying administrative and security actions.
 * @param {{ auditRepository: ReturnType<import('./audit.repository.js').createAuditRepository>, logger: import('pino').Logger }} deps
 */
export function createAuditService({ auditRepository, logger }) {
  return {
    /**
     * Records an action in `itsi.audit_log`. Logs and does not crash the caller if logging fails.
     * @param {{ userId?: string | null, action: string, entity?: string | null, entityId?: string | null, detail?: Record<string, unknown> }} entry
     * @returns {Promise<void>}
     */
    async record(entry) {
      try {
        await auditRepository.insert(entry);
      } catch (err) {
        logger.error(
          { err, action: entry.action, entity: entry.entity },
          'Failed to write audit log',
        );
      }
    },

    /**
     * Queries recent audit entries for the admin panel.
     * @param {{ action?: string, entity?: string, limit?: number }} [filters]
     */
    async listRecent(filters) {
      return auditRepository.findRecent(filters);
    },
  };
}
