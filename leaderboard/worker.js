// Lazy List accounts + leaderboard API — Cloudflare Worker + D1
// Binding expected in the Worker settings: DB -> lazy-list-db
//
// Endpoints:
//   GET  /health                                   -> { ok: true, serverTime }
// Every public API reply also carries serverTime (epoch ms) so the app can
// anchor its anti-cheat clock to real server time instead of the device date.
//
// Every table (users, auth_tokens, players, sessions) is created automatically
// the first time an API request arrives, so no manual SQL step is required.
//   POST /auth/signup  { username, password }      -> { token, user }
//   POST /auth/login   { username, password }      -> { token, user }
//   POST /auth/logout  (Authorization: Bearer ...) -> { ok: true }
//   POST /auth/change-password (Authorization) { currentPassword, newPassword } -> { ok: true }
//   POST /auth/logout-all      (Authorization) -> { ok: true, revoked }
//   POST /auth/delete-account  (Authorization) { password } -> { ok: true }
//   GET  /me           (Authorization: Bearer ...) -> { user, player }
//   GET  /leaderboard?range=week|all (optional Bearer) -> top 10 + your own rank
//   POST /session      (Authorization: Bearer ...) { sessionId, minutes, finishedAt? }
//   POST /focus/start (Authorization) { sessionId, minutes } -> { active }
//   POST /focus/pause (Authorization) { sessionId } -> { active }
//   POST /focus/resume (Authorization) { sessionId } -> { active }
//   POST /focus/stop  (Authorization) { sessionId } -> { ok: true }
//   GET  /admin/users?q=&limit=&offset=&sort=  (Authorization: Bearer <ADMIN_KEY>) -> user list + totals
//   GET  /admin/user?id=&sessionLimit=&sessionOffset= (Authorization: Bearer <ADMIN_KEY>) -> one user in full
//   POST /admin/delete-user (Authorization: Bearer <ADMIN_KEY>) { id, confirmUsername } -> { ok: true }
//   POST /admin/adjust-minutes (Authorization: Bearer <ADMIN_KEY>) { id, scope, operation, minutes, reason, resetStreak? } -> { ok: true, player }
//
// Admin endpoints require a Worker secret named ADMIN_KEY (at least 16
// characters). Password hashes, salts, token hashes and raw tokens are never
// returned by the admin API.
// Accounts are username + password. Passwords are never stored in clear:
// each one is hashed with PBKDF2 (random salt). Login returns a random token
// and only the SHA-256 of that token is stored in D1. Tokens are valid for
// 30 days, and old / expired tokens are cleaned up automatically. Scores are
// only added on the server, one small session at a time, with a daily cap and
// a real-time budget, and the streak is counted by the Worker itself. Auth
// endpoints are rate-limited in D1 (IPs are stored only as hashes).

const WORKER_VERSION = "2.0.0";
const LANGUAGES = ["en", "ar", "fr", "pt", "es"];
const SCHEMA_VERSION = "4";
const MAX_MINUTES = 180;
const MAX_DAILY_MINUTES = 720; // 12 hours a day, counted in UTC days
const TOP_LIMIT = 10;
const MIN_PASSWORD = 6;
const MAX_PASSWORD = 128;
const PBKDF2_ITERATIONS = 10000;
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // a login stays valid for 30 days
const MAX_TOKENS_PER_USER = 10; // newest logins kept, older ones are dropped
const MAX_SESSION_AGE_MS = 30 * 24 * 60 * 60 * 1000; // finishedAt older than 30 days is clamped
const FOCUS_BUDGET_GRACE_MINUTES = 2; // small allowance for clock rounding on new accounts
const SESSION_RETENTION_MS = 90 * 24 * 60 * 60 * 1000; // old session ids only matter for dedup/cleanup
const MAX_ACTIVE_FOCUS_GRACE_MS = 10 * 60 * 1000; // stale lock cleanup allowance
const SESSION_RATE_LIMIT = 90; // credited focus sessions per account
const SESSION_RATE_WINDOW_MS = 10 * 60 * 1000;
const LEADERBOARD_RATE_LIMIT = 300; // leaderboard reads per IP
const LEADERBOARD_RATE_WINDOW_MS = 10 * 60 * 1000;
const RESET_IP_LIMIT = 20;
const RESET_IP_WINDOW_MS = 60 * 60 * 1000;
const CLIENT_ERROR_IP_LIMIT = 30;
const CLIENT_ERROR_WINDOW_MS = 60 * 60 * 1000;
const MAX_FARM_BYTES = 12000;
const MAX_PROFILE_BATCH = 20;
const SUBTITLE_PLACEHOLDER = null;

// Simple D1-backed rate limits for the auth endpoints. The IP limits are kept
// generous because several students can share one school or carrier IP.
const LOGIN_IP_LIMIT = 60; // login attempts per IP
const LOGIN_IP_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_USER_LIMIT = 10; // failed logins per username
const LOGIN_USER_WINDOW_MS = 15 * 60 * 1000;
const SIGNUP_IP_LIMIT = 10; // new accounts per IP
const SIGNUP_IP_WINDOW_MS = 60 * 60 * 1000;
const CONFIRM_USER_LIMIT = 10; // wrong current-password checks per account
const CONFIRM_USER_WINDOW_MS = 15 * 60 * 1000;

// Admin API. Set ADMIN_KEY as a Worker secret (at least 16 chars).
const ADMIN_KEY_MIN_LENGTH = 16;
const ADMIN_KEY_MAX_LENGTH = 256;
const ADMIN_IP_LIMIT = 20; // failed admin-key attempts per IP
const ADMIN_IP_WINDOW_MS = 15 * 60 * 1000;
const ADMIN_USERS_DEFAULT_LIMIT = 50;
const ADMIN_USERS_MAX_LIMIT = 100;
const ADMIN_SESSIONS_DEFAULT_LIMIT = 100;
const ADMIN_SESSIONS_MAX_LIMIT = 200;
const USER_ID_PATTERN = /^[a-f0-9]{32}$/;
const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;

const BANNED_WORDS = [
  "fuck", "shit", "bitch", "asshole", "dick", "porn", "slut", "whore",
  "كس", "شرموط", "خرا", "قحبة", "عاهرة",
];

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(),
    },
  });
}

function errorJson(status, code) {
  return json({ ok: false, error: code }, status);
}

function rateLimitJson(retryAfterSeconds) {
  const retryAfter = Math.max(1, Math.ceil(Number(retryAfterSeconds) || 1));
  return new Response(JSON.stringify({ ok: false, error: "rate_limited", retryAfter }), {
    status: 429,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": String(retryAfter),
      ...corsHeaders(),
    },
  });
}

function isSessionId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(value);
}

function isTokenShape(value) {
  return typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
}

function toHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function randomHex(bytes) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return toHex(arr);
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return toHex(new Uint8Array(digest));
}

async function hashPassword(password, saltHex) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: hexToBytes(saltHex), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    material,
    256
  );
  return toHex(new Uint8Array(bits));
}

function sameString(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function cleanUsername(raw) {
  if (typeof raw !== "string") return "";
  return raw.normalize("NFKC").replace(/\s+/g, " ").trim();
}

// Returns "" when the username is fine, or the error code to send back.
// A forbidden word gets its own code so the app can show a clearer message.
function usernameError(name) {
  if (name.length < 2 || name.length > 16) return "invalid_username";
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(name)) return "invalid_username";
  if (/(https?:|www\.|\.com|\.net|\.org|@)/i.test(name)) return "invalid_username";
  const lower = name.toLowerCase();
  if (BANNED_WORDS.some((word) => lower.includes(word))) return "username_banned";
  return "";
}

// ISO week in UTC, e.g. "2026-W01". Every Monday 00:00 UTC the weekly board
// starts fresh for everyone (old week_minutes rows are simply ignored).
function isoWeekKey(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function utcDayKey(date) {
  return date.toISOString().slice(0, 10);
}

function monthKey() { return new Date().toISOString().slice(0, 7); }
function yearKey() { return new Date().toISOString().slice(0, 4); }

function normalizeRange(value) {
  const range = String(value || "").toLowerCase();
  return ["week", "month", "year", "all"].includes(range) ? range : "week";
}

// Describes which stored column/key a leaderboard range uses.
function rangeConfig(range) {
  if (range === "all") {
    return { type: "all", column: "total_minutes", keyColumn: "", key: "" };
  }
  if (range === "month") {
    return { type: "keyed", column: "month_minutes", keyColumn: "month_key", key: monthKey() };
  }
  if (range === "year") {
    return { type: "keyed", column: "year_minutes", keyColumn: "year_key", key: yearKey() };
  }
  return {
    type: "keyed",
    column: "week_minutes",
    keyColumn: "week_key",
    key: isoWeekKey(new Date()),
  };
}

function formatRecoveryCode(raw) {
  const clean = String(raw || "").toUpperCase().replace(/[^0-9A-F]/g, "");
  return clean.match(/.{1,4}/g) ? clean.match(/.{1,4}/g).join("-") : clean;
}

function dayNumberFromKey(dayKey) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dayKey || ""));
  if (!match) return NaN;
  return Math.floor(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86400000);
}

async function clientIpKey(request) {
  const cf = request.headers.get("CF-Connecting-IP");
  const forwarded = request.headers.get("X-Forwarded-For");
  const raw = (cf || (forwarded ? forwarded.split(",")[0] : "") || "unknown").trim();
  return (await sha256Hex(raw)).slice(0, 32);
}

// ISO 3166-1 alpha-2 code from Cloudflare's IP geolocation. "XX" (unknown)
// and anything malformed are stored as an empty string.
function normalizeCountry(value) {
  const code = String(value || "").trim().toUpperCase();
  if (!COUNTRY_CODE_PATTERN.test(code) || code === "XX") return "";
  return code;
}

function storedCountry(value) {
  return normalizeCountry(value);
}

// Cloudflare always provides request.cf.country at the edge. The header is a
// fallback for local/test requests where request.cf is not populated.
function requestCountry(request) {
  const cf = request.cf;
  if (cf && typeof cf.country === "string") return normalizeCountry(cf.country);
  return normalizeCountry(request.headers.get("CF-IPCountry"));
}

