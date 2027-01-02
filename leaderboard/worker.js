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
//   GET/POST /sync          -> per-section (tasks/settings/stats) revisioned snapshots
//   GET  /push/key          -> { configured, publicKey }
//   GET  /push/status | POST /push/subscribe | POST /push/unsubscribe | POST /push/test
//   GET  /auth/passkeys | POST /auth/passkeys/delete
//   POST /auth/passkeys/register/options | POST /auth/passkeys/register
//   POST /auth/passkeys/login/options    | POST /auth/passkeys/login
//   GET/POST /admin/backups -> list/create daily logical D1 snapshots, ?id= downloads one
//
// Admin endpoints require a Worker secret named ADMIN_KEY (at least 16
// characters). Password hashes, salts, token hashes and raw tokens are never
// returned by the admin API.
//
// Optional secrets for the 5th upgrade (add in Cloudflare -> Worker ->
// Settings -> Variables and Secrets, then Deploy):
//   VAPID_PUBLIC_KEY   base64url 65-byte P-256 public key  (enables Web Push)
//   VAPID_PRIVATE_KEY  base64url 32-byte P-256 private key (keep secret)
//   VAPID_SUBJECT      mailto:you@example.com (optional contact subject)
//   PASSKEY_ORIGIN     https://ham11za.github.io (default; must match the site origin)
//   PASSKEY_RP_ID      ham11za.github.io (optional; derived from the origin)
// Add a Cron Trigger (recommended: * * * * *) so scheduled() can deliver daily
// focus reminders, closed-tab timer push notifications and the daily D1 backup.
// Accounts are username + password. Passwords are never stored in clear:
// each one is hashed with PBKDF2 (random salt). Login returns a random token
// and only the SHA-256 of that token is stored in D1. Tokens are valid for
// 30 days, and old / expired tokens are cleaned up automatically. Scores are
// only added on the server, one small session at a time, with a daily cap and
// a real-time budget, and the streak is counted by the Worker itself. Auth
// endpoints are rate-limited in D1 (IPs are stored only as hashes).

const WORKER_VERSION = "2.1.0";
const LANGUAGES = ["en", "ar", "fr", "pt", "es"];
const SCHEMA_VERSION = "5";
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

// Cross-device sync, push notifications, passkeys, backups and monitoring.
const MAX_SYNC_BYTES = 320 * 1024;
const MAX_SYNC_TASKS = 1000;
const MAX_SYNC_TASK_BYTES = 180 * 1024;
const MAX_SYNC_STATS_BYTES = 64 * 1024;
const MAX_SYNC_SETTINGS_BYTES = 8 * 1024;
const SYNC_SECTIONS = ["tasks", "settings", "stats"];
const SYNC_RATE_LIMIT = 180; // sync batches per account
const SYNC_RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_PUSH_SUBSCRIPTIONS = 5;
const PUSH_ENDPOINT_MAX = 2048;
const BACKUP_KEEP_DAYS = 30;
const BACKUP_MAX_BYTES = 1500 * 1024; // keep each snapshot comfortably under D1's row limit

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
    at INTEGER NOT NULL,
    fingerprint TEXT NOT NULL DEFAULT '',
    kind TEXT NOT NULL DEFAULT 'client',
    path TEXT NOT NULL DEFAULT '',
    hits INTEGER NOT NULL DEFAULT 1,
    last_at INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS sync_sections (
    user_id TEXT NOT NULL,
    section TEXT NOT NULL,
    data TEXT NOT NULL,
    rev INTEGER NOT NULL DEFAULT 1,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, section)
  )`,
  `CREATE TABLE IF NOT EXISTS push_subscriptions (
    endpoint_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    lang TEXT NOT NULL DEFAULT 'en',
    notify_finish INTEGER NOT NULL DEFAULT 1,
    reminders INTEGER NOT NULL DEFAULT 0,
    reminder_time INTEGER NOT NULL DEFAULT 540,
    timezone_offset INTEGER NOT NULL DEFAULT 0,
    last_sent_day TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS push_finish_log (
    user_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    sent_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, session_id)
  )`,
  `CREATE TABLE IF NOT EXISTS passkeys (
    credential_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    public_key TEXT NOT NULL,
    algorithm INTEGER NOT NULL DEFAULT -7,
    sign_count INTEGER NOT NULL DEFAULT 0,
    transports TEXT NOT NULL DEFAULT '[]',
    name TEXT NOT NULL DEFAULT 'Passkey',
    created_at INTEGER NOT NULL,
    last_used_at INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS webauthn_challenges (
    id TEXT PRIMARY KEY,
    challenge TEXT NOT NULL,
    kind TEXT NOT NULL,
    user_id TEXT NOT NULL DEFAULT '',
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS backup_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    size INTEGER NOT NULL,
    data TEXT NOT NULL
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
  "CREATE INDEX IF NOT EXISTS idx_client_errors_fp ON client_errors (fingerprint, last_at)",
  "CREATE INDEX IF NOT EXISTS idx_sync_sections_updated ON sync_sections (updated_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON push_subscriptions (user_id)",
  "CREATE INDEX IF NOT EXISTS idx_push_subscriptions_reminder ON push_subscriptions (reminders, reminder_time)",
  "CREATE INDEX IF NOT EXISTS idx_passkeys_user ON passkeys (user_id)",
  "CREATE INDEX IF NOT EXISTS idx_webauthn_challenges_expires ON webauthn_challenges (expires_at)",
  "CREATE INDEX IF NOT EXISTS idx_backup_snapshots_created ON backup_snapshots (created_at DESC)",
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
        // Version 5 additions: grouped error monitoring on existing databases.
        "ALTER TABLE client_errors ADD COLUMN fingerprint TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE client_errors ADD COLUMN kind TEXT NOT NULL DEFAULT 'client'",
        "ALTER TABLE client_errors ADD COLUMN path TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE client_errors ADD COLUMN hits INTEGER NOT NULL DEFAULT 1",
        "ALTER TABLE client_errors ADD COLUMN last_at INTEGER NOT NULL DEFAULT 0",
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
      // Legacy error rows were only stored with "at"; give them a grouping
      // fingerprint/last_at and a default kind so the admin monitor can show them.
      await env.DB.prepare(
        "UPDATE client_errors SET last_at = at WHERE last_at = 0"
      ).run();
      await env.DB.prepare(
        "UPDATE client_errors SET fingerprint = 'legacy-' || id WHERE fingerprint = ''"
      ).run();
      await env.DB.prepare("DELETE FROM webauthn_challenges WHERE expires_at <= ?")
        .bind(Date.now())
        .run();
      await env.DB.prepare("DELETE FROM push_finish_log WHERE sent_at < ?")
        .bind(Date.now() - 7 * 24 * 60 * 60 * 1000)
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
    env.DB.prepare("DELETE FROM sync_sections WHERE user_id = ?").bind(auth.id),
    env.DB.prepare("DELETE FROM push_subscriptions WHERE user_id = ?").bind(auth.id),
    env.DB.prepare("DELETE FROM push_finish_log WHERE user_id = ?").bind(auth.id),
    env.DB.prepare("DELETE FROM passkeys WHERE user_id = ?").bind(auth.id),
    env.DB.prepare("DELETE FROM webauthn_challenges WHERE user_id = ?").bind(auth.id),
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
    env.DB.prepare("DELETE FROM sync_sections WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM push_subscriptions WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM push_finish_log WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM passkeys WHERE user_id = ?").bind(id),
    env.DB.prepare("DELETE FROM webauthn_challenges WHERE user_id = ?").bind(id),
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
    `SELECT id, message, source, line, at, kind, path, hits, last_at
       FROM client_errors ORDER BY last_at DESC, id DESC LIMIT ?`
  )
    .bind(limit)
    .all();
  const errors = ((errorRows && errorRows.results) || []).map((row) => ({
    id: Number(row.id) || 0,
    message: String(row.message || "").slice(0, 300),
    source: String(row.source || "").slice(0, 160),
    line: Number(row.line) || 0,
    at: Number(row.at) || 0,
    kind: row.kind || "client",
    path: row.path || "",
    hits: Number(row.hits) || 1,
    lastAt: Number(row.last_at) || Number(row.at) || 0,
  }));
  const since = Date.now() - 24 * 60 * 60 * 1000;
  const summaryRow = await env.DB.prepare(
    `SELECT COUNT(*) AS groups, COALESCE(SUM(hits), 0) AS hits, MAX(last_at) AS latest
       FROM client_errors WHERE last_at >= ?`
  )
    .bind(since)
    .first();
  const errorSummary = {
    groups: Number(summaryRow && summaryRow.groups) || 0,
    hits: Number(summaryRow && summaryRow.hits) || 0,
    latestAt: Number(summaryRow && summaryRow.latest) || 0,
    windowHours: 24,
  };
  return json({ ok: true, items, errors, errorSummary, serverTime: Date.now() });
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
  const body = await readJson(request, 4096);
  if (!body) return errorJson(400, "bad_json");
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 300) : "";
  if (!message) return errorJson(422, "bad_message");
  const source = typeof body.source === "string" ? body.source.trim().slice(0, 160) : "";
  const line = Math.max(0, Math.min(1000000, Math.round(Number(body.line)) || 0));
  const kind = ["client", "promise", "server"].includes(body.kind) ? body.kind : "client";
  const path = typeof body.path === "string" ? body.path.slice(0, 160) : "";
  await recordErrorEvent(env, { kind, message, source, line, path });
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

