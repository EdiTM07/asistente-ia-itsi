-- 0004_chunks.sql
-- Vector dimension = 768 (single source of truth for pgvector embeddings)
CREATE TABLE itsi.chunks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES itsi.documents(id) ON DELETE CASCADE,
  section     text,
  page        int,
  position    int NOT NULL,
  content     text NOT NULL,
  tokens      int,
  embedding   extensions.vector(768) NOT NULL,
  embed_model text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX chunks_document_idx  ON itsi.chunks (document_id);
CREATE INDEX chunks_embedding_idx ON itsi.chunks USING hnsw (embedding extensions.vector_cosine_ops);
