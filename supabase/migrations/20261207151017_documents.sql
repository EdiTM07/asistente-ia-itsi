-- 0003_documents.sql
CREATE TABLE itsi.documents (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_code    text NOT NULL,
  title       text NOT NULL,
  doc_type    text NOT NULL CHECK (doc_type IN ('reglamento', 'instructivo', 'formato', 'calendario', 'arancel', 'circular', 'faq')),
  version     text NOT NULL,
  issued_on   date,
  valid_from  date,
  valid_to    date,
  status      text NOT NULL DEFAULT 'vigente' CHECK (status IN ('vigente', 'derogado', 'borrador')),
  source_ref  text,
  file_path   text,                          -- path in Supabase Storage
  file_hash   text NOT NULL,
  is_sample   boolean NOT NULL DEFAULT false,
  uploaded_by uuid REFERENCES itsi.profiles(id),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (doc_code, version)
);

CREATE INDEX documents_status_idx ON itsi.documents (status);