// ===== Cross-device sync (tasks, settings, stats) =====
// Each section is stored independently with a small revision counter. The
// client sends the revision it last agreed on; a stale revision gets a 409-style
// conflict result with the current server copy so the client can merge without
// overwriting progress made on another device.

function defaultSyncSection() {
  return { data: null, rev: 0, updatedAt: 0 };
}

function parseStoredJson(text, fallback = null) {
  if (typeof text !== "string" || !text) return fallback;
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

function cleanSyncTask(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const id = typeof raw.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : "";
  const text = typeof raw.text === "string" ? raw.text.trim() : "";
  if (!id || !text || text.length > 120) return null;
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const due = typeof raw.due === "string" && datePattern.test(raw.due) ? raw.due : null;
  const created = typeof raw.created === "string" && datePattern.test(raw.created) ? raw.created : null;
  if (!created) return null;
  return { id, text, done: raw.done === true, due, created };
}

function cleanSyncTasks(raw) {
  if (!Array.isArray(raw) || raw.length > MAX_SYNC_TASKS) return null;
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const task = cleanSyncTask(item);
    if (!task || seen.has(task.id)) continue;
    seen.add(task.id);
    out.push(task);
  }
  const text = JSON.stringify(out);
  if (text.length > MAX_SYNC_TASK_BYTES) return null;
  return out;
}

function cleanSyncStats(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const bound = (value, max) => Math.min(max, Math.max(0, Math.round(Number(value) || 0)));
  const out = {
    daily: {},
    totalMinutes: bound(raw.totalMinutes, 10000000),
    sessions: bound(raw.sessions, 1000000),
    harvests: bound(raw.harvests, 1000000),
    watered: bound(raw.watered, 1000000),
    tasksDone: bound(raw.tasksDone, 1000000),
    achievements: [],
  };
  if (raw.daily && typeof raw.daily === "object" && !Array.isArray(raw.daily)) {
    for (const key of Object.keys(raw.daily).slice(0, 800)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      out.daily[key] = bound(raw.daily[key], 100000);
    }
  }
  if (Array.isArray(raw.achievements)) {
    const ids = [];
    for (const id of raw.achievements.slice(0, 200)) {
      if (typeof id === "string" && id.length > 0 && id.length <= 64 && !ids.includes(id)) ids.push(id);
    }
    out.achievements = ids;
  }
  if (JSON.stringify(out).length > MAX_SYNC_STATS_BYTES) return null;
  return out;
}

function cleanSyncSettings(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out = {};
  if (["auto", "day", "night", "sepia", "rose"].includes(raw.themeMode)) out.themeMode = raw.themeMode;
  if (["violet", "forest", "ocean", "sunset"].includes(raw.accent)) out.accent = raw.accent;
  if (raw.focus !== undefined) {
    const focus = Math.round(Number(raw.focus));
    if (!Number.isFinite(focus) || focus < 1 || focus > 180) return null;
    out.focus = focus;
  }
  if (raw.break !== undefined) {
    const brk = Math.round(Number(raw.break));
    if (!Number.isFinite(brk) || brk < 1 || brk > 180) return null;
    out.break = brk;
  }
  if (raw.skipIntro !== undefined) out.skipIntro = raw.skipIntro === true;
  if (raw.cacheIntro !== undefined) out.cacheIntro = raw.cacheIntro === true;
  if (JSON.stringify(out).length > MAX_SYNC_SETTINGS_BYTES) return null;
  return out;
}

function cleanSyncSection(section, raw) {
  if (section === "tasks") return cleanSyncTasks(raw);
  if (section === "stats") return cleanSyncStats(raw);
  if (section === "settings") return cleanSyncSettings(raw);
  return null;
}

async function handleSync(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  if (request.method === "GET") {
    const rows = await env.DB.prepare(
      "SELECT section, data, rev, updated_at FROM sync_sections WHERE user_id = ?"
    )
      .bind(auth.id)
      .all();
    const sections = {
      tasks: defaultSyncSection(),
      settings: defaultSyncSection(),
      stats: defaultSyncSection(),
    };
    for (const row of (rows && rows.results) || []) {
      if (!SYNC_SECTIONS.includes(row.section)) continue;
      const data = parseStoredJson(row.data, null);
      if (data === null) continue;
      sections[row.section] = {
        data,
        rev: Number(row.rev) || 0,
        updatedAt: Number(row.updated_at) || 0,
      };
    }
    return json({ ok: true, sections, serverTime: Date.now() });
  }

  const limit = await hitRateLimit(
    env,
    `sync:user:${auth.id}`,
    SYNC_RATE_LIMIT,
    SYNC_RATE_WINDOW_MS
  );
  if (limit.limited) return rateLimitJson(limit.retryAfter);
  const body = await readJson(request, MAX_SYNC_BYTES);
  if (!body || !body.sections || typeof body.sections !== "object" || Array.isArray(body.sections)) {
    return errorJson(400, "bad_json");
  }
  const incoming = {};
  for (const section of SYNC_SECTIONS) {
    if (!Object.prototype.hasOwnProperty.call(body.sections, section)) continue;
    const entry = body.sections[section];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return errorJson(422, "bad_sync");
    const baseRev = Math.max(0, Math.round(Number(entry.baseRev) || 0));
    const data = cleanSyncSection(section, entry.data);
    if (data === null) return errorJson(422, "bad_sync");
    incoming[section] = { baseRev, data };
  }
  if (Object.keys(incoming).length === 0) return json({ ok: true, results: {}, serverTime: Date.now() });

  await touchUser(env, auth, request);
  const now = Date.now();
  const results = {};
  for (const section of Object.keys(incoming)) {
    const { baseRev, data } = incoming[section];
    const text = JSON.stringify(data);
    const existing = await env.DB.prepare(
      "SELECT data, rev, updated_at FROM sync_sections WHERE user_id = ? AND section = ?"
    )
      .bind(auth.id, section)
      .first();
    const current = existing
      ? {
          data: parseStoredJson(existing.data, null),
          rev: Number(existing.rev) || 0,
          updatedAt: Number(existing.updated_at) || 0,
        }
      : defaultSyncSection();

    if (baseRev === current.rev) {
      const nextRev = current.rev + 1;
      let changed = 0;
      if (existing) {
        const write = await env.DB.prepare(
          "UPDATE sync_sections SET data = ?, rev = ?, updated_at = ? WHERE user_id = ? AND section = ? AND rev = ?"
        )
          .bind(text, nextRev, now, auth.id, section, current.rev)
          .run();
        changed = Number(write && write.meta && write.meta.changes) || 0;
      } else {
        const write = await env.DB.prepare(
          "INSERT OR IGNORE INTO sync_sections (user_id, section, data, rev, updated_at) VALUES (?, ?, ?, ?, ?)"
        )
          .bind(auth.id, section, text, 1, now)
          .run();
        changed = Number(write && write.meta && write.meta.changes) || 0;
      }
      if (changed > 0) {
        results[section] = {
          status: "accepted",
          rev: existing ? nextRev : 1,
          updatedAt: now,
          data,
        };
        continue;
      }
      // Another request won the race between our read and write. Read again
      // and return the newer copy as a conflict so the client can merge.
      const raced = await env.DB.prepare(
        "SELECT data, rev, updated_at FROM sync_sections WHERE user_id = ? AND section = ?"
      )
        .bind(auth.id, section)
        .first();
      const racedCurrent = raced
        ? {
            data: parseStoredJson(raced.data, null),
            rev: Number(raced.rev) || 0,
            updatedAt: Number(raced.updated_at) || 0,
          }
        : defaultSyncSection();
      results[section] = { status: "conflict", ...racedCurrent };
    } else {
      results[section] = { status: "conflict", ...current };
    }
  }
  return json({ ok: true, results, serverTime: now });
}

// ===== Push notifications + focus reminders =====
// Real Web Push (RFC 8291 aes128gcm + RFC 8292 VAPID). Configure these Worker
// secrets, then add a Cron Trigger (* * * * * is recommended):
//   VAPID_PUBLIC_KEY   base64url uncompressed P-256 public key (65 bytes, starts with 0x04)
//   VAPID_PRIVATE_KEY  base64url P-256 private scalar (32 bytes)
//   VAPID_SUBJECT      optional mailto: or https: contact for the VAPID token
// Without the keys, every push endpoint reports "not configured" and the app
// falls back to normal in-page timer notifications.

