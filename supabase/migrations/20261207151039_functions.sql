-- 0011_functions.sql
CREATE OR REPLACE FUNCTION itsi.match_chunks(
  query_embedding extensions.vector(768),
  match_count     int   DEFAULT 4,
  min_similarity  float DEFAULT 0.55
)
RETURNS TABLE (
  id             uuid,
  document_id    uuid,
  document_title text,
  doc_code       text,
  section        text,
  content        text,
  valid_from     date,
  similarity     float
)
LANGUAGE sql STABLE
SET search_path = itsi, extensions
AS $$
  SELECT
    c.id,
    c.document_id,
    d.title,
    d.doc_code,
    c.section,
    c.content,
    d.valid_from,
    1 - (c.embedding <=> query_embedding) AS similarity
  FROM chunks c
  JOIN documents d ON d.id = c.document_id
  WHERE d.status = 'vigente'
    AND 1 - (c.embedding <=> query_embedding) >= min_similarity
  ORDER BY c.embedding <=> query_embedding
  LIMIT match_count;
$$;
