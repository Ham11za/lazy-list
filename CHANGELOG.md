# Changelog

## 4.0.0 — 2027-01-02

### Cross-device sync (tasks, settings, stats)
- New Worker table `sync_sections` and `/sync` API (GET snapshots, POST one or
  more sections with `baseRev`); optimistic revisions return `accepted` or
  `conflict` with the latest copy, with a 320 KB body limit and per-section
  sanitizers (tasks ≤ 1000/180 KB, stats ≤ 64 KB, settings ≤ 8 KB).
- New pure `sync-core.js` (also loaded by the Service Worker and unit tested)
  performs 3-way merges against a per-account local base snapshot:
  - tasks: unions new items, resolves field edits, keeps remote edits when the
    other device deleted the item, never drops a completed checkmark;
  - stats: adds concurrent per-day/counter increments on top of the base,
    unions achievements and never lets total minutes fall below daily history;
  - settings: syncs theme mode, accent, focus/break lengths and intro options
    (language and notification choices stay local to each device).
- `app.js` syncs automatically after local changes (debounced), on login, on
  menu open/`/me`, on reconnect and when the tab becomes visible, with manual
  “Sync now” + status line in the menu. Offline changes retry later; the
  sync base lives in `lazy-list-sync-v1:<username>` and is cleared by Reset.
- Focus sessions and farm keep their existing server-authoritative endpoints.

### Push notifications + focus reminders (PWA)
- Web Push (RFC 8291 aes128gcm + RFC 8292 VAPID) implemented in the Worker
  with `push_subscriptions` and `push_finish_log` tables, `/push/key`,
  `/push/status`, `/push/subscribe`, `/push/unsubscribe`, `/push/test`.
- Service worker handles `push`, `notificationclick` and
  `pushsubscriptionchange`; clicking a notification focuses/opens the app.
- New local settings `pushEnabled`, `remindersEnabled`, `reminderTime`
  (default 09:00) in the data section of the menu: toggle browser push, daily
  reminder with local timezone offset, and a test notification button.
- A Cron Trigger runs daily reminders (skipping active focus sessions) and
  closed-tab timer-finish pushes. Without VAPID secrets the menu explains that
  push is not configured and in-page notifications keep working.

### Passkey login (WebAuthn)
- New tables `passkeys` and `webauthn_challenges`; endpoints to list/add/remove
  passkeys and to log in with a passkey. Registration uses `none` attestation,
  verifies origin/rpIdHash/challenge and stores the public JWK; login verifies
  the assertion signature and sign counter, then issues the same 30-day token
  as password login. Rate-limited and challenges are single-use/expiring.
- Account gate shows “Log in with a passkey” when supported (password login
  stays available); account menu gains a Passkeys panel to name, list and
  remove passkeys with created/last-used dates.
- Optional Worker secrets `PASSKEY_ORIGIN` / `PASSKEY_RP_ID` (defaults to
  `https://ham11za.github.io`).

### Backups + error monitoring (Worker cron + admin)
- Daily logical D1 snapshot in `backup_snapshots` (users, players,
  farm_backups, sync_sections, intro_seen, passkeys; no tokens, rate limits or
  challenges), retention 30 days / max 45 rows, created by cron or
  `POST /admin/backups`; admin UI lists and downloads JSON snapshots.
- `client_errors` now stores `fingerprint`, `kind` (client/promise/server),
  `path`, `hits`, `last_at`; duplicate events within 24 h are grouped and
  server failures in the Worker’s top-level catch are recorded too.
- `/admin/audit` returns grouped errors plus a 24-hour `errorSummary`; the
  private admin panel shows kind/path/hits/summary and the new backups panel.

### Accessibility, tests and CI
- High-specificity `:focus-visible` rings override legacy `outline: none`;
  comprehensive `prefers-reduced-motion` rules; `prefers-contrast: more`
  palette/border overrides; light/sepia/rose muted and danger colors, light
  accent palettes and dark primary buttons adjusted to meet WCAG AA contrast.
- New labels/aria-live status regions for sync, push and passkey controls.
- Added `tests/sync-core.test.js` (Node test runner, 13 merge/encoding tests),
  `tests/test_static.py` (11 static contract/accessibility tests) and CI runs
  both plus syntax checks for `sync-core.js`.
- No new languages added: all new strings are in en/ar/fr/pt with Spanish
  overrides, keeping identical key sets/placeholders.


## 3.0.0 — 2027-01-01

### Anti-cheat & server-authoritative focus
- **Server-timed focus sessions:** `POST /focus/start` records the active
  session with server `started_at`, allows only one active focus per account
  (`409 focus_active` + `active`), and treats retries of the same `sessionId`
  as idempotent. `POST /focus/pause` and `POST /focus/resume` track pause
  time on the server; `POST /focus/stop` cancels without credit.
- **`POST /session`:** now requires the matching server `active_focus` row,
  computes elapsed time from server timestamps minus pauses (client
  timestamps ignored), rejects `too_early` with `waitMs`, `focus_paused`,
  `no_active_focus`, daily cap (`429 daily_limit`), and real-time budget
  (`429 time_limit`); duplicate `sessionId` is idempotent and stale focus
  locks are cleaned automatically.
- **Strict offline policy:** focus sessions started offline run locally for
  the timer and farm but are never queued for leaderboard credit.
  Online-started sessions keep their server `sessionId`, survive a dropped
  connection, and are validated by `/session` after reconnect.
