-- Run this once in your Cloudflare D1 database:
--   wrangler d1 execute <DB_NAME> --file=schema.sql
-- (the app also auto-creates the schema on first API call)

CREATE TABLE IF NOT EXISTS projects (
  id          TEXT PRIMARY KEY,
  prompt      TEXT,
  brand_name  TEXT,
  data        TEXT NOT NULL,   -- full JSON site spec
  created_at  TEXT NOT NULL,
  updated_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_projects_created ON projects(created_at DESC);