const PUSH_LANGS = ["en", "ar", "fr", "pt", "es"];
const PUSH_MESSAGES = {
  finish: {
    en: ["Focus finished", "Time for a short break."],
    ar: ["انتهى التركيز", "حان وقت استراحة قصيرة."],
    fr: ["Concentration terminée", "C'est l'heure d'une petite pause."],
    pt: ["Foco concluído", "Hora de uma pausa curta."],
    es: ["Enfoque terminado", "Es hora de un descanso corto."],
  },
  reminder: {
    en: ["Time to focus", "Your focus reminder is due. Start a short session now."],
    ar: ["حان وقت التركيز", "حان موعد تذكير التركيز. ابدأ جلسة قصيرة الآن."],
    fr: ["C'est l'heure de se concentrer", "Votre rappel de concentration est arrivé. Commencez une courte session."],
    pt: ["Hora de focar", "Seu lembrete de foco chegou. Comece uma sessão curta agora."],
    es: ["Hora de concentrarse", "Llegó tu recordatorio de enfoque. Empieza una sesión corta ahora."],
  },
  test: {
    en: ["Lazy List notifications are on", "You'll receive focus reminders and timer alerts here."],
    ar: ["إشعارات Lazy List مفعّلة", "ستصلك هنا تذكيرات التركيز وتنبيهات المؤقت."],
    fr: ["Les notifications Lazy List sont activées", "Vous recevrez ici les rappels de concentration et les alertes du minuteur."],
    pt: ["As notificações do Lazy List estão ativas", "Você receberá aqui lembretes de foco e alertas do temporizador."],
    es: ["Las notificaciones de Lazy List están activas", "Recibirás aquí recordatorios de enfoque y avisos del temporizador."],
  },
};

function pushMessage(lang, kind) {
  const safeLang = PUSH_LANGS.includes(lang) ? lang : "en";
  const pair = (PUSH_MESSAGES[kind] && PUSH_MESSAGES[kind][safeLang]) || PUSH_MESSAGES[kind].en;
  return { title: pair[0], body: pair[1] };
}

function blobToBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(value) {
  const input = String(value || "").trim();
  if (!input || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(input)) throw new Error("bad base64url");
  let text = input.replace(/-/g, "+").replace(/_/g, "/");
  while (text.length % 4) text += "=";
  const binary = atob(text);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function concatBytes(...parts) {
  let length = 0;
  for (const part of parts) length += part.length;
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

async function sha256Bytes(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return new Uint8Array(digest);
}

async function hkdfBytes(ikm, salt, info, length) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt, info },
    key,
    length * 8
  );
  return new Uint8Array(bits);
}

function isValidPushEndpoint(endpoint) {
  if (typeof endpoint !== "string" || endpoint.length < 12 || endpoint.length > PUSH_ENDPOINT_MAX) {
    return false;
  }
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase();
  return (
    host === "fcm.googleapis.com" ||
    host.endsWith(".push.services.mozilla.com") ||
    host.endsWith(".notify.windows.com") ||
    host.endsWith(".push.apple.com") ||
    host === "web.push.apple.com"
  );
}

function getVapidConfig(env) {
  const publicKey = typeof env.VAPID_PUBLIC_KEY === "string" ? env.VAPID_PUBLIC_KEY.trim() : "";
  const privateKey = typeof env.VAPID_PRIVATE_KEY === "string" ? env.VAPID_PRIVATE_KEY.trim() : "";
  if (!publicKey || !privateKey) return null;
  try {
    const publicBytes = base64UrlToBytes(publicKey);
    const privateBytes = base64UrlToBytes(privateKey);
    if (publicBytes.length !== 65 || publicBytes[0] !== 4 || privateBytes.length !== 32) return null;
    return {
      publicKey,
      publicBytes,
      privateBytes,
      subject:
        typeof env.VAPID_SUBJECT === "string" && env.VAPID_SUBJECT.trim()
          ? env.VAPID_SUBJECT.trim().slice(0, 200)
          : "mailto:lazy-list@example.com",
    };
  } catch {
    return null;
  }
}

async function vapidAuthorization(env, endpoint) {
  const vapid = getVapidConfig(env);
  if (!vapid) return null;
  const audience = new URL(endpoint).origin;
  const jwk = {
    kty: "EC",
    crv: "P-256",
    x: blobToBase64Url(vapid.publicBytes.slice(1, 33)),
    y: blobToBase64Url(vapid.publicBytes.slice(33, 65)),
    d: blobToBase64Url(vapid.privateBytes),
    ext: true,
  };
  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const nowSec = Math.floor(Date.now() / 1000);
  const header = blobToBase64Url(new TextEncoder().encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payload = blobToBase64Url(
    new TextEncoder().encode(
      JSON.stringify({ aud: audience, exp: nowSec + 12 * 60 * 60, sub: vapid.subject })
    )
  );
  const unsigned = `${header}.${payload}`;
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(unsigned)
  );
  return `vapid t=${unsigned}.${blobToBase64Url(new Uint8Array(signature))}, k=${vapid.publicKey}`;
}

async function encryptPushBody(subscription, plaintextText) {
  const uaPublic = base64UrlToBytes(subscription.p256dh);
  const authSecret = base64UrlToBytes(subscription.auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 4 || authSecret.length !== 16) {
    throw new Error("bad subscription keys");
  }
  const ephemeral = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeral.publicKey));
  const uaKey = await crypto.subtle.importKey(
    "raw",
    uaPublic,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, ephemeral.privateKey, 256)
  );
  const keyInfo = concatBytes(new TextEncoder().encode("WebPush: info\0"), uaPublic, asPublic);
  const ikm = await hkdfBytes(shared, authSecret, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdfBytes(
    ikm,
    salt,
    new TextEncoder().encode("Content-Encoding: aes128gcm\0"),
    16
  );
  const nonce = await hkdfBytes(
    ikm,
    salt,
    new TextEncoder().encode("Content-Encoding: nonce\0"),
    12
  );
  const data = concatBytes(new TextEncoder().encode(plaintextText), new Uint8Array([2]));
  const aesKey = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, aesKey, data)
  );
  const header = new Uint8Array(16 + 4 + 1 + 65);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096, false);
  header[20] = 65;
  header.set(asPublic, 21);
  return concatBytes(header, ciphertext);
}

async function sendPushNotification(env, subscription, payload) {
  const authorization = await vapidAuthorization(env, subscription.endpoint);
  if (!authorization) return { ok: false, error: "push_not_configured" };
  let body;
  try {
    body = await encryptPushBody(subscription, JSON.stringify(payload));
  } catch (err) {
    return { ok: false, error: "encrypt_failed" };
  }
  try {
    const response = await fetch(subscription.endpoint, {
      method: "POST",
      headers: {
        Authorization: authorization,
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: payload.kind === "finish" ? "300" : "600",
        Urgency: "high",
      },
      body,
    });
    if (response.status === 404 || response.status === 410) {
      return { ok: false, remove: true, status: response.status };
    }
    return { ok: response.ok, status: response.status };
  } catch {
    return { ok: false, error: "network" };
  }
}

function pushSubscriptionView(row) {
  return {
    id: row.endpoint_hash,
    notifyFinish: Number(row.notify_finish) === 1,
    reminders: Number(row.reminders) === 1,
    reminderTime: `${String(Math.floor((Number(row.reminder_time) || 0) / 60)).padStart(2, "0")}:${String((Number(row.reminder_time) || 0) % 60).padStart(2, "0")}`,
    timezoneOffset: Number(row.timezone_offset) || 0,
    lang: PUSH_LANGS.includes(row.lang) ? row.lang : "en",
    updatedAt: Number(row.updated_at) || 0,
  };
}

function handlePushKey(env) {
  const vapid = getVapidConfig(env);
  return json({
    ok: true,
    configured: Boolean(vapid),
    publicKey: vapid ? vapid.publicKey : "",
    serverTime: Date.now(),
  });
}

async function handlePushStatus(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const rows = await env.DB.prepare(
    "SELECT * FROM push_subscriptions WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?"
  )
    .bind(auth.id, MAX_PUSH_SUBSCRIPTIONS)
    .all();
  return json({
    ok: true,
    configured: Boolean(getVapidConfig(env)),
    subscriptions: ((rows && rows.results) || []).map(pushSubscriptionView),
    serverTime: Date.now(),
  });
}

