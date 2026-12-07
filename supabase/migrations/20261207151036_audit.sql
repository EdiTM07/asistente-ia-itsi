-- 0010_audit.sql
CREATE TABLE itsi.audit_log (
  id         bigserial PRIMARY KEY,
  user_id    uuid REFERENCES itsi.profiles(id),
  action     text NOT NULL,          -- e.g. 'document.upload', 'document.supersede', 'ticket.update', 'settings.update'
  entity     text,
  entity_id  text,
  detail     jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_log_created_idx ON itsi.audit_log (created_at DESC);
