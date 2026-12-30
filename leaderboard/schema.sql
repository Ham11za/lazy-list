-- Lazy List leaderboard — D1 schema
-- Paste this whole file in the D1 dashboard: lazy-list-db -> Console -> Execute.

CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,                 -- SHA-256 of the device secret (never the secret itself)
  name TEXT NOT NULL DEFAULT '',       -- public name, empty = anonymous
  total_minutes INTEGER NOT NULL DEFAULT 0,
  week_minutes INTEGER NOT NULL DEFAULT 0,
  week_key TEXT NOT NULL DEFAULT '',   -- ISO week in UTC, e.g. 2026-W01
  day_minutes INTEGER NOT NULL DEFAULT 0,
  day_key TEXT NOT NULL DEFAULT '',    -- UTC day, e.g. 2026-12-30
  streak INTEGER NOT NULL DEFAULT 0,   -- days, shown next to the name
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