async function handlePushSubscribe(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const body = await readJson(request, 8192);
  if (!body) return errorJson(400, "bad_json");
  const subscription = body.subscription;
  if (!subscription || typeof subscription !== "object") return errorJson(422, "bad_subscription");
  const endpoint = typeof subscription.endpoint === "string" ? subscription.endpoint.trim() : "";
  if (!isValidPushEndpoint(endpoint)) return errorJson(422, "bad_subscription");
  const keys = subscription.keys && typeof subscription.keys === "object" ? subscription.keys : {};
  const p256dh = typeof keys.p256dh === "string" ? keys.p256dh.trim() : "";
  const authSecret = typeof keys.auth === "string" ? keys.auth.trim() : "";
  try {
    const pub = base64UrlToBytes(p256dh);
    const authBytes = base64UrlToBytes(authSecret);
    if (pub.length !== 65 || pub[0] !== 4 || authBytes.length !== 16) throw new Error("bad keys");
  } catch {
    return errorJson(422, "bad_subscription");
  }
  const limit = await hitRateLimit(env, `push:user:${auth.id}`, 60, 10 * 60 * 1000);
  if (limit.limited) return rateLimitJson(limit.retryAfter);
  const lang = PUSH_LANGS.includes(body.lang) ? body.lang : "en";
  const reminderTimeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(body.reminderTime || ""));
  const reminderTime = reminderTimeMatch ? Number(reminderTimeMatch[1]) * 60 + Number(reminderTimeMatch[2]) : 9 * 60;
  const timezoneOffset = clampInt(body.timezoneOffset, 0, -840, 840);
  const reminders = body.reminders === true ? 1 : 0;
  const notifyFinish = body.notifyFinish === false ? 0 : 1;
  const endpointHash = await sha256Hex(endpoint);
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO push_subscriptions
       (endpoint_hash, user_id, endpoint, p256dh, auth, lang, notify_finish, reminders, reminder_time, timezone_offset, last_sent_day, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)
     ON CONFLICT(endpoint_hash) DO UPDATE SET
       user_id = excluded.user_id, endpoint = excluded.endpoint, p256dh = excluded.p256dh,
       auth = excluded.auth, lang = excluded.lang, notify_finish = excluded.notify_finish,
       reminders = excluded.reminders, reminder_time = excluded.reminder_time,
       timezone_offset = excluded.timezone_offset, updated_at = excluded.updated_at`
  )
    .bind(
      endpointHash,
      auth.id,
      endpoint,
      p256dh,
      authSecret,
      lang,
      notifyFinish,
      reminders,
      reminderTime,
      timezoneOffset,
      now,
      now
    )
    .run();
  await env.DB.prepare(
    `DELETE FROM push_subscriptions
      WHERE user_id = ?
        AND endpoint_hash NOT IN (
          SELECT endpoint_hash FROM push_subscriptions
           WHERE user_id = ? ORDER BY updated_at DESC, endpoint_hash DESC LIMIT ?
        )`
  )
    .bind(auth.id, auth.id, MAX_PUSH_SUBSCRIPTIONS)
    .run();
  const row = await env.DB.prepare("SELECT * FROM push_subscriptions WHERE endpoint_hash = ?")
    .bind(endpointHash)
    .first();
  return json({ ok: true, subscription: pushSubscriptionView(row), serverTime: now });
}

async function handlePushUnsubscribe(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const body = (await readJson(request, 4096)) || {};
  let result;
  if (typeof body.endpoint === "string" && body.endpoint.trim()) {
    const endpointHash = await sha256Hex(body.endpoint.trim());
    result = await env.DB.prepare(
      "DELETE FROM push_subscriptions WHERE endpoint_hash = ? AND user_id = ?"
    )
      .bind(endpointHash, auth.id)
      .run();
  } else {
    result = await env.DB.prepare("DELETE FROM push_subscriptions WHERE user_id = ?")
      .bind(auth.id)
      .run();
  }
  return json({
    ok: true,
    removed: Number(result && result.meta && result.meta.changes) || 0,
    serverTime: Date.now(),
  });
}

async function handlePushTest(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  if (!getVapidConfig(env)) return errorJson(503, "push_not_configured");
  const limit = await hitRateLimit(env, `push-test:user:${auth.id}`, 5, 10 * 60 * 1000);
  if (limit.limited) return rateLimitJson(limit.retryAfter);
  const rows = await env.DB.prepare(
    "SELECT * FROM push_subscriptions WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?"
  )
    .bind(auth.id, MAX_PUSH_SUBSCRIPTIONS)
    .all();
  const subscriptions = (rows && rows.results) || [];
  if (subscriptions.length === 0) return errorJson(422, "no_push_subscription");
  let sent = 0;
  let failed = 0;
  for (const sub of subscriptions) {
    const text = pushMessage(sub.lang, "test");
    const result = await sendPushNotification(env, sub, {
      kind: "test",
      title: text.title,
      body: text.body,
      tag: "lazy-list-test",
      lang: sub.lang,
    });
    if (result.ok) sent += 1;
    else {
      failed += 1;
      if (result.remove) {
        await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint_hash = ?")
          .bind(sub.endpoint_hash)
          .run();
      }
    }
  }
  return json({ ok: true, sent, failed, serverTime: Date.now() });
}

// Returns the push subscriptions that already exist for a user, used by the
// cron handler and by test notifications.
async function sendScheduledReminders(env, now) {
  const rows = await env.DB.prepare(
    "SELECT * FROM push_subscriptions WHERE reminders = 1 ORDER BY updated_at ASC LIMIT 500"
  ).all();
  const subscriptions = (rows && rows.results) || [];
  let sent = 0;
  let removed = 0;
  for (const sub of subscriptions) {
    const offset = Number(sub.timezone_offset) || 0;
    const local = new Date(now - offset * 60 * 1000);
    const dayKey = local.toISOString().slice(0, 10);
    if (sub.last_sent_day === dayKey) continue;
    const localMinutes = local.getUTCHours() * 60 + local.getUTCMinutes();
    const diff = (localMinutes - (Number(sub.reminder_time) || 0) + 1440) % 1440;
    if (diff > 4) continue;
    // Don't interrupt a focus session that is already running.
    const active = await getActiveFocusRaw(env, sub.user_id);
    if (active && active.pausedAt === 0) continue;
    const text = pushMessage(sub.lang, "reminder");
    const result = await sendPushNotification(env, sub, {
      kind: "reminder",
      title: text.title,
      body: text.body,
      tag: "lazy-list-reminder",
      lang: PUSH_LANGS.includes(sub.lang) ? sub.lang : "en",
    });
    // Mark the local day after the attempt so a temporarily unavailable push
    // service doesn't cause endless retries in the same minute.
    await env.DB.prepare("UPDATE push_subscriptions SET last_sent_day = ? WHERE endpoint_hash = ?")
      .bind(dayKey, sub.endpoint_hash)
      .run();
    if (result.ok) sent += 1;
    if (result.remove) {
      removed += 1;
      await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint_hash = ?")
        .bind(sub.endpoint_hash)
        .run();
    }
  }
  return { sent, removed };
}

async function sendFinishedFocusPushes(env, now) {
  // A focus session that has reached its end time while its tab was closed is
  // announced once. Only sessions ending within the last 15 minutes qualify,
  // so stale locks never generate old notifications.
  const rows = await env.DB.prepare(
    `SELECT af.user_id AS user_id, af.session_id AS session_id, p.*
       FROM active_focus af
       JOIN push_subscriptions p ON p.user_id = af.user_id AND p.notify_finish = 1
      WHERE af.paused_at = 0
        AND af.started_at + af.minutes * 60000 <= ?
        AND af.started_at + af.minutes * 60000 > ?
      ORDER BY af.started_at ASC
      LIMIT 500`
  )
    .bind(now, now - 15 * 60 * 1000)
    .all();
  const groups = new Map();
  for (const row of (rows && rows.results) || []) {
    const key = `${row.user_id}|${row.session_id}`;
    if (!groups.has(key)) groups.set(key, { userId: row.user_id, sessionId: row.session_id, subs: [] });
    groups.get(key).subs.push(row);
  }
  let sent = 0;
  let removed = 0;
  for (const group of groups.values()) {
    const claim = await env.DB.prepare(
      "INSERT OR IGNORE INTO push_finish_log (user_id, session_id, sent_at) VALUES (?, ?, ?)"
    )
      .bind(group.userId, group.sessionId, now)
      .run();
    if (!Number(claim && claim.meta && claim.meta.changes)) continue;
    for (const sub of group.subs) {
      const text = pushMessage(sub.lang, "finish");
      const result = await sendPushNotification(env, sub, {
        kind: "finish",
        title: text.title,
        body: text.body,
        tag: "lazy-list-timer",
        lang: PUSH_LANGS.includes(sub.lang) ? sub.lang : "en",
      });
      if (result.ok) sent += 1;
      if (result.remove) {
        removed += 1;
        await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint_hash = ?")
          .bind(sub.endpoint_hash)
          .run();
      }
    }
  }
  return { sent, removed };
}

// ===== Periodic D1 backups =====
// A compact logical snapshot of the user-facing tables is stored in
// backup_snapshots. The cron handler creates at most one daily snapshot; the
// admin panel can also create/download one. Auth tokens, rate limits and
// short-lived WebAuthn challenges are deliberately not included.

async function createBackupSnapshot(env, kind, now = Date.now()) {
  const tables = {};
  const queries = [
    ["users", "SELECT id, username, username_lower, salt, password_hash, created_at, country, recovery_hash, last_seen_at FROM users ORDER BY created_at ASC"],
    ["players", "SELECT * FROM players ORDER BY id ASC"],
    ["farm_backups", "SELECT * FROM farm_backups ORDER BY user_id ASC"],
    ["sync_sections", "SELECT * FROM sync_sections ORDER BY user_id ASC, section ASC"],
    ["intro_seen", "SELECT * FROM intro_seen ORDER BY user_id ASC"],
    ["passkeys", "SELECT * FROM passkeys ORDER BY credential_id ASC"],
  ];
  for (const [name, sql] of queries) {
    const result = await env.DB.prepare(sql).all();
    tables[name] = (result && result.results) || [];
  }
  const payload = {
    format: "lazy-list-d1-backup",
    version: 1,
    workerVersion: WORKER_VERSION,
    schema: SCHEMA_VERSION,
    createdAt: now,
    tables,
  };
  const text = JSON.stringify(payload);
  const size = new TextEncoder().encode(text).length;
  if (size > BACKUP_MAX_BYTES) {
    const err = new Error("backup_too_large");
    err.code = "backup_too_large";
    throw err;
  }
  const inserted = await env.DB.prepare(
    "INSERT INTO backup_snapshots (kind, created_at, size, data) VALUES (?, ?, ?, ?)"
  )
    .bind(kind, now, size, text)
    .run();
  const id = Number(inserted && inserted.meta && inserted.meta.last_row_id) || 0;
  // Keep 30 days of snapshots and never more than 45 rows total.
  await env.DB.prepare("DELETE FROM backup_snapshots WHERE created_at < ?")
    .bind(now - BACKUP_KEEP_DAYS * 24 * 60 * 60 * 1000)
    .run();
  await env.DB.prepare(
    "DELETE FROM backup_snapshots WHERE id NOT IN (SELECT id FROM backup_snapshots ORDER BY created_at DESC, id DESC LIMIT 45)"
  ).run();
  return { id, kind, createdAt: now, size };
}

async function maybeCreateDailyBackup(env, now) {
  const startOfDay = Math.floor(now / (24 * 60 * 60 * 1000)) * 24 * 60 * 60 * 1000;
  const existing = await env.DB.prepare(
    "SELECT id FROM backup_snapshots WHERE kind = 'daily' AND created_at >= ? LIMIT 1"
  )
    .bind(startOfDay)
    .first();
  if (existing) return null;
  return createBackupSnapshot(env, "daily", now);
}

function backupSummary(row) {
  return {
    id: Number(row.id) || 0,
    kind: row.kind || "manual",
    createdAt: Number(row.created_at) || 0,
    size: Number(row.size) || 0,
  };
}

async function handleAdminBackups(request, url, env) {
  const gate = await requireAdmin(request, env);
  if (gate.error) return gate.error;
  if (request.method === "POST") {
    const body = (await readJson(request)) || {};
    let kind = body.kind === "daily" ? "daily" : "manual";
    try {
      const meta = await createBackupSnapshot(env, kind, Date.now());
      await recordAudit(
        env,
        "backup_create",
        "",
        kind,
        JSON.stringify({ id: meta.id, size: meta.size })
      );
      return json({ ok: true, backup: meta, serverTime: Date.now() });
    } catch (err) {
      if (err && err.code === "backup_too_large") return errorJson(422, "backup_too_large");
      throw err;
    }
  }
  const id = clampInt(url.searchParams.get("id"), 0, 0, 1000000000);
  if (id > 0) {
    const row = await env.DB.prepare(
      "SELECT id, kind, created_at, size, data FROM backup_snapshots WHERE id = ?"
    )
      .bind(id)
      .first();
    if (!row) return errorJson(404, "backup_not_found");
    const data = parseStoredJson(row.data, null);
    if (!data) return errorJson(500, "backup_corrupt");
    return json({
      ok: true,
      backup: { ...backupSummary(row), data },
      serverTime: Date.now(),
    });
  }
  const rows = await env.DB.prepare(
    "SELECT id, kind, created_at, size FROM backup_snapshots ORDER BY created_at DESC, id DESC LIMIT 30"
  ).all();
  return json({
    ok: true,
    backups: ((rows && rows.results) || []).map(backupSummary),
    retentionDays: BACKUP_KEEP_DAYS,
    serverTime: Date.now(),
  });
}

// ===== Passkeys (WebAuthn) =====
// Registration verifies the "none" attestation, stores the credential public
// key as a JWK, and login verifies the signed challenge. Password login stays
// available as the fallback, and one account can register several passkeys.

const DEFAULT_PASSKEY_ORIGIN = "https://ham11za.github.io";
const PASSKEY_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const MAX_PASSKEYS_PER_USER = 10;
const PASSKEY_RP_NAME = "Lazy List";
const PASSKEY_ALGS = [-7, -35, -257];
const WEBAUTHN_FLAG_UP = 0x01;
const WEBAUTHN_FLAG_UV = 0x04;
const WEBAUTHN_FLAG_AT = 0x40;

function passkeyConfig(env) {
  let origin =
    typeof env.PASSKEY_ORIGIN === "string" && env.PASSKEY_ORIGIN.trim()
      ? env.PASSKEY_ORIGIN.trim().replace(/\/+$/, "")
      : DEFAULT_PASSKEY_ORIGIN;
  let rpId =
    typeof env.PASSKEY_RP_ID === "string" && env.PASSKEY_RP_ID.trim()
      ? env.PASSKEY_RP_ID.trim()
      : "";
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      origin = DEFAULT_PASSKEY_ORIGIN;
    }
    if (!rpId) rpId = new URL(origin).hostname;
  } catch {
    origin = DEFAULT_PASSKEY_ORIGIN;
    rpId = "ham11za.github.io";
  }
  return { origin, rpId, rpName: PASSKEY_RP_NAME };
}

function passkeySummary(row) {
  let transports = [];
  try {
    const parsed = JSON.parse(row.transports || "[]");
    if (Array.isArray(parsed)) transports = parsed.filter((t) => typeof t === "string").slice(0, 4);
  } catch {
    transports = [];
  }
  return {
    id: row.credential_id,
    name: row.name || "Passkey",
    transports,
    createdAt: Number(row.created_at) || 0,
    lastUsedAt: Number(row.last_used_at) || 0,
  };
}

function parseClientData(value) {
  try {
    const raw = base64UrlToBytes(value);
    const parsed = JSON.parse(new TextDecoder().decode(raw));
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.challenge !== "string" || typeof parsed.origin !== "string") return null;
    return {
      raw,
      type: typeof parsed.type === "string" ? parsed.type : "",
      challenge: parsed.challenge,
      origin: parsed.origin.replace(/\/+$/, ""),
      crossOrigin: parsed.crossOrigin === true,
    };
  } catch {
    return null;
  }
}

async function consumeWebauthnChallenge(env, id, kind, userId = null) {
  if (typeof id !== "string" || !/^[a-f0-9]{32}$/.test(id)) return null;
  const row = await env.DB.prepare(
    "SELECT id, challenge, kind, user_id, expires_at FROM webauthn_challenges WHERE id = ?"
  )
    .bind(id)
    .first();
  if (!row) return null;
  await env.DB.prepare("DELETE FROM webauthn_challenges WHERE id = ?").bind(id).run();
  if (row.kind !== kind) return null;
  if (Number(row.expires_at) <= Date.now()) return null;
  if (userId !== null && row.user_id !== userId) return null;
  return row;
}

// Minimal CBOR decoder for WebAuthn attestation objects and COSE keys.
function cborDecode(bytes, offset = 0) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  function readLength(ai, pos) {
    if (ai < 24) return { length: ai, offset: pos };
    if (ai === 24) {
      if (pos + 1 > bytes.length) throw new Error("cbor short");
      return { length: bytes[pos], offset: pos + 1 };
    }
    if (ai === 25) {
      if (pos + 2 > bytes.length) throw new Error("cbor short");
      return { length: view.getUint16(pos, false), offset: pos + 2 };
    }
    if (ai === 26) {
      if (pos + 4 > bytes.length) throw new Error("cbor short");
      return { length: view.getUint32(pos, false), offset: pos + 4 };
    }
    if (ai === 27) {
      if (pos + 8 > bytes.length) throw new Error("cbor short");
      const high = view.getUint32(pos, false);
      const low = view.getUint32(pos + 4, false);
      if (high > 0x001fffff) throw new Error("cbor too large");
      return { length: high * 0x100000000 + low, offset: pos + 8 };
    }
    throw new Error("cbor unsupported length");
  }
  function readItem(pos) {
    if (pos >= bytes.length) throw new Error("cbor short");
    const initial = bytes[pos++];
    const major = initial >> 5;
    const ai = initial & 31;
    if (major === 0 || major === 1) {
      const { length, offset: next } = readLength(ai, pos);
      return { value: major === 0 ? length : -1 - length, offset: next };
    }
    if (major === 2 || major === 3) {
      const { length, offset: next } = readLength(ai, pos);
      if (next + length > bytes.length) throw new Error("cbor short");
      const slice = bytes.slice(next, next + length);
      return {
        value: major === 3 ? new TextDecoder().decode(slice) : slice,
        offset: next + length,
      };
    }
    if (major === 4) {
      const { length, offset: next } = readLength(ai, pos);
      const array = [];
      let cursor = next;
      for (let i = 0; i < length; i++) {
        const item = readItem(cursor);
        array.push(item.value);
        cursor = item.offset;
      }
      return { value: array, offset: cursor };
    }
    if (major === 5) {
      const { length, offset: next } = readLength(ai, pos);
      const map = new Map();
      let cursor = next;
      for (let i = 0; i < length; i++) {
        const key = readItem(cursor);
        const val = readItem(key.offset);
        map.set(key.value, val.value);
        cursor = val.offset;
      }
      return { value: map, offset: cursor };
    }
    if (major === 6) {
      const { offset: next } = readLength(ai, pos);
      return readItem(next);
    }
    // Simple values, booleans, null, undefined and floats (mostly unused in
    // the fields we read).
    if (ai === 20) return { value: false, offset: pos };
    if (ai === 21) return { value: true, offset: pos };
    if (ai === 22 || ai === 23) return { value: null, offset: pos };
    if (ai === 25) return { value: 0, offset: pos + 2 };
    if (ai === 26) return { value: 0, offset: pos + 4 };
    if (ai === 27) return { value: 0, offset: pos + 8 };
    throw new Error("cbor unsupported value");
  }
  const result = readItem(offset);
  return { value: result.value, offset: result.offset };
}

function coseKeyToJwk(cose) {
  if (!(cose instanceof Map)) return null;
  const kty = cose.get(1);
  const alg = cose.get(3);
  if (kty === 2 && (alg === -7 || alg === -35)) {
    const crv = cose.get(-1) === 1 ? "P-256" : cose.get(-1) === 2 ? "P-384" : "";
    const x = cose.get(-2);
    const y = cose.get(-3);
    if (!crv || !(x instanceof Uint8Array) || !(y instanceof Uint8Array)) return null;
    const size = crv === "P-256" ? 32 : 48;
    if (x.length !== size || y.length !== size) return null;
    return {
      algorithm: alg,
      jwk: { kty: "EC", crv, x: blobToBase64Url(x), y: blobToBase64Url(y), ext: true },
    };
  }
  if (kty === 3 && alg === -257) {
    const n = cose.get(-1);
    const e = cose.get(-2);
    if (!(n instanceof Uint8Array) || !(e instanceof Uint8Array) || n.length < 128) return null;
    return {
      algorithm: alg,
      jwk: { kty: "RSA", n: blobToBase64Url(n), e: blobToBase64Url(e), ext: true },
    };
  }
  return null;
}

function parseAuthenticatorData(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 37) return null;
  const rpIdHash = bytes.slice(0, 32);
  const flags = bytes[32];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const signCount = view.getUint32(33, false);
  const out = { rpIdHash, flags, signCount, credId: null, cose: null };
  if (flags & WEBAUTHN_FLAG_AT) {
    let offset = 37 + 16; // aaguid
    if (offset + 2 > bytes.length) return null;
    const credIdLen = view.getUint16(offset, false);
    offset += 2;
    if (credIdLen < 16 || credIdLen > 1023 || offset + credIdLen > bytes.length) return null;
    out.credId = bytes.slice(offset, offset + credIdLen);
    offset += credIdLen;
    if (offset >= bytes.length) return null;
    try {
      out.cose = cborDecode(bytes, offset).value;
    } catch {
      return null;
    }
  }
  return out;
}

function derToRawEcdsa(signature, size) {
  if (!(signature instanceof Uint8Array) || signature.length < 8 || signature[0] !== 0x30) return null;
  let pos = 1;
  function readLen() {
    if (pos >= signature.length) return -1;
    let len = signature[pos++];
    if (len & 0x80) {
      const count = len & 0x7f;
      if (count === 0 || count > 2 || pos + count > signature.length) return -1;
      len = 0;
      for (let i = 0; i < count; i++) len = len * 256 + signature[pos++];
    }
    return len;
  }
  const seqLen = readLen();
  if (seqLen < 0 || pos + seqLen > signature.length) return null;
  const out = new Uint8Array(size * 2);
  for (let part = 0; part < 2; part++) {
    if (pos >= signature.length || signature[pos++] !== 0x02) return null;
    const len = readLen();
    if (len <= 0 || pos + len > signature.length) return null;
    let start = pos;
    let end = pos + len;
    while (end - start > 1 && signature[start] === 0) start++;
    if (end - start > size) return null;
    out.set(signature.slice(start, end), part * size + (size - (end - start)));
    pos = end;
  }
  return out;
}

async function importPasskeyJwk(keyRow) {
  let jwk;
  try {
    jwk = JSON.parse(keyRow.public_key);
  } catch {
    return null;
  }
  if (!jwk || typeof jwk !== "object") return null;
  try {
    const alg = Number(keyRow.algorithm);
    if (alg === -7 || alg === -35) {
      const crv = jwk.crv === "P-384" ? "P-384" : "P-256";
      const key = await crypto.subtle.importKey(
        "jwk",
        jwk,
        { name: "ECDSA", namedCurve: crv },
        false,
        ["verify"]
      );
      return { key, alg, size: crv === "P-256" ? 32 : 48, hash: crv === "P-256" ? "SHA-256" : "SHA-384" };
    }
    if (alg === -257) {
      const key = await crypto.subtle.importKey(
        "jwk",
        jwk,
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["verify"]
      );
      return { key, alg, hash: "SHA-256" };
    }
  } catch {
    return null;
  }
  return null;
}

async function verifyPasskeySignature(keyRow, data, signature) {
  const imported = await importPasskeyJwk(keyRow);
  if (!imported) return false;
  try {
    if (imported.alg === -7 || imported.alg === -35) {
      const raw = derToRawEcdsa(signature, imported.size);
      if (!raw) return false;
      return await crypto.subtle.verify(
        { name: "ECDSA", hash: imported.hash },
        imported.key,
        raw,
        data
      );
    }
    return await crypto.subtle.verify(
      { name: "RSASSA-PKCS1-v1_5" },
      imported.key,
      signature,
      data
    );
  } catch {
    return false;
  }
}

function passkeyRateKey(kind, value) {
  return `passkey:${kind}:${value}`;
}

async function handlePasskeysList(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const rows = await env.DB.prepare(
    "SELECT credential_id, name, transports, created_at, last_used_at FROM passkeys WHERE user_id = ? ORDER BY created_at DESC"
  )
    .bind(auth.id)
    .all();
  return json({
    ok: true,
    passkeys: ((rows && rows.results) || []).map(passkeySummary),
    serverTime: Date.now(),
  });
}

async function handlePasskeyRegisterOptions(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const limit = await hitRateLimit(env, passkeyRateKey("reg-options", auth.id), 30, 10 * 60 * 1000);
  if (limit.limited) return rateLimitJson(limit.retryAfter);
  const existing = await env.DB.prepare(
    "SELECT credential_id, transports FROM passkeys WHERE user_id = ?"
  )
    .bind(auth.id)
    .all();
  const excludeCredentials = ((existing && existing.results) || []).map((row) => {
    let transports = [];
    try {
      const parsed = JSON.parse(row.transports || "[]");
      if (Array.isArray(parsed)) transports = parsed.filter((t) => typeof t === "string").slice(0, 4);
    } catch {
      transports = [];
    }
    return { type: "public-key", id: row.credential_id, transports };
  });
  const config = passkeyConfig(env);
  const challengeId = randomHex(16);
  const challenge = blobToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO webauthn_challenges (id, challenge, kind, user_id, expires_at) VALUES (?, ?, 'register', ?, ?)"
  )
    .bind(challengeId, challenge, auth.id, now + PASSKEY_CHALLENGE_TTL_MS)
    .run();
  const handle = blobToBase64Url(new TextEncoder().encode(auth.id));
  return json({
    ok: true,
    challengeId,
    options: {
      challenge,
      rp: { name: config.rpName, id: config.rpId },
      user: { id: handle, name: auth.username, displayName: auth.username },
      pubKeyCredParams: PASSKEY_ALGS.map((alg) => ({ type: "public-key", alg })),
      timeout: 60000,
      attestation: "none",
      authenticatorSelection: { residentKey: "preferred", userVerification: "preferred" },
      excludeCredentials,
    },
    serverTime: now,
  });
}

async function handlePasskeyRegister(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const limit = await hitRateLimit(env, passkeyRateKey("register", auth.id), 20, 10 * 60 * 1000);
  if (limit.limited) return rateLimitJson(limit.retryAfter);
  const body = await readJson(request, 16384);
  if (!body) return errorJson(400, "bad_json");
  const challenge = await consumeWebauthnChallenge(env, body.challengeId, "register", auth.id);
  if (!challenge) return errorJson(400, "challenge_expired");
  const credential = body.credential;
  const response = credential && credential.response;
  if (!credential || !response || credential.type !== "public-key") {
    return errorJson(422, "invalid_passkey");
  }
  const clientData = parseClientData(response.clientDataJSON);
  const config = passkeyConfig(env);
  if (
    !clientData ||
    clientData.type !== "webauthn.create" ||
    clientData.challenge !== challenge.challenge ||
    clientData.origin !== config.origin ||
    clientData.crossOrigin
  ) {
    return errorJson(422, "invalid_passkey");
  }
  let attestation;
  let authData;
  try {
    const attBytes = base64UrlToBytes(response.attestationObject);
    attestation = cborDecode(attBytes).value;
    if (!(attestation instanceof Map) || attestation.get("fmt") !== "none") {
      return errorJson(422, "unsupported_attestation");
    }
    authData = parseAuthenticatorData(attestation.get("authData"));
  } catch {
    return errorJson(422, "invalid_passkey");
  }
  if (!authData || !authData.credId || !authData.cose) return errorJson(422, "invalid_passkey");
  if (!(authData.flags & WEBAUTHN_FLAG_UP)) return errorJson(422, "invalid_passkey");
  const expectedRpHash = await sha256Bytes(new TextEncoder().encode(config.rpId));
  const rpHashBytes = blobToBase64Url(authData.rpIdHash);
  if (rpHashBytes !== blobToBase64Url(expectedRpHash)) return errorJson(422, "invalid_passkey");
  const credId = blobToBase64Url(authData.credId);
  if (typeof credential.id !== "string" || credential.id !== credId) {
    return errorJson(422, "invalid_passkey");
  }
  if (typeof credential.rawId === "string") {
    try {
      if (blobToBase64Url(base64UrlToBytes(credential.rawId)) !== credId) {
        return errorJson(422, "invalid_passkey");
      }
    } catch {
      return errorJson(422, "invalid_passkey");
    }
  }
  const key = coseKeyToJwk(authData.cose);
  if (!key) return errorJson(422, "unsupported_passkey");
  const existing = await env.DB.prepare(
    "SELECT credential_id FROM passkeys WHERE user_id = ?"
  )
    .bind(auth.id)
    .all();
  if (((existing && existing.results) || []).length >= MAX_PASSKEYS_PER_USER) {
    return errorJson(409, "passkey_limit");
  }
  const transportsRaw = Array.isArray(credential.transports)
    ? credential.transports
    : response.transports;
  const transports = Array.isArray(transportsRaw)
    ? [...new Set(transportsRaw.filter((t) => ["usb", "nfc", "ble", "internal", "hybrid"].includes(t)))].slice(0, 4)
    : [];
  const rawName = typeof body.name === "string" ? body.name.replace(/\s+/g, " ").trim().slice(0, 40) : "";
  const name = rawName || "Passkey";
  const now = Date.now();
  try {
    await env.DB.prepare(
      `INSERT INTO passkeys
         (credential_id, user_id, public_key, algorithm, sign_count, transports, name, created_at, last_used_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
    )
      .bind(
        credId,
        auth.id,
        JSON.stringify(key.jwk),
        key.algorithm,
        Math.min(0xffffffff, authData.signCount >>> 0),
        JSON.stringify(transports),
        name,
        now
      )
      .run();
  } catch (err) {
    const again = await env.DB.prepare("SELECT user_id FROM passkeys WHERE credential_id = ?")
      .bind(credId)
      .first();
    if (again) return errorJson(409, "passkey_exists");
    throw err;
  }
  const saved = await env.DB.prepare(
    "SELECT credential_id, name, transports, created_at, last_used_at FROM passkeys WHERE credential_id = ?"
  )
    .bind(credId)
    .first();
  return json({ ok: true, passkey: passkeySummary(saved), serverTime: now });
}

