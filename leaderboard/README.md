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
   should return `{"ok":true,"service":"lazy-list-leaderboard","serverTime":...}`.

No secrets are needed for the app itself: passwords are stored as
PBKDF2-SHA256 hashes with a random salt, and login tokens are stored as
SHA-256 hashes in D1. The optional `ADMIN_KEY` secret only unlocks the admin
page described below. Each token
is valid for 30 days; logging in again keeps at most the 10 newest tokens per
account, and expired tokens are cleaned up automatically. Databases created
before token expiry existed are updated by the Worker itself on the first
request (`expires_at` is added and existing tokens get 30 days from their
original `created_at`). Older player rows also get `streak_day` added and
backfilled from their latest recorded session so existing streaks continue.
Older `users` rows also get a `country` column added; it is filled with
Cloudflare's country code on the account's next login or when the app opens
(`/me`). New accounts store the country at sign-up.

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

## Admin page

The admin page is a private local tool and is **not published** to GitHub
Pages. Its files (`admin.html`, `admin.css`, `admin.js`, `admin-i18n.js`) live
only on the operator's machine and are listed in the root `.gitignore`. Serve
the project folder locally and open it in a browser:

```bash
cd "/path/to/lazy list"
python3 -m http.server 8787
# then open http://localhost:8787/admin.html
```

It shows every account stored in D1: the full `users` row (id, username,
country, created time), the matching `players` row (name, totals, week/day
counters, streak), all-time and weekly ranks, the player's login metadata
(created/expiry times and whether each token is still active), and the last
90 days of focus sessions. Password hashes, salts, token hashes, and raw
tokens are never returned by the admin API and never reach the page. Tasks
and the farm are still stored only on each device and are not visible here.

The overview also shows a **Users by country** card: the country Cloudflare
detects on sign-up/login (or the next app open for older accounts), with a
flag, localized country name and user count per country. Users with no
detected country are grouped under **Unknown**. The user list and account
detail show the same flag and country name.

Each selected user has a **Delete account** button. It opens a confirmation
dialog naming the account and warning that deletion is permanent. Confirming
calls `POST /admin/delete-user` with the admin key plus the account's id and
exact username, then refreshes the list and stats. Deletion removes the
`users` row, `players` row, `sessions`, `auth_tokens`, and that account's
login/confirmation rate-limit rows; the user disappears from the leaderboard
and can no longer log in. Other accounts and the admin key are untouched.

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
- Admin read routes are `GET` only (`/admin/users`, `/admin/user`); the only
  admin write route is `POST /admin/delete-user`. Deletion requires the exact
  current username in `confirmUsername` (otherwise `400 confirm_mismatch`),
  so a stale selection or wrong id cannot delete the wrong account.
- Admin responses send `Cache-Control: no-store`. The page is marked
  `noindex, nofollow` and bypasses the PWA cache/offline shell, so it is never
  served from the offline app cache.
- Anyone with the key can read every account's data and delete accounts, so
  treat it like a password and rotate it by updating the Worker secret if it
  leaks.

## API

| Method | Path | Body / query | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | — | Service check (+ `serverTime`) |
| `POST` | `/auth/signup` | `{ username, password }` | Create an account and get a token |
| `POST` | `/auth/login` | `{ username, password }` | Log in and get a token |
| `POST` | `/auth/logout` | `Authorization: Bearer <token>` | Invalidate the token |
| `POST` | `/auth/change-password` | `Authorization`, `{ currentPassword, newPassword }` | Change password and sign out other devices |
| `POST` | `/auth/logout-all` | `Authorization: Bearer <token>` | Sign out every other device |
| `POST` | `/auth/delete-account` | `Authorization`, `{ password }` | Permanently delete the account and its data |
| `GET` | `/me` | `Authorization: Bearer <token>` | Current user + totals |
| `GET` | `/leaderboard` | `range=week\|all`, optional `Authorization` | Top 10 + your rank |
| `POST` | `/session` | `Authorization`, `{ sessionId, minutes, finishedAt? }` | Credit one finished focus session |
| `GET` | `/admin/users` | `Authorization: Bearer <ADMIN_KEY>`, `q`, `limit` (default 50, max 100), `offset` | Overview totals + users by country + users matching `q` (username or ID substring), newest first; each user includes `country` |
| `GET` | `/admin/user` | `Authorization: Bearer <ADMIN_KEY>`, `id` (32 hex), `sessionLimit` (default 100, max 200), `sessionOffset` | One user's record (including `country`), player stats, ranks, token metadata and paginated sessions |
| `POST` | `/admin/delete-user` | `Authorization: Bearer <ADMIN_KEY>`, `{ id, confirmUsername }` | Permanently delete one account and its data (`user_not_found` 404, `confirm_mismatch` 400) |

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

Anti-cheat clock: every public API reply (`/health`, `/auth/signup`,
`/auth/login`, `/me`, `/session`, `/leaderboard`) includes `serverTime` (epoch
ms). The app anchors its focus timer, farm days, streak and watering to that
server time plus the browser's monotonic clock, never directly to the device
date. Changing the device date forward or backward therefore cannot finish
timer sessions early, create extra streak/watering days, or award plants.
While online the app re-syncs with the server (on load, on reconnect, and
throttled in the background); offline it keeps counting monotonically from the
last saved trusted time and never trusts a wall-clock jump.

Offline sessions: the app queues finished focus sessions on the device and
sends `finishedAt` (ms since epoch). A session finished in the current week is
added to this week's board; one finished in an earlier week still adds to the
all-time total but never moves into the new week. The 720-minute daily cap is
counted on the UTC day the session is synced. When only part of a session fits
under the daily cap or the real-time budget, the response returns `credited`
and the app queues the rest under a fresh `sessionId`; `daily_limit` and
`time_limit` (429) leave the queue waiting for a later retry.
