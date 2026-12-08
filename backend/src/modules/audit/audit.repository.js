/**
 * Creates the audit repository for inserting and querying `itsi.audit_log`.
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

    /**
     * Lists recent audit records with optional action/entity filters.
     * @param {{ action?: string, entity?: string, limit?: number }} [filters]
     */
    async findRecent({ action, entity, limit = 50 } = {}) {
      const conditions = [];
      const values = [];

      if (action) {
        values.push(action);
        conditions.push(`a.action = $${values.length}`);
      }
      if (entity) {
        values.push(entity);
        conditions.push(`a.entity = $${values.length}`);
      }

      values.push(limit);
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const result = await db.query(
        `SELECT a.id, a.user_id, p.full_name AS user_name, a.action, a.entity,
                a.entity_id, a.detail, a.created_at
         FROM itsi.audit_log a
         LEFT JOIN itsi.profiles p ON p.id = a.user_id
         ${whereClause}
         ORDER BY a.created_at DESC, a.id DESC
         LIMIT $${values.length}`,
        values,
      );

      return result.rows.map((r) => ({
        id: Number(r.id),
        userId: r.user_id ? String(r.user_id) : null,
        userName: r.user_name ? String(r.user_name) : null,
        action: String(r.action),
        entity: r.entity ? String(r.entity) : null,
        entityId: r.entity_id ? String(r.entity_id) : null,
        detail: r.detail || {},
        createdAt: new Date(String(r.created_at)).toISOString(),
      }));
    },
  };
}