- **Trusted client clock:** timers, farm days, streak, and watering use
  `performance.now()` anchored to server `serverTime`, never device
  `Date.now()`. Restored running timers wait for server sync; focus timers
  reconcile from `/me` `activeFocus`; non-focus timers are clamped to one
  cycle. A warning (`#clock-warning`) appears when the device clock differs
  from trusted time by more than 60 seconds. A persisted high-water mark
  stops backward clock rolls from farming extra days.
- **ServerTime everywhere:** public API replies carry `serverTime`, and the
  client attaches error `status`/`data` for retry decisions.

### Worker & D1 (schema v4)
- New tables/migrations: `active_focus`, `intro_seen`, `farm_backups`,
  `admin_audit`, `client_errors`; monthly/yearly counters on players.
- New endpoints: `/focus/start|pause|resume|stop`, `/farm` (GET/POST,
  12,000-byte limit), `/profile`, `/intro` + `/intro/seen`,
  `/auth/recovery` + `/auth/reset-password`, `/auth/logout-all`,
  `/client-error`, `/admin/adjust-minutes`, `/admin/audit`.
- `/leaderboard` now supports `range=week|month|year|all`, `country`, and
  `names` (friends filter), returning `countries` and multi-range ranks.
- `/me` returns `{ user: { username, country }, player, introSeen,
  activeFocus, farmUpdatedAt, serverTime }`; signup returns a one-time
  `recoveryCode` stored only as a hash.
- **Admin focus-time editor API:** `POST /admin/adjust-minutes` edits one
  player's credited minutes for `today`, `week`, `month`, `year`, or `total`
  with `set`, `add`, or `subtract`, a mandatory reason, and optional streak
  reset. Parent aggregates stay consistent and child counters are clamped;
  every change writes before/after details to `admin_audit`.
- Fixed large `/farm` request bodies by allowing up to `MAX_FARM_BYTES + 1024`
  only on that route; other JSON bodies remain limited to 4 KB.
- Fixed automatic schema upgrades for older D1 databases: missing columns are
  added before indexes are created, so upgrading an existing database no
  longer makes API requests fail with `server_error`.

### App features & UX (localized in en / ar / fr / pt / es)
- Split all UI strings into `translations.js` with full 402-key parity for
  en/ar/fr/pt and Spanish via English fallback + overrides.
- New focus timer presets, four season-themed accent colors (spring, summer,
  winter, autumn), sepia/rose theme modes, stats chart, achievements panel,
  store, and farm decorations.
- Achievements and the store each have their own top-bar button and isolated
  dialog instead of one combined Rewards panel; the settings menu keeps all
  four seasons and four characters visible with locked badges.
- Store economy: all four seasons are locked and cost 3 apples each; owl and
  cat avatars are locked and cost 2 oranges each (both auto-equip on purchase);
  farm decorations remain available for any harvested fruit. Locked menu items
  open the store, and old saves using owl/cat without an unlock fall back to
  Milo. Unlock lists persist locally and travel in cloud farm backups.
- Farm plants are back to the regular apple / banana / orange harvest; extra
  cherry and grape plants were removed.
- Tasks: keyboard shortcut `N`; timer shortcut `Space`; persisted UI state
  and scroll position.
- Leaderboard: week/month/year/all ranges, country filter, friends list
  (account-scoped), friends-only filter, and player profile cards.
- Accounts: password strength meter, recovery code display/regenerate,
  forgot-password reset with recovery code, logout everywhere, and copy/ID
  helpers.
- Intro video gate: vertical localized videos, WebP/AVIF posters with JPG
  fallback, localized VTT captions on by default, tools (mute, captions,
  replay, progress), skip/replay, optional offline video cache, and
  localized offline fallback page (`offline.html`).
- Audio: five real focus recordings (rain, ocean, flaming woods, 8 Hz,
  night) in `sounds/`.
- Data: local JSON export/import, restore-from-server dialog, client error
  reporting with dedupe, notifications settings, PWA install prompt.
- Accessibility: skip link, visible focus rings, chart summaries, reduced
  motion, responsive layouts down to 320px and landscape phones.
- Icons/assets: WebP/AVIF variants for app icons and intro posters.

### PWA / Service Worker
- Service worker bumped to v6 with precache for `offline.html`,
  `translations.js`, new icons, and the five focus sounds; optional media cache
  (`lazy-list-media-v1`) for intro videos; background sync (`sync-pending`)
  to flush queued focus sessions; admin files remain excluded.

### Local admin panel (untracked, never published)
- Added focus-time editor UI (period, operation, minutes, mandatory reason,
  reset streak) with validation, busy state, result summary, and tile/list
  refresh.
- Added admin history (audit log + client errors) with refresh and error
  states.
- Added user sorting (newest, oldest, name, country, active, minutes), CSV
  export of loaded users, and a 30-day new-accounts growth chart.
- Admin i18n extended across en/ar/fr/pt with identical key sets.

### Verification
- App Marionette/Firefox suite: **134 passed / 0 failed**.
- Worker suite: **88 passed / 0 failed**.
- Local admin panel suite: **24 passed / 0 failed**.
- Static checks: 402-key parity across `translations.js` languages, Spanish
  placeholder parity, local asset references, and admin files ignored by git.
- Latest UI check (Marionette/Firefox, **60 passed / 0 failed**): separate
  achievements/store dialogs (open/close/Escape/backdrop/inert), all seasons
  locked at 3 apples, owl/cat locked at 2 oranges, locked menu/onboarding
  states and store redirects, exact fruit deductions and equipping, unlock
  persistence and cloud backup payload, insufficient-funds guard, legacy
  avatar fallback, Arabic RTL localization, 375px mobile fit, and zero JS
  errors all passed.
