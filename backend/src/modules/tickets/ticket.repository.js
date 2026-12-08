import { mapPublicTicketStatus, mapTicketRow } from './ticket.mapper.js';

/**
 * Creates the tickets repository (parameterized SQL on `itsi.tickets` and `itsi.ticket_sequences`).
 * @param {{ db: import('pg').Pool }} deps
 */
export function createTicketRepository({ db }) {
  const exec = (tx) => tx || db;

  return {
    /**
     * Atomically increments and returns the next sequence number for a given year.
     * @param {number} year
     * @param {import('pg').PoolClient} tx
     * @returns {Promise<number>}
     */
    async nextSequenceForYear(year, tx) {
      const result = await exec(tx).query(
        `INSERT INTO itsi.ticket_sequences (year, last_number)
         VALUES ($1, 1)
         ON CONFLICT (year) DO UPDATE
         SET last_number = itsi.ticket_sequences.last_number + 1
         RETURNING last_number`,
        [year],
      );
      return Number(result.rows[0].last_number);
    },

    /**
     * Resolves conversation ID and the latest assistant-suggested area for a sessionId.
     * @param {string | undefined} sessionId
     * @param {import('pg').PoolClient} tx
     */
    async findConversationContext(sessionId, tx) {
      if (!sessionId) {
        return { conversationId: null, suggestedArea: 'Otro' };
      }
      const convRes = await exec(tx).query(
        `SELECT id FROM itsi.conversations WHERE session_id = $1 ORDER BY created_at DESC LIMIT 1`,
        [sessionId],
      );
      if (convRes.rowCount === 0) {
        return { conversationId: null, suggestedArea: 'Otro' };
      }
      const conversationId = String(convRes.rows[0].id);
      const areaRes = await exec(tx).query(
        `SELECT suggested_area
         FROM itsi.messages
         WHERE conversation_id = $1 AND role = 'assistant' AND suggested_area IS NOT NULL
         ORDER BY created_at DESC
         LIMIT 1`,
        [conversationId],
      );
      const rawArea = areaRes.rows[0]?.suggested_area;
      const suggestedArea = rawArea === 'Secretaría' || rawArea === 'Financiero' ? rawArea : 'Otro';

      return { conversationId, suggestedArea };
    },

    async create(ticket, tx) {
      const result = await exec(tx).query(
        `INSERT INTO itsi.tickets (
           ticket_code, suggested_area, summary, contact_name, contact_info,
           consent, conversation_id, is_demo
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          ticket.ticketCode,
          ticket.suggestedArea,
          ticket.summary,
          ticket.contactName || null,
          ticket.contactInfo || null,
          Boolean(ticket.consent),
          ticket.conversationId || null,
          Boolean(ticket.isDemo),
        ],
      );
      return mapTicketRow(result.rows[0]);
    },

    async findPublicStatusByCode(code) {
      const result = await db.query(
        `SELECT status, created_at, updated_at
         FROM itsi.tickets
         WHERE ticket_code = $1
         LIMIT 1`,
        [code],
      );
      return result.rowCount > 0 ? mapPublicTicketStatus(result.rows[0]) : null;
    },

    async findAll({ status, suggestedArea, from, to, code } = {}) {
      const conditions = [];
      const values = [];

      if (status) {
        values.push(status);
        conditions.push(`t.status = $${values.length}`);
      }
      if (suggestedArea) {
        values.push(suggestedArea);
        conditions.push(`t.suggested_area = $${values.length}`);
      }
      if (from) {
        values.push(from);
        conditions.push(
          `t.created_at >= ($${values.length}::date AT TIME ZONE 'America/Guayaquil')`,
        );
      }
      if (to) {
        values.push(to);
        conditions.push(
          `t.created_at < (($${values.length}::date + INTERVAL '1 day') AT TIME ZONE 'America/Guayaquil')`,
        );
      }
      if (code) {
        values.push(`%${code}%`);
        conditions.push(`t.ticket_code ILIKE $${values.length}`);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const result = await db.query(
        `SELECT t.*, p.full_name AS assigned_to_name
         FROM itsi.tickets t
         LEFT JOIN itsi.profiles p ON p.id = t.assigned_to
         ${whereClause}
         ORDER BY t.created_at DESC`,
        values,
      );
      return result.rows.map(mapTicketRow);
    },

    async findById(id) {
      const result = await db.query(
        `SELECT t.*, p.full_name AS assigned_to_name
         FROM itsi.tickets t
         LEFT JOIN itsi.profiles p ON p.id = t.assigned_to
         WHERE t.id = $1`,
        [id],
      );
      return result.rowCount > 0 ? mapTicketRow(result.rows[0]) : null;
    },

    async findConversationMessages(conversationId) {
      if (!conversationId) {
        return [];
      }
      const result = await db.query(
        `SELECT id, role, content, confidence, requires_human, suggested_area, created_at
         FROM itsi.messages
         WHERE conversation_id = $1
         ORDER BY created_at ASC`,
        [conversationId],
      );
      return result.rows.map((r) => ({
        id: String(r.id),
        role: String(r.role),
        content: String(r.content),
        confidence: r.confidence ? String(r.confidence) : null,
        requiresHuman: Boolean(r.requires_human),
        suggestedArea: r.suggested_area ? String(r.suggested_area) : null,
        createdAt: new Date(String(r.created_at)).toISOString(),
      }));
    },

    async update(id, fields) {
      const sets = ['updated_at = now()'];
      const values = [];

      if (fields.status !== undefined) {
        values.push(fields.status);
        sets.push(`status = $${values.length}`);
        if (fields.status === 'cerrado') {
          sets.push(`closed_at = COALESCE(closed_at, now())`);
        } else {
          sets.push(`closed_at = NULL`);
        }
      }
      if (fields.assignedTo !== undefined) {
        values.push(fields.assignedTo);
        sets.push(`assigned_to = $${values.length}`);
      }
      if (fields.resolutionNote !== undefined) {
        values.push(fields.resolutionNote);
        sets.push(`resolution_note = $${values.length}`);
      }

      values.push(id);
      const result = await db.query(
        `UPDATE itsi.tickets SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING id`,
        values,
      );
      return result.rowCount > 0 ? this.findById(id) : null;
    },

    async recordNotificationAttempt(id, { ok, error }) {
      await db.query(
        `UPDATE itsi.tickets
         SET notified = CASE WHEN $2 THEN true ELSE notified END,
             notify_attempts = notify_attempts + 1,
             notify_last_error = CASE WHEN $2 THEN NULL ELSE $3 END,
             updated_at = now()
         WHERE id = $1`,
        [id, ok, error || null],
      );
    },
  };
}
