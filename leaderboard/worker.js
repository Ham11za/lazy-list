// Lazy List leaderboard API — Cloudflare Worker + D1
// Binding expected in the Worker settings: DB -> lazy-list-db
//
// Endpoints:
//   GET  /health                    -> { ok: true }
//   GET  /leaderboard?range=week|all&secret=... -> top 10 + your own rank
//   POST /session                   -> credit one finished focus session
//   POST /profile                   -> save / clear your public name
//
// The browser never sends a user id, only a random device secret. The Worker
// hashes it (SHA-256) before touching the database, so the raw secret is never
// stored. Scores are only added on the server, one small session at a time,
// with a daily cap, so nobody can send a huge fake score.

const MAX_MINUTES = 180;
const MAX_DAILY_MINUTES = 720; // 12 hours a day, counted in UTC days
const TOP_LIMIT = 10;

const BANNED_WORDS = [
  "fuck", "shit", "bitch", "asshole", "dick", "porn", "slut", "whore",
  "كس", "شرموط", "خرا", "قحبة", "عاهرة",
];

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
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

function isSecret(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{32,128}$/.test(value);
}

function isSessionId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(value);
}

async function hashId(secret) {
  const data = new TextEncoder().encode("lazy-list-player:" + secret);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function cleanName(raw) {
  if (typeof raw !== "string") return "";
  return raw.normalize("NFKC").replace(/\s+/g, " ").trim();
}

function isValidName(name) {
  if (name.length < 2 || name.length > 16) return false;
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(name)) return false;
  if (/(https?:|www\.|\.com|\.net|\.org|@)/i.test(name)) return false;
  const lower = name.toLowerCase();
  if (BANNED_WORDS.some((word) => lower.includes(word))) return false;
  return true;
}

function clampInt(value, min, max) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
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

async function handleSession(request, env) {
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  if (!isSecret(body.secret)) return errorJson(400, "bad_secret");
  if (!isSessionId(body.sessionId)) return errorJson(400, "bad_session");

  const minutes = Math.round(Number(body.minutes));
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > MAX_MINUTES) {
    return errorJson(422, "bad_minutes");
  }
  const streak = clampInt(body.streak, 0, 100000);
  const id = await hashId(body.secret);

  // One session can only be credited once, even if the app retries it.
  const seen = await env.DB.prepare("SELECT id FROM sessions WHERE id = ?").bind(body.sessionId).first();
  if (seen) {
    const player = await findPlayer(env, id);
    return json({ ok: true, duplicate: true, credited: 0, player: player ? publicState(player) : null });
  }

  const now = Date.now();
  const date = new Date(now);
  const weekKey = isoWeekKey(date);
  const dayKey = utcDayKey(date);
  const existing = await findPlayer(env, id);
  const player = existing || {
    id,
    name: "",
    total_minutes: 0,
    week_minutes: 0,
    week_key: weekKey,
    day_minutes: 0,
    day_key: dayKey,
    streak: 0,
    updated_at: 0,
  };

  let dayMinutes = player.day_key === dayKey ? Number(player.day_minutes) || 0 : 0;
  let weekMinutes = player.week_key === weekKey ? Number(player.week_minutes) || 0 : 0;
  const remaining = Math.max(0, MAX_DAILY_MINUTES - dayMinutes);
  if (remaining <= 0) return errorJson(429, "daily_limit");
  const credited = Math.min(minutes, remaining);

  // A missing or invalid name never blocks the minutes: the old name stays.
  let name = typeof player.name === "string" ? player.name : "";
  if (typeof body.name === "string") {
    const cleaned = cleanName(body.name);
    if (cleaned === "") name = "";
    else if (isValidName(cleaned)) name = cleaned;
  }

  const total = (Number(player.total_minutes) || 0) + credited;
  weekMinutes += credited;
  dayMinutes += credited;
  const newStreak = body.streak === undefined ? Number(player.streak) || 0 : streak;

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
           (id, name, total_minutes, week_minutes, week_key, day_minutes, day_key, streak, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           total_minutes = excluded.total_minutes,
           week_minutes = excluded.week_minutes,
           week_key = excluded.week_key,
           day_minutes = excluded.day_minutes,
           day_key = excluded.day_key,
           streak = excluded.streak,
           updated_at = excluded.updated_at`
      ).bind(id, name, total, weekMinutes, weekKey, dayMinutes, dayKey, newStreak, now),
    ]);
  } catch (err) {
    // Two retries of the same session arrived together: credit it once.
    const again = await env.DB.prepare("SELECT id FROM sessions WHERE id = ?").bind(body.sessionId).first();
    if (again) {
      const current = await findPlayer(env, id);
      return json({ ok: true, duplicate: true, credited: 0, player: current ? publicState(current) : null });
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
    updated_at: now,
  };
  return json({
    ok: true,
    duplicate: false,
    credited,
    minutes: credited,
    player: publicState(updated),
  });
}

async function handleProfile(request, env) {
  const body = await readJson(request);
  if (!body) return errorJson(400, "bad_json");
  if (!isSecret(body.secret)) return errorJson(400, "bad_secret");
  if (typeof body.name !== "string") return errorJson(422, "invalid_name");

  const name = cleanName(body.name);
  if (name !== "" && !isValidName(name)) return errorJson(422, "invalid_name");

  const id = await hashId(body.secret);
  const now = Date.now();
  const date = new Date(now);
  const existing = await findPlayer(env, id);
  if (existing) {
    // updated_at is the tie-breaker for equal minutes, so renaming must not move it.
    await env.DB.prepare("UPDATE players SET name = ? WHERE id = ?").bind(name, id).run();
  } else {
    await env.DB.prepare(
      `INSERT INTO players
         (id, name, total_minutes, week_minutes, week_key, day_minutes, day_key, streak, updated_at)
       VALUES (?, ?, 0, 0, ?, 0, ?, 0, ?)`
    )
      .bind(id, name, isoWeekKey(date), utcDayKey(date), now)
      .run();
  }
  return json({ ok: true, name: name || null });
}

async function handleLeaderboard(url, env) {
  const range = url.searchParams.get("range") === "all" ? "all" : "week";
  const secret = url.searchParams.get("secret");
  const weekKey = isoWeekKey(new Date());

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

  let me = null;
  if (isSecret(secret)) {
    const id = await hashId(secret);
    const player = await findPlayer(env, id);
    me = await rankInfo(env, player, range, weekKey);
  }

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
        return json({ ok: true, service: "lazy-list-leaderboard" });
      }
      if (url.pathname === "/leaderboard" && request.method === "GET") {
        return await handleLeaderboard(url, env);
      }
      if (url.pathname === "/session" && request.method === "POST") {
        return await handleSession(request, env);
      }
      if (url.pathname === "/profile" && request.method === "POST") {
        return await handleProfile(request, env);
      }
      return errorJson(404, "not_found");
    } catch (err) {
      console.error("leaderboard error", err && err.message ? err.message : err);
      return errorJson(500, "server_error");
    }
  },
};
