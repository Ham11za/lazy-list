# Lazy List accounts + leaderboard (Cloudflare Worker + D1)

The app requires a free account (username + password) before it can be used,
and posts each finished focus session to a tiny Cloudflare Worker that keeps
weekly, monthly, yearly, and all-time leaderboards.

- Worker URL: `https://lazy-list-api.itismehamza65232.workers.dev`
- D1 database: `lazy-list-db`, bound to the Worker as `DB`

## Setup

1. Open the Worker **lazy-list-api** → **Edit code**, replace the code with
   [`worker.js`](worker.js), and click **Deploy**.
   - The Worker creates and upgrades every table by itself on the first API
     request (`users`, `auth_tokens`, `players`, `sessions`, `rate_limits`,
     `active_focus`, `intro_seen`, `farm_backups`, `admin_audit`,
     `client_errors`) and adds missing columns to older databases
     (`SCHEMA_VERSION = 4`). No manual SQL step is needed, even for a brand-new
     D1 database.
   - [`schema.sql`](schema.sql) and [`migrate-accounts.sql`](migrate-accounts.sql)
     are kept only as optional manual references.
2. Health check: <https://lazy-list-api.itismehamza65232.workers.dev/health>
   should return `{"ok":true,"service":"lazy-list-leaderboard","serverTime":...}`.

No secrets are needed for the app itself: passwords are stored as
PBKDF2-SHA256 hashes with a random salt, login tokens are stored as SHA-256
hashes in D1, and recovery codes are also stored only as hashes. The optional
`ADMIN_KEY` secret unlocks the local admin page described below. Each token is
valid for 30 days; logging in keeps at most the 10 newest tokens per account,
and expired tokens are cleaned up automatically. The Worker migrates older
databases itself (token expiry, streaks backfill, countries, monthly/yearly
counters, active focus locks, intro/farm tables, and the admin audit/client
error tables).

