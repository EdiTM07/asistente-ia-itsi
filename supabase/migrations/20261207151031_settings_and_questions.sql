-- 0008_settings_and_questions.sql
CREATE TABLE itsi.app_settings (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_by uuid REFERENCES itsi.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE itsi.suggested_questions (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text      text NOT NULL,
  position  int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true
);