// Returns { limited: true, retryAfter } when the key already reached its limit.
async function checkRateLimit(env, key, limit) {
  const now = Date.now();
  const row = await env.DB.prepare("SELECT count, reset_at FROM rate_limits WHERE key = ?")
    .bind(key)
    .first();
  if (!row) return { limited: false, retryAfter: 0 };
  const resetAt = Number(row.reset_at) || 0;
  if (resetAt <= now) return { limited: false, retryAfter: 0 };
  if ((Number(row.count) || 0) >= limit) {
    return { limited: true, retryAfter: Math.max(1, Math.ceil((resetAt - now) / 1000)) };
  }
  return { limited: false, retryAfter: 0 };
}

// Counts one attempt for a key in a fixed window. Refuses once the limit is reached.
async function hitRateLimit(env, key, limit, windowMs) {
  const now = Date.now();
  const row = await env.DB.prepare("SELECT count, reset_at FROM rate_limits WHERE key = ?")
    .bind(key)
    .first();
  let count = 1;
  let resetAt = now + windowMs;
  if (row && Number(row.reset_at) > now) {
    if ((Number(row.count) || 0) >= limit) {
      return { limited: true, retryAfter: Math.max(1, Math.ceil((Number(row.reset_at) - now) / 1000)) };
    }
    count = (Number(row.count) || 0) + 1;
    resetAt = Number(row.reset_at);
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM rate_limits WHERE reset_at <= ?").bind(now),
    env.DB.prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET count = excluded.count, reset_at = excluded.reset_at`
    ).bind(key, count, resetAt),
  ]);
  return { limited: false, retryAfter: 0 };
}

async function readJson(request, maxBytes = 4096) {
  try {
    const text = await request.text();
    if (text.length > maxBytes) return null;
    const data = JSON.parse(text);
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

// Create every table on first use (safe to run many times). This saves an
// extra manual SQL step in the Cloudflare dashboard, even for a brand-new
// database.
const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    username_lower TEXT NOT NULL UNIQUE,
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    country TEXT NOT NULL DEFAULT '',
    recovery_hash TEXT NOT NULL DEFAULT '',
    last_seen_at INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS auth_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS players (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    total_minutes INTEGER NOT NULL DEFAULT 0,
    week_minutes INTEGER NOT NULL DEFAULT 0,
    week_key TEXT NOT NULL DEFAULT '',
    day_minutes INTEGER NOT NULL DEFAULT 0,
    day_key TEXT NOT NULL DEFAULT '',
    streak INTEGER NOT NULL DEFAULT 0,
    streak_day TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL DEFAULT 0,
    month_minutes INTEGER NOT NULL DEFAULT 0,
    month_key TEXT NOT NULL DEFAULT '',
    year_minutes INTEGER NOT NULL DEFAULT 0,
    year_key TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    player_id TEXT NOT NULL,
    minutes INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER NOT NULL,
    reset_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS active_focus (
    user_id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    minutes INTEGER NOT NULL DEFAULT 0,
    started_at INTEGER NOT NULL,
    paused_at INTEGER NOT NULL DEFAULT 0,
    paused_total INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS intro_seen (
    user_id TEXT PRIMARY KEY,
    lang TEXT NOT NULL DEFAULT '',
    seen_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS admin_audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    target_id TEXT NOT NULL DEFAULT '',
    target_name TEXT NOT NULL DEFAULT '',
    detail TEXT NOT NULL DEFAULT '',
    at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS farm_backups (
    user_id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS client_errors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT '',
    line INTEGER NOT NULL DEFAULT 0,
    at INTEGER NOT NULL
  )`,
];

// Indexes are created after every old table has been upgraded with its missing
// columns. Creating an index on a column that an older database does not have
// yet (for example month_key on players) would make every API request fail.
const INDEX_STATEMENTS = [
  "CREATE INDEX IF NOT EXISTS idx_players_total ON players (total_minutes DESC, updated_at ASC)",
  "CREATE INDEX IF NOT EXISTS idx_players_week ON players (week_key, week_minutes DESC, updated_at ASC)",
  "CREATE INDEX IF NOT EXISTS idx_sessions_player ON sessions (player_id)",
  "CREATE INDEX IF NOT EXISTS idx_sessions_created ON sessions (created_at)",
  "CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON rate_limits (reset_at)",
  "CREATE INDEX IF NOT EXISTS idx_players_month ON players (month_key, month_minutes DESC, updated_at ASC)",
  "CREATE INDEX IF NOT EXISTS idx_players_year ON players (year_key, year_minutes DESC, updated_at ASC)",
  "CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON sessions (created_at)",
  "CREATE INDEX IF NOT EXISTS idx_admin_audit_at ON admin_audit (at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_client_errors_at ON client_errors (at DESC)",
];

function isDuplicateColumnError(err) {
  const message = String((err && err.message) || err || "").toLowerCase();
  return message.includes("duplicate column");
}

let schemaReady = null;
function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = (async () => {
      for (const sql of SCHEMA_STATEMENTS) {
        await env.DB.prepare(sql).run();
      }
      // Databases created before tokens had an expiry date get the new column.
      try {
        await env.DB.prepare(
          "ALTER TABLE auth_tokens ADD COLUMN expires_at INTEGER NOT NULL DEFAULT 0"
        ).run();
      } catch (err) {
        if (!isDuplicateColumnError(err)) throw err;
      }
      // Older player rows get the day of their last counted streak day.
      try {
        await env.DB.prepare(
          "ALTER TABLE players ADD COLUMN streak_day TEXT NOT NULL DEFAULT ''"
        ).run();
      } catch (err) {
        if (!isDuplicateColumnError(err)) throw err;
      }
      // Older accounts get a country column; it is filled on their next login
      // or when the app opens (/me), using Cloudflare's country geolocation.
      try {
        await env.DB.prepare(
          "ALTER TABLE users ADD COLUMN country TEXT NOT NULL DEFAULT ''"
        ).run();
      } catch (err) {
        if (!isDuplicateColumnError(err)) throw err;
      }
      // Version 2 additions (all safe to repeat on every fresh deployment).
      const alterStatements = [
        "ALTER TABLE users ADD COLUMN recovery_hash TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE users ADD COLUMN last_seen_at INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE players ADD COLUMN month_minutes INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE players ADD COLUMN month_key TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE players ADD COLUMN year_minutes INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE players ADD COLUMN year_key TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE auth_tokens ADD COLUMN device TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE active_focus ADD COLUMN paused_at INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE active_focus ADD COLUMN paused_total INTEGER NOT NULL DEFAULT 0",
      ];
      for (const sql of alterStatements) {
        try {
          await env.DB.prepare(sql).run();
        } catch (err) {
          if (!isDuplicateColumnError(err)) throw err;
        }
      }
      // Only now that every old table has all its columns, add the indexes.
      for (const sql of INDEX_STATEMENTS) {
        await env.DB.prepare(sql).run();
      }
      // Existing streaks stay alive: use the day of the player's latest
      // recorded session so the next session continues (or breaks) them as usual.
      const legacyStreaks = await env.DB.prepare(
        `SELECT p.id AS id, MAX(s.created_at) AS last_at
           FROM players p JOIN sessions s ON s.player_id = p.id
          WHERE p.streak > 0 AND (p.streak_day IS NULL OR p.streak_day = '')
          GROUP BY p.id`
      ).all();
      for (const row of (legacyStreaks && legacyStreaks.results) || []) {
        const lastAt = Number(row.last_at);
        if (!Number.isFinite(lastAt) || lastAt <= 0) continue;
        await env.DB.prepare(
          "UPDATE players SET streak_day = ? WHERE id = ? AND (streak_day IS NULL OR streak_day = '')"
        )
          .bind(utcDayKey(new Date(lastAt)), row.id)
          .run();
      }
      // Tokens issued before this update keep the normal 30-day life, counted
      // from the moment they were created.
      await env.DB.prepare(
        "UPDATE auth_tokens SET expires_at = created_at + ? WHERE expires_at = 0"
      )
        .bind(TOKEN_TTL_MS)
        .run();
      await env.DB.prepare(
        "CREATE INDEX IF NOT EXISTS idx_auth_tokens_user ON auth_tokens (user_id)"
      ).run();
      await env.DB.prepare(
        "CREATE INDEX IF NOT EXISTS idx_auth_tokens_expires ON auth_tokens (expires_at)"
      ).run();
      // Housekeeping: session ids are only needed for duplicate protection and
      // recent stats, so drop rows older than 90 days (player totals/streaks
      // are stored separately and are not touched).
      await env.DB.prepare("DELETE FROM sessions WHERE created_at < ?")
        .bind(Date.now() - SESSION_RETENTION_MS)
        .run();
    })().catch((err) => {
      schemaReady = null; // try again on the next request
      throw err;
    });
  }
  return schemaReady;
}

function findPlayer(env, id) {
  return env.DB.prepare("SELECT * FROM players WHERE id = ?").bind(id).first();
}

function publicState(player) {
  return {
    name: player.name || null,
    totalMinutes: Number(player.total_minutes) || 0,
    weekMinutes: Number(player.week_minutes) || 0,
    monthMinutes: Number(player.month_minutes) || 0,
    yearMinutes: Number(player.year_minutes) || 0,
    streak: Number(player.streak) || 0,
  };
}

function bearerToken(request) {
  const header = request.headers.get("Authorization") || "";
  const match = /^Bearer\s+([0-9a-f]{64})$/.exec(header.trim());
  return match ? match[1] : null;
}

