-- 0005_key_facts.sql
CREATE TABLE itsi.key_facts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES itsi.documents(id) ON DELETE CASCADE,
  topic       text NOT NULL,
  fact_label  text NOT NULL,
  fact_value  text NOT NULL,
  valid_from  date,
  valid_to    date,
  embedding   extensions.vector(768),       -- embedding of "topic + fact_label"
  is_sample   boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX key_facts_embedding_idx ON itsi.key_facts USING hnsw (embedding extensions.vector_cosine_ops);