Auth endpoints are rate-limited in D1 (`rate_limits`; IPs are stored only as
SHA-256 hashes): signup allows 10 accounts per IP per hour; login allows 60
attempts per IP per 10 minutes and 10 failed attempts per username per 15
minutes (a correct login clears that username's failures). Wrong
current-password checks for changing the password or deleting the account are
also limited to 10 per account per 15 minutes. Password reset with a recovery
code is limited to 20 attempts per IP per hour. Over the limit returns `429`
with `{ ok: false, error: "rate_limited", retryAfter }` and a `Retry-After`
header.

Account management (from the app menu / login screen):

- **Change password** checks the current password, stores a fresh salted hash,
  and revokes every other login token so other devices must log in again.
- **Log out of other devices / Log out everywhere** calls `/auth/logout-all`
  and revokes every token except the current one (or all tokens when logging
  out everywhere).
- **Delete account** checks the password and permanently removes the user,
  player row, sessions, tokens, active focus lock, intro flag, farm backup, and
  rate-limit rows. Tasks and the farm on the device stay.
- **Recovery code** is generated once at sign-up and shown once to the user.
  It can be regenerated while signed in (the old code stops working). On the
  login screen, **Forgot password?** accepts the username, recovery code, and a
  new password via `/auth/reset-password`; a successful reset revokes existing
  login tokens.

Old `sessions` rows are deleted automatically after 90 days: they are kept for
duplicate protection and recent stats, while player totals and streaks live in
`players`.

## Admin page (private, local only)

The admin page is a private local tool and is **not published** to GitHub
Pages. Its files (`admin.html`, `admin.css`, `admin.js`, `admin-i18n.js`) live
only on the operator's machine and are listed in the root `.gitignore`. Serve
the project folder locally and open it in a browser:

```bash
cd "/path/to/lazy list"
python3 -m http.server 8787
# then open http://localhost:8787/admin.html
```

The dashboard shows every account stored in D1:

- Overview stats: total users, total credited focus time, active users this
  week, sessions in the last 30 days, active sign-ins, and a **Users by
  country** card (flag, localized country name, bar and count; unknown
  countries grouped as **Unknown**).
- A **New accounts · last 30 days** chart with one bar per UTC day and a
  total pill.
- A searchable and sortable user list: search by username or ID, sort by
  newest, oldest, username, country, recently active, or most focus time.
- **Export CSV** downloads the currently loaded user rows with id, username,
  country, timestamps, focus totals, streak, sessions, active tokens, and last
  activity.
- Selecting a user shows the full account record, focus totals (today, week,
  month, year, all-time), streak, ranks, sign-in metadata, and the last 90 days
  of focus sessions. Password hashes, salts, token hashes, and raw tokens are
  never returned by the admin API and never reach the page. Tasks and the farm
  contents are not exposed here (only a farm backup timestamp).
- **Edit focus time** corrects or punishes a player's credited time. The
  operator picks a period (`today`, `week`, `month`, `year`, `total`), an
  operation (`set`, `add`, `subtract`), minutes, a mandatory reason, and an
  optional **reset streak** flag. The action calls
  `POST /admin/adjust-minutes`; parent totals are kept consistent with the
  chosen period and child counters are clamped so `today ≤ week ≤ month ≤ year
  ≤ total` always holds. Every change writes an `adjust_minutes` row (before
  and after values, reason, operator choices) to `admin_audit` and returns the
  updated player.
- **Admin history** lists recent entries from `admin_audit` (account deletions
  and focus-time edits) and recent `client_errors` reported by the app, with a
  refresh button.
- Each selected user also has a **Delete account** button. It opens a
  confirmation dialog naming the account and calls `POST /admin/delete-user`
  with the admin key plus the account's id and exact username, then refreshes
  the list and stats. Deletion removes the `users` row, `players` row,
  `sessions`, `auth_tokens`, `active_focus`, `intro_seen`, `farm_backups`, and
  that account's login/confirmation rate-limit rows; the user disappears from
  the leaderboard and can no longer log in. Other accounts and the admin key
  are untouched. Deletions are recorded in `admin_audit` as `delete_user`.

One-time setup:

1. In Cloudflare → Workers & Pages → **lazy-list-api** → **Settings** →
   **Variables and Secrets**, add a **Secret** named `ADMIN_KEY` with a random
   value. It must be 16–256 characters with no spaces (32+ random characters
   is recommended; for example run `openssl rand -hex 24`).
2. Deploy the current [`worker.js`](worker.js) with **Deploy**.
3. Start the local server above, open `http://localhost:8787/admin.html`, and
   paste the same key. It is kept only in that browser tab's `sessionStorage`,
   sent only to the Worker as `Authorization: Bearer <ADMIN_KEY>`, and cleared
   when you click **Lock panel** or close the tab.

Security notes:

- Without `ADMIN_KEY` (or with a value shorter than 16 characters) every
  admin route answers `503 admin_not_configured`.
- Wrong or missing keys answer `401 invalid_admin_key`. Failed attempts are
  rate-limited per hashed IP (`admin:ip:<sha256>`): 20 failures per 15 minutes,
  then `429 rate_limited` with a `Retry-After` header. A valid key does not
  count against the limit.
- Admin read routes are `GET` only (`/admin/users`, `/admin/user`,
  `/admin/audit`); admin write routes are `POST /admin/delete-user` and
  `POST /admin/adjust-minutes`. Deletion requires the exact current username
  in `confirmUsername` (otherwise `400 confirm_mismatch`), so a stale
  selection or wrong id cannot delete the wrong account.
- Admin responses send `Cache-Control: no-store`. The page is marked
  `noindex, nofollow` and bypasses the PWA cache/offline shell, so it is never
  served from the offline app cache.
- Anyone with the key can read every account's data, adjust focus totals, and
  delete accounts, so treat it like a password and rotate it by updating the
  Worker secret if it leaks.

## API

| Method | Path | Body / query | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | — | Service check (+ `serverTime`) |
| `GET` | `/version` | — | Worker/schema version (+ `serverTime`) |
| `POST` | `/auth/signup` | `{ username, password }` | Create an account; returns `token`, `user`, `recoveryCode`, `serverTime` |
| `POST` | `/auth/login` | `{ username, password }` | Log in; returns `token`, `user`, `introSeen`, `serverTime` |
| `POST` | `/auth/logout` | `Authorization: Bearer <token>` | Invalidate this token and clear any active focus lock |
| `POST` | `/auth/change-password` | `Authorization`, `{ currentPassword, newPassword }` | Change password and revoke other tokens |
| `POST` | `/auth/logout-all` | `Authorization: Bearer <token>` | Revoke every other token for this account |
| `POST` | `/auth/delete-account` | `Authorization`, `{ password }` | Permanently delete the account and its data |
| `POST` | `/auth/recovery` | `Authorization`, `{ password }` | Regenerate the recovery code (old code stops working) |
| `POST` | `/auth/reset-password` | `{ username, recoveryCode, newPassword }` | Reset a forgotten password with the recovery code |
| `GET` | `/me` | `Authorization: Bearer <token>` | `{ user, player, introSeen, activeFocus, farmUpdatedAt, serverTime }` |
| `GET` | `/leaderboard` | `range=week\|month\|year\|all`, optional `country`, `names` (comma list), `Authorization` | Top players + your rank + country list and stats |
| `GET` | `/profile` | `name` (username) | Public profile: username, country, join date, player totals, ranks (`week`, `month`, `all`) |
| `POST` | `/focus/start` | `Authorization`, `{ sessionId, minutes }` | Start a server-authoritative focus session; rejects a parallel session with `409 focus_active` + `active` (same `sessionId` retry returns the existing active session) |
| `POST` | `/focus/pause` | `Authorization`, `{ sessionId }` | Pause timing on the server |
| `POST` | `/focus/resume` | `Authorization`, `{ sessionId }` | Resume timing; paused duration is accumulated |
| `POST` | `/focus/stop` | `Authorization`, `{ sessionId? }` | Cancel/clear an active focus session without credit |
| `POST` | `/session` | `Authorization`, `{ sessionId, minutes }` | Credit a finished focus session; requires the matching active focus row and server-measured elapsed time |
| `GET` | `/intro` | `Authorization` | Intro video seen flag |
| `POST` | `/intro/seen` | `Authorization` | Mark the intro video as watched |
| `GET` | `/farm` | `Authorization` | Get the cloud farm backup: `{ farm, updatedAt }` |
| `POST` | `/farm` | `Authorization`, `{ farm }` | Save a cloud farm snapshot (JSON object, max 12,000 bytes) |
| `POST` | `/client-error` | `{ message, source, line }` | Report a client-side error (rate-limited per hashed IP) |
| `GET` | `/admin/users` | `Authorization: Bearer <ADMIN_KEY>`, `q`, `sort` (`newest\|oldest\|name\|country\|active\|minutes`), `limit` (default 50, max 100), `offset` | Overview totals (including `daily` growth and country breakdown) + user list |
| `GET` | `/admin/user` | `Authorization: Bearer <ADMIN_KEY>`, `id` (32 hex), `sessionLimit` (default 100, max 200), `sessionOffset` | One user's record, player stats, ranks, token metadata, and paginated sessions |
| `POST` | `/admin/delete-user` | `Authorization: Bearer <ADMIN_KEY>`, `{ id, confirmUsername }` | Permanently delete one account and its data (`user_not_found` 404, `confirm_mismatch` 400) |
| `POST` | `/admin/adjust-minutes` | `Authorization: Bearer <ADMIN_KEY>`, `{ id, scope, operation, minutes, reason, resetStreak? }` | Edit one player's credited focus minutes (`scope`: `today\|week\|month\|year\|total`; `operation`: `set\|add\|subtract`; mandatory `reason`); returns `{ ok, player, before }` and writes `admin_audit` |
| `GET` | `/admin/audit` | `Authorization: Bearer <ADMIN_KEY>`, `limit` (default 50, max 200) | Recent admin audit entries (`items`) and client error reports (`errors`) |

Rules: usernames 2–16 letters/numbers (spaces, `.`, `_`, `-` allowed; links
rejected as `invalid_username`, a few banned words rejected as
`username_banned`, unique ignoring case); passwords 6–128 characters; tokens
expire after 30 days (the app asks the user to log in again); 1–180 minutes
per session; at most 720 credited minutes per UTC day; one credit per
`sessionId`. Scores are only increased by the Worker; the browser never sends
a total. Weekly boards reset Monday 00:00 UTC; monthly and yearly boards reset
on the first day of the UTC month/year.

## Anti-cheat: server-authoritative focus sessions

The Worker does not trust client totals, timestamps, or streaks:

- **Server-started focus only:** `/focus/start` records the session in
  `active_focus` with the server's own `started_at`. Only one active focus
  session per account is allowed; a parallel start returns `409 focus_active`
  with the active session, and retrying the same `sessionId` returns the
  original active session.
- **Pauses tracked by the server:** `/focus/pause` marks `paused_at`;
  `/focus/resume` adds the paused duration to `paused_total`. While paused,
  `/session` answers `409 focus_paused`.
- **Server-measured elapsed time:** `POST /session` ignores client
  `startedAt`/`finishedAt` timestamps entirely. It finds the matching
  `active_focus` row, computes elapsed time as
  `server now − started_at − paused_total`, and rejects early finishes with
  `409 too_early` plus `waitMs`. Completed or stale rows are cleaned up; a
  successful credit deletes the matching active focus row.
- **Idempotency:** a repeated `sessionId` returns `{ duplicate: true,
  credited: 0 }` and never credits twice, even under concurrent retries.
- **Daily cap and real-time budget:** at most 720 credited minutes per UTC day.
  An account can never be credited more minutes in total than the real time
  elapsed since it was created, plus a small 2-minute grace for clock
  rounding. A session that goes over either limit is credited partially
  (the response reports `credited`), and once either budget is used up the
  Worker answers `429 daily_limit` or `429 time_limit`; the app requeues the
  remainder under a fresh `sessionId` and retries later.
- **Server-side streak:** the client's `streak` value is ignored. The Worker
  counts the streak itself from consecutive UTC days that actually received
  credited minutes; late-arriving older days never lower or break an existing
  streak.
- **Strict offline policy:** a focus session started while offline runs
  locally (for the device timer and farm) and is never queued for leaderboard
  credit. A session started while online receives a server `sessionId` from
  `/focus/start`; if connectivity drops before finishing, the app queues it
  with that server `sessionId` and sends `/session` after reconnecting, where
  the Worker validates it against `active_focus` and server elapsed time.
  Offline-started sessions therefore earn no leaderboard credit.
- **Logout clears focus:** `/auth/logout` and account deletion remove the
  account's active focus lock so another device can start cleanly.

## Trusted clock in the app

Every public API reply (`/health`, `/auth/signup`, `/auth/login`, `/me`,
`/focus/*`, `/session`, `/leaderboard`, `/profile`, `/intro`, `/farm`) includes
`serverTime` (epoch ms). The app anchors its timers, farm days, streak, and
watering to server time plus the browser's monotonic clock, never directly to
the device date:

- While the page is open, the trusted clock advances with
  `performance.now()`, so moving the device date forward or backward does not
  finish timer sessions early, extend breaks beyond one cycle, create extra
  streak/watering days, or award plants.
- On load, the clock is unverified until the first server sync. A restored
  running timer is deferred until sync; focus timers are reconciled from the
  server's `activeFocus` in `/me`.
- A persisted high-water mark prevents rolling the device clock backward from
  granting extra days; clock resets are clamped to one cycle.
- If `Date.now()` differs from trusted server time by more than 60 seconds
  after sync, the app shows `#clock-warning` telling the user to fix their
  device clock.
- The farm supports an optional cloud backup via `/farm` (best-effort,
  12,000-byte snapshot limit); local tasks/farm remain on the device.

## Client error reporting

The app reports uncaught client errors to `POST /client-error` with
`{ message, source, line }` (deduplicated on the device and rate-limited on
the Worker to 30 reports per IP per hour). Operators can review the latest
reports in the admin panel's **Admin history** section. Messages are truncated
and only metadata is shown; no account secrets are included.
