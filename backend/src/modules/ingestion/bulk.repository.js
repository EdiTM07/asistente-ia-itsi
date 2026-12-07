import { mapBatchItemRow, mapBatchRow } from './bulk.mapper.js';

/**
 * Creates the repository for bulk ingestion batches and items.
 * @param {{ db: import('pg').Pool }} deps
 */
export function createBulkRepository({ db }) {
  return {
    async createBatch({ createdBy, total }) {
      const result = await db.query(
        `INSERT INTO itsi.ingestion_batches (created_by, status, total)
         VALUES ($1, 'pendiente', $2)
         RETURNING *`,
        [createdBy ?? null, total],
      );
      return mapBatchRow(result.rows[0]);
    },

    async createItem({
      batchId,
      fileName,
      docCode = null,
      status = 'en_cola',
      message = null,
      metadata = {},
      tempPath = null,
    }) {
      const result = await db.query(
        `INSERT INTO itsi.ingestion_items (
           batch_id, file_name, doc_code, status, message, metadata, temp_path
         )
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
         RETURNING *`,
        [batchId, fileName, docCode, status, message, JSON.stringify(metadata), tempPath],
      );
      return mapBatchItemRow(result.rows[0]);
    },

    async findBatchById(batchId) {
      const result = await db.query(`SELECT * FROM itsi.ingestion_batches WHERE id = $1`, [
        batchId,
      ]);
      return result.rowCount > 0 ? mapBatchRow(result.rows[0]) : null;
    },

    async findItemsByBatchId(batchId) {
      const result = await db.query(
        `SELECT * FROM itsi.ingestion_items WHERE batch_id = $1 ORDER BY created_at ASC, id ASC`,
        [batchId],
      );
      return result.rows.map(mapBatchItemRow);
    },

    async updateBatchStatus(batchId, { status, finished = false }) {
      const result = await db.query(
        `UPDATE itsi.ingestion_batches
         SET status = $2,
             finished_at = CASE WHEN $3 THEN now() ELSE NULL END
         WHERE id = $1
         RETURNING *`,
        [batchId, status, finished],
      );
      return result.rowCount > 0 ? mapBatchRow(result.rows[0]) : null;
    },

    async updateItem(itemId, fields) {
      const sets = ['updated_at = now()'];
      const values = [];

      const map = [
        ['status', 'status'],
        ['message', 'message'],
        ['chunksCreated', 'chunks_created'],
        ['docCode', 'doc_code'],
        ['tempPath', 'temp_path'],
      ];

      for (const [prop, col] of map) {
        if (fields[prop] !== undefined) {
          values.push(fields[prop]);
          sets.push(`${col} = $${values.length}`);
        }
      }

      values.push(itemId);
      const result = await db.query(
        `UPDATE itsi.ingestion_items SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
        values,
      );
      return result.rowCount > 0 ? mapBatchItemRow(result.rows[0]) : null;
    },

    async resetFailedItemsForRetry(batchId) {
      const result = await db.query(
        `UPDATE itsi.ingestion_items
         SET status = 'en_cola', message = NULL, updated_at = now()
         WHERE batch_id = $1 AND status = 'error' AND temp_path IS NOT NULL
         RETURNING id`,
        [batchId],
      );
      return result.rowCount;
    },

    /**
     * Resets items stuck in intermediate processing states after a restart back to `en_cola`,
     * and returns distinct batch IDs that have pending `en_cola` items with stored temp files.
     * @returns {Promise<string[]>}
     */
    async recoverInterruptedItems() {
      await db.query(
        `UPDATE itsi.ingestion_items
         SET status = 'en_cola', message = 'Reanudado tras reinicio del servicio', updated_at = now()
         WHERE status IN ('leyendo', 'dividiendo', 'embeddings', 'guardando')`,
      );

      const batchesRes = await db.query(
        `SELECT DISTINCT i.batch_id
         FROM itsi.ingestion_items i
         JOIN itsi.ingestion_batches b ON b.id = i.batch_id
         WHERE i.status = 'en_cola'
           AND i.temp_path IS NOT NULL
           AND b.status IN ('pendiente', 'procesando')`,
      );

      return batchesRes.rows.map((r) => String(r.batch_id));
    },

    async findExistingDocumentHash(docCode, version) {
      const result = await db.query(
        `SELECT file_hash FROM itsi.documents WHERE doc_code = $1 AND version = $2 LIMIT 1`,
        [docCode, version],
      );
      return result.rowCount > 0 ? String(result.rows[0].file_hash) : null;
    },
  };
}