async function handlePasskeyLoginOptions(request, env) {
  const ipKey = await clientIpKey(request);
  const limit = await hitRateLimit(env, passkeyRateKey("login-options-ip", ipKey), 120, 10 * 60 * 1000);
  if (limit.limited) return rateLimitJson(limit.retryAfter);
  const body = (await readJson(request)) || {};
  const username = cleanUsername(body.username);
  let allowCredentials = [];
  let userId = "";
  if (username && !usernameError(username)) {
    const user = await env.DB.prepare("SELECT id FROM users WHERE username_lower = ?")
      .bind(username.toLowerCase())
      .first();
    if (user) {
      userId = user.id;
      const rows = await env.DB.prepare(
        "SELECT credential_id, transports FROM passkeys WHERE user_id = ? ORDER BY created_at DESC LIMIT ?"
      )
        .bind(user.id, MAX_PASSKEYS_PER_USER)
        .all();
      allowCredentials = ((rows && rows.results) || []).map((row) => {
        let transports = [];
        try {
          const parsed = JSON.parse(row.transports || "[]");
          if (Array.isArray(parsed)) transports = parsed.filter((t) => typeof t === "string").slice(0, 4);
        } catch {
          transports = [];
        }
        return { type: "public-key", id: row.credential_id, transports };
      });
    }
  }
  const challengeId = randomHex(16);
  const challenge = blobToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO webauthn_challenges (id, challenge, kind, user_id, expires_at) VALUES (?, ?, 'login', ?, ?)"
  )
    .bind(challengeId, challenge, userId, now + PASSKEY_CHALLENGE_TTL_MS)
    .run();
  const config = passkeyConfig(env);
  return json({
    ok: true,
    challengeId,
    options: {
      challenge,
      rpId: config.rpId,
      timeout: 60000,
      userVerification: "preferred",
      allowCredentials,
    },
    serverTime: now,
  });
}

