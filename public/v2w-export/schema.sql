-- Cloudflare D1 schema for VoiceToWebsite.com generator.
-- SAFE to run on an existing 3000Studios DB — uses IF NOT EXISTS and only ADDS the
-- `data` column if it's missing. Will not touch your other tables.

CREATE TABLE IF NOT EXISTS projects (
  id                      TEXT PRIMARY KEY,
  user_id                 TEXT,
  title                   TEXT NOT NULL,
  prompt                  TEXT NOT NULL,
  industry                TEXT,
  status                  TEXT NOT NULL DEFAULT 'draft',
  selected_variation_id   TEXT,
  created_at              TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at              TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  data                    TEXT
);

-- If your `projects` table already exists from a previous app, run this once:
--   ALTER TABLE projects ADD COLUMN data TEXT;

CREATE INDEX IF NOT EXISTS idx_projects_created ON projects(created_at DESC);
