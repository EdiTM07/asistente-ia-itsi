-- 0001_schema_extensions.sql
CREATE SCHEMA IF NOT EXISTS itsi;
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

-- No access for Data API roles: backend is the single gateway
REVOKE ALL ON SCHEMA itsi FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA itsi REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA itsi REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA itsi REVOKE ALL ON SEQUENCES FROM anon, authenticated;
