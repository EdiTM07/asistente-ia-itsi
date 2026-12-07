-- 0012_storage_bucket.sql (private bucket for original documents, 20 MiB limit)
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('documentos-originales', 'documentos-originales', false, 20971520)
ON CONFLICT (id) DO NOTHING;
