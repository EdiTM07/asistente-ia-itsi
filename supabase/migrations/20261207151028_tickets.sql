-- 0007_tickets.sql
CREATE TABLE itsi.ticket_sequences (
  year        int PRIMARY KEY,
  last_number int NOT NULL DEFAULT 0
);

CREATE TABLE itsi.tickets (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code       text NOT NULL UNIQUE,
  suggested_area    text NOT NULL DEFAULT 'Otro' CHECK (suggested_area IN ('Secretaría', 'Financiero', 'Otro')),
  summary           text NOT NULL,
  contact_name      text,
  contact_info      text,
  consent           boolean NOT NULL DEFAULT false,
  status            text NOT NULL DEFAULT 'abierto' CHECK (status IN ('abierto', 'en_proceso', 'cerrado')),
  assigned_to       uuid REFERENCES itsi.profiles(id),
  resolution_note   text,
  conversation_id   uuid REFERENCES itsi.conversations(id),
  notified          boolean NOT NULL DEFAULT false,
  notify_attempts   int NOT NULL DEFAULT 0,
  notify_last_error text,
  is_demo           boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  closed_at         timestamptz,
  CHECK (contact_info IS NULL OR consent = true)
);

CREATE INDEX tickets_status_idx  ON itsi.tickets (status, created_at DESC);
CREATE INDEX tickets_created_idx ON itsi.tickets (created_at DESC);
