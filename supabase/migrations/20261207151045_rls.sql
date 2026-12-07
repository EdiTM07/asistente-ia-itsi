-- 0013_rls.sql (RLS enabled on ALL tables, NO policies for anon/authenticated = deny all)
ALTER TABLE itsi.profiles            ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.documents           ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.chunks              ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.key_facts           ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.conversations       ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.messages            ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.ticket_sequences    ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.tickets             ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.app_settings        ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.suggested_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.ingestion_batches   ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.ingestion_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE itsi.audit_log           ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA itsi FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA itsi FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA itsi FROM anon, authenticated;