async function handlePasskeyLogin(request, env) {
  const body = await readJson(request, 16384);
  if (!body) return errorJson(400, "bad_json");
  const ipKey = await clientIpKey(request);
  const ipLimit = await hitRateLimit(env, passkeyRateKey("login-ip", ipKey), 120, 10 * 60 * 1000);
  if (ipLimit.limited) return rateLimitJson(ipLimit.retryAfter);
  const challenge = await consumeWebauthnChallenge(env, body.challengeId, "login");
  if (!challenge) return errorJson(400, "challenge_expired");
  const credential = body.credential;
  const response = credential && credential.response;
  if (!credential || !response || credential.type !== "public-key") {
    return errorJson(422, "invalid_passkey");
  }
  const credentialId = typeof credential.id === "string" ? credential.id : "";
  const passkey = credentialId
    ? await env.DB.prepare("SELECT * FROM passkeys WHERE credential_id = ?").bind(credentialId).first()
    : null;
  const userKey = passkey ? passkeyRateKey("login-user", passkey.user_id) : "";
  if (userKey) {
    const userLimit = await checkRateLimit(env, userKey, LOGIN_USER_LIMIT);
    if (userLimit.limited) return rateLimitJson(userLimit.retryAfter);
  }
  const fail = async (status, code) => {
    if (userKey) await hitRateLimit(env, userKey, LOGIN_USER_LIMIT, LOGIN_USER_WINDOW_MS);
    return errorJson(status, code);
  };
  if (!passkey) return fail(401, "invalid_credentials");
  if (challenge.user_id && challenge.user_id !== passkey.user_id) {
    return fail(401, "invalid_credentials");
  }
  const clientData = parseClientData(response.clientDataJSON);
  const config = passkeyConfig(env);
  if (
    !clientData ||
    clientData.type !== "webauthn.get" ||
    clientData.challenge !== challenge.challenge ||
    clientData.origin !== config.origin ||
    clientData.crossOrigin
  ) {
    return fail(401, "invalid_credentials");
  }
  let authData;
  let authBytes;
  let signature;
  try {
    authBytes = base64UrlToBytes(response.authenticatorData);
    signature = base64UrlToBytes(response.signature);
    authData = parseAuthenticatorData(authBytes);
  } catch {
    return fail(401, "invalid_credentials");
  }
  if (!authData || !(authData.flags & WEBAUTHN_FLAG_UP)) {
    return fail(401, "invalid_credentials");
  }
  const expectedRpHash = await sha256Bytes(new TextEncoder().encode(config.rpId));
  if (blobToBase64Url(authData.rpIdHash) !== blobToBase64Url(expectedRpHash)) {
    return fail(401, "invalid_credentials");
  }
  const clientHash = await sha256Bytes(clientData.raw);
  const signed = concatBytes(authBytes, clientHash);
  const verified = await verifyPasskeySignature(passkey, signed, signature);
  if (!verified) return fail(401, "invalid_credentials");
  const previousCount = Number(passkey.sign_count) || 0;
  const newCount = authData.signCount >>> 0;
  if (previousCount > 0 && newCount > 0 && newCount <= previousCount) {
    return fail(401, "passkey_counter");
  }
  const user = await env.DB.prepare(
    "SELECT id, username, country, created_at FROM users WHERE id = ?"
  )
    .bind(passkey.user_id)
    .first();
  if (!user) return fail(401, "invalid_credentials");
  if (userKey) {
    await env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(userKey).run();
  }
  const now = Date.now();
  const country = requestCountry(request);
  const deviceRaw = typeof body.device === "string" ? body.device.slice(0, 40) : "";
  const device = /^[A-Za-z0-9_-]{4,40}$/.test(deviceRaw) ? `passkey:${deviceRaw}` : "passkey";
  await env.DB.batch([
    env.DB.prepare(
      "UPDATE passkeys SET sign_count = ?, last_used_at = ? WHERE credential_id = ?"
    ).bind(newCount, now, passkey.credential_id),
    env.DB.prepare(
      "UPDATE users SET country = CASE WHEN ? != '' THEN ? ELSE country END, last_seen_at = ? WHERE id = ?"
    ).bind(country, country, now, user.id),
  ]);
  const token = await issueToken(env, user.id, device);
  const introSeen = await hasSeenIntroServer(env, user.id);
  return json({
    ok: true,
    token,
    user: { username: user.username },
    introSeen,
    serverTime: now,
  });
}

