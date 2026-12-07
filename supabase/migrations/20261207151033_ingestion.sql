-- 0009_ingestion.sql
CREATE TABLE itsi.ingestion_batches (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by  uuid REFERENCES itsi.profiles(id),
  status      text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'procesando', 'completado', 'con_errores', 'cancelado')),
  total       int NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);

CREATE TABLE itsi.ingestion_items (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id       uuid NOT NULL REFERENCES itsi.ingestion_batches(id) ON DELETE CASCADE,
  file_name      text NOT NULL,
  doc_code       text,
  status         text NOT NULL DEFAULT 'en_cola' CHECK (status IN ('en_cola', 'leyendo', 'dividiendo', 'embeddings', 'guardando', 'listo', 'omitido', 'error')),
  message        text,
  chunks_created int,
  metadata       jsonb NOT NULL DEFAULT '{}',
  temp_path      text,                           -- temporary path in Storage
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
