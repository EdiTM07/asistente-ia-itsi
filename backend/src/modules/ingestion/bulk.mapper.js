/**
 * Maps a raw `itsi.ingestion_batches` row to a camelCase object.
 * @param {Record<string, unknown>} row
 */
export function mapBatchRow(row) {
  return {
    id: String(row.id),
    createdBy: row.created_by ? String(row.created_by) : null,
    status: String(row.status),
    total: Number(row.total),
    createdAt: new Date(String(row.created_at)).toISOString(),
    finishedAt: row.finished_at ? new Date(String(row.finished_at)).toISOString() : null,
  };
}

/**
 * Maps a raw `itsi.ingestion_items` row to a camelCase object.
 * @param {Record<string, unknown>} row
 */
export function mapBatchItemRow(row) {
  return {
    id: String(row.id),
    batchId: String(row.batch_id),
    fileName: String(row.file_name),
    docCode: row.doc_code ? String(row.doc_code) : null,
    status: String(row.status),
    message: row.message ? String(row.message) : null,
    chunksCreated:
      row.chunks_created !== null && row.chunks_created !== undefined
        ? Number(row.chunks_created)
        : null,
    metadata: row.metadata || {},
    tempPath: row.temp_path ? String(row.temp_path) : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}