async function handlePasskeyDelete(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  const body = await readJson(request, 4096);
  if (!body) return errorJson(400, "bad_json");
  const id = typeof body.id === "string" ? body.id : "";
  if (!id || id.length > 1024) return errorJson(400, "bad_passkey");
  const result = await env.DB.prepare(
    "DELETE FROM passkeys WHERE credential_id = ? AND user_id = ?"
  )
    .bind(id, auth.id)
    .run();
  if (!Number(result && result.meta && result.meta.changes)) {
    return errorJson(404, "passkey_not_found");
  }
  return json({ ok: true, serverTime: Date.now() });
}

// ===== Cron: reminders, closed-tab timer push, daily backup =====
async function runScheduled(env) {
  await ensureSchema(env);
  const now = Date.now();
  const result = {
    ok: true,
    pushConfigured: Boolean(getVapidConfig(env)),
    remindersSent: 0,
    finishSent: 0,
    pushRemoved: 0,
    dailyBackupId: 0,
  };
  if (result.pushConfigured) {
    try {
      const reminders = await sendScheduledReminders(env, now);
      result.remindersSent = reminders.sent;
      result.pushRemoved += reminders.removed;
    } catch (err) {
      console.error("reminder push failed", err && err.message ? err.message : err);
    }
    try {
      const finishes = await sendFinishedFocusPushes(env, now);
      result.finishSent = finishes.sent;
      result.pushRemoved += finishes.removed;
    } catch (err) {
      console.error("finish push failed", err && err.message ? err.message : err);
    }
  }
  try {
    const backup = await maybeCreateDailyBackup(env, now);
    if (backup) result.dailyBackupId = backup.id;
  } catch (err) {
    console.error("daily backup failed", err && err.message ? err.message : err);
  }
  await env.DB.prepare("DELETE FROM webauthn_challenges WHERE expires_at <= ?").bind(now).run();
  await env.DB.prepare("DELETE FROM push_finish_log WHERE sent_at < ?")
    .bind(now - 7 * 24 * 60 * 60 * 1000)
    .run();
  return result;
}

