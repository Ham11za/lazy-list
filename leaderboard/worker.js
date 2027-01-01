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
//   GET  /admin/users?q=&limit=&offset=  (Authorization: Bearer <ADMIN_KEY>) -> user list + totals
//   GET  /admin/user?id=&sessionLimit=&sessionOffset= (Authorization: Bearer <ADMIN_KEY>) -> one user in full
//   POST /admin/delete-user (Authorization: Bearer <ADMIN_KEY>) { id, confirmUsername } -> { ok: true }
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

async function readJson(request) {
  try {
    const text = await request.text();
    if (text.length > 4096) return null;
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
    country TEXT NOT NULL DEFAULT ''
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
    updated_at INTEGER NOT NULL DEFAULT 0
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
  "CREATE INDEX IF NOT EXISTS idx_players_total ON players (total_minutes DESC, updated_at ASC)",
  "CREATE INDEX IF NOT EXISTS idx_players_week ON players (week_key, week_minutes DESC, updated_at ASC)",
  "CREATE INDEX IF NOT EXISTS idx_sessions_player ON sessions (player_id)",
  "CREATE INDEX IF NOT EXISTS idx_sessions_created ON sessions (created_at)",
  "CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON rate_limits (reset_at)",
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
            u.country AS country, t.expires_at AS expires_at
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
    tokenHash,
  };
}

async function issueToken(env, userId) {
  const token = randomHex(32);
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO auth_tokens (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)"
    ).bind(tokenHash, userId, now, now + TOKEN_TTL_MS),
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

