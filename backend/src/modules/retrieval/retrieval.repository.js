/**
 * Formats a PostgreSQL date (Date or string) as `YYYY-MM-DD`.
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
 * Formats a numeric vector for pgvector queries.
 * @param {number[]} vector
 * @returns {string}
 */
function toVectorLiteral(vector) {
  return `[${vector.join(',')}]`;
}

/**
 * Creates the retrieval repository executing vector similarity queries on `chunks` and `key_facts`.
 * @param {{ db: import('pg').Pool }} deps
 */
export function createRetrievalRepository({ db }) {
  return {
    /**
     * Calls `itsi.match_chunks` and enforces document validity date bounds.
     * @param {{ queryEmbedding: number[], matchCount: number, minSimilarity: number }} params
     */
    async matchChunks({ queryEmbedding, matchCount, minSimilarity }) {
      const result = await db.query(
        `SELECT m.id, m.document_id, m.document_title, m.doc_code, m.section,
                m.content, m.valid_from, m.similarity, d.created_at AS uploaded_at
         FROM itsi.match_chunks($1::extensions.vector(768), $2, $3) m
         JOIN itsi.documents d ON d.id = m.document_id
         WHERE (d.valid_from IS NULL OR d.valid_from <= CURRENT_DATE)
           AND (d.valid_to IS NULL OR d.valid_to >= CURRENT_DATE)
         ORDER BY m.similarity DESC`,
        [toVectorLiteral(queryEmbedding), matchCount, minSimilarity],
      );

      return result.rows.map((row) => ({
        id: String(row.id),
        documentId: String(row.document_id),
        documentTitle: String(row.document_title),
        docCode: String(row.doc_code),
        section: row.section ? String(row.section) : null,
        content: String(row.content),
        validFrom: formatDateOnly(row.valid_from),
        uploadedAt: formatDateOnly(row.uploaded_at),
        similarity: Number(row.similarity),
      }));
    },

    /**
     * Finds relevant active `itsi.key_facts` by cosine similarity above `minSimilarity`.
     * @param {{ queryEmbedding: number[], matchCount: number, minSimilarity: number }} params
     */
    async matchKeyFacts({ queryEmbedding, matchCount, minSimilarity }) {
      const result = await db.query(
        `SELECT kf.id, kf.document_id, kf.topic, kf.fact_label, kf.fact_value, kf.valid_from,
                1 - (kf.embedding <=> $1::extensions.vector(768)) AS similarity
         FROM itsi.key_facts kf
         LEFT JOIN itsi.documents d ON d.id = kf.document_id
         WHERE kf.embedding IS NOT NULL
           AND (kf.document_id IS NULL OR d.status = 'vigente')
           AND (kf.valid_from IS NULL OR kf.valid_from <= CURRENT_DATE)
           AND (kf.valid_to IS NULL OR kf.valid_to >= CURRENT_DATE)
           AND 1 - (kf.embedding <=> $1::extensions.vector(768)) >= $3
         ORDER BY kf.embedding <=> $1::extensions.vector(768)
         LIMIT $2`,
        [toVectorLiteral(queryEmbedding), matchCount, minSimilarity],
      );

      return result.rows.map((row) => ({
        id: String(row.id),
        documentId: row.document_id ? String(row.document_id) : null,
        topic: String(row.topic),
        factLabel: String(row.fact_label),
        factValue: String(row.fact_value),
        validFrom: formatDateOnly(row.valid_from),
        similarity: Number(row.similarity),
      }));
    },
  };
}
