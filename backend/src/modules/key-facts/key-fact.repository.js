import { mapKeyFactRow } from './key-fact.mapper.js';

/**
 * Formats a numeric vector for pgvector insertion.
 * @param {number[]} vector
 * @returns {string}
 */
function toVectorLiteral(vector) {
  return `[${vector.join(',')}]`;
}

/**
 * Creates the repository for `itsi.key_facts`.
 * @param {{ db: import('pg').Pool }} deps
 */
export function createKeyFactRepository({ db }) {
  return {
    async findAll() {
      const result = await db.query(
        `SELECT kf.id, kf.document_id, d.doc_code, kf.topic, kf.fact_label, kf.fact_value,
                kf.valid_from, kf.valid_to, kf.is_sample, kf.created_at
         FROM itsi.key_facts kf
         LEFT JOIN itsi.documents d ON d.id = kf.document_id
         ORDER BY kf.created_at DESC`,
      );
      return result.rows.map(mapKeyFactRow);
    },

    async findById(id) {
      const result = await db.query(
        `SELECT kf.id, kf.document_id, d.doc_code, kf.topic, kf.fact_label, kf.fact_value,
                kf.valid_from, kf.valid_to, kf.is_sample, kf.created_at
         FROM itsi.key_facts kf
         LEFT JOIN itsi.documents d ON d.id = kf.document_id
         WHERE kf.id = $1`,
        [id],
      );
      return result.rowCount > 0 ? mapKeyFactRow(result.rows[0]) : null;
    },

    async findActiveDocumentIdByCode(docCode) {
      if (!docCode) {
        return null;
      }
      const result = await db.query(
        `SELECT id FROM itsi.documents WHERE doc_code = $1 AND status = 'vigente' ORDER BY created_at DESC LIMIT 1`,
        [docCode],
      );
      return result.rowCount > 0 ? String(result.rows[0].id) : null;
    },

    async create(input) {
      const result = await db.query(
        `INSERT INTO itsi.key_facts (
           document_id, topic, fact_label, fact_value, valid_from, valid_to, embedding, is_sample
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7::extensions.vector(768), $8)
         RETURNING id`,
        [
          input.documentId ?? null,
          input.topic,
          input.factLabel,
          input.factValue,
          input.validFrom ?? null,
          input.validTo ?? null,
          toVectorLiteral(input.embedding),
          Boolean(input.isSample),
        ],
      );
      return this.findById(String(result.rows[0].id));
    },

    async update(id, fields) {
      const sets = [];
      const values = [];

      const map = [
        ['documentId', 'document_id'],
        ['topic', 'topic'],
        ['factLabel', 'fact_label'],
        ['factValue', 'fact_value'],
        ['validFrom', 'valid_from'],
        ['validTo', 'valid_to'],
      ];

      for (const [prop, col] of map) {
        if (fields[prop] !== undefined) {
          values.push(fields[prop]);
          sets.push(`${col} = $${values.length}`);
        }
      }

      if (fields.embedding !== undefined) {
        values.push(toVectorLiteral(fields.embedding));
        sets.push(`embedding = $${values.length}::extensions.vector(768)`);
      }

      if (sets.length === 0) {
        return this.findById(id);
      }

      values.push(id);
      const result = await db.query(
        `UPDATE itsi.key_facts SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING id`,
        values,
      );
      return result.rowCount > 0 ? this.findById(id) : null;
    },

    async remove(id) {
      const result = await db.query(`DELETE FROM itsi.key_facts WHERE id = $1`, [id]);
      return result.rowCount > 0;
    },
  };
}