// ===== Error monitoring helpers =====
function errorField(value, max) {
  return String(value || "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

async function errorFingerprint(kind, message, source, line, path) {
  const raw = [kind, message, source, line, path].join("|");
  return (await sha256Hex(raw)).slice(0, 40);
}

async function recordErrorEvent(env, info) {
  const kind = ["client", "promise", "server"].includes(info.kind) ? info.kind : "client";
  const message = errorField(info.message, 300);
  const source = errorField(info.source, 160);
  const path = errorField(info.path, 160);
  const line = Math.max(0, Math.min(1000000, Math.round(Number(info.line)) || 0));
  const now = Date.now();
  if (!message) return;
  const fingerprint = await errorFingerprint(kind, message, source, line, path);
  const recent = await env.DB.prepare(
    "SELECT id, hits FROM client_errors WHERE fingerprint = ? AND last_at >= ? ORDER BY id DESC LIMIT 1"
  )
    .bind(fingerprint, now - 24 * 60 * 60 * 1000)
    .first();
  if (recent) {
    await env.DB.prepare("UPDATE client_errors SET hits = ?, last_at = ? WHERE id = ?")
      .bind((Number(recent.hits) || 1) + 1, now, recent.id)
      .run();
  } else {
    await env.DB.prepare(
      `INSERT INTO client_errors
         (message, source, line, at, fingerprint, kind, path, hits, last_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
    )
      .bind(message, source, line, now, fingerprint, kind, path, now)
      .run();
  }
}

async function recordServerFailure(env, err, request) {
  if (!env || !env.DB) return;
  let path = "";
  try {
    path = new URL(request.url).pathname.slice(0, 160);
  } catch {
    path = "";
  }
  const message = errorField(err && err.message ? err.message : String(err || ""), 300);
  try {
    await recordErrorEvent(env, {
      kind: "server",
      message: message || "server_error",
      source: "worker",
      line: 0,
      path,
    });
  } catch {
    // Error reporting must never break the error response itself.
  }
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
          pushConfigured: Boolean(getVapidConfig(env)),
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
        "/auth/passkeys",
        "/auth/passkeys/delete",
        "/auth/passkeys/register/options",
        "/auth/passkeys/register",
        "/auth/passkeys/login/options",
        "/auth/passkeys/login",
        "/me",
        "/sync",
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
        "/push/status",
        "/push/subscribe",
        "/push/unsubscribe",
        "/push/test",
        "/client-error",
        "/admin/users",
        "/admin/user",
        "/admin/delete-user",
        "/admin/adjust-minutes",
        "/admin/audit",
        "/admin/backups",
      ];
      if (schemaPaths.includes(url.pathname)) {
        await ensureSchema(env);
      }
      if (url.pathname === "/push/key" && request.method === "GET") {
        return handlePushKey(env);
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
      if (url.pathname === "/auth/passkeys" && request.method === "GET") {
        return await handlePasskeysList(request, env);
      }
      if (url.pathname === "/auth/passkeys/delete" && request.method === "POST") {
        return await handlePasskeyDelete(request, env);
      }
      if (url.pathname === "/auth/passkeys/register/options" && request.method === "POST") {
        return await handlePasskeyRegisterOptions(request, env);
      }
      if (url.pathname === "/auth/passkeys/register" && request.method === "POST") {
        return await handlePasskeyRegister(request, env);
      }
      if (url.pathname === "/auth/passkeys/login/options" && request.method === "POST") {
        return await handlePasskeyLoginOptions(request, env);
      }
      if (url.pathname === "/auth/passkeys/login" && request.method === "POST") {
        return await handlePasskeyLogin(request, env);
      }
      if (url.pathname === "/me" && request.method === "GET") {
        return await handleMe(request, env);
      }
      if (url.pathname === "/sync" && (request.method === "GET" || request.method === "POST")) {
        return await handleSync(request, env);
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
      if (url.pathname === "/push/status" && request.method === "GET") {
        return await handlePushStatus(request, env);
      }
      if (url.pathname === "/push/subscribe" && request.method === "POST") {
        return await handlePushSubscribe(request, env);
      }
      if (url.pathname === "/push/unsubscribe" && request.method === "POST") {
        return await handlePushUnsubscribe(request, env);
      }
      if (url.pathname === "/push/test" && request.method === "POST") {
        return await handlePushTest(request, env);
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
      if (url.pathname === "/admin/backups" && (request.method === "GET" || request.method === "POST")) {
        return await handleAdminBackups(request, url, env);
      }
      return errorJson(404, "not_found");
    } catch (err) {
      console.error("leaderboard error", err && err.message ? err.message : err);
      await recordServerFailure(env, err, request);
      return errorJson(500, "server_error");
    }
  },

  // Cron Trigger entry point. Add a trigger in the Cloudflare dashboard (for
  // example every minute) to deliver focus reminders, closed-tab timer push
  // notifications and once-a-day D1 backups.
  async scheduled(event, env, ctx) {
    const task = runScheduled(env).catch((err) => {
      console.error("scheduled error", err && err.message ? err.message : err);
      return { ok: false };
    });
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(task);
    else await task;
  },
};
