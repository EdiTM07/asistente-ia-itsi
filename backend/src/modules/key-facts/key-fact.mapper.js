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
 * Maps a raw `itsi.key_facts` row to camelCase domain object.
 * @param {Record<string, unknown>} row
 */
export function mapKeyFactRow(row) {
  return {
    id: String(row.id),
    documentId: row.document_id ? String(row.document_id) : null,
    docCode: row.doc_code ? String(row.doc_code) : null,
    topic: String(row.topic),
    factLabel: String(row.fact_label),
    factValue: String(row.fact_value),
    validFrom: formatDateOnly(row.valid_from),
    validTo: formatDateOnly(row.valid_to),
    isSample: Boolean(row.is_sample),
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}
