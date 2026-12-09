-- Atomic yearly sequence for auto-generated document codes (DOC-AAAA-NNNN)
CREATE TABLE IF NOT EXISTS itsi.document_sequences (
  year        int PRIMARY KEY,
  last_number int NOT NULL DEFAULT 0
);

ALTER TABLE itsi.document_sequences ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE itsi.document_sequences FROM anon, authenticated;
