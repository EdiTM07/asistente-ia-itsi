import { mapChunkRow, mapDocumentRow } from './document.mapper.js';

/**
 * Formats a numeric array as a PostgreSQL pgvector literal (`[v1,v2,...]`).
 * @param {number[]} vector
 * @returns {string}
 */
function toVectorLiteral(vector) {
  return `[${vector.join(',')}]`;
}

/**
 * Creates the documents repository (parameterized SQL on `itsi.documents` and `itsi.chunks`).
 * @param {{ db: import('pg').Pool }} deps
 */
export function createDocumentRepository({ db }) {
  const exec = (tx) => tx || db;

  return {
    async findAll({ status, docType, search } = {}) {
      const conditions = [];
      const values = [];

      if (status) {
        values.push(status);
        conditions.push(`d.status = $${values.length}`);
      }
      if (docType) {
        values.push(docType);
        conditions.push(`d.doc_type = $${values.length}`);
      }
      if (search) {
        values.push(`%${search}%`);
        conditions.push(`(d.title ILIKE $${values.length} OR d.doc_code ILIKE $${values.length})`);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const result = await db.query(
        `SELECT d.*, COUNT(c.id)::int AS chunks_count
         FROM itsi.documents d
         LEFT JOIN itsi.chunks c ON c.document_id = d.id
         ${whereClause}
         GROUP BY d.id
         ORDER BY d.created_at DESC`,
        values,
      );
      return result.rows.map(mapDocumentRow);
    },

    async findById(id, tx) {
      const result = await exec(tx).query(
        `SELECT d.*, COUNT(c.id)::int AS chunks_count
         FROM itsi.documents d
         LEFT JOIN itsi.chunks c ON c.document_id = d.id
         WHERE d.id = $1
         GROUP BY d.id`,
        [id],
      );
      return result.rowCount > 0 ? mapDocumentRow(result.rows[0]) : null;
    },

    async nextDocCodeSequence(year, tx) {
      const result = await exec(tx).query(
        `INSERT INTO itsi.document_sequences (year, last_number)
         VALUES ($1, 1)
         ON CONFLICT (year) DO UPDATE
         SET last_number = itsi.document_sequences.last_number + 1
         RETURNING last_number`,
        [year],
      );
      const seq = Number(result.rows[0].last_number);
      return `DOC-${year}-${String(seq).padStart(4, '0')}`;
    },

    async findActiveSummaries() {
      const result = await db.query(
        `SELECT id, doc_code, title, version, status
         FROM itsi.documents
         WHERE status = 'vigente'
         ORDER BY created_at DESC
         LIMIT 500`,
      );
      return result.rows.map((r) => ({
        id: String(r.id),
        docCode: String(r.doc_code),
        title: String(r.title),
        version: String(r.version),
        status: String(r.status),
      }));
    },

    async findByCodeAndVersion(docCode, version, tx) {
      const result = await exec(tx).query(
        `SELECT * FROM itsi.documents WHERE doc_code = $1 AND version = $2 LIMIT 1`,
        [docCode, version],
      );
      return result.rowCount > 0 ? mapDocumentRow(result.rows[0]) : null;
    },

    async findChunksByDocumentId(documentId) {
      const result = await db.query(
        `SELECT id, document_id, section, page, position, content, tokens, embed_model, created_at
         FROM itsi.chunks
         WHERE document_id = $1
         ORDER BY position ASC`,
        [documentId],
      );
      return result.rows.map(mapChunkRow);
    },

    async supersedeActiveByCode(docCode, tx) {
      const result = await exec(tx).query(
        `UPDATE itsi.documents
         SET status = 'derogado', updated_at = now()
         WHERE doc_code = $1 AND status = 'vigente'
         RETURNING id, version`,
        [docCode],
      );
      return result.rows.map((r) => ({ id: String(r.id), version: String(r.version) }));
    },

    async createDocument(doc, tx) {
      const result = await exec(tx).query(
        `INSERT INTO itsi.documents (
           id, doc_code, title, doc_type, version, issued_on, valid_from, valid_to,
           status, source_ref, file_path, file_hash, is_sample, uploaded_by
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING *`,
        [
          doc.id,
          doc.docCode,
          doc.title,
          doc.docType,
          doc.version,
          doc.issuedOn ?? null,
          doc.validFrom ?? null,
          doc.validTo ?? null,
          doc.status,
          doc.sourceRef ?? null,
          doc.filePath ?? null,
          doc.fileHash,
          Boolean(doc.isSample),
          doc.uploadedBy ?? null,
        ],
      );
      return mapDocumentRow(result.rows[0]);
    },

    async insertChunks(documentId, chunks, tx) {
      for (const chunk of chunks) {
        await exec(tx).query(
          `INSERT INTO itsi.chunks (
             document_id, section, page, position, content, tokens, embedding, embed_model
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7::extensions.vector(768), $8)`,
          [
            documentId,
            chunk.section,
            chunk.page,
            chunk.position,
            chunk.content,
            chunk.tokens,
            toVectorLiteral(chunk.embedding),
            chunk.embedModel,
          ],
        );
      }
    },

    async deleteChunksByDocumentId(documentId, tx) {
      await exec(tx).query(`DELETE FROM itsi.chunks WHERE document_id = $1`, [documentId]);
    },

    async updateStatus(id, status, tx) {
      const result = await exec(tx).query(
        `UPDATE itsi.documents
         SET status = $2, updated_at = now()
         WHERE id = $1
         RETURNING *`,
        [id, status],
      );
      return result.rowCount > 0 ? mapDocumentRow(result.rows[0]) : null;
    },

    async touchUpdatedAt(id, tx) {
      await exec(tx).query(`UPDATE itsi.documents SET updated_at = now() WHERE id = $1`, [id]);
    },

    async deleteDocument(id) {
      const result = await db.query(
        `DELETE FROM itsi.documents WHERE id = $1 RETURNING id, file_path`,
        [id],
      );
      return result.rowCount > 0
        ? { id: String(result.rows[0].id), filePath: result.rows[0].file_path }
        : null;
    },
  };
}