// Returns the logged-in user for this request, or null when no valid token.
// A token that has passed its 30-day expiry is deleted and rejected.
async function authenticate(request, env) {
  const token = bearerToken(request);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT u.id AS id, u.username AS username, u.created_at AS created_at,
            u.country AS country, u.last_seen_at AS last_seen_at, t.expires_at AS expires_at
       FROM auth_tokens t JOIN users u ON u.id = t.user_id
      WHERE t.token_hash = ?`
  )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  if (!(Number(row.expires_at) > Date.now())) {
    await env.DB.prepare("DELETE FROM auth_tokens WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }
  return {
    id: row.id,
    username: row.username,
    createdAt: Number(row.created_at) || 0,
    country: storedCountry(row.country),
    lastSeenAt: Number(row.last_seen_at) || 0,
    tokenHash,
  };
}

function tokenDeviceLabel(request) {
  const ua = String(request.headers.get("User-Agent") || "").slice(0, 80);
  if (!ua) return "";
  // A short non-reversible label for the admin token list, never the raw UA.
  return ua
    .replace(/\s+/g, " ")
    .slice(0, 40);
}

async function issueToken(env, userId, device = "") {
  const token = randomHex(32);
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO auth_tokens (token_hash, user_id, created_at, expires_at, device) VALUES (?, ?, ?, ?, ?)"
    ).bind(tokenHash, userId, now, now + TOKEN_TTL_MS, String(device || "").slice(0, 60)),
    // Cleanup: drop every expired token, then keep only this user's newest logins.
    env.DB.prepare("DELETE FROM auth_tokens WHERE expires_at <= ?").bind(now),
    env.DB.prepare(
      `DELETE FROM auth_tokens
        WHERE user_id = ?
          AND token_hash NOT IN (
            SELECT token_hash FROM auth_tokens
             WHERE user_id = ?
             ORDER BY created_at DESC, token_hash DESC
             LIMIT ?
          )`
    ).bind(userId, userId, MAX_TOKENS_PER_USER),
  ]);
  return token;
}

function parseLeaderboardFilters(url) {
  const rawCountry = normalizeCountry(url.searchParams.get("country") || "");
  const namesRaw = (url.searchParams.get("names") || "").slice(0, 400);
  const names = namesRaw
    .split(",")
    .map((n) => cleanUsername(n).toLowerCase())
    .filter((n) => n.length >= 2 && n.length <= 16)
    .slice(0, MAX_PROFILE_BATCH);
  return { country: rawCountry, names: Array.from(new Set(names)) };
}

function filterSql(filters, alias = "p") {
  const join = filters.country ? "JOIN users fu ON fu.id = p.id" : "";
  const clauses = [];
  const params = [];
  if (filters.country) {
    clauses.push("fu.country = ?");
    params.push(filters.country);
  }
  if (filters.names && filters.names.length) {
    clauses.push(`LOWER(${alias}.name) IN (${filters.names.map(() => "?").join(",")})`);
    params.push(...filters.names);
  }
  return { join, clauses, params };
}

async function rankInfo(env, player, range, filters = {}) {
  if (!player) return null;
  const cfg = rangeConfig(range);
  const minutes =
    cfg.type === "all"
      ? Number(player.total_minutes) || 0
      : player[cfg.keyColumn] === cfg.key
        ? Number(player[cfg.column]) || 0
        : 0;
  if (minutes <= 0) return null;
  const f = filterSql(filters);
  const baseWhere = [];
  const baseParams = [];
  if (cfg.type !== "all") {
    baseWhere.push(`p.${cfg.keyColumn} = ?`);
    baseParams.push(cfg.key);
  }
  baseWhere.push(`p.${cfg.column} > 0`);
  baseWhere.push(...f.clauses);
  baseParams.push(...f.params);
  const whereSql = baseWhere.join(" AND ");
  const ahead = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM players p ${f.join}
      WHERE ${whereSql}
        AND (p.${cfg.column} > ? OR (p.${cfg.column} = ? AND (p.updated_at < ? OR (p.updated_at = ? AND p.id < ?))))`
  )
    .bind(...baseParams, minutes, minutes, player.updated_at, player.updated_at, player.id)
    .first();
  const total = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM players p ${f.join} WHERE ${whereSql}`
  )
    .bind(...baseParams)
    .first();
  return {
    rank: Number(ahead.n) + 1,
    minutes,
    streak: Number(player.streak) || 0,
    totalPlayers: Number(total.n) || 0,
  };
}

// Updates the stored country and last-seen time. Writes are throttled so a
// burst of app requests does not hammer D1.
async function touchUser(env, auth, request) {
  const country = requestCountry(request);
  const now = Date.now();
  const needCountry = country && country !== auth.country;
  const needSeen = !auth.lastSeenAt || now - auth.lastSeenAt > 60 * 1000;
  if (needCountry && needSeen) {
    await env.DB.prepare("UPDATE users SET country = ?, last_seen_at = ? WHERE id = ?")
      .bind(country, now, auth.id)
      .run();
  } else if (needCountry) {
    await env.DB.prepare("UPDATE users SET country = ? WHERE id = ?").bind(country, auth.id).run();
  } else if (needSeen) {
    await env.DB.prepare("UPDATE users SET last_seen_at = ? WHERE id = ?").bind(now, auth.id).run();
  }
  if (country) auth.country = country;
  auth.lastSeenAt = now;
}

async function hasSeenIntroServer(env, userId) {
  const row = await env.DB.prepare("SELECT user_id FROM intro_seen WHERE user_id = ?")
    .bind(userId)
    .first();
  return Boolean(row);
}

async function recordAudit(env, action, targetId, targetName, detail = "") {
  await env.DB.prepare(
    "INSERT INTO admin_audit (action, target_id, target_name, detail, at) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(action, targetId, targetName, String(detail || "").slice(0, 300), Date.now())
    .run();
}

function activeFocusView(row) {
  if (!row) return null;
  return {
    sessionId: row.session_id,
    minutes: Number(row.minutes) || 0,
    startedAt: Number(row.started_at) || 0,
    pausedAt: Number(row.paused_at) || 0,
    pausedTotal: Number(row.paused_total) || 0,
  };
}

async function getActiveFocusRaw(env, userId) {
  const row = await env.DB.prepare(
    "SELECT user_id, session_id, minutes, started_at, paused_at, paused_total FROM active_focus WHERE user_id = ?"
  )
    .bind(userId)
    .first();
  return activeFocusView(row);
}

async function getActiveFocus(env, userId) {
  const active = await getActiveFocusRaw(env, userId);
  if (!active) return null;
  const now = Date.now();
  const staleAfter = Math.max(60 * 1000, active.minutes * 60 * 1000 + MAX_ACTIVE_FOCUS_GRACE_MS);
  // A paused session is kept for a day so a student can step away and resume.
  const idleSince = active.pausedAt > 0 ? active.pausedAt : active.startedAt;
  const limit = active.pausedAt > 0 ? 24 * 60 * 60 * 1000 : staleAfter;
  if (now - idleSince > limit) {
    await env.DB.prepare("DELETE FROM active_focus WHERE user_id = ?").bind(userId).run();
    return null;
  }
  return active;
}

function sanitizeFarmPayload(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  let text;
  try {
    text = JSON.stringify(raw);
  } catch {
    return null;
  }
  if (text.length < 2 || text.length > MAX_FARM_BYTES) return null;
  return text;
}

async function handleSignup(request, env) {
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  const ipKey = await clientIpKey(request);
  const signupLimit = await hitRateLimit(
    env,
    `signup:ip:${ipKey}`,
    SIGNUP_IP_LIMIT,
    SIGNUP_IP_WINDOW_MS
  );
  if (signupLimit.limited) return rateLimitJson(signupLimit.retryAfter);
  const username = cleanUsername(body.username);
  const usernameErrorCode = usernameError(username);
  if (usernameErrorCode) return errorJson(422, usernameErrorCode);
  const password = body.password;
  if (typeof password !== "string" || password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
    return errorJson(422, "weak_password");
  }

  const salt = randomHex(16);
  const passwordHash = await hashPassword(password, salt);
  const userId = randomHex(16);
  const now = Date.now();
  const country = requestCountry(request);
  const recoveryCode = formatRecoveryCode(randomHex(8));
  const recoveryHash = await sha256Hex(recoveryCode);

  try {
    await env.DB.prepare(
      `INSERT INTO users
         (id, username, username_lower, salt, password_hash, created_at, country, recovery_hash, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(userId, username, username.toLowerCase(), salt, passwordHash, now, country, recoveryHash, now)
      .run();
  } catch (err) {
    const again = await env.DB.prepare("SELECT id FROM users WHERE username_lower = ?")
      .bind(username.toLowerCase())
      .first();
    if (again) return errorJson(409, "username_taken");
    throw err;
  }

  const token = await issueToken(env, userId, tokenDeviceLabel(request));
  return json({
    ok: true,
    token,
    user: { username },
    recoveryCode,
    serverTime: Date.now(),
  });
}

async function handleLogin(request, env) {
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  const ipKey = await clientIpKey(request);
  const ipLimit = await hitRateLimit(env, `login:ip:${ipKey}`, LOGIN_IP_LIMIT, LOGIN_IP_WINDOW_MS);
  if (ipLimit.limited) return rateLimitJson(ipLimit.retryAfter);
  const username = cleanUsername(body.username);
  const password = typeof body.password === "string" ? body.password : "";
  const userKey = username ? `login:user:${username.toLowerCase()}` : "";
  if (userKey) {
    const userLimit = await checkRateLimit(env, userKey, LOGIN_USER_LIMIT);
    if (userLimit.limited) return rateLimitJson(userLimit.retryAfter);
  }

  const user = username
    ? await env.DB.prepare("SELECT * FROM users WHERE username_lower = ?")
        .bind(username.toLowerCase())
        .first()
    : null;

  // Always run the hash so a missing username takes as long as a wrong password.
  const salt = user ? user.salt : "00000000000000000000000000000000";
  const attempt = await hashPassword(password, salt);
  if (!user || !sameString(attempt, user.password_hash)) {
    if (userKey) await hitRateLimit(env, userKey, LOGIN_USER_LIMIT, LOGIN_USER_WINDOW_MS);
    return errorJson(401, "invalid_credentials");
  }

  // A correct login clears the failed-attempt counter for this username.
  if (userKey) {
    await env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(userKey).run();
  }
  // Refresh the country from Cloudflare on every successful login when known.
  const loginCountry = requestCountry(request);
  const now = Date.now();
  await env.DB.prepare(
    "UPDATE users SET country = CASE WHEN ? != '' THEN ? ELSE country END, last_seen_at = ? WHERE id = ?"
  )
    .bind(loginCountry, loginCountry, now, user.id)
    .run();
  const token = await issueToken(env, user.id, tokenDeviceLabel(request));
  const introSeen = await hasSeenIntroServer(env, user.id);
  return json({
    ok: true,
    token,
    user: { username: user.username },
    introSeen,
    serverTime: now,
  });
}

