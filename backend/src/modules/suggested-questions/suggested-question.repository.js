import { mapSuggestedQuestionRow } from './suggested-question.mapper.js';

/**
 * Creates the repository for `itsi.suggested_questions`.
 * @param {{ db: import('pg').Pool }} deps
 */
export function createSuggestedQuestionRepository({ db }) {
  return {
    /** @returns {Promise<import('./suggested-question.mapper.js').SuggestedQuestion[]>} */
    async findAll() {
      const result = await db.query(
        `SELECT id, text, position, is_active
         FROM itsi.suggested_questions
         ORDER BY position ASC, id ASC`,
      );
      return result.rows.map(mapSuggestedQuestionRow);
    },

    /** @returns {Promise<import('./suggested-question.mapper.js').SuggestedQuestion[]>} */
    async findActive() {
      const result = await db.query(
        `SELECT id, text, position, is_active
         FROM itsi.suggested_questions
         WHERE is_active = true
         ORDER BY position ASC, id ASC`,
      );
      return result.rows.map(mapSuggestedQuestionRow);
    },

    /**
     * @param {string} id
     * @returns {Promise<import('./suggested-question.mapper.js').SuggestedQuestion | null>}
     */
    async findById(id) {
      const result = await db.query(
        `SELECT id, text, position, is_active
         FROM itsi.suggested_questions
         WHERE id = $1`,
        [id],
      );
      return result.rowCount > 0 ? mapSuggestedQuestionRow(result.rows[0]) : null;
    },

    /**
     * @param {{ text: string, position?: number, isActive?: boolean }} input
     * @returns {Promise<import('./suggested-question.mapper.js').SuggestedQuestion>}
     */
    async create({ text, position = 0, isActive = true }) {
      const result = await db.query(
        `INSERT INTO itsi.suggested_questions (text, position, is_active)
         VALUES ($1, $2, $3)
         RETURNING id, text, position, is_active`,
        [text, position, isActive],
      );
      return mapSuggestedQuestionRow(result.rows[0]);
    },

    /**
     * @param {string} id
     * @param {{ text?: string, position?: number, isActive?: boolean }} fields
     * @returns {Promise<import('./suggested-question.mapper.js').SuggestedQuestion | null>}
     */
    async update(id, fields) {
      const sets = [];
      const values = [];

      if (fields.text !== undefined) {
        values.push(fields.text);
        sets.push(`text = $${values.length}`);
      }
      if (fields.position !== undefined) {
        values.push(fields.position);
        sets.push(`position = $${values.length}`);
      }
      if (fields.isActive !== undefined) {
        values.push(fields.isActive);
        sets.push(`is_active = $${values.length}`);
      }

      if (sets.length === 0) {
        return this.findById(id);
      }

      values.push(id);
      const result = await db.query(
        `UPDATE itsi.suggested_questions
         SET ${sets.join(', ')}
         WHERE id = $${values.length}
         RETURNING id, text, position, is_active`,
        values,
      );
      return result.rowCount > 0 ? mapSuggestedQuestionRow(result.rows[0]) : null;
    },

    /**
     * @param {string} id
     * @returns {Promise<boolean>}
     */
    async remove(id) {
      const result = await db.query(`DELETE FROM itsi.suggested_questions WHERE id = $1`, [id]);
      return result.rowCount > 0;
    },

    /**
     * Seeds default questions only when the table is empty.
     * @param {Array<{ text: string, position: number }>} defaults
     * @returns {Promise<void>}
     */
    async seedDefaultsIfEmpty(defaults) {
      const countRes = await db.query(
        `SELECT COUNT(*)::int AS total FROM itsi.suggested_questions`,
      );
      if ((countRes.rows[0]?.total ?? 0) > 0) {
        return;
      }
      for (const item of defaults) {
        await db.query(
          `INSERT INTO itsi.suggested_questions (text, position, is_active)
           VALUES ($1, $2, true)`,
          [item.text, item.position],
        );
      }
    },
  };
}
