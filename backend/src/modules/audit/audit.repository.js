/**
 * Creates the audit repository for inserting entries into `itsi.audit_log`.
 * @param {{ db: import('pg').Pool }} deps
 */
export function createAuditRepository({ db }) {
  return {
    /**
     * Inserts a new audit record.
     * @param {{ userId?: string | null, action: string, entity?: string | null, entityId?: string | null, detail?: Record<string, unknown> }} entry
     * @returns {Promise<void>}
     */
    async insert({ userId = null, action, entity = null, entityId = null, detail = {} }) {
      await db.query(
        `INSERT INTO itsi.audit_log (user_id, action, entity, entity_id, detail)
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [userId, action, entity, entityId, JSON.stringify(detail)],
      );
    },
  };
}