async function handleGenerateRecovery(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  const password = typeof body.password === "string" ? body.password : "";
  const confirmKey = `confirm:user:${auth.id}`;
  const confirmLimit = await checkRateLimit(env, confirmKey, CONFIRM_USER_LIMIT);
  if (confirmLimit.limited) return rateLimitJson(confirmLimit.retryAfter);
  const user = await env.DB.prepare(
    "SELECT salt, password_hash FROM users WHERE id = ?"
  )
    .bind(auth.id)
    .first();
  if (!user) return errorJson(401, "unauthorized");
  const attempt = await hashPassword(password, user.salt);
  if (!sameString(attempt, user.password_hash)) {
    await hitRateLimit(env, confirmKey, CONFIRM_USER_LIMIT, CONFIRM_USER_WINDOW_MS);
    return errorJson(403, "wrong_password");
  }
  await env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(confirmKey).run();
  const recoveryCode = formatRecoveryCode(randomHex(8));
  const recoveryHash = await sha256Hex(recoveryCode);
  await env.DB.prepare("UPDATE users SET recovery_hash = ? WHERE id = ?")
    .bind(recoveryHash, auth.id)
    .run();
  return json({ ok: true, recoveryCode, serverTime: Date.now() });
}

async function handleResetPassword(request, env) {
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  const ipKey = await clientIpKey(request);
  const ipLimit = await hitRateLimit(env, `reset:ip:${ipKey}`, RESET_IP_LIMIT, RESET_IP_WINDOW_MS);
  if (ipLimit.limited) return rateLimitJson(ipLimit.retryAfter);
  const username = cleanUsername(body.username);
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const recoveryCode = formatRecoveryCode(body.recoveryCode);
  if (newPassword.length < MIN_PASSWORD || newPassword.length > MAX_PASSWORD) {
    return errorJson(422, "weak_password");
  }
  if (usernameError(username)) return errorJson(422, "invalid_recovery");
  if (!recoveryCode || recoveryCode.length < 12) return errorJson(422, "invalid_recovery");
  const userKey = username ? `login:user:${username.toLowerCase()}` : "";
  if (userKey) {
    const userLimit = await checkRateLimit(env, userKey, LOGIN_USER_LIMIT);
    if (userLimit.limited) return rateLimitJson(userLimit.retryAfter);
  }
  const user = await env.DB.prepare("SELECT * FROM users WHERE username_lower = ?")
    .bind(username.toLowerCase())
    .first();
  const storedHash = user && typeof user.recovery_hash === "string" ? user.recovery_hash : "";
  const attemptHash = await sha256Hex(recoveryCode);
  const valid = Boolean(user && storedHash) && sameString(attemptHash, storedHash);
  if (!valid) {
    if (userKey) await hitRateLimit(env, userKey, LOGIN_USER_LIMIT, LOGIN_USER_WINDOW_MS);
    return errorJson(401, "invalid_recovery");
  }
  const salt = randomHex(16);
  const passwordHash = await hashPassword(newPassword, salt);
  const nextRecovery = formatRecoveryCode(randomHex(8));
  const nextRecoveryHash = await sha256Hex(nextRecovery);
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET salt = ?, password_hash = ?, recovery_hash = ? WHERE id = ?")
      .bind(salt, passwordHash, nextRecoveryHash, user.id),
    // A password reset signs every device out.
    env.DB.prepare("DELETE FROM auth_tokens WHERE user_id = ?").bind(user.id),
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(`login:user:${user.username_lower}`),
  ]);
  return json({ ok: true, recoveryCode: nextRecovery, serverTime: Date.now() });
}

async function handleLogout(request, env) {
  const token = bearerToken(request);
  if (token) {
    const tokenHash = await sha256Hex(token);
    // Leaving an account must also drop any focus session it registered so a
    // later login can never inherit (or be blocked by) the old timer.
    await env.DB.batch([
      env.DB.prepare(
        "DELETE FROM active_focus WHERE user_id = (SELECT user_id FROM auth_tokens WHERE token_hash = ?)"
      ).bind(tokenHash),
      env.DB.prepare("DELETE FROM auth_tokens WHERE token_hash = ?").bind(tokenHash),
    ]);
  }
  return json({ ok: true });
}

async function handleChangePassword(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const confirmKey = `confirm:user:${auth.id}`;
  const confirmLimit = await checkRateLimit(env, confirmKey, CONFIRM_USER_LIMIT);
  if (confirmLimit.limited) return rateLimitJson(confirmLimit.retryAfter);
  if (newPassword.length < MIN_PASSWORD || newPassword.length > MAX_PASSWORD) {
    return errorJson(422, "weak_password");
  }
  const user = await env.DB.prepare(
    "SELECT id, username_lower, salt, password_hash FROM users WHERE id = ?"
  )
    .bind(auth.id)
    .first();
  if (!user) return errorJson(401, "unauthorized");
  const attempt = await hashPassword(currentPassword, user.salt);
  if (!sameString(attempt, user.password_hash)) {
    await hitRateLimit(env, confirmKey, CONFIRM_USER_LIMIT, CONFIRM_USER_WINDOW_MS);
    return errorJson(403, "wrong_password");
  }
  // The current password was proven correct, so reset the confirmation counter.
  await env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(confirmKey).run();
  if (currentPassword === newPassword) return errorJson(422, "same_password");

  const salt = randomHex(16);
  const passwordHash = await hashPassword(newPassword, salt);
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET salt = ?, password_hash = ? WHERE id = ?").bind(
      salt,
      passwordHash,
      auth.id
    ),
    // Keep only the token that made this change: every other device must log in again.
    env.DB.prepare("DELETE FROM auth_tokens WHERE user_id = ? AND token_hash != ?").bind(
      auth.id,
      auth.tokenHash
    ),
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(`login:user:${user.username_lower}`),
  ]);
  return json({ ok: true });
}

async function handleLogoutAll(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const result = await env.DB.prepare(
    "DELETE FROM auth_tokens WHERE user_id = ? AND token_hash != ?"
  )
    .bind(auth.id, auth.tokenHash)
    .run();
  const revoked = Number(result && result.meta && result.meta.changes) || 0;
  return json({ ok: true, revoked });
}

async function handleDeleteAccount(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  const password = typeof body.password === "string" ? body.password : "";
  const confirmKey = `confirm:user:${auth.id}`;
  const confirmLimit = await checkRateLimit(env, confirmKey, CONFIRM_USER_LIMIT);
  if (confirmLimit.limited) return rateLimitJson(confirmLimit.retryAfter);
  const user = await env.DB.prepare(
    "SELECT id, username_lower, salt, password_hash FROM users WHERE id = ?"
  )
    .bind(auth.id)
    .first();
  if (!user) return errorJson(401, "unauthorized");
  const attempt = await hashPassword(password, user.salt);
  if (!sameString(attempt, user.password_hash)) {
    await hitRateLimit(env, confirmKey, CONFIRM_USER_LIMIT, CONFIRM_USER_WINDOW_MS);
    return errorJson(403, "wrong_password");
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE player_id = ?").bind(auth.id),
    env.DB.prepare("DELETE FROM players WHERE id = ?").bind(auth.id),
    env.DB.prepare("DELETE FROM auth_tokens WHERE user_id = ?").bind(auth.id),
    env.DB.prepare("DELETE FROM active_focus WHERE user_id = ?").bind(auth.id),
    env.DB.prepare("DELETE FROM intro_seen WHERE user_id = ?").bind(auth.id),
    env.DB.prepare("DELETE FROM farm_backups WHERE user_id = ?").bind(auth.id),
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(`login:user:${user.username_lower}`),
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(confirmKey),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(auth.id),
  ]);
  return json({ ok: true });
}

async function handleMe(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  await touchUser(env, auth, request);
  const player = await findPlayer(env, auth.id);
  const introSeen = await hasSeenIntroServer(env, auth.id);
  const activeFocus = await getActiveFocus(env, auth.id);
  const backup = await env.DB.prepare("SELECT updated_at FROM farm_backups WHERE user_id = ?")
    .bind(auth.id)
    .first();
  return json({
    ok: true,
    user: { username: auth.username, country: auth.country || "" },
    player: player
      ? publicState(player)
      : { name: auth.username, totalMinutes: 0, weekMinutes: 0, monthMinutes: 0, yearMinutes: 0, streak: 0 },
    introSeen,
    activeFocus,
    farmUpdatedAt: backup ? Number(backup.updated_at) || 0 : 0,
    serverTime: Date.now(),
  });
}

