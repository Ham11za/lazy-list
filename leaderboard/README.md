# Lazy List accounts + leaderboard (Cloudflare Worker + D1)

The app requires a free account (username + password) before it can be used,
and posts each finished focus session to a tiny Cloudflare Worker that keeps
a weekly and an all-time top 10.

- Worker URL: `https://lazy-list-api.itismehamza65232.workers.dev`
- D1 database: `lazy-list-db`, bound to the Worker as `DB`

## Setup

1. Open the Worker **lazy-list-api** → **Edit code**, replace the code with
   [`worker.js`](worker.js), and click **Deploy**.
   - The Worker creates every table (`users`, `auth_tokens`, `players`,
     `sessions`, `rate_limits`) and their indexes by itself on the first API
     request, so no manual SQL step is needed even for a brand-new D1 database.
   - [`schema.sql`](schema.sql) and [`migrate-accounts.sql`](migrate-accounts.sql)
     are kept only as optional manual references.
2. Health check: <https://lazy-list-api.itismehamza65232.workers.dev/health>
   should return `{"ok":true,"service":"lazy-list-leaderboard"}`.

No secrets are needed: passwords are stored as PBKDF2-SHA256 hashes with a
random salt, and login tokens are stored as SHA-256 hashes in D1. Each token
is valid for 30 days; logging in again keeps at most the 10 newest tokens per
account, and expired tokens are cleaned up automatically. Databases created
before token expiry existed are updated by the Worker itself on the first
request (`expires_at` is added and existing tokens get 30 days from their
original `created_at`). Older player rows also get `streak_day` added and
backfilled from their latest recorded session so existing streaks continue.

Auth endpoints are rate-limited in D1 (`rate_limits` table; IPs are stored
only as SHA-256 hashes): signup allows 10 accounts per IP per hour; login
allows 60 attempts per IP per 10 minutes and 10 failed attempts per username
per 15 minutes (a correct login clears that username's failures). Wrong
current-password checks for changing the password or deleting the account are
also limited to 10 per account per 15 minutes. Over the limit returns `429`
with `{ ok: false, error: "rate_limited", retryAfter }` and a `Retry-After`
header.

Account management (from the app menu):

- **Change password** checks the current password, stores a fresh salted hash,
  and revokes every other login token so other devices must log in again.
- **Log out of other devices** revokes every token except the one making the
  request.
- **Delete account** checks the password and permanently removes the user,
  player row, sessions, and tokens. Tasks and the farm on the device stay.

Old `sessions` rows are deleted automatically after 90 days: they are only
needed for duplicate protection and recent stats, while player totals and
streaks live in `players`.

## API

| Method | Path | Body / query | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | — | Service check |
| `POST` | `/auth/signup` | `{ username, password }` | Create an account and get a token |
| `POST` | `/auth/login` | `{ username, password }` | Log in and get a token |
| `POST` | `/auth/logout` | `Authorization: Bearer <token>` | Invalidate the token |
| `POST` | `/auth/change-password` | `Authorization`, `{ currentPassword, newPassword }` | Change password and sign out other devices |
| `POST` | `/auth/logout-all` | `Authorization: Bearer <token>` | Sign out every other device |
| `POST` | `/auth/delete-account` | `Authorization`, `{ password }` | Permanently delete the account and its data |
| `GET` | `/me` | `Authorization: Bearer <token>` | Current user + totals |
| `GET` | `/leaderboard` | `range=week\|all`, optional `Authorization` | Top 10 + your rank |
| `POST` | `/session` | `Authorization`, `{ sessionId, minutes, finishedAt? }` | Credit one finished focus session |

Rules: usernames 2–16 letters/numbers (spaces, `.`, `_`, `-` allowed; links
rejected as `invalid_username`, a few banned words rejected as
`username_banned`, unique ignoring case); passwords 6–128 characters;
tokens expire after 30 days (the app asks the user to log in again);
1–180 minutes per session; at most 720 credited minutes per UTC day; one credit
per `sessionId`. Scores are only increased by the Worker; the browser never
sends a total. The weekly board resets every Monday 00:00 UTC.

The Worker does not trust client totals or streaks:

- **Real-time budget:** an account can never be credited more minutes in
  total than the real time elapsed since it was created, plus a 2-minute
  grace for clock/rounding. A session that goes over the budget is credited
  partially (the response still says how many minutes were `credited`), and
  once the budget is used up the Worker answers `429 time_limit`. The app
  keeps the rest queued and retries later.
- **Server-side streak:** the client's `streak` value is ignored (older app
  builds may still send it). The Worker counts the streak itself from
  consecutive UTC days (based on `finishedAt`) that received credited minutes.
  An older queued day arriving late never lowers or breaks an existing streak.
- **`finishedAt` limits:** a future or invalid value is treated as now, and a
  value older than 30 days is clamped to 30 days ago.

Offline sessions: the app queues finished focus sessions on the device and
sends `finishedAt` (ms since epoch). A session finished in the current week is
added to this week's board; one finished in an earlier week still adds to the
all-time total but never moves into the new week. The 720-minute daily cap is
counted on the UTC day the session is synced. When only part of a session fits
under the daily cap or the real-time budget, the response returns `credited`
and the app queues the rest under a fresh `sessionId`; `daily_limit` and
`time_limit` (429) leave the queue waiting for a later retry.
