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
     `sessions`) and their indexes by itself on the first API request, so no
     manual SQL step is needed even for a brand-new D1 database.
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
original `created_at`).

## API

| Method | Path | Body / query | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | — | Service check |
| `POST` | `/auth/signup` | `{ username, password }` | Create an account and get a token |
| `POST` | `/auth/login` | `{ username, password }` | Log in and get a token |
| `POST` | `/auth/logout` | `Authorization: Bearer <token>` | Invalidate the token |
| `GET` | `/me` | `Authorization: Bearer <token>` | Current user + totals |
| `GET` | `/leaderboard` | `range=week\|all`, optional `Authorization` | Top 10 + your rank |
| `POST` | `/session` | `Authorization`, `{ sessionId, minutes, finishedAt?, streak? }` | Credit one finished focus session |

Rules: usernames 2–16 letters/numbers (spaces, `.`, `_`, `-` allowed; links
rejected as `invalid_username`, a few banned words rejected as
`username_banned`, unique ignoring case); passwords 6–128 characters;
tokens expire after 30 days (the app asks the user to log in again);
1–180 minutes per session; at most 720 credited minutes per UTC day; one credit
per `sessionId`. Scores are only increased by the Worker; the browser never
sends a total. The weekly board resets every Monday 00:00 UTC.

Offline sessions: the app queues finished focus sessions on the device and
sends `finishedAt` (ms since epoch). A session finished in the current week is
added to this week's board; one finished in an earlier week still adds to the
all-time total but never moves into the new week. The 720-minute daily cap is
counted on the UTC day the session is synced. When only part of a session fits
under the cap, the response returns `credited` and the app queues the rest
under a fresh `sessionId`; `daily_limit` (429) leaves the session queued for a
later retry.