async function handleSession(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const sessionLimit = await hitRateLimit(
    env,
    `session:user:${auth.id}`,
    SESSION_RATE_LIMIT,
    SESSION_RATE_WINDOW_MS
  );
  if (sessionLimit.limited) {
    return json({ ok: false, error: "rate_limited", retryAfter: sessionLimit.retryAfter, serverTime: Date.now() }, 429);
  }
  await touchUser(env, auth, request);

  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  if (!isSessionId(body.sessionId)) return errorJson(400, "bad_session");
  const requestedMinutes = Math.round(Number(body.minutes));
  if (!Number.isFinite(requestedMinutes) || requestedMinutes < 1 || requestedMinutes > MAX_MINUTES) {
    return errorJson(422, "bad_minutes");
  }
  const id = auth.id;
  const name = auth.username;
  const now = Date.now();

  // One session can only be credited once, even if the app retries it.
  const seen = await env.DB.prepare("SELECT id FROM sessions WHERE id = ?").bind(body.sessionId).first();
  if (seen) {
    const player = await findPlayer(env, id);
    return json({
      ok: true,
      duplicate: true,
      credited: 0,
      player: player ? publicState(player) : null,
      serverTime: now,
    });
  }

  // Anti-cheat: a focus session is only valid when it was started on the
  // server (/focus/start). Client timestamps (startedAt/finishedAt) are never
  // trusted. The credited time comes from the server's own started_at minus
  // the pauses recorded by /focus/pause and /focus/resume.
  const active = await getActiveFocusRaw(env, id);
  if (!active || active.sessionId !== body.sessionId) {
    return json({ ok: false, error: "no_active_focus", serverTime: now }, 409);
  }
  if (active.pausedAt > 0) {
    return json({ ok: false, error: "focus_paused", serverTime: now }, 409);
  }
  const elapsedMs = Math.max(0, now - active.startedAt - active.pausedTotal);
  const requiredMs = active.minutes * 60 * 1000;
  const toleranceMs = 3000; // only for timer/network rounding
  if (elapsedMs + toleranceMs < requiredMs) {
    return json(
      {
        ok: false,
        error: "too_early",
        waitMs: Math.max(1000, requiredMs - elapsedMs),
        serverTime: now,
      },
      409
    );
  }
  const minutes = active.minutes;
  const sessionDate = new Date(now);
  const sessionDay = utcDayKey(sessionDate);
  const sessionDayNum = dayNumberFromKey(sessionDay);
  const weekKey = isoWeekKey(sessionDate);
  const dayKey = utcDayKey(sessionDate);
  const monthK = sessionDate.toISOString().slice(0, 7);
  const yearK = sessionDate.toISOString().slice(0, 4);
  const existing = await findPlayer(env, id);
  const player = existing || {
    id,
    name,
    total_minutes: 0,
    week_minutes: 0,
    week_key: weekKey,
    day_minutes: 0,
    day_key: dayKey,
    streak: 0,
    streak_day: "",
    updated_at: 0,
    month_minutes: 0,
    month_key: monthK,
    year_minutes: 0,
    year_key: yearK,
  };

  let dayMinutes = player.day_key === dayKey ? Number(player.day_minutes) || 0 : 0;
  let weekMinutes = player.week_key === weekKey ? Number(player.week_minutes) || 0 : 0;
  let monthMinutes = player.month_key === monthK ? Number(player.month_minutes) || 0 : 0;
  let yearMinutes = player.year_key === yearK ? Number(player.year_minutes) || 0 : 0;
  const remaining = Math.max(0, MAX_DAILY_MINUTES - dayMinutes);
  // Real-time budget: an account can never have more credited minutes than
  // the real time that passed since it was created (plus a tiny allowance).
  const totalSoFar = Number(player.total_minutes) || 0;
  const accountAgeMinutes = Math.max(
    0,
    Math.floor((now - (Number(auth.createdAt) || 0)) / 60000)
  );
  const budgetRemaining = Math.max(
    0,
    accountAgeMinutes + FOCUS_BUDGET_GRACE_MINUTES - totalSoFar
  );
  if (remaining <= 0) return json({ ok: false, error: "daily_limit", serverTime: now }, 429);
  if (budgetRemaining <= 0) return json({ ok: false, error: "time_limit", serverTime: now }, 429);
  const credited = Math.min(minutes, remaining, budgetRemaining);

  const total = totalSoFar + credited;
  weekMinutes += credited;
  dayMinutes += credited;
  monthMinutes += credited;
  yearMinutes += credited;
  // The streak is counted by the Worker from distinct UTC days that actually
  // received credited minutes; the client's streak value is ignored.
  const lastStreakDay = typeof player.streak_day === "string" ? player.streak_day : "";
  let newStreak = Number(player.streak) || 0;
  let streakDay = lastStreakDay;
  if (!lastStreakDay) {
    newStreak = 1;
    streakDay = sessionDay;
  } else if (sessionDay > lastStreakDay) {
    const gap = sessionDayNum - dayNumberFromKey(lastStreakDay);
    newStreak = gap === 1 ? newStreak + 1 : 1;
    streakDay = sessionDay;
  } else if (sessionDay < lastStreakDay) {
    newStreak = Number(player.streak) || 0;
    streakDay = lastStreakDay;
  }

  try {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO sessions (id, player_id, minutes, created_at) VALUES (?, ?, ?, ?)").bind(
        body.sessionId,
        id,
        credited,
        now
      ),
      env.DB.prepare(
        `INSERT INTO players
           (id, name, total_minutes, week_minutes, week_key, day_minutes, day_key, streak, streak_day, updated_at,
            month_minutes, month_key, year_minutes, year_key)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           total_minutes = excluded.total_minutes,
           week_minutes = excluded.week_minutes,
           week_key = excluded.week_key,
           day_minutes = excluded.day_minutes,
           day_key = excluded.day_key,
           streak = excluded.streak,
           streak_day = excluded.streak_day,
           updated_at = excluded.updated_at,
           month_minutes = excluded.month_minutes,
           month_key = excluded.month_key,
           year_minutes = excluded.year_minutes,
           year_key = excluded.year_key`
      ).bind(
        id, name, total, weekMinutes, weekKey, dayMinutes, dayKey, newStreak, streakDay, now,
        monthMinutes, monthK, yearMinutes, yearK
      ),
      env.DB.prepare("DELETE FROM active_focus WHERE user_id = ? AND session_id = ?").bind(id, body.sessionId),
    ]);
  } catch (err) {
    // Two retries of the same session arrived together: credit it once.
    const again = await env.DB.prepare("SELECT id FROM sessions WHERE id = ?").bind(body.sessionId).first();
    if (again) {
      const current = await findPlayer(env, id);
      return json({
        ok: true,
        duplicate: true,
        credited: 0,
        player: current ? publicState(current) : null,
        serverTime: Date.now(),
      });
    }
    throw err;
  }

  const updated = {
    ...player,
    name,
    total_minutes: total,
    week_minutes: weekMinutes,
    week_key: weekKey,
    day_minutes: dayMinutes,
    day_key: dayKey,
    streak: newStreak,
    streak_day: streakDay,
    updated_at: now,
    month_minutes: monthMinutes,
    month_key: monthK,
    year_minutes: yearMinutes,
    year_key: yearK,
  };
  return json({
    ok: true,
    duplicate: false,
    credited,
    minutes: credited,
    player: publicState(updated),
    serverTime: now,
  });
}

// ---- Admin API (read-only) ----

function clampInt(value, fallback, min, max) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

// Accepts any non-whitespace key (unlike login tokens, which are 64 hex chars).
function adminBearer(request) {
  const header = request.headers.get("Authorization") || "";
  const match = /^Bearer\s+(\S+)$/.exec(header.trim());
  return match ? match[1] : null;
}

// Returns { ok: true } or { error: Response }. Wrong keys are counted per hashed
// IP; a valid key never touches the counter. 503 when the secret is missing or
// too short, so a blank/short ADMIN_KEY can never be guessed.
async function requireAdmin(request, env) {
  const configured = typeof env.ADMIN_KEY === "string" ? env.ADMIN_KEY : "";
  if (configured.length < ADMIN_KEY_MIN_LENGTH || configured.length > ADMIN_KEY_MAX_LENGTH) {
    return { error: errorJson(503, "admin_not_configured") };
  }
  const ipKey = await clientIpKey(request);
  const limitKey = `admin:ip:${ipKey}`;
  const limit = await checkRateLimit(env, limitKey, ADMIN_IP_LIMIT);
  if (limit.limited) return { error: rateLimitJson(limit.retryAfter) };

  const provided = adminBearer(request);
  let valid = false;
  if (provided && provided.length <= ADMIN_KEY_MAX_LENGTH) {
    const [providedHash, configuredHash] = await Promise.all([
      sha256Hex(provided),
      sha256Hex(configured),
    ]);
    valid = sameString(providedHash, configuredHash);
  }
  if (!valid) {
    await hitRateLimit(env, limitKey, ADMIN_IP_LIMIT, ADMIN_IP_WINDOW_MS);
    return { error: errorJson(401, "invalid_admin_key") };
  }
  return { ok: true };
}

// Only the fields an admin needs, with no password hash/salt.
function adminPlayer(row) {
  if (!row) return null;
  return {
    name: row.name || "",
    totalMinutes: Number(row.total_minutes) || 0,
    weekMinutes: Number(row.week_minutes) || 0,
    weekKey: row.week_key || "",
    dayMinutes: Number(row.day_minutes) || 0,
    dayKey: row.day_key || "",
    monthMinutes: Number(row.month_minutes) || 0,
    monthKey: row.month_key || "",
    yearMinutes: Number(row.year_minutes) || 0,
    yearKey: row.year_key || "",
    streak: Number(row.streak) || 0,
    streakDay: row.streak_day || "",
    updatedAt: Number(row.updated_at) || 0,
  };
}

