-- Lazy List leaderboard — D1 schema (fresh database)
-- Paste this whole file in the D1 dashboard: lazy-list-db -> Console -> Execute.
-- If the leaderboard tables already exist, run migrate-accounts.sql instead.

CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,                 -- user id from the users table
  name TEXT NOT NULL DEFAULT '',       -- display name = account username
  total_minutes INTEGER NOT NULL DEFAULT 0,
  week_minutes INTEGER NOT NULL DEFAULT 0,
  week_key TEXT NOT NULL DEFAULT '',   -- ISO week in UTC, e.g. 2026-W01
  day_minutes INTEGER NOT NULL DEFAULT 0,
  day_key TEXT NOT NULL DEFAULT '',    -- UTC day, e.g. 2026-12-30
  streak INTEGER NOT NULL DEFAULT 0,   -- days, counted by the Worker
  streak_day TEXT NOT NULL DEFAULT '', -- UTC day (YYYY-MM-DD) of the last counted day
  updated_at INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_players_total
  ON players (total_minutes DESC, updated_at ASC);

CREATE INDEX IF NOT EXISTS idx_players_week
  ON players (week_key, week_minutes DESC, updated_at ASC);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,                 -- random session id from the app (retries are ignored)
  player_id TEXT NOT NULL,
  minutes INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_player
  ON sessions (player_id);

CREATE INDEX IF NOT EXISTS idx_sessions_created
  ON sessions (created_at);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                 -- random user id
  username TEXT NOT NULL,              -- display name / leaderboard name
  username_lower TEXT NOT NULL UNIQUE, -- lowercase username, used for login + uniqueness
  salt TEXT NOT NULL,                  -- random salt for the password hash
  password_hash TEXT NOT NULL,         -- PBKDF2-SHA256(password, salt)
  created_at INTEGER NOT NULL,
  country TEXT NOT NULL DEFAULT ''     -- ISO 3166-1 alpha-2 code from Cloudflare (empty = unknown)
);

CREATE TABLE IF NOT EXISTS auth_tokens (
  token_hash TEXT PRIMARY KEY,         -- SHA-256 of the login token (never the token itself)
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL          -- token stops working after this time (30 days)
);

CREATE INDEX IF NOT EXISTS idx_auth_tokens_user
  ON auth_tokens (user_id);

CREATE INDEX IF NOT EXISTS idx_auth_tokens_expires
  ON auth_tokens (expires_at);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,                -- e.g. signup:ip:<sha256 prefix> or login:user:<name>
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL            -- window end in ms since epoch
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset
  ON rate_limits (reset_at);
