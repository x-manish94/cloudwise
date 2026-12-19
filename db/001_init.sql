-- CloudWise Neon Postgres schema migration
-- Run once manually or let the app's idempotent ensureScenariosTable() create it automatically.

CREATE TABLE IF NOT EXISTS scenarios (
  id text PRIMARY KEY,
  name text NOT NULL,
  input jsonb NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS scenarios_created_at_idx
  ON scenarios (created_at DESC);
