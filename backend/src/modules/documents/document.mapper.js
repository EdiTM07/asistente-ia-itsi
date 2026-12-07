/**
 * Formats a PostgreSQL date value (Date object or ISO string) as `YYYY-MM-DD`.
 * @param {unknown} val
 * @returns {string | null}
 */
function formatDateOnly(val) {
  if (!val) {
    return null;
  }
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  return String(val).slice(0, 10);
}

/**
 * Maps a raw `itsi.documents` row to a camelCase domain object.
 * @param {Record<string, unknown>} row
 */
export function mapDocumentRow(row) {
  return {
    id: String(row.id),
    docCode: String(row.doc_code),
    title: String(row.title),
    docType: String(row.doc_type),
    version: String(row.version),
    issuedOn: formatDateOnly(row.issued_on),
    validFrom: formatDateOnly(row.valid_from),
    validTo: formatDateOnly(row.valid_to),
    status: String(row.status),
    sourceRef: row.source_ref ? String(row.source_ref) : null,
    filePath: row.file_path ? String(row.file_path) : null,
    fileHash: String(row.file_hash),
    isSample: Boolean(row.is_sample),
    uploadedBy: row.uploaded_by ? String(row.uploaded_by) : null,
    chunksCount: row.chunks_count !== undefined ? Number(row.chunks_count) : undefined,
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

/**
 * Maps a raw `itsi.chunks` row (without embedding vector) to a camelCase domain object.
 * @param {Record<string, unknown>} row
 */
export function mapChunkRow(row) {
  return {
    id: String(row.id),
    documentId: String(row.document_id),
    section: row.section ? String(row.section) : null,
    page: row.page !== null && row.page !== undefined ? Number(row.page) : null,
    position: Number(row.position),
    content: String(row.content),
    tokens: row.tokens !== null && row.tokens !== undefined ? Number(row.tokens) : null,
    embedModel: row.embed_model ? String(row.embed_model) : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}