async function rankInfo(env, player, range, weekKey) {
  if (!player) return null;
  if (range === "all") {
    const minutes = Number(player.total_minutes) || 0;
    if (minutes <= 0) return null;
    const ahead = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM players
       WHERE total_minutes > 0
         AND (total_minutes > ? OR (total_minutes = ? AND (updated_at < ? OR (updated_at = ? AND id < ?))))`
    )
      .bind(minutes, minutes, player.updated_at, player.updated_at, player.id)
      .first();
    const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM players WHERE total_minutes > 0").first();
    return {
      rank: Number(ahead.n) + 1,
      minutes,
      streak: Number(player.streak) || 0,
      totalPlayers: Number(total.n) || 0,
    };
  }
  if (player.week_key !== weekKey) return null;
  const minutes = Number(player.week_minutes) || 0;
  if (minutes <= 0) return null;
  const ahead = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM players
     WHERE week_key = ? AND week_minutes > 0
       AND (week_minutes > ? OR (week_minutes = ? AND (updated_at < ? OR (updated_at = ? AND id < ?))))`
  )
    .bind(weekKey, minutes, minutes, player.updated_at, player.updated_at, player.id)
    .first();
  const total = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM players WHERE week_key = ? AND week_minutes > 0"
  )
    .bind(weekKey)
    .first();
  return {
    rank: Number(ahead.n) + 1,
    minutes,
    streak: Number(player.streak) || 0,
    totalPlayers: Number(total.n) || 0,
  };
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

  try {
    await env.DB.prepare(
      `INSERT INTO users (id, username, username_lower, salt, password_hash, created_at, country)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(userId, username, username.toLowerCase(), salt, passwordHash, now, country)
      .run();
  } catch (err) {
    const again = await env.DB.prepare("SELECT id FROM users WHERE username_lower = ?")
      .bind(username.toLowerCase())
      .first();
    if (again) return errorJson(409, "username_taken");
    throw err;
  }

  const token = await issueToken(env, userId);
  return json({ ok: true, token, user: { username }, serverTime: Date.now() });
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
  if (loginCountry && loginCountry !== storedCountry(user.country)) {
    await env.DB.prepare("UPDATE users SET country = ? WHERE id = ?")
      .bind(loginCountry, user.id)
      .run();
  }
  const token = await issueToken(env, user.id);
  return json({ ok: true, token, user: { username: user.username }, serverTime: Date.now() });
}

async function handleLogout(request, env) {
  const token = bearerToken(request);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await env.DB.prepare("DELETE FROM auth_tokens WHERE token_hash = ?").bind(tokenHash).run();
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
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(`login:user:${user.username_lower}`),
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(confirmKey),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(auth.id),
  ]);
  return json({ ok: true });
}

async function handleMe(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");
  // Existing accounts learn their country the first time the app opens.
  const meCountry = requestCountry(request);
  if (meCountry && meCountry !== auth.country) {
    await env.DB.prepare("UPDATE users SET country = ? WHERE id = ?")
      .bind(meCountry, auth.id)
      .run();
  }
  const player = await findPlayer(env, auth.id);
  return json({
    ok: true,
    user: { username: auth.username },
    player: player
      ? publicState(player)
      : { name: auth.username, totalMinutes: 0, weekMinutes: 0, streak: 0 },
    serverTime: Date.now(),
  });
}

async function handleSession(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return errorJson(401, "unauthorized");

  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  if (!isSessionId(body.sessionId)) return errorJson(400, "bad_session");

  const minutes = Math.round(Number(body.minutes));
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > MAX_MINUTES) {
    return errorJson(422, "bad_minutes");
  }
  const id = auth.id;
  const name = auth.username;

  // One session can only be credited once, even if the app retries it.
  const seen = await env.DB.prepare("SELECT id FROM sessions WHERE id = ?").bind(body.sessionId).first();
  if (seen) {
    const player = await findPlayer(env, id);
    return json({
      ok: true,
      duplicate: true,
      credited: 0,
      player: player ? publicState(player) : null,
      serverTime: Date.now(),
    });
  }

  const now = Date.now();
  // finishedAt is when the focus session really ended on the device. It only
  // decides which week the session counts for: a session finished last week
  // adds to the all-time total but never moves into the new week's board. Very
  // old or future values are clamped. The daily 720-minute cap is counted on
  // the UTC day the session is synced, so a queued offline backlog can drain.
  let finishedAt = Number(body.finishedAt);
  if (!Number.isFinite(finishedAt) || finishedAt <= 0 || finishedAt > now) finishedAt = now;
  if (finishedAt < now - MAX_SESSION_AGE_MS) finishedAt = now - MAX_SESSION_AGE_MS;
  const finishedDate = new Date(finishedAt);
  const sessionDay = utcDayKey(finishedDate);
  const sessionDayNum = dayNumberFromKey(sessionDay);
  const date = new Date(now);
  const weekKey = isoWeekKey(date);
  const finishedWeekKey = isoWeekKey(finishedDate);
  const dayKey = utcDayKey(date);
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
  };

  let dayMinutes = player.day_key === dayKey ? Number(player.day_minutes) || 0 : 0;
  let weekMinutes = player.week_key === weekKey ? Number(player.week_minutes) || 0 : 0;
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
  if (remaining <= 0) return json({ ok: false, error: "daily_limit", serverTime: Date.now() }, 429);
  if (budgetRemaining <= 0) return json({ ok: false, error: "time_limit", serverTime: Date.now() }, 429);
  const credited = Math.min(minutes, remaining, budgetRemaining);

  const total = totalSoFar + credited;
  weekMinutes += finishedWeekKey === weekKey ? credited : 0;
  dayMinutes += credited;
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
    // An older queued session (out of order) must not lower or break the streak.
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
           (id, name, total_minutes, week_minutes, week_key, day_minutes, day_key, streak, streak_day, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           total_minutes = excluded.total_minutes,
           week_minutes = excluded.week_minutes,
           week_key = excluded.week_key,
           day_minutes = excluded.day_minutes,
           day_key = excluded.day_key,
           streak = excluded.streak,
           streak_day = excluded.streak_day,
           updated_at = excluded.updated_at`
      ).bind(id, name, total, weekMinutes, weekKey, dayMinutes, dayKey, newStreak, streakDay, now),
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
            (SELECT MAX(t.created_at) FROM auth_tokens t WHERE t.user_id = u.id) AS last_token_at
       FROM users u
       LEFT JOIN players p ON p.id = u.id
       ${whereSql}
      ORDER BY u.created_at DESC, u.id DESC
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
    streak: Number(row.streak) || 0,
    streakDay: row.streak_day || "",
    updatedAt: Number(row.updated_at) || 0,
    sessionCount: Number(row.session_count) || 0,
    tokenCount: Number(row.token_count) || 0,
    activeTokens: Number(row.active_tokens) || 0,
    lastActiveAt: Math.max(Number(row.updated_at) || 0, Number(row.last_token_at) || 0),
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
  const countries = ((countryResult && countryResult.results) || []).map((row) => ({
    code: storedCountry(row.country),
    count: Number(row.n) || 0,
  }));

  return json({
    ok: true,
    serverTime: now,
    weekKey,
    query,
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
    `SELECT created_at, expires_at FROM auth_tokens
      WHERE user_id = ? ORDER BY created_at DESC, expires_at DESC`
  )
    .bind(id)
    .all();
  // token_hash is deliberately not even selected: only login metadata is shown.
  const tokens = ((tokenRows && tokenRows.results) || []).map((row) => {
    const expiresAt = Number(row.expires_at) || 0;
    return { createdAt: Number(row.created_at) || 0, expiresAt, active: expiresAt > now };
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
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(`login:user:${user.username_lower}`),
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(`confirm:user:${id}`),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id),
  ]);
  return json({ ok: true, id: user.id, username: user.username });
}

