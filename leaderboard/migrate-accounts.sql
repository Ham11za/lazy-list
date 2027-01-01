-- Lazy List — add accounts to an existing leaderboard database
-- Paste these three statements in the D1 dashboard Console (one at a time),
-- lazy-list-db -> Console -> Execute. Safe to run more than once.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  username_lower TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  country TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS auth_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_tokens_user
  ON auth_tokens (user_id);

CREATE INDEX IF NOT EXISTS idx_auth_tokens_expires
  ON auth_tokens (expires_at);

-- Already created auth_tokens or users before? Just deploy the new worker.js:
-- it adds the expires_at column to auth_tokens (giving old tokens the normal
-- 30-day life counted from created_at) and the country column to users itself
-- on the first request. Country is filled on the next login or app open.
-- Optional manual equivalent: ALTER TABLE users ADD COLUMN country TEXT NOT NULL DEFAULT '';