async function handleAdminUsers(request, url, env) {
  const gate = await requireAdmin(request, env);
  if (gate.error) return gate.error;

  const now = Date.now();
  const weekKey = isoWeekKey(new Date(now));
  const query = (url.searchParams.get("q") || "").trim().slice(0, 64);
  const limit = clampInt(
    url.searchParams.get("limit"),
    ADMIN_USERS_DEFAULT_LIMIT,
    1,
    ADMIN_USERS_MAX_LIMIT
  );
  const offset = clampInt(url.searchParams.get("offset"), 0, 0, 1000000);
  const sortRaw = String(url.searchParams.get("sort") || "newest");
  const sortSql = {
    newest: "u.created_at DESC, u.id DESC",
    oldest: "u.created_at ASC, u.id ASC",
    name: "u.username_lower ASC, u.id ASC",
    country: "CASE WHEN u.country = '' THEN 1 ELSE 0 END, u.country ASC, u.username_lower ASC",
    active: "COALESCE(p.updated_at, 0) DESC, COALESCE(u.last_seen_at, 0) DESC",
    minutes: "COALESCE(p.total_minutes, 0) DESC, u.created_at DESC",
  }[sortRaw] || "u.created_at DESC, u.id DESC";
  const sort = Object.prototype.hasOwnProperty.call({
    newest: 1, oldest: 1, name: 1, country: 1, active: 1, minutes: 1,
  }, sortRaw) ? sortRaw : "newest";

  let whereSql = "";
  let whereParams = [];
  if (query) {
    // Treat % and _ as plain characters in the search box.
    const pattern = `%${query.toLowerCase().replace(/[\\%_]/g, "\\$&")}%`;
    whereSql = "WHERE u.username_lower LIKE ? ESCAPE '\\' OR u.id LIKE ? ESCAPE '\\'";
    whereParams = [pattern, pattern];
  }

  const totalRow = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM users u ${whereSql}`
  )
    .bind(...whereParams)
    .first();
  const total = Number(totalRow && totalRow.n) || 0;

  const listResult = await env.DB.prepare(
    `SELECT u.id AS id, u.username AS username, u.created_at AS created_at,
            u.country AS country,
            u.last_seen_at AS last_seen_at,
            p.id AS player_id,
            COALESCE(p.total_minutes, 0) AS total_minutes,
            COALESCE(p.week_minutes, 0) AS week_minutes,
            COALESCE(p.week_key, '') AS week_key,
            COALESCE(p.day_minutes, 0) AS day_minutes,
            COALESCE(p.day_key, '') AS day_key,
            COALESCE(p.streak, 0) AS streak,
            COALESCE(p.streak_day, '') AS streak_day,
            COALESCE(p.updated_at, 0) AS updated_at,
            (SELECT COUNT(*) FROM sessions s WHERE s.player_id = u.id) AS session_count,
            (SELECT COUNT(*) FROM auth_tokens t WHERE t.user_id = u.id) AS token_count,
            (SELECT COUNT(*) FROM auth_tokens t WHERE t.user_id = u.id AND t.expires_at > ?) AS active_tokens,
            (SELECT MAX(t.created_at) FROM auth_tokens t WHERE t.user_id = u.id) AS last_token_at,
            (SELECT 1 FROM intro_seen i WHERE i.user_id = u.id) AS intro_seen,
            (SELECT updated_at FROM farm_backups f WHERE f.user_id = u.id) AS farm_backup_at
       FROM users u
       LEFT JOIN players p ON p.id = u.id
       ${whereSql}
      ORDER BY ${sortSql}
      LIMIT ? OFFSET ?`
  )
    .bind(now, ...whereParams, limit, offset)
    .all();

  const users = ((listResult && listResult.results) || []).map((row) => ({
    id: row.id,
    username: row.username,
    country: storedCountry(row.country),
    createdAt: Number(row.created_at) || 0,
    hasPlayer: Boolean(row.player_id),
    totalMinutes: Number(row.total_minutes) || 0,
    weekMinutes: Number(row.week_minutes) || 0,
    weekKey: row.week_key || "",
    dayMinutes: Number(row.day_minutes) || 0,
    dayKey: row.day_key || "",
    monthMinutes: Number(row.month_minutes) || 0,
    monthKey: row.month_key || "",
    yearMinutes: Number(row.year_minutes) || 0,
    yearKey: row.year_key || "",
    streak: Number(row.streak) || 0,
    streakDay: row.streak_day || "",
    updatedAt: Number(row.updated_at) || 0,
    sessionCount: Number(row.session_count) || 0,
    tokenCount: Number(row.token_count) || 0,
    activeTokens: Number(row.active_tokens) || 0,
    lastActiveAt: Math.max(
      Number(row.updated_at) || 0,
      Number(row.last_token_at) || 0,
      Number(row.last_seen_at) || 0
    ),
    lastSeenAt: Number(row.last_seen_at) || 0,
    introSeen: Boolean(row.intro_seen),
    farmBackupAt: Number(row.farm_backup_at) || 0,
  }));

  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
  const statsRow = await env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM users) AS users,
       (SELECT COALESCE(SUM(total_minutes), 0) FROM players) AS total_minutes,
       (SELECT COUNT(*) FROM players WHERE week_key = ? AND week_minutes > 0) AS active_this_week,
       (SELECT COUNT(*) FROM sessions WHERE created_at >= ?) AS sessions_30d,
       (SELECT COALESCE(SUM(minutes), 0) FROM sessions WHERE created_at >= ?) AS minutes_30d,
       (SELECT COUNT(*) FROM auth_tokens WHERE expires_at > ?) AS active_tokens`
  )
    .bind(weekKey, thirtyDaysAgo, thirtyDaysAgo, now)
    .first();

  const countryResult = await env.DB.prepare(
    `SELECT country, COUNT(*) AS n FROM users
      GROUP BY country
      ORDER BY n DESC, CASE WHEN country = '' THEN 1 ELSE 0 END, country ASC`
  ).all();
  const growthStart = now - 30 * 24 * 60 * 60 * 1000;
  const growthResult = await env.DB.prepare(
    `SELECT strftime('%Y-%m-%d', created_at / 1000, 'unixepoch') AS day, COUNT(*) AS n
       FROM users WHERE created_at >= ? GROUP BY day ORDER BY day ASC`
  )
    .bind(growthStart)
    .all();
  const daily = ((growthResult && growthResult.results) || []).map((row) => ({
    day: row.day,
    count: Number(row.n) || 0,
  }));
  const errorRow = await env.DB.prepare("SELECT COUNT(*) AS n FROM client_errors").first();
  const countries = ((countryResult && countryResult.results) || []).map((row) => ({
    code: storedCountry(row.country),
    count: Number(row.n) || 0,
  }));

  return json({
    ok: true,
    serverTime: now,
    weekKey,
    query,
    sort,
    total,
    limit,
    offset,
    users,
    stats: {
      users: Number(statsRow && statsRow.users) || 0,
      totalMinutes: Number(statsRow && statsRow.total_minutes) || 0,
      activeThisWeek: Number(statsRow && statsRow.active_this_week) || 0,
      sessions30d: Number(statsRow && statsRow.sessions_30d) || 0,
      minutes30d: Number(statsRow && statsRow.minutes_30d) || 0,
      activeTokens: Number(statsRow && statsRow.active_tokens) || 0,
      countries,
      daily,
      clientErrors: Number(errorRow && errorRow.n) || 0,
    },
  });
}

async function handleAdminUser(request, url, env) {
  const gate = await requireAdmin(request, env);
  if (gate.error) return gate.error;

  const id = (url.searchParams.get("id") || "").trim();
  if (!USER_ID_PATTERN.test(id)) return errorJson(400, "bad_user_id");
  const now = Date.now();
  const weekKey = isoWeekKey(new Date(now));

  const user = await env.DB.prepare(
    "SELECT id, username, created_at, country FROM users WHERE id = ?"
  )
    .bind(id)
    .first();
  if (!user) return errorJson(404, "user_not_found");

  const playerRow = await findPlayer(env, id);
  const tokenRows = await env.DB.prepare(
    `SELECT created_at, expires_at, device FROM auth_tokens
      WHERE user_id = ? ORDER BY created_at DESC, expires_at DESC`
  )
    .bind(id)
    .all();
  // token_hash is deliberately not even selected: only login metadata is shown.
  const tokens = ((tokenRows && tokenRows.results) || []).map((row) => {
    const expiresAt = Number(row.expires_at) || 0;
    return {
      createdAt: Number(row.created_at) || 0,
      expiresAt,
      active: expiresAt > now,
      device: String(row.device || ""),
    };
  });

  const sessionLimit = clampInt(
    url.searchParams.get("sessionLimit"),
    ADMIN_SESSIONS_DEFAULT_LIMIT,
    1,
    ADMIN_SESSIONS_MAX_LIMIT
  );
  const sessionOffset = clampInt(url.searchParams.get("sessionOffset"), 0, 0, 1000000);
  const sessionStats = await env.DB.prepare(
    `SELECT COUNT(*) AS n, COALESCE(SUM(minutes), 0) AS minutes,
            MIN(created_at) AS first_at, MAX(created_at) AS last_at
       FROM sessions WHERE player_id = ?`
  )
    .bind(id)
    .first();
  const sessionRows = await env.DB.prepare(
    `SELECT id, minutes, created_at FROM sessions
      WHERE player_id = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`
  )
    .bind(id, sessionLimit, sessionOffset)
    .all();
  const sessions = ((sessionRows && sessionRows.results) || []).map((row) => ({
    id: row.id,
    minutes: Number(row.minutes) || 0,
    createdAt: Number(row.created_at) || 0,
  }));

  let ranks = { all: null, week: null };
  if (playerRow) {
    ranks.all = await rankInfo(env, playerRow, "all", weekKey);
    ranks.week = await rankInfo(env, playerRow, "week", weekKey);
  }

  return json({
    ok: true,
    serverTime: now,
    weekKey,
    user: {
      id: user.id,
      username: user.username,
      country: storedCountry(user.country),
      createdAt: Number(user.created_at) || 0,
    },
    player: adminPlayer(playerRow),
    ranks,
    tokens: {
      items: tokens,
      total: tokens.length,
      active: tokens.filter((token) => token.active).length,
    },
    sessions: {
      items: sessions,
      total: Number(sessionStats && sessionStats.n) || 0,
      minutes: Number(sessionStats && sessionStats.minutes) || 0,
      firstAt: sessionStats && sessionStats.first_at ? Number(sessionStats.first_at) : 0,
      lastAt: sessionStats && sessionStats.last_at ? Number(sessionStats.last_at) : 0,
      limit: sessionLimit,
      offset: sessionOffset,
      retentionDays: Math.round(SESSION_RETENTION_MS / (24 * 60 * 60 * 1000)),
    },
  });
}

async function handleAdminDeleteUser(request, env) {
  const gate = await requireAdmin(request, env);
  if (gate.error) return gate.error;

  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!USER_ID_PATTERN.test(id)) return errorJson(400, "bad_user_id");

  const user = await env.DB.prepare(
    "SELECT id, username, username_lower FROM users WHERE id = ?"
  )
    .bind(id)
    .first();
  if (!user) return errorJson(404, "user_not_found");

  // The operator must confirm the exact username shown in the panel. This
  // protects against stale selections and accidental wrong-ID requests.
  const confirmUsername = cleanUsername(
    typeof body.confirmUsername === "string" ? body.confirmUsername : ""
  );
  if (!confirmUsername || confirmUsername.toLowerCase() !== user.username_lower) {
    return errorJson(400, "confirm_mismatch");
  }

  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE player_id = ?").bind(id),
    env.DB.prepare("DELETE FROM players WHERE id = ?").bind(id),
    env.DB.prepare("DELETE FROM auth_tokens WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM active_focus WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM intro_seen WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM farm_backups WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(`login:user:${user.username_lower}`),
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(`confirm:user:${id}`),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id),
    env.DB.prepare(
      "INSERT INTO admin_audit (action, target_id, target_name, detail, at) VALUES (?, ?, ?, ?, ?)"
    ).bind("delete_user", id, user.username, "", Date.now()),
  ]);
  return json({ ok: true, id: user.id, username: user.username, serverTime: Date.now() });
}

