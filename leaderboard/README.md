# Lazy List leaderboard (Cloudflare Worker + D1)

The app posts each finished focus session to a tiny Cloudflare Worker, which
keeps a weekly and an all-time top 10.

- Worker URL: `https://lazy-list-api.itismehamza65232.workers.dev`
- D1 database: `lazy-list-db`, bound to the Worker as `DB`

## One-time setup

1. Open the D1 database **lazy-list-db** in the Cloudflare dashboard, go to the
   **Console** tab, paste [`schema.sql`](schema.sql) and click **Execute**.
2. Open the Worker **lazy-list-api** -> **Edit code**, replace the example code
   with [`worker.js`](worker.js), and click **Deploy**.
3. Health check: <https://lazy-list-api.itismehamza65232.workers.dev/health>
   should return `{"ok":true,...}`.

No secrets are needed: the browser identifies a device with a random secret
kept in `localStorage`, and the Worker only stores its SHA-256 hash.

## API

| Method | Path | Body / query | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | — | Service check |
| `GET` | `/leaderboard` | `range=week\|all`, optional `secret` | Top 10 + your rank |
| `POST` | `/session` | `{ secret, sessionId, minutes, name?, streak? }` | Credit one finished focus session |
| `POST` | `/profile` | `{ secret, name }` | Save or clear your public name |

Limits: 1–180 minutes per session, at most 720 credited minutes per UTC day,
one credit per `sessionId`, names 2–16 letters/numbers (links and a few banned
words rejected). Scores are only increased by the Worker; the browser never
sends a total.