async function handleLeaderboard(request, url, env) {
  const range = url.searchParams.get("range") === "all" ? "all" : "week";
  const weekKey = isoWeekKey(new Date());

  let me = null;
  if (request.headers.get("Authorization")) {
    const auth = await authenticate(request, env);
    if (!auth) return errorJson(401, "unauthorized");
    const player = await findPlayer(env, auth.id);
    me = await rankInfo(env, player, range, weekKey);
  }

  let rows;
  if (range === "all") {
    rows = await env.DB.prepare(
      `SELECT name, total_minutes AS minutes, streak FROM players
       WHERE total_minutes > 0
       ORDER BY total_minutes DESC, updated_at ASC, id ASC
       LIMIT ?`
    )
      .bind(TOP_LIMIT)
      .all();
  } else {
    rows = await env.DB.prepare(
      `SELECT name, week_minutes AS minutes, streak FROM players
       WHERE week_key = ? AND week_minutes > 0
       ORDER BY week_minutes DESC, updated_at ASC, id ASC
       LIMIT ?`
    )
      .bind(weekKey, TOP_LIMIT)
      .all();
  }
  const top = (rows.results || []).map((row) => ({
    name: row.name || null,
    minutes: Number(row.minutes) || 0,
    streak: Number(row.streak) || 0,
  }));

  const count = await env.DB.prepare(
    range === "all"
      ? "SELECT COUNT(*) AS n FROM players WHERE total_minutes > 0"
      : "SELECT COUNT(*) AS n FROM players WHERE week_key = ? AND week_minutes > 0"
  )
    .bind(...(range === "all" ? [] : [weekKey]))
    .first();

  return json({
    ok: true,
    range,
    top,
    me,
    totalPlayers: Number(count.n) || 0,
    serverTime: Date.now(),
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    const url = new URL(request.url);
    try {
      if ((url.pathname === "/" || url.pathname === "/health") && request.method === "GET") {
        return json({ ok: true, service: "lazy-list-leaderboard", serverTime: Date.now() });
      }
      if (
        url.pathname === "/auth/signup" ||
        url.pathname === "/auth/login" ||
        url.pathname === "/auth/logout" ||
        url.pathname === "/auth/change-password" ||
        url.pathname === "/auth/logout-all" ||
        url.pathname === "/auth/delete-account" ||
        url.pathname === "/me" ||
        url.pathname === "/leaderboard" ||
        url.pathname === "/session" ||
        url.pathname === "/admin/users" ||
        url.pathname === "/admin/user" ||
        url.pathname === "/admin/delete-user"
      ) {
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
      if (url.pathname === "/me" && request.method === "GET") {
        return await handleMe(request, env);
      }
      if (url.pathname === "/leaderboard" && request.method === "GET") {
        return await handleLeaderboard(request, url, env);
      }
      if (url.pathname === "/session" && request.method === "POST") {
        return await handleSession(request, env);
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
      return errorJson(404, "not_found");
    } catch (err) {
      console.error("leaderboard error", err && err.message ? err.message : err);
      return errorJson(500, "server_error");
    }
  },
};