async function handleAdminAdjustMinutes(request, env) {
  const gate = await requireAdmin(request, env);
  if (gate.error) return gate.error;
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!USER_ID_PATTERN.test(id)) return errorJson(400, "bad_user_id");
  const scope = ["today", "week", "month", "year", "total"].includes(body.scope)
    ? body.scope
    : "";
  if (!scope) return errorJson(422, "bad_scope");
  const operation = ["set", "add", "subtract"].includes(body.operation) ? body.operation : "";
  if (!operation) return errorJson(422, "bad_operation");
  const rawMinutes = Number(body.minutes);
  if (!Number.isFinite(rawMinutes) || rawMinutes < 0 || rawMinutes > 1000000) {
    return errorJson(422, "bad_minutes");
  }
  if (operation !== "set" && (!Number.isInteger(rawMinutes) || rawMinutes > 100000)) {
    return errorJson(422, "bad_minutes");
  }
  const minutes = Math.round(rawMinutes);
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 200) : "";
  if (reason.length < 2) return errorJson(422, "reason_required");
  const resetStreak = body.resetStreak === true;

  const user = await env.DB.prepare("SELECT id, username FROM users WHERE id = ?").bind(id).first();
  if (!user) return errorJson(404, "user_not_found");

  const now = Date.now();
  const date = new Date(now);
  const dayK = utcDayKey(date);
  const weekK = isoWeekKey(date);
  const monthK = date.toISOString().slice(0, 7);
  const yearK = date.toISOString().slice(0, 4);
  const existing = await findPlayer(env, id);
  const base = existing || {
    id,
    name: user.username,
    total_minutes: 0,
    week_minutes: 0,
    week_key: weekK,
    day_minutes: 0,
    day_key: dayK,
    streak: 0,
    streak_day: "",
    updated_at: 0,
    month_minutes: 0,
    month_key: monthK,
    year_minutes: 0,
    year_key: yearK,
  };
  const before = {
    total: Number(base.total_minutes) || 0,
    week: base.week_key === weekK ? Number(base.week_minutes) || 0 : 0,
    month: base.month_key === monthK ? Number(base.month_minutes) || 0 : 0,
    year: base.year_key === yearK ? Number(base.year_minutes) || 0 : 0,
    today: base.day_key === dayK ? Number(base.day_minutes) || 0 : 0,
    streak: Number(base.streak) || 0,
  };
  const values = { ...before };
  const apply = (key) => {
    if (operation === "set") return minutes;
    if (operation === "add") return values[key] + minutes;
    return Math.max(0, values[key] - minutes);
  };
  const target = apply(scope);
  const delta = target - values[scope];
  values[scope] = Math.max(0, target);
  // Keep parent totals consistent with the chosen scope.
  const parents = {
    today: ["week", "month", "year", "total"],
    week: ["month", "year", "total"],
    month: ["year", "total"],
    year: ["total"],
    total: [],
  }[scope];
  parents.forEach((key) => {
    values[key] = Math.max(0, values[key] + delta);
  });
  // A set operation may also lower a parent below its child: clamp children.
  values.total = Math.max(0, Math.round(values.total));
  values.year = Math.max(0, Math.min(Math.round(values.year), values.total));
  values.month = Math.max(0, Math.min(Math.round(values.month), values.year));
  values.week = Math.max(0, Math.min(Math.round(values.week), values.month));
  values.today = Math.max(0, Math.min(Math.round(values.today), values.week));
  const streak = resetStreak ? 0 : before.streak;
  const streakDay = resetStreak ? "" : base.streak_day || "";
  const after = { ...values, streak };

  const detail = JSON.stringify({
    scope,
    operation,
    minutes,
    reason,
    resetStreak,
    before: { total: before.total, week: before.week, month: before.month, year: before.year, today: before.today, streak: before.streak },
    after: { total: after.total, week: after.week, month: after.month, year: after.year, today: after.today, streak: after.streak },
  }).slice(0, 300);

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO players
         (id, name, total_minutes, week_minutes, week_key, day_minutes, day_key, streak, streak_day, updated_at,
          month_minutes, month_key, year_minutes, year_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         total_minutes = excluded.total_minutes,
         week_minutes = excluded.week_minutes,
         week_key = excluded.week_key,
         day_minutes = excluded.day_minutes,
         day_key = excluded.day_key,
         streak = excluded.streak,
         streak_day = excluded.streak_day,
         updated_at = excluded.updated_at,
         month_minutes = excluded.month_minutes,
         month_key = excluded.month_key,
         year_minutes = excluded.year_minutes,
         year_key = excluded.year_key`
    ).bind(
      id,
      user.username,
      values.total,
      values.week,
      weekK,
      values.today,
      dayK,
      streak,
      streakDay,
      now,
      values.month,
      monthK,
      values.year,
      yearK
    ),
    env.DB.prepare(
      "INSERT INTO admin_audit (action, target_id, target_name, detail, at) VALUES (?, ?, ?, ?, ?)"
    ).bind("adjust_minutes", id, user.username, detail, now),
  ]);

  const updated = {
    id,
    name: user.username,
    total_minutes: values.total,
    week_minutes: values.week,
    week_key: weekK,
    day_minutes: values.today,
    day_key: dayK,
    month_minutes: values.month,
    month_key: monthK,
    year_minutes: values.year,
    year_key: yearK,
    streak,
    streak_day: streakDay,
    updated_at: now,
  };
  return json({
    ok: true,
    player: adminPlayer(updated),
    before: adminPlayer(base),
    serverTime: now,
  });
}

async function handleAdminAudit(request, url, env) {
  const gate = await requireAdmin(request, env);
  if (gate.error) return gate.error;
  const limit = clampInt(url.searchParams.get("limit"), 50, 1, 200);
  const rows = await env.DB.prepare(
    "SELECT id, action, target_id, target_name, detail, at FROM admin_audit ORDER BY at DESC, id DESC LIMIT ?"
  )
    .bind(limit)
    .all();
  const items = ((rows && rows.results) || []).map((row) => ({
    id: Number(row.id) || 0,
    action: row.action,
    targetId: row.target_id || "",
    targetName: row.target_name || "",
    detail: row.detail || "",
    at: Number(row.at) || 0,
  }));
  const errorRows = await env.DB.prepare(
    "SELECT id, message, source, line, at FROM client_errors ORDER BY at DESC, id DESC LIMIT ?"
  )
    .bind(limit)
    .all();
  const errors = ((errorRows && errorRows.results) || []).map((row) => ({
    id: Number(row.id) || 0,
    message: String(row.message || "").slice(0, 300),
    source: String(row.source || "").slice(0, 160),
    line: Number(row.line) || 0,
    at: Number(row.at) || 0,
  }));
  return json({ ok: true, items, errors, serverTime: Date.now() });
}

async function handleClientError(request, env) {
  const ipKey = await clientIpKey(request);
  const limit = await hitRateLimit(
    env,
    `client-error:ip:${ipKey}`,
    CLIENT_ERROR_IP_LIMIT,
    CLIENT_ERROR_WINDOW_MS
  );
  if (limit.limited) return rateLimitJson(limit.retryAfter);
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 300) : "";
  if (!message) return errorJson(422, "bad_message");
  const source = typeof body.source === "string" ? body.source.trim().slice(0, 160) : "";
  const line = Math.max(0, Math.min(1000000, Math.round(Number(body.line)) || 0));
  await env.DB.prepare(
    "INSERT INTO client_errors (message, source, line, at) VALUES (?, ?, ?, ?)"
  )
    .bind(message, source, line, Date.now())
    .run();
  return json({ ok: true, serverTime: Date.now() });
}

async function handleLeaderboard(request, url, env) {
  const ipKey = await clientIpKey(request);
  const limit = await hitRateLimit(
    env,
    `leaderboard:ip:${ipKey}`,
    LEADERBOARD_RATE_LIMIT,
    LEADERBOARD_RATE_WINDOW_MS
  );
  if (limit.limited) return rateLimitJson(limit.retryAfter);
  const range = normalizeRange(url.searchParams.get("range"));
  const filters = parseLeaderboardFilters(url);
  const cfg = rangeConfig(range);
  const now = Date.now();

  let me = null;
  if (request.headers.get("Authorization")) {
    const auth = await authenticate(request, env);
    if (!auth) return errorJson(401, "unauthorized");
    await touchUser(env, auth, request);
    const player = await findPlayer(env, auth.id);
    me = await rankInfo(env, player, range, filters);
  }

  const f = filterSql(filters);
  const where = [];
  const params = [];
  if (cfg.type !== "all") {
    where.push(`p.${cfg.keyColumn} = ?`);
    params.push(cfg.key);
  }
  where.push(`p.${cfg.column} > 0`, ...f.clauses);
  params.push(...f.params);
  const whereSql = where.join(" AND ");

  const rows = await env.DB.prepare(
    `SELECT p.name, p.${cfg.column} AS minutes, p.streak
       FROM players p ${f.join}
      WHERE ${whereSql}
      ORDER BY p.${cfg.column} DESC, p.updated_at ASC, p.id ASC
      LIMIT ?`
  )
    .bind(...params, TOP_LIMIT)
    .all();
  const top = (rows.results || []).map((row) => ({
    name: row.name || null,
    minutes: Number(row.minutes) || 0,
    streak: Number(row.streak) || 0,
  }));

  const count = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM players p ${f.join} WHERE ${whereSql}`
  )
    .bind(...params)
    .first();

  const countryRows = await env.DB.prepare(
    `SELECT country, COUNT(*) AS n FROM users
      WHERE country != ''
      GROUP BY country ORDER BY n DESC, country ASC LIMIT 60`
  ).all();
  const countries = ((countryRows && countryRows.results) || []).map((row) => ({
    code: storedCountry(row.country),
    count: Number(row.n) || 0,
  })).filter((row) => row.code);

  return json({
    ok: true,
    range,
    country: filters.country,
    names: filters.names,
    top,
    me,
    totalPlayers: Number(count.n) || 0,
    countries,
    serverTime: Date.now(),
  });
}

