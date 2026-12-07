-- 0002_profiles.sql (profile and role for each Supabase Auth user)
CREATE TABLE itsi.profiles (
  id            uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     text NOT NULL,
  role          text NOT NULL CHECK (role IN ('admin', 'staff')),
  is_active     boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
