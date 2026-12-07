-- 0006_conversations.sql
CREATE TABLE itsi.conversations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  channel    text NOT NULL DEFAULT 'web' CHECK (channel IN ('web', 'embed')),
  is_demo    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX conversations_session_idx ON itsi.conversations (session_id);

CREATE TABLE itsi.messages (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id  uuid NOT NULL REFERENCES itsi.conversations(id) ON DELETE CASCADE,
  role             text NOT NULL CHECK (role IN ('user', 'assistant')),
  content          text NOT NULL,
  source_chunk_ids uuid[] NOT NULL DEFAULT '{}',
  confidence       text CHECK (confidence IN ('alta', 'media', 'baja')),
  requires_human   boolean NOT NULL DEFAULT false,
  suggested_area   text,
  rating           smallint CHECK (rating IN (-1, 1)),
  handled          boolean NOT NULL DEFAULT false,
  response_ms      int,
  model_used       text,
  used_fallback    boolean NOT NULL DEFAULT false,
  top_similarity   real,
  llm_called       boolean NOT NULL DEFAULT false,
  tokens_in        int,
  tokens_out       int,
  is_demo          boolean NOT NULL DEFAULT false,
  meta             jsonb NOT NULL DEFAULT '{}',     -- reason (no_context, out_of_scope, upstream_error), threshold used, etc.
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX messages_conversation_idx ON itsi.messages (conversation_id, created_at);
CREATE INDEX messages_created_idx      ON itsi.messages (created_at DESC);
CREATE INDEX messages_unanswered_idx   ON itsi.messages (created_at)
  WHERE role = 'assistant' AND (requires_human OR confidence = 'baja' OR rating = -1);