async function handleProfile(request, url, env) {
  const name = cleanUsername(url.searchParams.get("name") || "");
  if (usernameError(name)) return errorJson(400, "bad_username");
  const user = await env.DB.prepare(
    "SELECT id, username, created_at, country FROM users WHERE username_lower = ?"
  )
    .bind(name.toLowerCase())
    .first();
  if (!user) return errorJson(404, "user_not_found");
  const player = await findPlayer(env, user.id);
  const filters = {};
  const weekRank = await rankInfo(env, player, "week", filters);
  const allRank = await rankInfo(env, player, "all", filters);
  const monthRank = await rankInfo(env, player, "month", filters);
  return json({
    ok: true,
    profile: {
      username: user.username,
      country: storedCountry(user.country),
      joinedAt: Number(user.created_at) || 0,
      player: player
        ? publicState(player)
        : { name: user.username, totalMinutes: 0, weekMinutes: 0, monthMinutes: 0, yearMinutes: 0, streak: 0 },
      ranks: { week: weekRank, month: monthRank, all: allRank },
    },
    serverTime: Date.now(),
  });
}

async function handleIntro(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  if (request.method === "GET") {
    const seen = await hasSeenIntroServer(env, auth.id);
    return json({ ok: true, seen, serverTime: Date.now() });
  }
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  const lang = LANGUAGES.includes(body.lang) ? body.lang : "";
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO intro_seen (user_id, lang, seen_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET lang = excluded.lang, seen_at = excluded.seen_at`
  )
    .bind(auth.id, lang, now)
    .run();
  return json({ ok: true, seen: true, serverTime: now });
}

async function handleFocusStart(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  if (!isSessionId(body.sessionId)) return errorJson(400, "bad_session");
  const minutes = Math.round(Number(body.minutes));
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > MAX_MINUTES) {
    return errorJson(422, "bad_minutes");
  }
  await touchUser(env, auth, request);
  const existing = await getActiveFocus(env, auth.id);
  if (existing) {
    if (existing.sessionId !== body.sessionId) {
      return json(
        { ok: false, error: "focus_active", active: existing, serverTime: Date.now() },
        409
      );
    }
    // A retried start for the same session keeps the original server start.
    return json({ ok: true, active: existing, serverTime: Date.now() });
  }
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO active_focus (user_id, session_id, minutes, started_at, paused_at, paused_total)
     VALUES (?, ?, ?, ?, 0, 0)
     ON CONFLICT(user_id) DO UPDATE SET
       session_id = excluded.session_id, minutes = excluded.minutes,
       started_at = excluded.started_at, paused_at = 0, paused_total = 0`
  )
    .bind(auth.id, body.sessionId, minutes, now)
    .run();
  return json({
    ok: true,
    active: { sessionId: body.sessionId, minutes, startedAt: now, pausedAt: 0, pausedTotal: 0 },
    serverTime: now,
  });
}

async function handleFocusPause(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const body = (await readJson(request)) || {};
  if (!isSessionId(body.sessionId)) return errorJson(400, "bad_session");
  await touchUser(env, auth, request);
  const active = await getActiveFocusRaw(env, auth.id);
  if (!active || active.sessionId !== body.sessionId) {
    return json({ ok: false, error: "no_active_focus", serverTime: Date.now() }, 409);
  }
  const now = Date.now();
  if (active.pausedAt <= 0) {
    await env.DB.prepare("UPDATE active_focus SET paused_at = ? WHERE user_id = ? AND session_id = ?")
      .bind(now, auth.id, body.sessionId)
      .run();
    active.pausedAt = now;
  }
  return json({ ok: true, active, serverTime: now });
}

async function handleFocusResume(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const body = (await readJson(request)) || {};
  if (!isSessionId(body.sessionId)) return errorJson(400, "bad_session");
  await touchUser(env, auth, request);
  const active = await getActiveFocusRaw(env, auth.id);
  if (!active || active.sessionId !== body.sessionId) {
    return json({ ok: false, error: "no_active_focus", serverTime: Date.now() }, 409);
  }
  const now = Date.now();
  if (active.pausedAt > 0) {
    active.pausedTotal += Math.max(0, now - active.pausedAt);
    active.pausedAt = 0;
    await env.DB.prepare(
      "UPDATE active_focus SET paused_at = 0, paused_total = ? WHERE user_id = ? AND session_id = ?"
    )
      .bind(active.pausedTotal, auth.id, body.sessionId)
      .run();
  }
  return json({ ok: true, active, serverTime: now });
}

async function handleFocusStop(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const body = (await readJson(request)) || {};
  if (isSessionId(body.sessionId)) {
    await env.DB.prepare("DELETE FROM active_focus WHERE user_id = ? AND session_id = ?")
      .bind(auth.id, body.sessionId)
      .run();
  } else {
    await env.DB.prepare("DELETE FROM active_focus WHERE user_id = ?").bind(auth.id).run();
  }
  return json({ ok: true, serverTime: Date.now() });
}

async function handleFarm(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  if (request.method === "GET") {
    const row = await env.DB.prepare(
      "SELECT data, updated_at FROM farm_backups WHERE user_id = ?"
    )
      .bind(auth.id)
      .first();
    let farm = null;
    if (row) {
      try {
        farm = JSON.parse(row.data);
      } catch {
        farm = null;
      }
    }
    return json({
      ok: true,
      farm,
      updatedAt: row ? Number(row.updated_at) || 0 : 0,
      serverTime: Date.now(),
    });
  }
  // Farm snapshots are larger than normal API bodies, so allow up to the
  // documented farm limit (plus room for the JSON wrapper) before parsing.
  const body = await readJson(request, MAX_FARM_BYTES + 1024);
  if (!body) return errorJson(400, "bad_json");
  const text = sanitizeFarmPayload(body.farm);
  if (!text) return errorJson(422, "bad_farm");
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO farm_backups (user_id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
  )
    .bind(auth.id, text, now)
    .run();
  return json({ ok: true, updatedAt: now, serverTime: now });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    const url = new URL(request.url);
    try {
      if ((url.pathname === "/" || url.pathname === "/health") && request.method === "GET") {
        return json({
          ok: true,
          service: "lazy-list-leaderboard",
          version: WORKER_VERSION,
          schema: SCHEMA_VERSION,
          serverTime: Date.now(),
        });
      }
      if (url.pathname === "/version" && request.method === "GET") {
        return json({
          ok: true,
          service: "lazy-list-leaderboard",
          version: WORKER_VERSION,
          schema: SCHEMA_VERSION,
          serverTime: Date.now(),
        });
      }
      const schemaPaths = [
        "/auth/signup",
        "/auth/login",
        "/auth/logout",
        "/auth/change-password",
        "/auth/logout-all",
        "/auth/delete-account",
        "/auth/recovery",
        "/auth/reset-password",
        "/me",
        "/leaderboard",
        "/profile",
        "/session",
        "/intro",
        "/intro/seen",
        "/focus/start",
        "/focus/pause",
        "/focus/resume",
        "/focus/stop",
        "/farm",
        "/client-error",
        "/admin/users",
        "/admin/user",
        "/admin/delete-user",
        "/admin/adjust-minutes",
        "/admin/audit",
      ];
      if (schemaPaths.includes(url.pathname)) {
        await ensureSchema(env);
      }
      if (url.pathname === "/auth/signup" && request.method === "POST") {
        return await handleSignup(request, env);
      }
      if (url.pathname === "/auth/login" && request.method === "POST") {
        return await handleLogin(request, env);
      }
      if (url.pathname === "/auth/logout" && request.method === "POST") {
        return await handleLogout(request, env);
      }
      if (url.pathname === "/auth/change-password" && request.method === "POST") {
        return await handleChangePassword(request, env);
      }
      if (url.pathname === "/auth/logout-all" && request.method === "POST") {
        return await handleLogoutAll(request, env);
      }
      if (url.pathname === "/auth/delete-account" && request.method === "POST") {
        return await handleDeleteAccount(request, env);
      }
      if (url.pathname === "/auth/recovery" && request.method === "POST") {
        return await handleGenerateRecovery(request, env);
      }
      if (url.pathname === "/auth/reset-password" && request.method === "POST") {
        return await handleResetPassword(request, env);
      }
      if (url.pathname === "/me" && request.method === "GET") {
        return await handleMe(request, env);
      }
      if (url.pathname === "/leaderboard" && request.method === "GET") {
        return await handleLeaderboard(request, url, env);
      }
      if (url.pathname === "/profile" && request.method === "GET") {
        return await handleProfile(request, url, env);
      }
      if (url.pathname === "/session" && request.method === "POST") {
        return await handleSession(request, env);
      }
      if (url.pathname === "/intro" && request.method === "GET") {
        return await handleIntro(request, env);
      }
      if (url.pathname === "/intro/seen" && request.method === "POST") {
        return await handleIntro(request, env);
      }
      if (url.pathname === "/focus/start" && request.method === "POST") {
        return await handleFocusStart(request, env);
      }
      if (url.pathname === "/focus/pause" && request.method === "POST") {
        return await handleFocusPause(request, env);
      }
      if (url.pathname === "/focus/resume" && request.method === "POST") {
        return await handleFocusResume(request, env);
      }
      if (url.pathname === "/focus/stop" && request.method === "POST") {
        return await handleFocusStop(request, env);
      }
      if (url.pathname === "/farm" && (request.method === "GET" || request.method === "POST")) {
        return await handleFarm(request, env);
      }
      if (url.pathname === "/client-error" && request.method === "POST") {
        return await handleClientError(request, env);
      }
      if (url.pathname === "/admin/users" && request.method === "GET") {
        return await handleAdminUsers(request, url, env);
      }
      if (url.pathname === "/admin/user" && request.method === "GET") {
        return await handleAdminUser(request, url, env);
      }
      if (url.pathname === "/admin/delete-user" && request.method === "POST") {
        return await handleAdminDeleteUser(request, env);
      }
      if (url.pathname === "/admin/adjust-minutes" && request.method === "POST") {
        return await handleAdminAdjustMinutes(request, env);
      }
      if (url.pathname === "/admin/audit" && request.method === "GET") {
        return await handleAdminAudit(request, url, env);
      }
      return errorJson(404, "not_found");
    } catch (err) {
      console.error("leaderboard error", err && err.message ? err.message : err);
      return errorJson(500, "server_error");
    }
  },
};
