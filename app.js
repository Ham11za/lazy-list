// ---- Lazy List ----
// State lives in ONE place: the `tasks` array (plus `farm` for the game).
// Every change updates the data, saves it, then calls render() / renderFarm().
// render() rebuilds the list from the array, so the screen always matches the data.

// ---- Languages ----
// Every visible text lives in this dictionary. English is the fallback and the
// app ships with Arabic, French and Portuguese (Brazil). `t("key")` returns the
// text for the active language.

// TRANSLATIONS now lives in translations.js (loaded before this file).


let currentLang = "en";

function t(key, vars = {}) {
  const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
  const translated = typeof dict[key] === "string" && dict[key] !== "" ? dict[key] : "";
  const english =
    typeof TRANSLATIONS.en[key] === "string" && TRANSLATIONS.en[key] !== ""
      ? TRANSLATIONS.en[key]
      : "";
  let text = translated || english || key;
  for (const name in vars) text = text.replaceAll(`{${name}}`, String(vars[name]));
  return text;
}

const STORAGE_KEY = "lazy-list-tasks";
const FARM_KEY = "lazy-list-farm";
const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // matches r="88" in the SVG ring

const SETTINGS_KEY = "lazy-list-settings";
const TIMER_KEY = "lazy-list-timer";
const AUTH_KEY = "lazy-list-auth";
const RETURNING_KEY = "lazy-list-returning"; // remembers this device has logged in before
const PENDING_KEY = "lazy-list-pending"; // unsent focus sessions, kept per username
const CLOCK_KEY = "lazy-list-clock-v1"; // high-water trusted clock for anti-cheat
const INTRO_SEEN_PREFIX = "lazy-list-intro-seen-v1:"; // one "watched" flag per account
const DEVICE_KEY = "lazy-list-device"; // stable per-browser id used to bind login tokens to a device
const RECOVERY_PREFIX = "lazy-list-recovery:"; // locally kept recovery codes, one per account
const FRIENDS_PREFIX = "lazy-list-friends:"; // friend usernames per account
const BOARD_FILTER_KEY = "lazy-list-board-filters"; // last country/friends-only filter
const UI_KEY = "lazy-list-ui"; // last task tab + scroll position
const STATS_KEY = "lazy-list-stats-v1"; // local focus history, achievements, shop counters
const INTRO_PROGRESS_PREFIX = "lazy-list-intro-progress:";
const MEDIA_CACHE_NAME = "lazy-list-media-v1";
const LEADERBOARD_API = "https://lazy-list-api.itismehamza65232.workers.dev";
const API_TIMEOUT_MS = 15000; // give up on a request after 15 seconds
const MAX_PENDING_PER_USER = 200; // queued focus sessions kept for one account
const DATA_VERSION_KEY = "lazy-list-data-version";
const DATA_VERSION = "3"; // bump this to wipe every visitor's old saved data once

// A fresh start: older farms, tasks and settings are removed the first time this
// version loads, so everyone sees the new garden cleanly. The version marker
// stops it from wiping again later.
(function wipeOutdatedData() {
  try {
    if (localStorage.getItem(DATA_VERSION_KEY) === DATA_VERSION) return;
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith("lazy-list-")) localStorage.removeItem(key);
    });
    localStorage.setItem(DATA_VERSION_KEY, DATA_VERSION);
  } catch {
    // ignore storage errors (the app still works for this session)
  }
})();

const TIMER_MODES = ["focus", "break"];
const THEME_MODES = ["auto", "day", "night", "sepia", "rose"];
const ACCENT_MODES = ["violet", "forest", "ocean", "sunset"];
const ACCENT_SEASONS = {
  violet: "spring",
  forest: "summer",
  ocean: "winter",
  sunset: "autumn",
};
const SEASON_PARTICLES = {
  spring: ["🌸", "🌼", "🌷", "🌸", "✿", "🌺"],
  summer: ["🦋", "✨", "🐝", "🌿", "✨", "🦋"],
  autumn: ["🍂", "🍁", "🍂", "🍃", "🍁", "🍂"],
  winter: ["❄️", "❄️", "•", "❄️", "✦", "❄️"],
};
const SEASON_ACCENTS = Object.fromEntries(
  Object.entries(ACCENT_SEASONS).map(([accent, season]) => [season, accent])
);
const LANGUAGES = ["en", "ar", "fr", "pt", "es"];
// Date / clock locales per language. Arabic dates stay in Arabic while the
// clock uses Latin digits (ar-u-nu-latn) so the timer and sky stay easy to read.
const LOCALES = { en: "en-US", ar: "ar", fr: "fr-FR", pt: "pt-BR", es: "es-ES" };
const TIME_LOCALES = { en: "en-US", ar: "ar-u-nu-latn", fr: "fr-FR", pt: "pt-BR", es: "es-ES" };
const CHARACTERS = ["male", "female", "owl", "cat"];
const DEFAULT_CHARACTER = "male";
const DAY_START_HOUR = 6; // 06:00 local time = day starts (same rule in index.html)
const DAY_END_HOUR = 18; // 18:00 local time = sunset, night starts
const MIN_MINUTES = 1;
const MAX_MINUTES = 180;
const STREAK_UNLOCK_MINUTES = 60; // finish 1 hour of focus in total to turn the streak on

const SOUND_TRACKS = {
  rain: { key: "sound.rain", emoji: "🌧️", file: "sounds/rain.mp3?v=2" },
  ocean: { key: "sound.ocean", emoji: "🌊", file: "sounds/ocean.mp3" },
  fire: { key: "sound.fire", emoji: "🔥", file: "sounds/fire.mp3?v=2" },
  "8hz": { key: "sound.8hz", emoji: "🎧", file: "sounds/8hz.mp3" },
  night: { key: "sound.night", emoji: "🌙", file: "sounds/night.mp3" },
};

const INTRO_VIDEO_FILES = {
  en: "videos/intro-en.mp4",
  ar: "videos/intro-ar.mp4",
  fr: "videos/intro-fr.mp4",
  pt: "videos/intro-pt.mp4",
  es: "videos/intro-en.mp4",
};
const INTRO_VIDEO_VERTICAL_FILES = {
  en: "videos/intro-en-vertical.mp4",
  ar: "videos/intro-ar-vertical.mp4",
  fr: "videos/intro-fr-vertical.mp4",
  pt: "videos/intro-pt-vertical.mp4",
  es: "videos/intro-en-vertical.mp4",
};
const INTRO_VIDEO_CAPTIONS = {
  en: "videos/intro-en.vtt",
  ar: "videos/intro-ar.vtt",
  fr: "videos/intro-fr.vtt",
  pt: "videos/intro-pt.vtt",
  es: "videos/intro-es.vtt",
};
const INTRO_VIDEO_POSTERS = {
  en: "videos/intro-poster-en.jpg",
  ar: "videos/intro-poster-ar.jpg",
  fr: "videos/intro-poster-fr.jpg",
  pt: "videos/intro-poster-pt.jpg",
  es: "videos/intro-poster-en.jpg",
};
const INTRO_VIDEO_POSTERS_WEBP = {
  en: "videos/intro-poster-en.webp",
  ar: "videos/intro-poster-ar.webp",
  fr: "videos/intro-poster-fr.webp",
  pt: "videos/intro-poster-pt.webp",
  es: "videos/intro-poster-en.webp",
};

// Store items: seasons cost apples, premium avatars cost oranges, and the
// original farm decorations are still paid for with any harvested fruit.
const SHOP_ITEMS = [
  { id: "lantern", cost: 2, emoji: "🏮" },
  { id: "flag", cost: 4, emoji: "🚩" },
  { id: "tree", cost: 6, emoji: "🌳" },
];
const SEASON_SHOP_ITEMS = [
  { id: "spring", cost: 3, fruit: "apple", emoji: "🌸" },
  { id: "summer", cost: 3, fruit: "apple", emoji: "🌻" },
  { id: "winter", cost: 3, fruit: "apple", emoji: "❄️" },
  { id: "autumn", cost: 3, fruit: "apple", emoji: "🍂" },
];
const AVATAR_SHOP_ITEMS = [
  { id: "owl", cost: 2, fruit: "orange", emoji: "🦉" },
  { id: "cat", cost: 2, fruit: "orange", emoji: "🐱" },
];
const LOCKED_AVATARS = new Set(AVATAR_SHOP_ITEMS.map((item) => item.id));

// Achievements are checked after every reward action. Each one shows once.
const ACHIEVEMENTS = [
  { id: "firstFocus", nameKey: "achievement.firstFocus.name", descKey: "achievement.firstFocus.desc", check: (f) => f.focusSessions >= 1 },
  { id: "focus60", nameKey: "achievement.focus60.name", descKey: "achievement.focus60.desc", check: (f) => (f.streak ? f.streak.totalMinutes : 0) >= 60 },
  { id: "streak3", nameKey: "achievement.streak3.name", descKey: "achievement.streak3.desc", check: (f) => (f.streak ? Math.max(f.streak.best || 0, f.streak.days || 0) : 0) >= 3 },
  { id: "streak7", nameKey: "achievement.streak7.name", descKey: "achievement.streak7.desc", check: (f) => (f.streak ? Math.max(f.streak.best || 0, f.streak.days || 0) : 0) >= 7 },
  { id: "harvest1", nameKey: "achievement.harvest1.name", descKey: "achievement.harvest1.desc", check: (f) => f.harvests >= 1 },
  { id: "harvest5", nameKey: "achievement.harvest5.name", descKey: "achievement.harvest5.desc", check: (f) => f.harvests >= 5 },
  { id: "water1", nameKey: "achievement.water1.name", descKey: "achievement.water1.desc", check: (f) => f.wateredCount >= 1 },
  { id: "tasks10", nameKey: "achievement.tasks10.name", descKey: "achievement.tasks10.desc", check: (f) => f.tasksDone >= 10 },
];

// ---- Trusted clock (anti-cheat for focus time, plants, streak and water) ----
// The device date is never trusted for rewards. While the page is open the
// clock advances with the monotonic performance timer, ignoring manual changes
// to the device clock. Every API reply carrying `serverTime` re-anchors it to
// the server. While offline (and after a reload), it resumes from the last
// saved high-water mark and only advances monotonically, so rolling the device
// date forward or backward never finishes timers or creates extra days.
const CLOCK_PERSIST_INTERVAL_MS = 5000;
const CLOCK_SYNC_INTERVAL_MS = 30 * 1000;

function monoNow() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

function loadTrustedClock() {
  // Anti-cheat: a reward clock is only ever seeded from the server. Before the
  // first server sync the clock is marked unverified and the app defers any
  // restored running timer instead of finishing it from the device date or a
  // value an attacker wrote into localStorage.
  const base = Date.now();
  return {
    base,
    highWater: base,
    lastMono: monoNow(),
    persistedAtMono: 0,
    verified: false,
  };
}

const trustedClock = loadTrustedClock();

function persistTrustedClock(force = false) {
  const mono = monoNow();
  if (!force && mono - trustedClock.persistedAtMono < CLOCK_PERSIST_INTERVAL_MS) return;
  trustedClock.persistedAtMono = mono;
  try {
    localStorage.setItem(
      CLOCK_KEY,
      JSON.stringify({ trusted: Math.round(trustedClock.base), verified: trustedClock.verified === true })
    );
  } catch {
    // ignore storage errors
  }
}

// Current trusted wall time in milliseconds (same epoch as Date.now()).
function trustedNow() {
  const mono = monoNow();
  let elapsed = mono - trustedClock.lastMono;
  if (!Number.isFinite(elapsed) || elapsed < 0) elapsed = 0;
  trustedClock.lastMono = mono;
  trustedClock.base = Math.max(trustedClock.highWater, trustedClock.base + elapsed);
  trustedClock.highWater = trustedClock.base;
  persistTrustedClock(false);
  return trustedClock.base;
}

// Anchor the clock to the server's time. Server time always wins, even if the
// device clock or a saved local value was moved forward or backward.
function applyServerTime(serverTime, halfRttMs = 0) {
  const reported = Number(serverTime);
  if (!Number.isFinite(reported) || reported < 1e12) return false;
  const lag = Number.isFinite(halfRttMs) ? Math.min(5000, Math.max(0, halfRttMs)) : 0;
  const target = Math.round(reported + lag);
  trustedClock.base = target;
  trustedClock.highWater = target;
  trustedClock.lastMono = monoNow();
  trustedClock.verified = true;
  clockVerifiedThisSession = true;
  persistTrustedClock(true);
  // A server sync may reveal that a running timer finished while the tab was
  // asleep or closed; let the normal tick finish it immediately.
  if (timerId) timerTick();
  resolveDeferredRestore();
  syncClockWarning();
  return true;
}

// Compares the real device clock with the trusted server-anchored clock and
// shows a warning when the device date/time looks deliberately changed.
function syncClockWarning() {
  if (!clockWarning) return;
  const diff = Math.abs(Date.now() - trustedNow());
  const tampered = clockVerifiedThisSession && diff > 60000;
  if (!tampered) {
    clockWarningDismissed = false;
    clockWarning.hidden = true;
  } else if (!clockWarningDismissed) {
    clockWarning.hidden = false;
  }
}

function resolveDeferredRestore() {
  if (!deferredRestore || !clockVerifiedThisSession) return;
  const pending = deferredRestore;
  deferredRestore = null;
  if (pending.mode === "focus") {
    if (!isLoggedIn()) {
      stopTimer();
      timerMode = "focus";
      focusSessionMinutes = null;
      remainingSeconds = getTimerMinutes("focus") * 60;
      applyTimerModeUI();
      saveTimerState();
      renderTimer();
      return;
    }
    // A focus timer is always reconciled from the server active-focus record
    // (or finished without leaderboard credit when the server has none).
    restoredPendingFocus = true;
    if (pending.serverSessionId) {
      serverFocusId = pending.serverSessionId;
      focusStartedAt = pending.focusStartedAt || null;
    }
    timerMode = "focus";
    focusSessionMinutes = pending.sessionMinutes != null ? pending.sessionMinutes : getTimerMinutes("focus");
    remainingSeconds = pending.remainingSeconds || focusSessionMinutes * 60;
    applyTimerModeUI();
    renderTimer();
    // Fetch the authoritative active-focus record even if the first /me
    // request happened before the clock was verified.
    verifyAuth();
    return;
  }
  stopTimer();
  resumeRestoredRunningTimer(pending, null);
}

function showToast(text, duration = 4200) {
  if (!appToast) return;
  if (toastTimer) clearTimeout(toastTimer);
  appToast.textContent = text;
  appToast.hidden = false;
  appToast.classList.remove("is-showing");
  void appToast.offsetWidth;
  appToast.classList.add("is-showing");
  toastTimer = setTimeout(() => {
    toastTimer = null;
    if (appToast) {
      appToast.hidden = true;
      appToast.classList.remove("is-showing");
    }
  }, duration);
}

function introSeenKey(username) {
  return INTRO_SEEN_PREFIX + String(username || "").trim().toLowerCase();
}

function hasSeenIntroVideo(username = auth.username) {
  const name = String(username || "").trim();
  if (!name) return false;
  try {
    return localStorage.getItem(introSeenKey(name)) === "1";
  } catch {
    return false;
  }
}

function markIntroVideoSeen(username = auth.username) {
  const name = String(username || "").trim();
  if (!name) return;
  try {
    localStorage.setItem(introSeenKey(name), "1");
  } catch {
    // ignore storage errors
  }
}

function needsIntroVideo() {
  return isLoggedIn() && !hasSeenIntroVideo(auth.username);
}

// ---- Plants and fruits ----
// Finishing a focus timer grows one of three plants, chosen by the focus length:
//   10-19 min -> apple plant, 20-39 min -> banana plant, 40+ min -> orange plant.
//   Focus sessions under 10 min do not grow any plant (they still add focus time).
// Each finished focus session upgrades that plant by 1. The plant has 3 visible
// growth levels (sprout, growing, almost ripe) and at 10/10 it turns into its
// fruit, which is kept forever in the farm basket. The plant then starts over.
const PLANT_TYPES = ["apple", "banana", "orange"];
const PLANT_MAX_UPGRADES = 10;
const APPLE_MIN_MINUTES = 10; // apple needs 10-19 min of focus; under 10 grows no plant

// Hand-drawn SVG plant art. Stage 0 = bare soil (the seed hole is drawn by CSS),
// 1 = sprout, 2 = young plant, 3 = full mature plant without any fruit,
// 4 = ripe with big fruit (only shown at the harvest moment).
function svgWrap(viewBox, body, className = "") {
  return `<svg${className ? ` class="${className}"` : ""} viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;
}

function plantArt(type, stage) {
  if (stage === 1) {
    if (type === "banana") {
      return `
        <path d="M60 112 C61 98 59 86 60 72" fill="none" stroke="#6aa64c" stroke-width="5" stroke-linecap="round"/>
        <path d="M60 94 C44 96 28 86 20 66 C40 64 55 76 60 94 Z" fill="#55b153"/>
        <path d="M60 88 C42 84 32 74 26 64 C42 66 54 74 60 88 Z" fill="#86d675" opacity=".55"/>
        <path d="M60 88 C76 90 92 80 100 60 C80 58 65 70 60 88 Z" fill="#4ca347"/>
        <path d="M60 80 C58 64 58 48 62 34 C72 48 72 66 60 80 Z" fill="#74c965"/>
        <path d="M62 78 C64 64 64 52 62 40" fill="none" stroke="#a7e490" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
    }
    if (type === "orange") {
      return `
        <path d="M60 112 C60 100 59 90 60 78" fill="none" stroke="#4f8f3d" stroke-width="5" stroke-linecap="round"/>
        <path d="M60 91 C48 94 34 88 28 72 C44 68 56 78 60 91 Z" fill="#2f8f4e"/>
        <path d="M60 85 C46 80 38 70 35 59 C49 61 58 70 60 85 Z" fill="#49ab62"/>
        <path d="M60 94 C73 95 87 87 93 70 C76 68 62 79 60 94 Z" fill="#277a43"/>
        <path d="M60 86 C71 82 79 75 83 67 C71 68 62 75 60 86 Z" fill="#5cc077" opacity=".55"/>
        <path d="M46 79 C50 75 55 75 58 79" fill="none" stroke="#9ee3ad" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;
    }
    return `
      <path d="M60 112 C61 100 59 90 59 78" fill="none" stroke="#5d9c3c" stroke-width="5" stroke-linecap="round"/>
      <path d="M59 90 C46 92 32 84 27 68 C44 66 57 75 59 90 Z" fill="#54b34b"/>
      <path d="M59 84 C44 82 36 74 31 65 C45 65 55 72 59 84 Z" fill="#79cf68" opacity=".55"/>
      <path d="M59 95 C72 96 86 88 91 72 C74 70 61 79 59 95 Z" fill="#3f9b45"/>
      <path d="M59 88 C72 85 80 78 85 69 C72 69 62 76 59 88 Z" fill="#70c762" opacity=".5"/>`;
  }

  if (stage === 2) {
    if (type === "banana") {
      return `
        <path d="M55 112 C57 98 56 86 59 74 L64 74 C65 86 64 98 65 112 Z" fill="#77a84a"/>
        <path d="M58 111 C59 98 59 88 60 76 L62 76 C63 88 63 98 62 111 Z" fill="#9cc96b" opacity=".7"/>
        <path d="M60 80 C42 82 24 70 16 48 C38 46 56 58 60 80 Z" fill="#52b14c"/>
        <path d="M60 72 C44 66 32 52 28 32 C46 38 58 52 60 72 Z" fill="#6dc75f"/>
        <path d="M61 78 C80 80 97 66 104 44 C82 44 65 56 61 78 Z" fill="#48a344"/>
        <path d="M61 70 C78 64 90 50 94 30 C76 36 64 50 61 70 Z" fill="#63bd56"/>
        <path d="M60 78 L16 48 M60 72 L30 36 M61 78 L102 46 M61 70 L92 34" fill="none" stroke="#2f7a3b" stroke-width="1.6" stroke-linecap="round" opacity=".35"/>`;
    }
    const trunk = `
        <path d="M55 112 C56 100 54 90 53 76 L67 76 C66 90 64 100 65 112 Z" fill="#82552f"/>
        <path d="M58 111 C59 98 58 88 58 78 L62 78 C62 90 63 100 62 111 Z" fill="#a47242" opacity=".7"/>`;
    if (type === "orange") {
      return trunk + `
        <ellipse cx="60" cy="58" rx="27" ry="25" fill="#237a43"/>
        <circle cx="40" cy="64" r="16" fill="#2f9554"/>
        <circle cx="80" cy="64" r="16" fill="#1f6d3c"/>
        <circle cx="60" cy="40" r="17" fill="#3aa85f"/>
        <ellipse cx="50" cy="52" rx="12" ry="10" fill="#55bd77" opacity=".5"/>
        <circle cx="72" cy="48" r="8" fill="#48b06c" opacity=".5"/>`;
    }
    return trunk + `
        <circle cx="60" cy="58" r="25" fill="#3f9c46"/>
        <circle cx="42" cy="64" r="17" fill="#52b653"/>
        <circle cx="78" cy="64" r="17" fill="#37903f"/>
        <circle cx="60" cy="42" r="17" fill="#66c65e"/>
        <circle cx="50" cy="52" r="12" fill="#74d06a" opacity=".55"/>
        <circle cx="72" cy="48" r="9" fill="#58bd55" opacity=".6"/>`;
  }

  if (stage === 3 || stage === 4) {
    const ripe = stage === 4;
    const glow = ripe ? `<circle cx="60" cy="58" r="56" fill="#ffe27a" opacity=".2"/>` : "";

    if (type === "banana") {
      const bananaPlant = `
        <path d="M53 112 C56 96 55 76 58 56 L64 56 C66 76 65 96 68 112 Z" fill="#7aa848"/>
        <path d="M57 110 C59 94 59 78 60 60 L62 60 C62 78 63 94 64 110 Z" fill="#a4cf72" opacity=".7"/>
        <path d="M60 74 C38 80 16 70 4 44 C28 42 52 52 60 74 Z" fill="#4ba847"/>
        <path d="M60 62 C42 54 24 36 18 12 C42 20 58 38 60 62 Z" fill="#66bf58"/>
        <path d="M62 74 C86 80 108 68 118 42 C94 42 70 52 62 74 Z" fill="#459f42"/>
        <path d="M62 60 C80 52 98 34 104 10 C80 20 64 38 62 60 Z" fill="#5eb652"/>
        <path d="M61 56 C54 42 52 24 60 4 C68 24 66 42 61 56 Z" fill="#7fd06c"/>
        <path d="M60 74 L4 44 M60 62 L18 12 M62 74 L118 42 M62 60 L104 10 M61 56 L60 4" fill="none" stroke="#2b723b" stroke-width="1.6" stroke-linecap="round" opacity=".3"/>
        <path d="M61 58 C55 64 54 74 60 84 C66 74 66 64 61 58 Z" fill="#8e4a7c"/>
        <path d="M61 60 C58 66 58 72 60 78" fill="none" stroke="#c17bb0" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
      if (!ripe) return bananaPlant;
      const bunch = `
        <g fill="none" stroke-linecap="round">
          <path d="M50 58 Q48 82 78 82" stroke="#a87800" stroke-width="12"/>
          <path d="M50 58 Q48 82 78 82" stroke="#ffd83d" stroke-width="9"/>
          <path d="M62 60 Q64 84 92 80" stroke="#a87800" stroke-width="12"/>
          <path d="M62 60 Q64 84 92 80" stroke="#ffe45c" stroke-width="9"/>
          <path d="M40 62 Q36 80 64 90" stroke="#a87800" stroke-width="12"/>
          <path d="M40 62 Q36 80 64 90" stroke="#ffd233" stroke-width="9"/>
        </g>
        <path d="M46 55 C54 54 66 56 74 60" fill="none" stroke="#6d4c1e" stroke-width="5" stroke-linecap="round"/>`;
      return glow + bananaPlant + bunch;
    }

    const trunk = `
        <path d="M51 112 C54 100 54 88 52 74 L68 74 C66 88 66 100 69 112 Z" fill="#7c4f2a"/>
        <path d="M56 111 C57 98 57 88 57 78 L61 78 C61 90 63 100 62 111 Z" fill="#9e6c3e" opacity=".7"/>
        <path d="M55 86 C46 82 38 76 32 68" fill="none" stroke="#7c4f2a" stroke-width="6" stroke-linecap="round"/>
        <path d="M65 84 C74 80 82 74 88 66" fill="none" stroke="#7c4f2a" stroke-width="6" stroke-linecap="round"/>`;
    const isOrange = type === "orange";
    const canopy = isOrange
      ? `
        <circle cx="60" cy="52" r="31" fill="#1f7640"/>
        <circle cx="32" cy="62" r="20" fill="#2b8e4f"/>
        <circle cx="88" cy="62" r="20" fill="#1b6a3a"/>
        <circle cx="42" cy="37" r="21" fill="#35a15b"/>
        <circle cx="78" cy="37" r="21" fill="#28874b"/>
        <circle cx="60" cy="70" r="22" fill="#257f46"/>
        <ellipse cx="48" cy="44" rx="14" ry="11" fill="#5cbd7b" opacity=".5"/>
        <circle cx="72" cy="56" r="9" fill="#4ab06b" opacity=".45"/>
        <circle cx="36" cy="46" r="2" fill="#fff8e6"/>
        <circle cx="50" cy="31" r="2" fill="#fff8e6"/>
        <circle cx="66" cy="34" r="1.8" fill="#fff8e6"/>
        <circle cx="84" cy="48" r="2" fill="#fff8e6"/>
        <circle cx="44" cy="60" r="1.8" fill="#fff8e6"/>
        <circle cx="72" cy="68" r="2" fill="#fff8e6"/>
        <circle cx="57" cy="46" r="1.8" fill="#fff8e6"/>`
      : `
        <circle cx="60" cy="54" r="32" fill="#3b9a43"/>
        <circle cx="32" cy="62" r="20" fill="#4eb454"/>
        <circle cx="88" cy="62" r="20" fill="#348c3d"/>
        <circle cx="42" cy="38" r="21" fill="#5bc25c"/>
        <circle cx="78" cy="38" r="21" fill="#47ad4e"/>
        <circle cx="60" cy="72" r="22" fill="#43a64a"/>
        <circle cx="50" cy="46" r="12" fill="#79d370" opacity=".6"/>
        <circle cx="72" cy="58" r="10" fill="#63c35f" opacity=".55"/>
        <circle cx="38" cy="42" r="2" fill="#fff7e0"/>
        <circle cx="52" cy="31" r="2" fill="#ffe6ea"/>
        <circle cx="66" cy="34" r="1.8" fill="#fff7e0"/>
        <circle cx="82" cy="46" r="2" fill="#ffe6ea"/>
        <circle cx="46" cy="58" r="1.8" fill="#fff7e0"/>
        <circle cx="70" cy="64" r="2" fill="#ffe6ea"/>`;
    if (!ripe) return trunk + canopy;

    const fruit = isOrange
      ? `<g>
          <circle cx="40" cy="50" r="9" fill="#f28c1f"/><circle cx="37.6" cy="47.4" r="2.8" fill="#ffc56b"/>
          <circle cx="60" cy="39" r="9" fill="#f59a23"/><circle cx="57.6" cy="36.4" r="2.8" fill="#ffc56b"/>
          <circle cx="79" cy="49" r="9" fill="#f28c1f"/><circle cx="76.6" cy="46.4" r="2.8" fill="#ffc56b"/>
          <circle cx="36" cy="66" r="9" fill="#f59a23"/><circle cx="33.6" cy="63.4" r="2.8" fill="#ffc56b"/>
          <circle cx="58" cy="67" r="9" fill="#f28c1f"/><circle cx="55.6" cy="64.4" r="2.8" fill="#ffc56b"/>
          <circle cx="80" cy="66" r="9" fill="#f59a23"/><circle cx="77.6" cy="63.4" r="2.8" fill="#ffc56b"/>
          <path d="M60 32 C62 28 66 27 69 28 C67 32 63 33 60 32 Z" fill="#3f9c43"/>
        </g>`
      : `<g>
          <circle cx="40" cy="50" r="9" fill="#e2463f"/><circle cx="37.6" cy="47.4" r="2.8" fill="#ff9a8c"/>
          <circle cx="60" cy="39" r="9" fill="#ea524a"/><circle cx="57.6" cy="36.4" r="2.8" fill="#ff9a8c"/>
          <circle cx="79" cy="49" r="9" fill="#e2463f"/><circle cx="76.6" cy="46.4" r="2.8" fill="#ff9a8c"/>
          <circle cx="36" cy="66" r="9" fill="#ea524a"/><circle cx="33.6" cy="63.4" r="2.8" fill="#ff9a8c"/>
          <circle cx="58" cy="67" r="9" fill="#e2463f"/><circle cx="55.6" cy="64.4" r="2.8" fill="#ff9a8c"/>
          <circle cx="80" cy="66" r="9" fill="#ea524a"/><circle cx="77.6" cy="63.4" r="2.8" fill="#ff9a8c"/>
          <path d="M60 32 C62 28 66 27 69 28 C67 32 63 33 60 32 Z" fill="#3f9c43"/>
        </g>`;
    return glow + trunk + canopy + fruit;
  }

  return "";
}

function plantSvg(type, stage) {
  const art = plantArt(type, stage);
  return art ? svgWrap("0 0 120 120", art) : "";
}

function soilSvg() {
  return svgWrap(
    "0 0 32 24",
    `<ellipse cx="16" cy="15" rx="13" ry="7" fill="#c9a678"/><ellipse cx="16" cy="13" rx="11" ry="5.5" fill="#e0bf92"/><ellipse cx="16" cy="13" rx="2.8" ry="1.3" fill="#8a6839"/>`
  );
}

// Fruit icons for the basket (drawn, not emoji, so they stay crisp and match the garden).
function fruitSvg(type) {
  if (type === "banana") {
    return svgWrap(
      "0 0 32 32",
      `<path d="M6 8 C6 19 13 26 26 24 C21 21 15 16 13 8 C11 6 7 6 6 8 Z" fill="#ffd43b"/>
       <path d="M9 10 C12 18 17 21 24 22" fill="none" stroke="#dfa400" stroke-width="1.8" stroke-linecap="round"/>
       <path d="M6 8 C7 6 10 6 12 8 L11 10 C9 9 7 9 6 8 Z" fill="#8a5a2b"/>`
    );
  }
  if (type === "orange") {
    return svgWrap(
      "0 0 32 32",
      `<circle cx="16" cy="19" r="11" fill="#f59a23"/>
       <path d="M9 15 C11 11 15 10 19 11" fill="none" stroke="#ffc56b" stroke-width="2.4" stroke-linecap="round"/>
       <path d="M16 8 C19 4 24 4 26 6 C23 9 19 9 16 8 Z" fill="#3fa34d"/>
       <circle cx="16" cy="8" r="1.5" fill="#7a4a21"/>`
    );
  }
  return svgWrap(
    "0 0 32 32",
    `<path d="M16 10 C10 6 4 10 4 17 C4 25 10 30 16 28 C22 30 28 25 28 17 C28 10 22 6 16 10 Z" fill="#e8504a"/>
     <path d="M8 13 C10 10 14 10 16 12" fill="none" stroke="#ff9b86" stroke-width="2" stroke-linecap="round"/>
     <path d="M16 10 C16 7 17 5 20 4" fill="none" stroke="#7a4a21" stroke-width="2.4" stroke-linecap="round"/>
     <path d="M18 6 C21 3 25 4 26 5 C24 8 20 8 18 6 Z" fill="#4caf50"/>`
  );
}

// Fill small plant icons used in the onboarding guide (static HTML placeholders).
function paintGuideIcons() {
  document.querySelectorAll("[data-plant-icon]").forEach((el) => {
    const type = el.dataset.plantIcon;
    const stage = Number(el.dataset.plantStage) || 3;
    if (!PLANT_TYPES.includes(type)) return;
    el.innerHTML = plantSvg(type, stage);
  });
}

// ---- Characters ----
// Two hand-drawn farm companions: Milo (male) and Perla (female). The chosen
// character lives in `farm.character` and appears in the farm scene, the farm
// header switch and the first onboarding step. Art uses the same flat vector
// style as the plants, so it stays crisp on every screen and in the dark theme.
function characterSvg(type) {
  const shadow = `<ellipse cx="60" cy="131" rx="30" ry="6.5" fill="#203c1c" opacity=".22"/>`;

  if (type === "owl") {
    const art = `
      <path d="M34 28 L40 12 L52 24 Z" fill="#b9773e"/>
      <path d="M86 28 L80 12 L68 24 Z" fill="#b9773e"/>
      <ellipse cx="60" cy="78" rx="34" ry="42" fill="#c98a4e"/>
      <ellipse cx="60" cy="86" rx="23" ry="28" fill="#f4dfbd"/>
      <path d="M30 68 Q18 84 28 100 Q36 96 38 82 Z" fill="#a86a35"/>
      <path d="M90 68 Q102 84 92 100 Q84 96 82 82 Z" fill="#a86a35"/>
      <circle cx="46" cy="58" r="14" fill="#fff8e8"/>
      <circle cx="74" cy="58" r="14" fill="#fff8e8"/>
      <circle cx="47" cy="59" r="7" fill="#2b2430"/>
      <circle cx="73" cy="59" r="7" fill="#2b2430"/>
      <circle cx="44.5" cy="56.5" r="2.2" fill="#fff"/>
      <circle cx="70.5" cy="56.5" r="2.2" fill="#fff"/>
      <path d="M55 68 L60 77 L65 68 Z" fill="#f2a23a"/>
      <path d="M46 92 Q60 101 74 92 Q60 96 46 92 Z" fill="#e8b04f" opacity=".7"/>
      <path d="M48 116 L44 124 M48 116 L50 124 M72 116 L68 124 M72 116 L76 124" fill="none" stroke="#e8962f" stroke-width="4" stroke-linecap="round"/>
      <path d="M60 38 C55 30 48 30 44 34 C50 32 55 38 60 46 C65 38 70 32 76 34 C72 30 65 30 60 38 Z" fill="#f4dfbd" opacity=".8"/>
      <path d="M58 100 C58 108 56 114 53 120 M62 100 C62 108 64 114 67 120" fill="none" stroke="#dba25c" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`;
    return svgWrap("0 0 120 140", `${shadow}<g class="character-body">${art}</g>`, "character-svg");
  }

  if (type === "cat") {
    const art = `
      <path d="M78 104 Q102 102 100 82 Q98 70 88 76 Q92 86 84 92" fill="none" stroke="#8f8a97" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="60" cy="92" rx="27" ry="29" fill="#b9b4c2"/>
      <ellipse cx="60" cy="97" rx="16" ry="19" fill="#f4eef7"/>
      <rect x="43" y="112" width="12" height="13" rx="5" fill="#a39dac"/>
      <rect x="65" y="112" width="12" height="13" rx="5" fill="#a39dac"/>
      <path d="M31 46 L32 19 L52 35 Z" fill="#b9b4c2"/>
      <path d="M89 46 L88 19 L68 35 Z" fill="#b9b4c2"/>
      <path d="M36 42 L37 27 L47 36 Z" fill="#f4b9c6"/>
      <path d="M84 42 L83 27 L73 36 Z" fill="#f4b9c6"/>
      <circle cx="60" cy="58" r="30" fill="#c5c0ce"/>
      <path d="M42 48 Q46 53 50 49 M78 48 Q74 53 70 49" fill="none" stroke="#8f8a97" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="48" cy="60" r="4.4" fill="#2b2430"/>
      <circle cx="72" cy="60" r="4.4" fill="#2b2430"/>
      <circle cx="46.8" cy="58.8" r="1.4" fill="#fff"/>
      <circle cx="70.8" cy="58.8" r="1.4" fill="#fff"/>
      <path d="M57 68 L60 72 L63 68 Z" fill="#f08fa2"/>
      <path d="M60 72 Q55 78 50 75 M60 72 Q65 78 70 75" fill="none" stroke="#6f6578" stroke-width="2" stroke-linecap="round"/>
      <path d="M28 65 L42 68 M29 73 L43 73 M92 65 L78 68 M91 73 L77 73" fill="none" stroke="#6f6578" stroke-width="1.7" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="42" cy="71" rx="4.5" ry="2.6" fill="#f4b9c6" opacity=".55"/>
      <ellipse cx="78" cy="71" rx="4.5" ry="2.6" fill="#f4b9c6" opacity=".55"/>
      <path d="M36 94 Q30 98 34 104 M84 94 Q90 98 86 104" fill="none" stroke="#8f8a97" stroke-width="2.2" stroke-linecap="round"/>`;
    return svgWrap("0 0 120 140", `${shadow}<g class="character-body">${art}</g>`, "character-svg");
  }

  if (type === "female") {
    const art = `
      <path d="M33 50 C29 24 44 13 60 13 C77 13 92 25 88 50 L92 86 C89 95 79 95 77 85 L43 85 C41 95 31 95 28 86 Z" fill="#4a2d5c"/>
      <rect x="49" y="104" width="9" height="21" rx="4.5" fill="#f6c49a"/>
      <rect x="62" y="104" width="9" height="21" rx="4.5" fill="#f6c49a"/>
      <rect x="45" y="121" width="16" height="9" rx="4.5" fill="#7c4a2d"/>
      <rect x="59" y="121" width="16" height="9" rx="4.5" fill="#7c4a2d"/>
      <path d="M46 72 Q60 65 74 72 L86 114 Q60 122 34 114 Z" fill="#3d9c8a"/>
      <path d="M50 71 Q60 83 70 71 L75 73 Q60 90 45 73 Z" fill="#fff8ec"/>
      <rect x="43" y="89" width="34" height="6" rx="3" fill="#ffd166"/>
      <path d="M60 97 V86" fill="none" stroke="#3f8f46" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M60 92 Q51 91 47 82 Q57 82 60 92 Z" fill="#5cc06a"/>
      <path d="M60 89 Q69 88 73 79 Q63 80 60 89 Z" fill="#74cf7c"/>
      <rect x="44" y="96" width="32" height="7" rx="3.5" fill="#dd8f5c"/>
      <path d="M47 103 H73 L69 116 Q60 120 51 116 Z" fill="#c97b4a"/>
      <path d="M46 77 Q36 88 43 97" fill="none" stroke="#3d9c8a" stroke-width="10" stroke-linecap="round"/>
      <path d="M74 77 Q84 88 77 97" fill="none" stroke="#3d9c8a" stroke-width="10" stroke-linecap="round"/>
      <circle cx="44" cy="98" r="5.4" fill="#f6c49a"/>
      <circle cx="76" cy="98" r="5.4" fill="#f6c49a"/>
      <rect x="55" y="62" width="10" height="11" rx="4.5" fill="#e8ad7d"/>
      <circle cx="36" cy="50" r="4.5" fill="#f6c49a"/>
      <circle cx="84" cy="50" r="4.5" fill="#f6c49a"/>
      <circle cx="60" cy="48" r="24" fill="#f6c49a"/>
      <path d="M35 48 C33 24 46 15 62 16 C79 17 88 29 85 48 C82 38 77 32 70 30 C64 38 52 40 42 36 C39 39 37 43 35 48 Z" fill="#4a2d5c"/>
      <path d="M35 44 Q30 62 36 78 Q40 66 40 52 Z" fill="#4a2d5c"/>
      <path d="M85 44 Q90 62 84 78 Q80 66 80 52 Z" fill="#4a2d5c"/>
      <g transform="translate(78 27)">
        <circle cx="0" cy="-4.2" r="3.1" fill="#ffd166"/><circle cx="4" cy="-1.3" r="3.1" fill="#ffd166"/>
        <circle cx="2.5" cy="3.4" r="3.1" fill="#ffd166"/><circle cx="-2.5" cy="3.4" r="3.1" fill="#ffd166"/>
        <circle cx="-4" cy="-1.3" r="3.1" fill="#ffd166"/><circle cx="0" cy="0" r="2.1" fill="#fff3c4"/>
      </g>
      <circle cx="51" cy="50" r="2.9" fill="#2b2430"/>
      <circle cx="69" cy="50" r="2.9" fill="#2b2430"/>
      <circle cx="50.1" cy="49.1" r="0.95" fill="#fff"/>
      <circle cx="68.1" cy="49.1" r="0.95" fill="#fff"/>
      <path d="M46 48 L43 46.8 M46 51.2 L43 52 M74 48 L77 46.8 M74 51.2 L77 52" fill="none" stroke="#2b2430" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M54 59 Q60 64.5 66 59" fill="none" stroke="#8a4b32" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="44" cy="57" rx="4" ry="2.4" fill="#f2907c" opacity=".5"/>
      <ellipse cx="76" cy="57" rx="4" ry="2.4" fill="#f2907c" opacity=".5"/>`;
    return svgWrap("0 0 120 140", `${shadow}<g class="character-body">${art}</g>`, "character-svg");
  }

  const art = `
    <rect x="46" y="100" width="12" height="27" rx="5.5" fill="#2f6f6a"/>
    <rect x="62" y="100" width="12" height="27" rx="5.5" fill="#2f6f6a"/>
    <rect x="43" y="121" width="17" height="9" rx="4.5" fill="#7c4a2d"/>
    <rect x="60" y="121" width="17" height="9" rx="4.5" fill="#7c4a2d"/>
    <ellipse cx="60" cy="72" rx="18" ry="6.5" fill="#d98a26"/>
    <path d="M44 72 Q60 63 76 72 L82 104 Q60 112 38 104 Z" fill="#f0a43a"/>
    <path d="M48 95 Q60 100 72 95 L70 104 Q60 107 50 104 Z" fill="#d98a26" opacity=".8"/>
    <path d="M60 76 V100" fill="none" stroke="#c47a1c" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M44 76 Q34 88 35 100" fill="none" stroke="#f0a43a" stroke-width="11" stroke-linecap="round"/>
    <path d="M76 76 Q86 88 86 100" fill="none" stroke="#f0a43a" stroke-width="11" stroke-linecap="round"/>
    <circle cx="35" cy="103" r="5.4" fill="#f4bf93"/>
    <g transform="rotate(-8 86 106)">
      <rect x="78" y="95" width="17" height="23" rx="3" fill="#3f9e8e"/>
      <rect x="78" y="95" width="17" height="23" rx="3" fill="none" stroke="#2a7367" stroke-width="1.5"/>
      <path d="M81 100 H92 M81 104 H89" stroke="#fff8ec" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
    </g>
    <circle cx="86" cy="104" r="5.4" fill="#f4bf93"/>
    <rect x="55" y="62" width="10" height="11" rx="4.5" fill="#e8ad7d"/>
    <circle cx="36" cy="50" r="4.5" fill="#f6c49a"/>
    <circle cx="84" cy="50" r="4.5" fill="#f6c49a"/>
    <circle cx="60" cy="48" r="24" fill="#f6c49a"/>
    <path d="M35 47 C33 24 47 15 62 16 C78 17 87 29 85 47 C82 38 77 33 71 31 C62 39 47 39 41 35 C39 38 37 42 35 47 Z" fill="#3a2c2c"/>
    <path d="M62 17 Q67 10 75 13 Q70 17 69 22 Z" fill="#3a2c2c"/>
    <circle cx="51" cy="50" r="2.8" fill="#2b2430"/>
    <circle cx="69" cy="50" r="2.8" fill="#2b2430"/>
    <circle cx="50.1" cy="49.1" r="0.9" fill="#fff"/>
    <circle cx="68.1" cy="49.1" r="0.9" fill="#fff"/>
    <path d="M46 45.5 Q50 43.8 54 45.5 M66 45.5 Q70 43.8 74 45.5" fill="none" stroke="#3a2c2c" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M53 59 Q60 65 67 59" fill="none" stroke="#8a4b32" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="44" cy="57" rx="4" ry="2.4" fill="#f2907c" opacity=".5"/>
    <ellipse cx="76" cy="57" rx="4" ry="2.4" fill="#f2907c" opacity=".5"/>`;
  return svgWrap("0 0 120 140", `${shadow}<g class="character-body">${art}</g>`, "character-svg");
}

function paintCharacterArt() {
  document.querySelectorAll("[data-character-art]").forEach((el) => {
    const type = el.dataset.characterArt;
    if (CHARACTERS.includes(type)) el.innerHTML = characterSvg(type);
  });
}

function plantTypeForMinutes(minutes) {
  const n = Number(minutes);
  if (!Number.isFinite(n) || n < APPLE_MIN_MINUTES) return null;
  if (n < 20) return "apple";
  if (n < 40) return "banana";
  return "orange";
}

function plantLevelFor(upgrades) {
  if (upgrades >= 7) return 3;
  if (upgrades >= 4) return 2;
  if (upgrades >= 1) return 1;
  return 0;
}

function freshCounts() {
  const counts = {};
  PLANT_TYPES.forEach((type) => {
    counts[type] = 0;
  });
  return counts;
}

// ---- DOM references ----
const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const dueInput = document.getElementById("due-input");
const list = document.getElementById("task-list");
const emptyMessage = document.getElementById("empty-message");
const countEl = document.getElementById("task-count");
const clearBtn = document.getElementById("clear-completed");
const taskError = document.getElementById("task-error");
const topicButtons = document.querySelectorAll(".topic");
const todayTabs = document.getElementById("today-tabs");
const todayTabButtons = document.querySelectorAll(".today-tab");
const tabCountEls = document.querySelectorAll("[data-tab-count]");

const farmTitleEl = document.getElementById("farm-title");
const farmPlotsEl = document.getElementById("farm-plots");
const farmGardenEl = document.getElementById("farm-garden");
const farmWaterBtn = document.getElementById("farm-water");
const waterStatusEl = document.getElementById("water-status");
const farmScene = document.getElementById("farm-scene");
const farmSeasonEl = document.getElementById("farm-season");
const farmSun = document.getElementById("farm-sun");
const farmMoon = document.getElementById("farm-moon");
const farmGlow = document.getElementById("farm-glow");
const farmCountEl = document.getElementById("farm-count");
const farmNextEl = document.getElementById("farm-next");
const plantCardsEl = document.getElementById("plant-cards");
const fruitBasketEl = document.getElementById("fruit-basket");
const soundToggle = document.getElementById("sound-toggle");
const songBtns = document.querySelectorAll(".song-btn");
const songsHint = document.getElementById("songs-hint");

const onboardingEl = document.getElementById("onboarding");
const onboardingSteps = document.querySelectorAll(".onboarding-step");
const farmNameForm = document.getElementById("farm-name-form");
const farmNameInput = document.getElementById("farm-name-input");
const soundChoiceBtns = document.querySelectorAll(".sound-choice");
const soundContinueBtn = document.getElementById("sound-continue");
const introFarmName = document.getElementById("intro-farm-name");
const introDoneBtn = document.getElementById("intro-done");

const timerPanel = document.getElementById("timer-panel");
const timerDisplay = document.getElementById("timer-display");
const timerToggle = document.getElementById("timer-toggle");
const timerReset = document.getElementById("timer-reset");
const timerProgress = document.getElementById("timer-progress");
const timerModeLabel = document.getElementById("timer-mode-label");
const modeButtons = document.querySelectorAll(".mode-btn");
const focusModeBtn = document.getElementById("focus-mode-btn");
const breakModeBtn = document.getElementById("break-mode-btn");
const focusMinutesInput = document.getElementById("focus-minutes");
const breakMinutesInput = document.getElementById("break-minutes");

const topbarEl = document.querySelector(".topbar");
const mainEl = document.querySelector("main.layout");
const offlineBanner = document.getElementById("offline-banner");
const timerNotice = document.getElementById("timer-notice");
const timerNoticeIcon = document.getElementById("timer-notice-icon");
const timerNoticeTitle = document.getElementById("timer-notice-title");
const timerNoticeText = document.getElementById("timer-notice-text");
const timerNoticeFarm = document.getElementById("timer-notice-farm");
const timerNoticeClose = document.getElementById("timer-notice-close");

const streakCard = document.getElementById("streak-card");
const streakValue = document.getElementById("streak-value");
const streakHint = document.getElementById("streak-hint");
const streakBestEl = document.getElementById("streak-best");
const streakProgress = document.getElementById("streak-progress");
const streakProgressFill = document.getElementById("streak-progress-fill");

const themeButtons = document.querySelectorAll(".theme-btn");
const skyStatus = document.getElementById("sky-status");
const skyIcon = document.getElementById("sky-icon");
const skyLabel = document.getElementById("sky-label");
const skyClock = document.getElementById("sky-clock");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');

const langButtons = document.querySelectorAll(".lang-btn");
const languageGate = document.getElementById("language-gate");
const gateButtons = document.querySelectorAll("[data-gate-lang]");
const characterChoiceBtns = document.querySelectorAll("[data-character-choice]");
const companionEl = document.getElementById("farm-companion");
const companionArtEl = document.getElementById("companion-art");
const companionBubbleEl = document.getElementById("companion-bubble");

const appMenu = document.getElementById("app-menu");
const menuOpenBtn = document.getElementById("menu-open");
const menuCloseBtn = document.getElementById("menu-close");
const achievementsModal = document.getElementById("achievements-modal");
const achievementsOpenBtn = document.getElementById("achievements-open");
const achievementsCloseBtn = document.getElementById("achievements-close");
const shopModal = document.getElementById("shop-modal");
const shopOpenBtn = document.getElementById("shop-open");
const shopCloseBtn = document.getElementById("shop-close");
const resetDataBtn = document.getElementById("reset-data");

const boardTabs = document.querySelectorAll(".board-tab");
const boardListEl = document.getElementById("board-list");
const boardMeEl = document.getElementById("board-me");
const accountNameEl = document.getElementById("account-name");
const authLogoutBtn = document.getElementById("auth-logout");
const authLogoutOthersBtn = document.getElementById("auth-logout-others");
const accountMessageEl = document.getElementById("account-message");
const changePasswordPanel = document.getElementById("change-password-panel");
const changePasswordForm = document.getElementById("change-password-form");
const currentPasswordInput = document.getElementById("current-password");
const newPasswordInput = document.getElementById("new-password");
const confirmNewPasswordInput = document.getElementById("confirm-new-password");
const changePasswordMessageEl = document.getElementById("change-password-message");
const changePasswordSubmitBtn = document.getElementById("change-password-submit");
const deleteAccountPanel = document.getElementById("delete-account-panel");
const deleteAccountForm = document.getElementById("delete-account-form");
const deleteAccountPasswordInput = document.getElementById("delete-account-password");
const deleteAccountMessageEl = document.getElementById("delete-account-message");
const deleteAccountSubmitBtn = document.getElementById("delete-account-submit");
const authGate = document.getElementById("auth-gate");
const authTitleEl = document.getElementById("auth-title");
const authCopyEl = document.getElementById("auth-copy");
const authTabs = document.querySelectorAll(".auth-tab");
const authForm = document.getElementById("auth-form");
const authUsernameInput = document.getElementById("auth-username");
const authPasswordInput = document.getElementById("auth-password");
const authConfirmField = document.getElementById("auth-confirm-field");
const authConfirmInput = document.getElementById("auth-confirm");
const authPasswordToggle = document.getElementById("auth-password-toggle");
const authErrorEl = document.getElementById("auth-error");
const authNoticeEl = document.getElementById("auth-notice");
const authSubmitBtn = document.getElementById("auth-submit");
const introVideoGate = document.getElementById("intro-video-gate");
const introVideoEl = document.getElementById("intro-video");
const introVideoStatusEl = document.getElementById("intro-video-status");
const introVideoErrorEl = document.getElementById("intro-video-error");
const introVideoRetryBtn = document.getElementById("intro-video-retry");
const introVideoContinueBtn = document.getElementById("intro-video-continue");
const introReplayBtn = document.getElementById("intro-replay-btn");
const introMuteBtn = document.getElementById("intro-mute");
const introCaptionsBtn = document.getElementById("intro-captions");
const introSkipBtn = document.getElementById("intro-video-skip");
const appToast = document.getElementById("app-toast");
const clockWarning = document.getElementById("clock-warning");
const clockWarningClose = document.getElementById("clock-warning-close");
const authRecoveryField = document.getElementById("auth-recovery-field");
const authRecoveryInput = document.getElementById("auth-recovery");
const authPasswordStrengthEl = document.getElementById("auth-password-strength");
const changePasswordStrengthEl = document.getElementById("change-password-strength");
const recoveryPanel = document.getElementById("recovery-panel");
const recoveryCodeEl = document.getElementById("recovery-code");
const copyRecoveryBtn = document.getElementById("copy-recovery-btn");
const regenRecoveryForm = document.getElementById("regen-recovery-form");
const regenRecoveryPasswordInput = document.getElementById("regen-recovery-password");
const regenRecoveryMessageEl = document.getElementById("regen-recovery-message");
const regenRecoverySubmitBtn = document.getElementById("regen-recovery-submit");
const authLogoutEverywhereBtn = document.getElementById("auth-logout-everywhere");
const boardCountrySelect = document.getElementById("board-country");
const boardFriendsOnlyInput = document.getElementById("board-friends-only");
const friendInput = document.getElementById("friend-input");
const friendAddBtn = document.getElementById("friend-add");
const friendListEl = document.getElementById("friend-list");
const profileCardEl = document.getElementById("profile-card");
const statsSummaryEl = document.getElementById("stats-summary");
const statsChartEl = document.getElementById("stats-chart");
const achievementsListEl = document.getElementById("achievements-list");
const shopItemsEl = document.getElementById("shop-items");
const farmDecorEl = document.getElementById("farm-decor");
const skipIntroToggle = document.getElementById("skip-intro-toggle");
const cacheIntroToggle = document.getElementById("cache-intro-toggle");
const notifyToggle = document.getElementById("notify-toggle");
const syncStatusEl = document.getElementById("sync-status");
const syncNowBtn = document.getElementById("sync-now-btn");
const passkeysPanel = document.getElementById("passkeys-panel");
const passkeyListEl = document.getElementById("passkey-list");
const passkeyEmptyEl = document.getElementById("passkey-empty");
const passkeyMessageEl = document.getElementById("passkey-message");
const passkeyAddForm = document.getElementById("passkey-add-form");
const passkeyNameInput = document.getElementById("passkey-name");
const passkeyAddBtn = document.getElementById("passkey-add-btn");
const passkeyLoginBtn = document.getElementById("passkey-login-btn");
const passkeyLoginWrap = document.getElementById("auth-passkey-wrap");
const pushToggle = document.getElementById("push-toggle");
const pushRemindersToggle = document.getElementById("push-reminders-toggle");
const pushReminderTime = document.getElementById("push-reminder-time");
const pushTestBtn = document.getElementById("push-test-btn");
const pushStatusEl = document.getElementById("push-status");
const pushOptionsEl = document.getElementById("push-options");
const exportDataBtn = document.getElementById("export-data-btn");
const importDataInput = document.getElementById("import-data-input");
const restoreFarmBtn = document.getElementById("restore-farm-btn");
const installAppBtn = document.getElementById("install-app-btn");
const accentButtons = document.querySelectorAll(".accent-btn");

// ---- State ----
// Each task looks like:
// { id: "abc123", text: "Buy milk", done: false, due: "2026-12-31" | null, created: "2026-12-29" }
// `created` is the day the task was added: an unfinished today-task rolls into
// Delayed the next day, and `due` is only set for tasks added in Upcoming.
let tasks = loadTasks();
let currentTopic = "today"; // "today" | "upcoming" | "delayed"
let todayFilter = "active"; // "active" | "done" (the two sub-topics inside Today)
let taskErrorKey = null; // translation key of the visible form error, or null
let lastRenderedDay = null; // lets the 10s refresh move tasks when the day changes
let editingId = null; // id of the task being edited right now, or null
let editBlurTimer = null; // deferred save after the edit field loses focus
let farm = loadFarm(); // { name, sound, soundOn, character, onboarded, plants, fruits, streak, wateredOn, decor }
let stats = loadStats(); // local daily focus history, achievements and care counters
let settings = loadSettings(); // { themeMode, accent, focus, break, lang, notifications, ... }

let timerMode = "focus"; // "focus" | "break"
let remainingSeconds = getTimerMinutes("focus") * 60;
let timerId = null;
let timerEndAt = null; // real timestamp (ms) when the running timer reaches 0
let focusSessionMinutes = null; // planned minutes of the current focus session (null outside focus)
let noticeFinishedMode = null; // "focus" | "break" while the finish notice is visible
let noticeHarvest = null; // { type, harvested, upgrades } for the farm line in the notice
let noticeTimeoutId = null;
let menuResetArmed = false; // first click on "Reset everything" only arms the button
let menuResetTimer = null;

let auth = loadAuth(); // { token, username } for the required account
let authMode = defaultAuthMode(); // "signup" | "login"
let authBusy = false; // true while a signup/login request is on its way
let authErrorKey = ""; // translation key shown on the account gate
let authNoticeKey = ""; // status line shown on the account gate (e.g. account deleted)
let authPasswordVisible = false; // true while the password fields show plain text
let authRequestId = 0; // ignores replies from an older login / before a reset
let accountBusy = ""; // "logoutAll" | "changePassword" | "deleteAccount" while a request runs
let accountMessage = null; // { key, error } under the account buttons
let changePasswordMessage = null; // { key, error } inside the change-password form
let deleteAccountMessage = null; // { key, error } inside the delete-account form
let boardRange = "week"; // "week" | "month" | "year" | "all"
let boardCountry = ""; // country code filter, "" = all countries
let boardFriendsOnly = false;
let friends = [];
let boardState = "idle"; // "idle" | "loading" | "loaded" | "error"
let boardErrorKey = "leaderboard.error"; // which error text to show in the "error" state
let boardData = null;
let boardRequestId = 0; // ignores replies from an older request / before a reset
let profileRequestId = 0;
let pendingFlush = null; // promise while queued sessions are being sent
let syncBatchCount = 0; // sessions credited during the current flush run
let syncFailedToastShown = false;
let pendingSessions = auth.token ? loadPendingSessions(auth.username) : []; // unsent focus sessions for the logged-in account
let editDeletePointer = false; // pointer is pressing the delete button while editing
let lastOverlayRoot = null; // lets us move focus when a dialog/gate opens
let introReplay = false; // true while replaying from the menu after watching
let introEnded = false; // true after the current video reached its end
let introLoaded = false; // true once the current video has metadata
let introError = false; // true when the current video failed to load
let introSourceLang = ""; // language of the video src currently loaded
let introMuted = false;
let introCaptionsOn = true;
let introProgressApplied = false;
let introProgressSavedAt = 0;
let lastKnownIntroLang = "";
let toastTimer = null;
let deferredInstallPrompt = null;
let serverFocusId = null; // session id registered with /focus/start for the running focus timer
let focusStartedAt = null; // trusted timestamp when the current focus period started
let focusServerPaused = false; // server active_focus row is currently paused
let focusPausePromise = null; // in-flight /focus/pause request (ordered before resume)
let myCountry = ""; // country code from the server for this account
let clockWarningDismissed = false;
let regenRecoveryMessage = null;
let farmBackupTimer = null;
let scrollSaveTimer = null;
let applyingImportedData = false;
const reportedErrors = new Map();
let clockVerifiedThisSession = false;
let deferredRestore = null; // restored running timer waiting for server time
let restoredPendingFocus = false; // focus timer waiting for /me reconciliation
let focusServerPending = false; // /focus/start request in flight
let focusStartRequestId = 0;
let boardHistory = []; // remembers rank before a sync for rank-up toasts
let lastRankShown = null;
let syncToastTimer = null;
let currentProfile = null;
let profileRequestSeq = 0;
let installPromptEvent = null;
let statsRenderQueued = false;
let syncTimer = null; // debounce timer for automatic cross-device sync
let syncInFlight = null; // promise while /sync is running
let syncAgain = false; // another local change arrived during a sync run
let syncState = "idle"; // idle | syncing | error | offline
let syncLastAt = 0; // last successful sync timestamp
let applyingRemoteData = false; // true while applying merged data from the server
const sectionVersions = { tasks: 0, settings: 0, stats: 0 };
let swRegistration = null; // service worker registration once ready
let pushServerConfigured = null; // null unknown, true/false from /push/key
let pushPublicKey = "";
let pushBusy = false;
let pushSyncTimer = null;
let passkeyBusy = false;
let passkeyList = [];
let passkeyMessage = null;
let passkeyLoadedFor = "";
let passkeyRequestId = 0;

// ---- Settings (theme choice + timer minutes) ----
// Saved separately from the farm so both stay simple to read in localStorage.

function clampSettingMinutes(value, fallback) {
  if (value === "" || value === null || value === undefined) return fallback;
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, n));
}

function defaultSettings() {
  // lang is null until the visitor picks one in the language gate
  return {
    themeMode: "auto",
    accent: "violet",
    focus: 25,
    break: 5,
    lang: null,
    notifications: false,
    pushEnabled: false,
    remindersEnabled: false,
    reminderTime: "09:00",
    skipIntro: false,
    cacheIntro: false,
  };
}

function sanitizeSettings(raw) {
  const defaults = defaultSettings();
  const parsed = raw && typeof raw === "object" ? raw : {};
  return {
    themeMode: THEME_MODES.includes(parsed.themeMode) ? parsed.themeMode : defaults.themeMode,
    accent: ACCENT_MODES.includes(parsed.accent) ? parsed.accent : defaults.accent,
    focus: clampSettingMinutes(parsed.focus, defaults.focus),
    break: clampSettingMinutes(parsed.break, defaults.break),
    lang: LANGUAGES.includes(parsed.lang) ? parsed.lang : null,
    notifications: parsed.notifications === true,
    pushEnabled: parsed.pushEnabled === true,
    remindersEnabled: parsed.remindersEnabled === true,
    reminderTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(parsed.reminderTime || ""))
      ? String(parsed.reminderTime)
      : defaults.reminderTime,
    skipIntro: parsed.skipIntro === true,
    cacheIntro: parsed.cacheIntro === true,
  };
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return sanitizeSettings(raw ? JSON.parse(raw) : {});
  } catch {
    return defaultSettings();
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
  notifySectionChanged("settings");
}

function getTimerMinutes(mode) {
  return mode === "focus" ? settings.focus : settings.break;
}

// ---- Persistence: tasks ----

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const today = todayString();
    const isDateKey = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
    let changed = false;
    const loaded = parsed
      .filter((task) => task && typeof task === "object")
      .map((task) => {
        const due = isDateKey(task.due) ? task.due : null;
        // Older saved tasks have no `created`; treat them as today's so they
        // are not pulled into Delayed until a full unfinished day has passed.
        const created = isDateKey(task.created) ? task.created : due || today;
        if (task.due === due && task.created === created) return task;
        changed = true;
        return { ...task, due, created };
      });
    if (changed) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
      } catch {
        // Saving the migration is best-effort; the tasks still work in memory.
      }
    }
    return loaded;
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Storage can be blocked (e.g. private mode) — the app still works for this session.
  }
  notifySectionChanged("tasks");
}

// ---- Actions: tasks ----

function addTask(text, due = null) {
  tasks.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    text,
    done: false,
    due, // "YYYY-MM-DD" for upcoming tasks, or null
    created: todayString(), // the day this task was added
  });
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();
  if (task.done) {
    // Tasks only give a happy chime; the garden grows from focus sessions.
    playCheckSound();
    stats.tasksDone = toSafeCount(stats.tasksDone) + 1;
    saveStats();
    checkAchievements();
  }
  render();
}

function cancelPendingEditBlur() {
  if (editBlurTimer) {
    clearTimeout(editBlurTimer);
    editBlurTimer = null;
  }
}

function deleteTask(id) {
  cancelPendingEditBlur();
  tasks = tasks.filter((t) => t.id !== id);
  if (editingId === id) editingId = null;
  saveTasks();
  render();
}

function startEdit(id) {
  cancelPendingEditBlur();
  editingId = id;
  render();
  // render() has just put the input in the page, so we can focus it now
  const editInput = list.querySelector(".edit-input");
  if (editInput) {
    editInput.focus();
    editInput.select();
  }
}

function commitEdit(id, value) {
  if (editingId !== id) return; // already finished (e.g. Enter, then blur fires too)
  cancelPendingEditBlur();
  const text = value.trim();
  const task = tasks.find((t) => t.id === id);
  if (task && text) task.text = text; // empty text = cancel, keep the old text
  editingId = null;
  saveTasks();
  render();
}

function cancelEdit() {
  cancelPendingEditBlur();
  editingId = null;
  render();
}

function clearCompleted() {
  tasks = tasks.filter((t) => !t.done);
  saveTasks();
  render();
}

// ---- Dates ----
// Due dates are stored as "YYYY-MM-DD" text. That format compares correctly
// with < (e.g. "2026-12-27" < "2026-12-28"), which makes overdue checks easy.

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function todayString() {
  return dateKey(new Date(trustedNow()));
}

function tomorrowString() {
  const now = new Date(trustedNow());
  return dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
}

// The day a task belongs to: its due date when it has one, otherwise the day
// it was created (so a normal Today task that is not finished on its day
// becomes Delayed the next day).
function taskDay(task) {
  return task.due || task.created || todayString();
}

function formatDue(due) {
  // new Date("2026-12-28") is read as UTC midnight, which can show the wrong
  // day in some time zones — so we build the date from its parts in local time.
  const [y, m, d] = due.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(LOCALES[currentLang] || LOCALES.en, {
    month: "short",
    day: "numeric",
  });
}

// ---- Sound effects (check-off chime + timer finish) ----
// Small synthesised tones with the Web Audio API. No audio files needed.
// The AudioContext is created on the first user action because browsers block
// sound that starts without one.

let audioCtx = null;

function getAudioContext() {
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(ctx, freq, start, duration, volume = 0.18) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function playCheckSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, 659.25, now, 0.3, 0.18); // E5
  playTone(ctx, 880, now + 0.09, 0.3, 0.18); // A5
}

function playFinishSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Louder and a little longer than before so the end of a session is heard
  // clearly over the background sound.
  [659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
    playTone(ctx, freq, now + i * 0.16, 0.7, 0.36); // E5, G5, C6, E6
  });
}

// ---- Calm background sounds (real recordings) ----
// Five real recordings live in sounds/ and play through one looping <audio>
// element. Starting a sound fades the previous one out and fades the new one
// in, so switching between sounds feels smooth.

const AMBIENT_VOLUME = 0.7;
const FADE_STEP_MS = 35;

let ambient = null; // { track, audio, timer }

function clearAmbientFade(entry) {
  if (entry.timer) {
    clearInterval(entry.timer);
    entry.timer = null;
  }
}

function fadeInAmbient(entry) {
  clearAmbientFade(entry);
  let step = 0;
  const steps = 20; // ~0.7s fade-in
  entry.timer = setInterval(() => {
    if (ambient !== entry) {
      clearAmbientFade(entry);
      return;
    }
    step++;
    try {
      entry.audio.volume = Math.min(1, (AMBIENT_VOLUME * step) / steps);
    } catch {
      // Some browsers (e.g. iOS) do not allow changing the volume
    }
    if (step >= steps) clearAmbientFade(entry);
  }, FADE_STEP_MS);
}

function fadeOutAmbient(entry) {
  clearAmbientFade(entry);
  let from = 0;
  try {
    from = entry.audio.volume;
  } catch {
    from = 0;
  }
  let step = 0;
  const steps = 12; // ~0.4s fade-out
  entry.timer = setInterval(() => {
    step++;
    try {
      entry.audio.volume = Math.max(0, from * (1 - step / steps));
    } catch {
      // ignore volume errors
    }
    if (step >= steps) {
      clearAmbientFade(entry);
      entry.audio.pause();
      entry.audio.removeAttribute("src");
      try {
        entry.audio.load();
      } catch {
        // ignore
      }
    }
  }, FADE_STEP_MS);
}

function startAmbient(track) {
  const info = SOUND_TRACKS[track];
  if (!info) return;

  stopAmbient();

  const audio = new Audio(info.file);
  audio.loop = true;
  audio.preload = "auto";
  try {
    audio.volume = 0;
  } catch {
    // ignore volume errors
  }

  const entry = { track, audio, timer: null };
  ambient = entry;

  // If the file is missing or cannot be decoded, fall back to "not playing"
  audio.addEventListener("error", () => {
    if (ambient === entry) {
      clearAmbientFade(entry);
      ambient = null;
      updateSoundUI();
    }
  });

  const playing = audio.play();
  if (playing && typeof playing.catch === "function") {
    playing.catch(() => {
      if (ambient === entry) {
        clearAmbientFade(entry);
        ambient = null;
        updateSoundUI();
      }
    });
  }

  fadeInAmbient(entry);
  updateSoundUI();
}

function stopAmbient() {
  if (!ambient) return;
  const entry = ambient;
  ambient = null;
  updateSoundUI();
  fadeOutAmbient(entry);
}

function updateSoundUI() {
  const on = Boolean(ambient);
  soundToggle.textContent = on ? t("songs.toggleOff") : t("songs.toggleOn");
  soundToggle.setAttribute("aria-pressed", String(on));

  songBtns.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.sound === farm.sound);
    btn.classList.toggle("is-playing", on && btn.dataset.sound === farm.sound);
  });

  songsHint.textContent =
    on && ambient
      ? t("songs.playing", { name: t(SOUND_TRACKS[ambient.track].key) })
      : t("songs.hint");
}

// ---- Farm ----
// Focus timer sessions grow the garden. Each focus length maps to one plant:
// 10-19 min -> apple, 20-39 min -> banana, 40+ min -> orange (under 10 -> no plant).
// Every finished focus session adds 1 upgrade to its plant. The plant shows
// three visual levels (sprout, growing, almost ripe). The 10th upgrade turns
// it into its fruit, which is saved in farm.fruits; that plant then restarts
// from 0. Checking off tasks no longer changes the farm (it only plays a chime).

function toSafeCount(value, max) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 0) return 0;
  return max === undefined ? n : Math.min(max, n);
}

function readCounts(raw, max) {
  const counts = freshCounts();
  if (raw && typeof raw === "object") {
    PLANT_TYPES.forEach((type) => {
      counts[type] = toSafeCount(raw[type], max);
    });
  }
  return counts;
}

function freshStreak() {
  return { totalMinutes: 0, days: 0, best: 0, lastDay: null };
}

function readStreak(raw) {
  const streak = freshStreak();
  if (raw && typeof raw === "object") {
    streak.totalMinutes = toSafeCount(raw.totalMinutes);
    streak.days = toSafeCount(raw.days, 100000);
    streak.best = toSafeCount(raw.best, 100000);
    const dayOk = typeof raw.lastDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastDay);
    streak.lastDay = dayOk ? raw.lastDay : null;
    if (!streak.lastDay) streak.days = 0;
  }
  return streak;
}

// Local calendar day as YYYY-MM-DD (the streak follows the user's own clock).
function pad2(n) {
  return String(n).padStart(2, "0");
}

// Local calendar day as YYYY-MM-DD. Rewards use the trusted clock so changing
// the device date can never create extra streak days or watering days.
function localDayKey(date = new Date(trustedNow())) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

// Noon avoids daylight-saving gaps when counting whole days between keys.
function dayKeyTime(key) {
  const parts = key.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0).getTime();
}

function daysBetweenKeys(fromKey, toKey) {
  return Math.round((dayKeyTime(toKey) - dayKeyTime(fromKey)) / 86400000);
}

// A saved farm name that is just one of the built-in "My Farm" defaults should
// keep following the current language instead of being frozen in one language.
function isDefaultFarmName(name) {
  const cleaned = String(name || "").trim();
  if (!cleaned) return false;
  return LANGUAGES.some((lang) => {
    const dict = TRANSLATIONS[lang];
    return Boolean(dict) && cleaned === dict["farm.defaultName"];
  });
}

function readOnboardingStep(value) {
  const step = Number(value);
  return step === 2 || step === 3 ? step : 1;
}

function readUnlocks(raw) {
  const out = { seasons: [], avatars: [] };
  if (!raw || typeof raw !== "object") return out;
  if (Array.isArray(raw.seasons)) {
    out.seasons = [...new Set(raw.seasons.filter((id) => SEASON_SHOP_ITEMS.some((item) => item.id === id)))];
  }
  if (Array.isArray(raw.avatars)) {
    out.avatars = [...new Set(raw.avatars.filter((id) => AVATAR_SHOP_ITEMS.some((item) => item.id === id)))];
  }
  return out;
}

function normalizeFarm(parsed) {
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    const savedName = typeof parsed.name === "string" ? parsed.name.slice(0, 24) : "";
    const onboarded = Boolean(parsed.onboarded);
    const unlocks = readUnlocks(parsed.unlocks);
    let character = CHARACTERS.includes(parsed.character) ? parsed.character : DEFAULT_CHARACTER;
    // Owls and cats are premium avatars: an old save that used one before the
    // store existed goes back to Milo until the avatar is unlocked.
    if (LOCKED_AVATARS.has(character) && !unlocks.avatars.includes(character)) {
      character = DEFAULT_CHARACTER;
    }
    return {
      name: isDefaultFarmName(savedName) ? "" : savedName,
      sound: typeof parsed.sound === "string" && parsed.sound in SOUND_TRACKS ? parsed.sound : null,
      soundOn: parsed.soundOn !== false, // sound is on by default once chosen
      // Older farms have no saved character: fall back to Milo (male).
      character,
      onboarded,
      // Remember how far the visitor got in onboarding so a reload resumes there.
      onboardingStep: onboarded ? 1 : readOnboardingStep(parsed.onboardingStep),
      // Old farms (growth/rewarded) simply start with empty plants and fruits.
      plants: readCounts(parsed.plants, PLANT_MAX_UPGRADES - 1),
      fruits: readCounts(parsed.fruits),
      streak: readStreak(parsed.streak),
      wateredOn:
        typeof parsed.wateredOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.wateredOn)
          ? parsed.wateredOn
          : null,
      decor: Array.isArray(parsed.decor)
        ? parsed.decor.filter((id) => SHOP_ITEMS.some((item) => item.id === id))
        : [],
      unlocks,
    };
  }
  return {
    name: "",
    sound: null,
    soundOn: true,
    character: DEFAULT_CHARACTER,
    onboarded: false,
    onboardingStep: 1,
    plants: freshCounts(),
    fruits: freshCounts(),
    streak: freshStreak(),
    wateredOn: null,
    decor: [],
    unlocks: readUnlocks(null),
  };
}

function loadFarm() {
  try {
    const raw = localStorage.getItem(FARM_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") return normalizeFarm(parsed);
  } catch {
    // fall through to a fresh farm
  }
  return normalizeFarm(null);
}

function saveFarm() {
  try {
    localStorage.setItem(FARM_KEY, JSON.stringify(farm));
  } catch {
    // ignore storage errors
  }
  scheduleFarmBackup();
}

// ---- Cloud farm backup (one latest snapshot per account) ----
// Debounced so a burst of farm updates only sends one request. Only harvested
// crops, plants, streak, decorations and unlocks are stored; no secrets are included.
function farmHasLocalProgress() {
  if (!farm) return false;
  if (farm.onboarded || farm.name || totalFruits() > 0) return true;
  if (PLANT_TYPES.some((type) => toSafeCount(farm.plants[type]) > 0)) return true;
  if (farm.streak && (toSafeCount(farm.streak.totalMinutes) > 0 || toSafeCount(farm.streak.best) > 0)) return true;
  if (farm.unlocks && (farm.unlocks.seasons.length > 0 || farm.unlocks.avatars.length > 0)) return true;
  return Array.isArray(farm.decor) && farm.decor.length > 0;
}

function farmBackupPayload() {
  return {
    name: farm.name,
    sound: farm.sound,
    soundOn: farm.soundOn,
    character: farm.character,
    onboarded: farm.onboarded,
    onboardingStep: farm.onboardingStep,
    plants: farm.plants,
    fruits: farm.fruits,
    streak: farm.streak,
    wateredOn: farm.wateredOn,
    decor: farm.decor,
    unlocks: farm.unlocks,
  };
}

function uploadFarmBackup() {
  if (!isLoggedIn() || applyingImportedData) return Promise.resolve();
  return apiRequest("/farm", { method: "POST", body: { farm: farmBackupPayload() } }).catch((err) => {
    if (err && err.code === "unauthorized") handleUnauthorized();
    return null;
  });
}

function scheduleFarmBackup() {
  if (!isLoggedIn() || applyingImportedData) return;
  if (farmBackupTimer) clearTimeout(farmBackupTimer);
  farmBackupTimer = setTimeout(() => {
    farmBackupTimer = null;
    uploadFarmBackup();
  }, 3500);
}

function applyFarmToLocal(nextFarm) {
  farm = normalizeFarm(nextFarm);
  try {
    localStorage.setItem(FARM_KEY, JSON.stringify(farm));
  } catch {
    // ignore storage errors
  }
  renderFarm();
  renderCharacter();
  renderStreak();
  renderWater();
  applyAccent();
  renderShop();
  renderDecor();
  renderStats();
  renderAchievements();
  if (introFarmName) introFarmName.textContent = farm.name || t("farm.defaultName");
  saveTimerState();
}

function maybeRestoreFarmFromServer(farmUpdatedAt) {
  if (!isLoggedIn() || !(Number(farmUpdatedAt) > 0)) return Promise.resolve();
  if (farmHasLocalProgress()) return Promise.resolve();
  return apiRequest("/farm")
    .then((data) => {
      if (!isLoggedIn() || !data || !data.farm) return;
      // Never overwrite progress made locally while the request was in flight.
      if (farmHasLocalProgress()) return;
      applyingImportedData = true;
      applyFarmToLocal(data.farm);
      applyingImportedData = false;
      showToast(t("data.restoreDone"));
    })
    .catch(() => {});
}

function restoreFarmFromCloud() {
  if (!isLoggedIn()) return;
  if (restoreFarmBtn) restoreFarmBtn.disabled = true;
  apiRequest("/farm")
    .then((data) => {
      if (restoreFarmBtn) restoreFarmBtn.disabled = false;
      if (!data || !data.farm) {
        showToast(t("data.restoreEmpty"));
        return;
      }
      applyingImportedData = true;
      applyFarmToLocal(data.farm);
      applyingImportedData = false;
      showToast(t("data.restoreDone"));
      uploadFarmBackup();
    })
    .catch((err) => {
      if (restoreFarmBtn) restoreFarmBtn.disabled = false;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      showToast(t("data.restoreError"));
    });
}

function requestBackgroundSync() {
  try {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
      .then((reg) => {
        if (reg && reg.sync && typeof reg.sync.register === "function") {
          return reg.sync.register("sync-pending");
        }
        return null;
      })
      .catch(() => {});
  } catch {
    // Background Sync is progressive enhancement.
  }
}


// ---- Cross-device sync (tasks / settings / stats) ----
// The Worker stores one revisioned snapshot per section. When two devices changed
// the same section, sync-core.js merges both sides against the last synced base
// so progress is never silently overwritten. Focus sessions keep using their own
// server-authoritative /session queue; farm keeps using /farm.

const SYNC_META_PREFIX = "lazy-list-sync-v1:";

function syncMetaKey(username) {
  return SYNC_META_PREFIX + String(username || "").trim().toLowerCase();
}

function loadSyncMeta(username) {
  try {
    const parsed = JSON.parse(localStorage.getItem(syncMetaKey(username)) || "null");
    if (parsed && typeof parsed === "object" && parsed.sections && typeof parsed.sections === "object") {
      return {
        sections: parsed.sections,
        lastSyncAt: Number(parsed.lastSyncAt) || 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { sections: {}, lastSyncAt: 0 };
}

function saveSyncMeta(username, meta) {
  try {
    localStorage.setItem(syncMetaKey(username), JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }
}

function notifySectionChanged(section) {
  if (!section || !isLoggedIn() || applyingImportedData || applyingRemoteData) return;
  sectionVersions[section] = (Number(sectionVersions[section]) || 0) + 1;
  scheduleSync();
}

function bumpAllSectionsForLocalChange() {
  if (!isLoggedIn() || applyingRemoteData) return;
  for (const section of (window.LazySyncCore ? window.LazySyncCore.SYNC_SECTIONS : ["tasks", "settings", "stats"])) {
    sectionVersions[section] = (Number(sectionVersions[section]) || 0) + 1;
  }
  scheduleSync();
}

function currentSyncSection(section) {
  const core = window.LazySyncCore;
  if (!core) return null;
  if (section === "tasks") return core.normalizeTasks(tasks);
  if (section === "settings") return core.normalizeSettingsForSync(settings);
  if (section === "stats") return core.normalizeStats(stats);
  return null;
}

function syncSectionHasContent(section, data) {
  const core = window.LazySyncCore;
  if (!core) return false;
  if (section === "tasks") return Array.isArray(data) && data.length > 0;
  if (section === "stats") {
    if (!data) return false;
    return (
      data.totalMinutes > 0 ||
      data.sessions > 0 ||
      data.harvests > 0 ||
      data.watered > 0 ||
      data.tasksDone > 0 ||
      Object.keys(data.daily || {}).length > 0 ||
      (data.achievements || []).length > 0
    );
  }
  if (section === "settings") {
    return core.SYNC_SETTINGS_KEYS.some((key) => !core.equal(data[key], core.DEFAULT_SYNC_SETTINGS[key]));
  }
  return false;
}

function applyRemoteSection(section, data) {
  const core = window.LazySyncCore;
  if (!core) return;
  applyingRemoteData = true;
  try {
    if (section === "tasks") {
      tasks = core.normalizeTasks(data);
      if (editingId && !tasks.some((task) => task.id === editingId)) editingId = null;
      saveTasks();
      render();
    } else if (section === "stats") {
      stats = readStats(core.normalizeStats(data));
      saveStats();
      renderStats();
      renderAchievements();
      renderShop();
    } else if (section === "settings") {
      const merged = core.normalizeSettingsForSync(data);
      Object.assign(settings, merged);
      saveSettings();
      applyAccent();
      applyTheme();
      renderDurationInputs();
      renderIntroSettings();
      renderPushSettings();
      if (!timerId && !deferredRestore && !restoredPendingFocus) {
        remainingSeconds = getTimerMinutes(timerMode) * 60;
        renderTimer();
        renderFarm();
      }
    }
  } catch {
    // A bad remote copy must never break local state.
  } finally {
    applyingRemoteData = false;
  }
}

function formatSyncTime(ms) {
  try {
    return new Date(Number(ms) || Date.now()).toLocaleTimeString(TIME_LOCALES[currentLang] || TIME_LOCALES.en, {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function renderSyncStatus() {
  if (!syncStatusEl && !syncNowBtn) return;
  let text = "";
  if (!isLoggedIn()) text = t("sync.statusLocalOnly");
  else if (syncState === "syncing") text = t("sync.statusBusy");
  else if (syncState === "offline" || (typeof navigator !== "undefined" && navigator.onLine === false)) {
    text = t("sync.statusOffline");
  } else if (syncState === "error") text = t("sync.statusError");
  else if (syncLastAt > 0) text = t("sync.statusTime", { time: formatSyncTime(syncLastAt) });
  else text = t("sync.statusNever");
  if (syncStatusEl) syncStatusEl.textContent = text;
  if (syncNowBtn) {
    syncNowBtn.disabled = !isLoggedIn() || syncState === "syncing" || Boolean(syncInFlight);
    syncNowBtn.setAttribute("aria-busy", String(syncState === "syncing"));
  }
}

function scheduleSync(delay = 1800) {
  if (!isLoggedIn() || applyingImportedData || applyingRemoteData) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    syncNow();
  }, delay);
}

async function pushSyncSection(section, data, baseRev, activeAuth) {
  const result = await apiRequest("/sync", {
    method: "POST",
    body: { sections: { [section]: { baseRev, data } } },
  });
  if (auth !== activeAuth) return null;
  const entry = result && result.results && result.results[section];
  if (!entry || !entry.status) throw apiError("bad_sync_response");
  return entry;
}

async function syncOneSection(section, remote, meta, activeAuth) {
  const core = window.LazySyncCore;
  let currentRemote = {
    data: remote && remote.data !== undefined ? remote.data : null,
    rev: Number(remote && remote.rev) || 0,
    updatedAt: Number(remote && remote.updatedAt) || 0,
  };
  let mergedAnything = false;

  for (let attempt = 0; attempt < 5; attempt++) {
    if (auth !== activeAuth) return { merged: mergedAnything };
    const version = Number(sectionVersions[section]) || 0;
    const local = currentSyncSection(section);
    const stored = meta.sections[section];
    const base = stored && stored.base !== undefined ? stored.base : null;

    if (currentRemote.rev === 0 || currentRemote.data === null) {
      if (!syncSectionHasContent(section, local)) {
        meta.sections[section] = { rev: 0, base: local };
        return { merged: mergedAnything };
      }
      // First device to store this section: push it as revision 1.
      const result = await pushSyncSection(section, local, 0, activeAuth);
      if (!result) return { merged: mergedAnything };
      if (result.status === "accepted") {
        const accepted = result.data !== undefined ? result.data : local;
        meta.sections[section] = { rev: Number(result.rev) || 1, base: accepted };
        if ((Number(sectionVersions[section]) || 0) !== version) {
          currentRemote = { data: accepted, rev: Number(result.rev) || 1, updatedAt: Date.now() };
          continue;
        }
        if (!core.equal(accepted, local)) {
          applyRemoteSection(section, accepted);
          mergedAnything = true;
        }
        return { merged: mergedAnything };
      }
      currentRemote = {
        data: result.data !== undefined ? result.data : null,
        rev: Number(result.rev) || 0,
        updatedAt: Number(result.updatedAt) || 0,
      };
      continue;
    }

    if (core.equal(local, currentRemote.data)) {
      if ((Number(sectionVersions[section]) || 0) !== version) continue;
      meta.sections[section] = { rev: currentRemote.rev, base: currentRemote.data };
      return { merged: mergedAnything };
    }

    // Local unchanged since the last sync, remote changed -> follow remote.
    if (base !== null && core.equal(local, base) && !core.equal(currentRemote.data, base)) {
      if ((Number(sectionVersions[section]) || 0) !== version) continue;
      applyRemoteSection(section, currentRemote.data);
      meta.sections[section] = { rev: currentRemote.rev, base: currentRemote.data };
      return { merged: true };
    }

    const merged = core.mergeSection(section, local, currentRemote.data, base, settings);
    if (!core.equal(merged, local)) {
      if ((Number(sectionVersions[section]) || 0) !== version) continue;
      applyRemoteSection(section, merged);
      mergedAnything = true;
    }
    if (core.equal(merged, currentRemote.data)) {
      if ((Number(sectionVersions[section]) || 0) !== version) continue;
      meta.sections[section] = { rev: currentRemote.rev, base: currentRemote.data };
      return { merged: mergedAnything };
    }

    const result = await pushSyncSection(section, merged, currentRemote.rev, activeAuth);
    if (!result) return { merged: mergedAnything };
    if (result.status === "accepted") {
      const accepted = result.data !== undefined ? result.data : merged;
      const acceptedRev = Number(result.rev) || currentRemote.rev + 1;
      meta.sections[section] = { rev: acceptedRev, base: accepted };
      if ((Number(sectionVersions[section]) || 0) !== version) {
        currentRemote = { data: accepted, rev: acceptedRev, updatedAt: Date.now() };
        continue;
      }
      if (!core.equal(accepted, currentSyncSection(section))) {
        applyRemoteSection(section, accepted);
        mergedAnything = true;
      }
      return { merged: mergedAnything };
    }
    // Another device wrote in between: merge again against the newest copy.
    currentRemote = {
      data: result.data !== undefined ? result.data : null,
      rev: Number(result.rev) || 0,
      updatedAt: Number(result.updatedAt) || 0,
    };
  }
  return { merged: mergedAnything };
}

function syncNow(options = {}) {
  const manual = options && options.manual === true;
  if (!isLoggedIn()) {
    syncState = "idle";
    renderSyncStatus();
    return Promise.resolve();
  }
  if (!window.LazySyncCore) {
    syncState = "error";
    renderSyncStatus();
    return Promise.resolve();
  }
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  if (syncInFlight) {
    syncAgain = true;
    return syncInFlight;
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    syncState = "offline";
    renderSyncStatus();
    if (manual) showToast(t("sync.statusOffline"));
    return Promise.resolve();
  }
  const activeAuth = auth;
  syncState = "syncing";
  renderSyncStatus();
  const run = (async () => {
    let mergedAny = false;
    try {
      const serverData = await apiRequest("/sync");
      if (auth !== activeAuth) return;
      const serverSections = (serverData && serverData.sections) || {};
      const meta = loadSyncMeta(activeAuth.username);
      for (const section of window.LazySyncCore.SYNC_SECTIONS) {
        if (auth !== activeAuth) return;
        const result = await syncOneSection(
          section,
          serverSections[section] || { data: null, rev: 0, updatedAt: 0 },
          meta,
          activeAuth
        );
        if (result && result.merged) mergedAny = true;
      }
      if (auth !== activeAuth) return;
      meta.lastSyncAt = Date.now();
      saveSyncMeta(activeAuth.username, meta);
      syncLastAt = meta.lastSyncAt;
      syncState = "idle";
      if (manual) showToast(t(mergedAny ? "sync.merged" : "sync.upToDate"));
      else if (mergedAny) showToast(t("sync.merged"));
    } catch (err) {
      if (auth !== activeAuth) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      syncState =
        (typeof navigator !== "undefined" && navigator.onLine === false) || (err && err.code === "network")
          ? "offline"
          : "error";
      if (manual) showToast(t("sync.error"));
    } finally {
      if (auth === activeAuth) renderSyncStatus();
      syncInFlight = null;
      if (syncAgain) {
        syncAgain = false;
        if (isLoggedIn()) {
          syncTimer = setTimeout(() => {
            syncTimer = null;
            syncNow();
          }, 700);
        }
      }
    }
  })();
  syncInFlight = run;
  return run;
}

function resetSyncRuntime() {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  syncInFlight = null;
  syncAgain = false;
  syncState = "idle";
  syncLastAt = 0;
  sectionVersions.tasks = 0;
  sectionVersions.settings = 0;
  sectionVersions.stats = 0;
  renderSyncStatus();
}

// ---- Local data export / import ----
function exportAllData() {
  const payload = {
    app: "lazy-list",
    version: 1,
    exportedAt: new Date(trustedNow()).toISOString(),
    tasks,
    farm: farmBackupPayload(),
    stats,
    settings: {
      themeMode: settings.themeMode,
      accent: settings.accent,
      focus: settings.focus,
      break: settings.break,
      lang: settings.lang,
      notifications: settings.notifications,
      pushEnabled: settings.pushEnabled,
      remindersEnabled: settings.remindersEnabled,
      reminderTime: settings.reminderTime,
      skipIntro: settings.skipIntro,
      cacheIntro: settings.cacheIntro,
    },
  };
  try {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = localDayKey(new Date(trustedNow()));
    link.href = url;
    link.download = `lazy-list-backup-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t("data.exported"));
  } catch {
    showToast(t("data.exportError"));
  }
}

function importAllData(text) {
  let parsed;
  try {
    parsed = JSON.parse(String(text || ""));
  } catch {
    showToast(t("data.importError"));
    return;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    showToast(t("data.importError"));
    return;
  }
  if (parsed.app && parsed.app !== "lazy-list") {
    showToast(t("data.importError"));
    return;
  }
  const hasSomething =
    Array.isArray(parsed.tasks) ||
    (parsed.farm && typeof parsed.farm === "object") ||
    (parsed.stats && typeof parsed.stats === "object") ||
    (parsed.settings && typeof parsed.settings === "object");
  if (!hasSomething) {
    showToast(t("data.importError"));
    return;
  }
  applyingImportedData = true;
  try {
    if (Array.isArray(parsed.tasks)) {
      const clean = parsed.tasks
        .filter((task) => task && typeof task === "object" && typeof task.text === "string")
        .map((task) => {
          const due = typeof task.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(task.due) ? task.due : null;
          const created =
            typeof task.created === "string" && /^\d{4}-\d{2}-\d{2}$/.test(task.created)
              ? task.created
              : due || todayString();
          return {
            id: typeof task.id === "string" && task.id ? task.id : `t${Date.now()}${Math.random().toString(16).slice(2, 6)}`,
            text: task.text.slice(0, 120),
            done: task.done === true,
            due,
            created,
          };
        })
        .slice(0, 1000);
      tasks = clean;
      saveTasks();
      cancelEdit();
    }
    if (parsed.farm && typeof parsed.farm === "object") {
      farm = normalizeFarm(parsed.farm);
      try {
        localStorage.setItem(FARM_KEY, JSON.stringify(farm));
      } catch {
        // ignore storage errors
      }
    }
    if (parsed.stats && typeof parsed.stats === "object") {
      stats = readStats(parsed.stats);
      saveStats();
    }
    if (parsed.settings && typeof parsed.settings === "object") {
      const merged = sanitizeSettings({ ...settings, ...parsed.settings });
      settings = merged;
      saveSettings();
      applyAccent();
      applyTheme();
      applyLanguage(settings.lang || currentLang);
      renderDurationInputs();
    }
  } catch {
    applyingImportedData = false;
    showToast(t("data.importError"));
    return;
  }
  applyingImportedData = false;
  render();
  renderFarm();
  renderCharacter();
  applyAccent();
  renderStreak();
  renderWater();
  renderShop();
  renderDecor();
  renderStats();
  renderAchievements();
  renderIntroSettings();
  if (introFarmName) introFarmName.textContent = farm.name || t("farm.defaultName");
  showToast(t("data.imported"));
  uploadFarmBackup();
  bumpAllSectionsForLocalChange();
}

// ---- Timer finish notifications + PWA install prompt ----
function notificationsSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

function requestNotifyPermission() {
  if (!notificationsSupported()) {
    settings.notifications = false;
    saveSettings();
    renderIntroSettings();
    showToast(t("notify.unsupported"));
    return;
  }
  try {
    const result = Notification.requestPermission((permission) => {
      settings.notifications = permission === "granted";
      saveSettings();
      renderIntroSettings();
      if (!settings.notifications) showToast(t("notify.blocked"));
    });
    if (result && typeof result.then === "function") {
      result
        .then((permission) => {
          settings.notifications = permission === "granted";
          saveSettings();
          renderIntroSettings();
          if (!settings.notifications) showToast(t("notify.blocked"));
        })
        .catch(() => {});
    }
  } catch {
    settings.notifications = false;
    saveSettings();
    renderIntroSettings();
  }
}

function showFinishNotification(finishedMode) {
  if (!settings.notifications || !notificationsSupported()) return;
  try {
    if (Notification.permission !== "granted") return;
    const title = t(finishedMode === "focus" ? "notify.focusTitle" : "notify.breakTitle");
    const body = t(finishedMode === "focus" ? "notify.focusBody" : "notify.breakBody");
    const n = new Notification(title, { body, tag: "lazy-list-timer", renotify: true });
    n.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore
      }
      n.close();
    };
  } catch {
    // Notifications are optional.
  }
}


// ---- Web Push: browser notifications + daily focus reminders ----
// Real push notifications require the Worker's VAPID secrets (VAPID_PUBLIC_KEY,
// VAPID_PRIVATE_KEY) and a Cloudflare Cron Trigger. When they are unavailable
// the app keeps working with the in-page Notification above.

function pushSupported() {
  if (typeof window === "undefined" || window.isSecureContext === false) return false;
  return (
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

function pushPermission() {
  try {
    return notificationsSupported() ? Notification.permission : "denied";
  } catch {
    return "denied";
  }
}

function bytesToArrayBuffer(bytes) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength);
}

function serializePushSubscription(subscription) {
  let json = null;
  try {
    if (subscription && typeof subscription.toJSON === "function") json = subscription.toJSON();
  } catch {
    json = null;
  }
  let p256dh = json && json.keys && typeof json.keys.p256dh === "string" ? json.keys.p256dh : "";
  let auth = json && json.keys && typeof json.keys.auth === "string" ? json.keys.auth : "";
  if (!p256dh && typeof subscription.getKey === "function") {
    const key = subscription.getKey("p256dh");
    if (key) p256dh = window.LazySyncCore.bytesToBase64Url(new Uint8Array(key));
  }
  if (!auth && typeof subscription.getKey === "function") {
    const key = subscription.getKey("auth");
    if (key) auth = window.LazySyncCore.bytesToBase64Url(new Uint8Array(key));
  }
  return {
    endpoint: subscription && typeof subscription.endpoint === "string" ? subscription.endpoint : "",
    keys: { p256dh, auth },
  };
}

function getServiceWorkerRegistration() {
  if (!("serviceWorker" in navigator)) return Promise.resolve(null);
  if (swRegistration) return Promise.resolve(swRegistration);
  return navigator.serviceWorker.ready
    .then((reg) => {
      swRegistration = reg;
      return reg;
    })
    .catch(() => null);
}

function refreshPushConfig() {
  if (!pushSupported()) {
    renderPushSettings();
    return Promise.resolve({ configured: false, publicKey: "" });
  }
  return apiRequest("/push/key", { token: "" })
    .then((data) => {
      pushServerConfigured = data && data.configured === true;
      pushPublicKey = data && typeof data.publicKey === "string" ? data.publicKey : "";
      renderPushSettings();
      return { configured: pushServerConfigured, publicKey: pushPublicKey };
    })
    .catch(() => {
      renderPushSettings();
      return { configured: pushServerConfigured === true, publicKey: pushPublicKey };
    });
}

function buildPushSubscribeBody(subscription) {
  const serialized = serializePushSubscription(subscription);
  return {
    subscription: serialized,
    lang: currentLang,
    notifyFinish: true,
    reminders: settings.remindersEnabled === true,
    reminderTime: settings.reminderTime || "09:00",
    timezoneOffset: -new Date().getTimezoneOffset(),
  };
}

async function subscribePush() {
  if (!isLoggedIn()) throw apiError("login_required");
  if (!pushSupported()) throw apiError("push_unsupported");
  let permission = pushPermission();
  if (permission === "default") {
    try {
      permission = await Notification.requestPermission();
    } catch {
      permission = "denied";
    }
  }
  if (permission !== "granted") throw apiError("push_blocked");
  const config = await refreshPushConfig();
  if (!config || config.configured !== true || !config.publicKey) throw apiError("push_not_configured");
  const reg = await getServiceWorkerRegistration();
  if (!reg || !reg.pushManager) throw apiError("push_unsupported");
  let subscription = null;
  try {
    subscription = await reg.pushManager.getSubscription();
  } catch {
    subscription = null;
  }
  if (!subscription) {
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: bytesToArrayBuffer(window.LazySyncCore.base64UrlToBytes(config.publicKey)),
    });
  }
  if (!subscription) throw apiError("push_unsupported");
  await apiRequest("/push/subscribe", { method: "POST", body: buildPushSubscribeBody(subscription) });
  return subscription;
}

async function unsubscribePush(options = {}) {
  if (!pushSupported()) return;
  const reg = await getServiceWorkerRegistration();
  if (!reg || !reg.pushManager) return;
  let subscription = null;
  try {
    subscription = await reg.pushManager.getSubscription();
  } catch {
    subscription = null;
  }
  if (!subscription) return;
  const token = options.token !== undefined ? options.token : auth.token;
  if (options.notifyServer !== false && token) {
    try {
      await apiRequest("/push/unsubscribe", {
        method: "POST",
        token,
        body: { endpoint: subscription.endpoint },
      });
    } catch {
      // Even if the server cannot be told, stop this browser from receiving pushes.
    }
  }
  try {
    await subscription.unsubscribe();
  } catch {
    // ignore browser errors
  }
}

async function enablePushNotifications() {
  if (pushBusy) return;
  if (!isLoggedIn()) {
    showToast(t("push.needLogin"));
    renderPushSettings();
    return;
  }
  if (!pushSupported()) {
    showToast(t("push.unsupported"));
    renderPushSettings();
    return;
  }
  pushBusy = true;
  renderPushSettings();
  try {
    await subscribePush();
    if (!isLoggedIn()) return;
    settings.pushEnabled = true;
    saveSettings();
    renderPushSettings();
    showToast(t("push.enabled"));
  } catch (err) {
    if (err && err.code === "unauthorized") {
      handleUnauthorized();
      return;
    }
    const name = err && err.name;
    const code = err && err.code;
    let key = "push.error";
    if (code === "push_blocked" || name === "NotAllowedError" || name === "SecurityError") key = "push.blocked";
    else if (code === "push_not_configured") key = "push.notConfigured";
    else if (code === "push_unsupported" || name === "NotSupportedError") key = "push.unsupported";
    settings.pushEnabled = false;
    if (key === "push.blocked" || key === "push.notConfigured" || key === "push.unsupported") {
      showToast(t(key));
    } else {
      showToast(t("push.error"));
    }
    renderPushSettings();
  } finally {
    pushBusy = false;
    renderPushSettings();
  }
}

function disablePushNotifications() {
  if (pushBusy) return;
  const had = settings.pushEnabled === true;
  settings.pushEnabled = false;
  settings.remindersEnabled = false;
  saveSettings();
  renderPushSettings();
  unsubscribePush().catch(() => {});
  if (had) showToast(t("push.disabled"));
}

function schedulePushPrefsSync() {
  if (!settings.pushEnabled || !isLoggedIn()) return;
  if (pushSyncTimer) clearTimeout(pushSyncTimer);
  pushSyncTimer = setTimeout(() => {
    pushSyncTimer = null;
    if (!settings.pushEnabled || !isLoggedIn() || pushPermission() !== "granted") return;
    subscribePush().catch((err) => {
      if (err && err.code === "unauthorized") handleUnauthorized();
    });
  }, 700);
}

function refreshPushAfterLogin() {
  renderPushSettings();
  if (!pushSupported() || !isLoggedIn()) return;
  refreshPushConfig().then((config) => {
    if (!isLoggedIn() || !config) return;
    if (settings.pushEnabled) {
      if (config.configured && pushPermission() === "granted") {
        subscribePush().catch(() => {});
      } else if (pushPermission() === "denied" || !config.configured) {
        settings.pushEnabled = false;
        settings.remindersEnabled = false;
        saveSettings();
        renderPushSettings();
      }
    }
  });
}

function sendPushTestNotification() {
  if (pushBusy || !isLoggedIn() || !settings.pushEnabled) return;
  pushBusy = true;
  renderPushSettings();
  apiRequest("/push/test", { method: "POST", body: {} })
    .then((data) => {
      const sent = Number(data && data.sent) || 0;
      showToast(t(sent > 0 ? "push.testSent" : "push.testFailed"));
    })
    .catch((err) => {
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      showToast(t("push.error"));
    })
    .finally(() => {
      pushBusy = false;
      renderPushSettings();
    });
}

function cleanupPushOnSessionEnd(token) {
  if (pushSyncTimer) {
    clearTimeout(pushSyncTimer);
    pushSyncTimer = null;
  }
  const had = settings.pushEnabled === true || settings.remindersEnabled === true;
  settings.pushEnabled = false;
  settings.remindersEnabled = false;
  if (had) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }
  if (pushSupported()) unsubscribePush({ token: token || "", notifyServer: Boolean(token) }).catch(() => {});
  pushBusy = false;
  renderPushSettings();
}

function renderPushSettings() {
  if (!pushToggle) return;
  const supported = pushSupported();
  const loggedIn = isLoggedIn();
  const permission = pushPermission();
  const configured = pushServerConfigured;
  const enabled = settings.pushEnabled === true;
  const reminders = settings.remindersEnabled === true;
  pushToggle.checked = enabled;
  pushToggle.disabled = pushBusy || !loggedIn || !supported || configured === false;
  if (pushRemindersToggle) {
    pushRemindersToggle.checked = reminders;
    pushRemindersToggle.disabled = pushBusy || !supported || !enabled;
  }
  if (pushReminderTime) {
    pushReminderTime.value = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(settings.reminderTime || ""))
      ? settings.reminderTime
      : "09:00";
    pushReminderTime.disabled = pushBusy || !supported || !enabled || !reminders;
  }
  if (pushOptionsEl) pushOptionsEl.classList.toggle("is-disabled", !enabled);
  if (pushTestBtn) pushTestBtn.disabled = pushBusy || !loggedIn || !supported || !enabled || configured === false;
  let statusKey = "push.hint";
  if (!supported) statusKey = "push.unsupported";
  else if (!loggedIn) statusKey = "push.needLogin";
  else if (configured === false) statusKey = "push.notConfigured";
  else if (permission === "denied") statusKey = "push.blocked";
  else if (enabled) statusKey = "push.enabled";
  else if (permission === "granted") statusKey = "push.disabled";
  if (pushStatusEl) pushStatusEl.textContent = t(statusKey);
}

async function syncIntroCache(enabled = settings.cacheIntro) {
  if (typeof caches === "undefined" || !window.isSecureContext) return;
  const lang = introLanguage();
  const urls = [
    introVideoSourceFor(lang),
    INTRO_VIDEO_FILES[lang] || INTRO_VIDEO_FILES.en,
    INTRO_VIDEO_CAPTIONS[lang] || INTRO_VIDEO_CAPTIONS.en,
    introVideoPosterFor(lang),
    ...Object.values(INTRO_VIDEO_POSTERS_WEBP),
    ...Object.values(INTRO_VIDEO_FILES),
    ...Object.values(INTRO_VIDEO_VERTICAL_FILES),
    ...Object.values(INTRO_VIDEO_CAPTIONS),
  ];
  try {
    const cache = await caches.open(MEDIA_CACHE_NAME);
    if (enabled) {
      await Promise.all(
        Array.from(new Set(urls)).map((url) =>
          cache.match(url).then((hit) => (hit ? null : cache.add(url).catch(() => null)))
        )
      );
    } else {
      await Promise.all(Array.from(new Set(urls)).map((url) => cache.delete(url).catch(() => false)));
    }
  } catch {
    // Caching is best-effort.
  }
}

// ---- Task tabs + scroll position persistence ----
function loadUiState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(UI_KEY) || "null");
    if (!parsed || typeof parsed !== "object") return;
    if (["today", "upcoming", "delayed"].includes(parsed.topic)) currentTopic = parsed.topic;
    if (["active", "done"].includes(parsed.todayFilter)) todayFilter = parsed.todayFilter;
  } catch {
    // ignore storage errors
  }
}

function saveUiState() {
  try {
    localStorage.setItem(
      UI_KEY,
      JSON.stringify({
        topic: currentTopic,
        todayFilter,
        scrollY: window.scrollY || 0,
      })
    );
  } catch {
    // ignore storage errors
  }
}

function restoreScrollPosition() {
  try {
    const parsed = JSON.parse(localStorage.getItem(UI_KEY) || "null");
    const y = parsed && Number(parsed.scrollY);
    if (Number.isFinite(y) && y > 0) window.scrollTo(0, y);
  } catch {
    // ignore storage errors
  }
}

// ---- Friendly client error reporting ----
function reportClientError(message, source = "", line = 0, kind = "client") {
  const text = String(message || "").slice(0, 300);
  if (!text) return;
  const safeKind = kind === "promise" || kind === "server" ? kind : "client";
  const key = `${safeKind}|${text}|${source}|${line}`;
  if (reportedErrors.has(key)) return;
  const now = trustedNow();
  if (reportedErrors.size > 60) return;
  reportedErrors.set(key, now);
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  let path = "";
  try {
    path = String(location.pathname || "").slice(0, 160);
  } catch {
    path = "";
  }
  // Never send account details or tokens along with a crash report.
  apiRequest("/client-error", {
    method: "POST",
    token: "",
    body: {
      message: text,
      source: String(source || "").slice(0, 160),
      line: Math.max(0, Math.round(Number(line) || 0)),
      kind: safeKind,
      path,
    },
  }).catch(() => {});
}

// ---- Local focus stats, achievements and reward shop ----

function freshStats() {
  return {
    daily: {},
    totalMinutes: 0,
    sessions: 0,
    harvests: 0,
    watered: 0,
    tasksDone: 0,
    achievements: [],
  };
}

function readStats(raw) {
  const out = freshStats();
  if (!raw || typeof raw !== "object") return out;
  out.totalMinutes = toSafeCount(raw.totalMinutes);
  out.sessions = toSafeCount(raw.sessions);
  out.harvests = toSafeCount(raw.harvests);
  out.watered = toSafeCount(raw.watered);
  out.tasksDone = toSafeCount(raw.tasksDone);
  if (raw.daily && typeof raw.daily === "object") {
    Object.keys(raw.daily).forEach((key) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key)) out.daily[key] = toSafeCount(raw.daily[key]);
    });
  }
  if (Array.isArray(raw.achievements)) {
    out.achievements = raw.achievements.filter((id) => ACHIEVEMENTS.some((a) => a.id === id));
  }
  return out;
}

function loadStats() {
  try {
    return readStats(JSON.parse(localStorage.getItem(STATS_KEY) || "null"));
  } catch {
    return freshStats();
  }
}

function saveStats() {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
  notifySectionChanged("stats");
}

function recordFocusStats(minutes, harvested) {
  const day = localDayKey();
  stats.daily[day] = toSafeCount(stats.daily[day]) + toSafeCount(minutes);
  stats.totalMinutes = toSafeCount(stats.totalMinutes) + toSafeCount(minutes);
  stats.sessions = toSafeCount(stats.sessions) + 1;
  if (harvested) stats.harvests = toSafeCount(stats.harvests) + 1;
  saveStats();
}

function achievementStatsView() {
  const streak = (farm && farm.streak) || freshStreak();
  return {
    focusSessions: stats.sessions,
    harvests: stats.harvests,
    wateredCount: stats.watered,
    tasksDone: stats.tasksDone,
    streak: {
      totalMinutes: toSafeCount(streak.totalMinutes),
      days: toSafeCount(streak.days),
      best: toSafeCount(streak.best),
    },
  };
}

function checkAchievements() {
  const view = achievementStatsView();
  let newlyUnlocked = null;
  ACHIEVEMENTS.forEach((achievement) => {
    if (stats.achievements.includes(achievement.id)) return;
    let passed = false;
    try {
      passed = Boolean(achievement.check(view));
    } catch {
      passed = false;
    }
    if (!passed) return;
    stats.achievements.push(achievement.id);
    if (!newlyUnlocked) newlyUnlocked = achievement;
  });
  if (newlyUnlocked) {
    saveStats();
    showToast(t("achievements.unlocked", { name: t(newlyUnlocked.nameKey) }));
  }
  renderAchievements();
}

function renderAchievements() {
  if (!achievementsListEl) return;
  const view = achievementStatsView();
  const items = ACHIEVEMENTS.map((achievement) => {
    const unlocked = stats.achievements.includes(achievement.id);
    let passed = unlocked;
    if (!passed) {
      try {
        passed = Boolean(achievement.check(view));
      } catch {
        passed = false;
      }
    }
    const item = document.createElement("div");
    item.className = "achievement-item" + (passed ? " is-unlocked" : "");
    item.dataset.achievement = achievement.id;
    const badge = document.createElement("span");
    badge.className = "achievement-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = passed ? "🏆" : "🔒";
    const body = document.createElement("span");
    body.className = "achievement-body";
    const name = document.createElement("strong");
    name.textContent = t(achievement.nameKey);
    const desc = document.createElement("span");
    desc.textContent = t(achievement.descKey);
    body.append(name, desc);
    const state = document.createElement("span");
    state.className = "achievement-state";
    state.textContent = t(passed ? "achievements.unlockedShort" : "achievements.locked");
    item.append(badge, body, state);
    return item;
  });
  achievementsListEl.replaceChildren(...items);
}

function renderStats() {
  if (!statsSummaryEl && !statsChartEl) return;
  const today = new Date(trustedNow());
  const days = [];
  let weekTotal = 0;
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset, 12);
    const key = localDayKey(d);
    const minutes = toSafeCount(stats.daily[key]);
    days.push({ key, date: d, minutes });
    weekTotal += minutes;
  }
  const monthPrefix = localDayKey(today).slice(0, 7);
  const monthMinutes = Object.keys(stats.daily).reduce(
    (sum, key) => (key.startsWith(monthPrefix) ? sum + toSafeCount(stats.daily[key]) : sum),
    0
  );
  const bestStreak = Math.max(
    toSafeCount(farm.streak && farm.streak.best),
    toSafeCount(farm.streak && farm.streak.days)
  );
  if (statsSummaryEl) {
    statsSummaryEl.textContent =
      t("stats.summary", {
        sessions: stats.sessions,
        minutes: stats.totalMinutes,
        streak: bestStreak,
      }) +
      " · " +
      t("stats.month", { minutes: monthMinutes });
  }
  if (statsChartEl) {
    const max = Math.max(1, ...days.map((day) => day.minutes));
    const bars = days.map((day) => {
      const bar = document.createElement("div");
      bar.className = "stats-bar";
      bar.dataset.day = day.key;
      bar.title = t("stats.barTitle", { day: day.key, minutes: day.minutes });
      const fill = document.createElement("span");
      fill.className = "stats-bar-fill";
      fill.style.height = `${day.minutes > 0 ? Math.max(8, Math.round((day.minutes / max) * 100)) : 3}%`;
      const label = document.createElement("span");
      label.className = "stats-bar-label";
      label.textContent = day.date.toLocaleDateString(LOCALES[currentLang] || LOCALES.en, { weekday: "short" });
      bar.append(fill, label);
      return bar;
    });
    const wrap = document.createElement("div");
    wrap.className = "stats-bars";
    wrap.append(...bars);
    const summary = document.createElement("p");
    summary.className = "stats-chart-note";
    summary.textContent = weekTotal > 0 ? t("stats.month", { minutes: weekTotal }) : t("stats.empty");
    statsChartEl.replaceChildren(wrap, summary);
    statsChartEl.setAttribute("role", "img");
    statsChartEl.setAttribute("aria-label", t("a11y.chartSummary"));
  }
}

function totalFruits() {
  return PLANT_TYPES.reduce((sum, type) => sum + toSafeCount(farm.fruits[type]), 0);
}

function consumeFruits(cost) {
  let left = toSafeCount(cost);
  for (const type of PLANT_TYPES) {
    if (left <= 0) break;
    const have = toSafeCount(farm.fruits[type]);
    const take = Math.min(have, left);
    farm.fruits[type] = have - take;
    left -= take;
  }
}

function isSeasonUnlocked(seasonId) {
  return Boolean(farm && farm.unlocks && farm.unlocks.seasons.includes(seasonId));
}

function isAvatarUnlocked(character) {
  if (!LOCKED_AVATARS.has(character)) return true;
  return Boolean(farm && farm.unlocks && farm.unlocks.avatars.includes(character));
}

function resolvedAccent() {
  const wanted = ACCENT_MODES.includes(settings.accent) ? settings.accent : "violet";
  const season = ACCENT_SEASONS[wanted] || "spring";
  return isSeasonUnlocked(season) ? wanted : "violet";
}

function shopEntry(id) {
  const groups = [
    { kind: "season", titleKey: "shop.seasons", items: SEASON_SHOP_ITEMS },
    { kind: "avatar", titleKey: "shop.avatars", items: AVATAR_SHOP_ITEMS },
    { kind: "decor", titleKey: "shop.decor", items: SHOP_ITEMS },
  ];
  for (const group of groups) {
    const item = group.items.find((entry) => entry.id === id);
    if (item) return { kind: group.kind, item };
  }
  return null;
}

function isShopEntryOwned(kind, item) {
  if (kind === "season") return isSeasonUnlocked(item.id);
  if (kind === "avatar") return isAvatarUnlocked(item.id);
  return Array.isArray(farm.decor) && farm.decor.includes(item.id);
}

function shopEntryName(kind, item) {
  if (kind === "season") return t(`season.${item.id}`);
  if (kind === "avatar") return t(`character.${item.id}`);
  return t(`shop.item.${item.id}`);
}

function renderShop() {
  if (!shopItemsEl) return;
  const fruits = totalFruits();
  const groups = [
    { kind: "season", titleKey: "shop.seasons", items: SEASON_SHOP_ITEMS },
    { kind: "avatar", titleKey: "shop.avatars", items: AVATAR_SHOP_ITEMS },
    { kind: "decor", titleKey: "shop.decor", items: SHOP_ITEMS },
  ];
  const sections = groups.map((group) => {
    const section = document.createElement("section");
    section.className = "shop-group";
    section.dataset.shopGroup = group.kind;
    const heading = document.createElement("h4");
    heading.className = "shop-group-title";
    heading.textContent = t(group.titleKey);
    const items = group.items.map((item) => {
      const owned = isShopEntryOwned(group.kind, item);
      const have = group.kind === "decor" ? fruits : toSafeCount(farm.fruits[item.fruit]);
      const canBuy = !owned && have >= item.cost;
      const row = document.createElement("div");
      row.className = "shop-item" + (owned ? " is-owned" : group.kind === "decor" ? "" : " is-locked");
      row.dataset.shopItem = item.id;
      const emoji = document.createElement("span");
      emoji.className = "shop-emoji";
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = item.emoji;
      const body = document.createElement("span");
      body.className = "shop-body";
      const name = document.createElement("strong");
      name.textContent = shopEntryName(group.kind, item);
      const cost = document.createElement("span");
      if (owned) cost.textContent = t("shop.owned");
      else if (group.kind === "season") cost.textContent = t("shop.lockedApples", { cost: item.cost });
      else if (group.kind === "avatar") cost.textContent = t("shop.lockedOranges", { cost: item.cost });
      else cost.textContent = t("shop.cost", { cost: item.cost });
      body.append(name, cost);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "shop-buy-btn";
      btn.dataset.shopBuy = item.id;
      btn.disabled = owned || !canBuy;
      if (owned) btn.textContent = t("shop.owned");
      else if (group.kind === "season") btn.textContent = t("shop.buyApples", { cost: item.cost });
      else if (group.kind === "avatar") btn.textContent = t("shop.buyOranges", { cost: item.cost });
      else btn.textContent = t("shop.buy", { cost: item.cost });
      row.append(emoji, body, btn);
      return row;
    });
    section.append(heading, ...items);
    return section;
  });
  shopItemsEl.replaceChildren(...sections);
}

function buyShopItem(id) {
  const entry = shopEntry(id);
  if (!entry) return;
  const { kind, item } = entry;
  if (isShopEntryOwned(kind, item)) return;
  if (kind === "decor") {
    if (!Array.isArray(farm.decor)) farm.decor = [];
    if (totalFruits() < item.cost) {
      showToast(t("shop.notEnough"));
      return;
    }
    consumeFruits(item.cost);
    farm.decor.push(item.id);
    saveFarm();
    renderFarm();
    renderShop();
    showToast(t("shop.bought", { item: shopEntryName(kind, item) }));
    return;
  }
  const have = toSafeCount(farm.fruits[item.fruit]);
  if (have < item.cost) {
    showToast(t(kind === "season" ? "shop.notEnoughApples" : "shop.notEnoughOranges"));
    return;
  }
  farm.fruits[item.fruit] = have - item.cost;
  if (kind === "season") {
    farm.unlocks.seasons.push(item.id);
    settings.accent = SEASON_ACCENTS[item.id];
    saveSettings();
    saveFarm();
    applyAccent();
    renderFarm();
  } else {
    farm.unlocks.avatars.push(item.id);
    farm.character = item.id;
    saveFarm();
    renderCharacter();
    renderFarm();
  }
  renderShop();
  showToast(t("shop.bought", { item: shopEntryName(kind, item) }));
}

function renderDecor() {
  if (!farmDecorEl) return;
  const owned = Array.isArray(farm.decor) ? farm.decor : [];
  const nodes = owned.map((id) => {
    const item = SHOP_ITEMS.find((entry) => entry.id === id);
    if (!item) return null;
    const span = document.createElement("span");
    span.className = `farm-decor-item farm-decor-item--${item.id}`;
    span.dataset.decor = item.id;
    span.textContent = item.emoji;
    return span;
  }).filter(Boolean);
  farmDecorEl.replaceChildren(...nodes);
}

let harvestFx = null; // { type } while a freshly harvested fruit is celebrated on the farm
let harvestFxTimer = null;

function clearHarvestFx() {
  if (harvestFxTimer) clearTimeout(harvestFxTimer);
  harvestFxTimer = null;
  harvestFx = null;
}

// Show the ripe plant with its big fruit for a few seconds after harvesting.
function showHarvestFx(type) {
  if (harvestFxTimer) clearTimeout(harvestFxTimer);
  harvestFx = { type };
  harvestFxTimer = setTimeout(() => {
    harvestFxTimer = null;
    harvestFx = null;
    renderFarm();
  }, 5000);
}

// Give one finished focus session to the matching plant (minutes = the focus
// length that was chosen when that session started). Returns what happened so
// the finish notice can tell the user.
function awardFocusSession(minutes) {
  const type = plantTypeForMinutes(minutes);
  const result = {
    type,
    minutes,
    upgrades: type ? farm.plants[type] + 1 : null,
    harvested: false,
  };

  // Streak: every finished focus session adds its minutes to the lifetime
  // total. The streak stays locked until 60 minutes are reached in total, then
  // it counts consecutive local days with at least one finished focus session.
  if (!farm.streak) farm.streak = freshStreak();
  const streak = farm.streak;
  const streakWasOn = toSafeCount(streak.totalMinutes) >= STREAK_UNLOCK_MINUTES;
  streak.totalMinutes = toSafeCount(streak.totalMinutes) + toSafeCount(minutes);
  const today = localDayKey();
  if (streak.lastDay === today) {
    if (streak.days < 1) streak.days = 1;
  } else if (streak.lastDay && daysBetweenKeys(streak.lastDay, today) === 1 && streak.days > 0) {
    streak.days = toSafeCount(streak.days) + 1;
  } else {
    streak.days = 1;
  }
  streak.lastDay = today;
  streak.best = Math.max(toSafeCount(streak.best), streak.days);
  const streakNowOn = streak.totalMinutes >= STREAK_UNLOCK_MINUTES;
  result.streak = {
    unlocked: streakNowOn,
    unlockedNow: !streakWasOn && streakNowOn,
    days: streak.days,
    totalMinutes: streak.totalMinutes,
  };

  clearHarvestFx();
  if (type) {
    if (result.upgrades >= PLANT_MAX_UPGRADES) {
      farm.plants[type] = 0;
      farm.fruits[type] = toSafeCount(farm.fruits[type]) + 1;
      result.harvested = true;
      result.upgrades = 0;
    } else {
      farm.plants[type] = result.upgrades;
    }
  }

  recordFocusStats(toSafeCount(minutes), result.harvested);
  saveFarm();
  if (result.harvested) showHarvestFx(type);
  renderFarm({ type, harvested: result.harvested });
  checkAchievements();
  renderStats();
  renderShop();
  return result;
}

function createPlantCard(type, nextType, animation = {}) {
  const upgrades = toSafeCount(farm.plants[type], PLANT_MAX_UPGRADES - 1);
  const level = plantLevelFor(upgrades);
  const harvestShow = Boolean(harvestFx && harvestFx.type === type);
  const iconStage = harvestShow ? 4 : level;

  const card = document.createElement("div");
  card.className = "plant-card" + (type === nextType ? " is-next" : "");
  card.dataset.plant = type;
  if (harvestShow) card.classList.add("is-harvested");
  else if (animation.type === type) card.classList.add("is-growing");

  const head = document.createElement("div");
  head.className = "plant-card-head";

  const stage = document.createElement("span");
  stage.className =
    "plant-card-stage" + (iconStage === 0 ? " is-empty" : "") + (iconStage === 4 ? " is-ripe" : "");
  stage.setAttribute("aria-hidden", "true");
  stage.innerHTML = iconStage === 0 ? soilSvg() : plantSvg(type, iconStage);

  const title = document.createElement("div");
  title.className = "plant-card-title";
  const nameEl = document.createElement("strong");
  nameEl.textContent = t(`plant.${type}`);
  const ruleEl = document.createElement("span");
  ruleEl.className = "plant-card-rule";
  ruleEl.textContent = t(`plant.rule.${type}`);
  title.append(nameEl, ruleEl);

  const upgradeEl = document.createElement("span");
  upgradeEl.className = "plant-card-count";
  upgradeEl.textContent = `${upgrades}/${PLANT_MAX_UPGRADES}`;

  head.append(stage, title, upgradeEl);

  const pips = document.createElement("div");
  pips.className = "plant-pips";
  pips.setAttribute("role", "progressbar");
  pips.setAttribute("aria-valuemin", "0");
  pips.setAttribute("aria-valuemax", String(PLANT_MAX_UPGRADES));
  pips.setAttribute("aria-valuenow", String(upgrades));
  pips.setAttribute("aria-label", t("plant.progress", { plant: t(`plant.${type}`) }));
  for (let i = 0; i < PLANT_MAX_UPGRADES; i++) {
    const pip = document.createElement("span");
    pip.className = "pip" + (i < upgrades ? " is-filled" : "");
    pips.append(pip);
  }

  const foot = document.createElement("div");
  foot.className = "plant-card-foot";
  const levelEl = document.createElement("span");
  levelEl.className = "plant-card-level";
  levelEl.textContent = harvestShow ? t("plant.harvested") : t(level === 0 ? "plant.empty" : `plant.level${level}`);
  const rewardEl = document.createElement("span");
  rewardEl.className = "plant-card-reward";
  rewardEl.textContent = t("plant.reward", { fruit: t(`fruit.${type}`) });
  foot.append(levelEl, rewardEl);

  card.append(head, pips, foot);
  return card;
}

// What the streak card should show right now. The streak only counts while it
// is alive: a missed day (two or more days since the last focus session) breaks
// it, and focusing again starts a new streak at 1.
function getStreakView(today = localDayKey()) {
  const streak = (farm && farm.streak) || freshStreak();
  const total = toSafeCount(streak.totalMinutes);
  const goal = STREAK_UNLOCK_MINUTES;
  const savedBest = toSafeCount(streak.best);
  if (total < goal) {
    return { unlocked: false, state: "locked", days: 0, best: savedBest, total, done: total, goal };
  }
  let days = toSafeCount(streak.days);
  let state = "active";
  if (!streak.lastDay) {
    days = 0;
    state = "broken";
  } else {
    const gap = daysBetweenKeys(streak.lastDay, today);
    if (gap >= 2) {
      days = 0;
      state = "broken";
    } else if (gap === 1) {
      state = "dueToday";
    } else if (days < 1) {
      days = 0;
      state = "broken";
    }
  }
  return { unlocked: true, state, days, best: Math.max(savedBest, days), total, done: goal, goal };
}

// The pond under the plants opens once the focus streak is complete (the
// same one-hour total that turns the streak card on). While it is open it can
// water the plants once per local day; watering is a care action, it never
// replaces focus sessions for growth.
function getWaterState(today = localDayKey()) {
  const streak = getStreakView(today);
  const unlocked = streak.unlocked;
  const wateredToday = unlocked && farm.wateredOn === today;
  return {
    unlocked,
    wateredToday,
    state: !unlocked ? "locked" : wateredToday ? "watered" : "ready",
    done: Math.min(streak.goal, Math.max(0, streak.done)),
    goal: streak.goal,
  };
}

function renderWater() {
  if (!farmWaterBtn) return;
  const water = getWaterState();
  farmWaterBtn.dataset.state = water.state;
  farmWaterBtn.classList.toggle("is-locked", water.state === "locked");
  farmWaterBtn.classList.toggle("is-ready", water.state === "ready");
  farmWaterBtn.classList.toggle("is-watered", water.state === "watered");
  const canWater = water.state === "ready";
  farmWaterBtn.disabled = !canWater;
  farmWaterBtn.setAttribute("aria-disabled", String(!canWater));
  if (waterStatusEl) {
    waterStatusEl.textContent =
      water.state === "locked"
        ? t("water.lockedHint", { done: water.done, goal: water.goal })
        : water.state === "watered"
          ? t("water.wateredToday")
          : t("water.readyHint");
  }
}

let waterFxTimer = null;

function waterPlants() {
  if (!farmWaterBtn) return;
  const water = getWaterState();
  if (water.state !== "ready") return;

  farm.wateredOn = localDayKey();
  stats.watered = toSafeCount(stats.watered) + 1;
  saveStats();
  saveFarm();
  renderWater();
  checkAchievements();

  if (farmGardenEl) {
    farmGardenEl.classList.remove("is-watering");
    void farmGardenEl.offsetWidth; // restart the droplets if triggered again
    farmGardenEl.classList.add("is-watering");
  }
  farmWaterBtn.classList.add("is-watering");
  if (waterFxTimer) clearTimeout(waterFxTimer);
  waterFxTimer = setTimeout(() => {
    waterFxTimer = null;
    if (farmGardenEl) farmGardenEl.classList.remove("is-watering");
    if (farmWaterBtn) farmWaterBtn.classList.remove("is-watering");
  }, 1500);
}

function renderStreak() {
  if (!streakCard) {
    renderWater();
    return;
  }
  const view = getStreakView();
  const on = view.unlocked;

  streakCard.classList.toggle("is-on", on);
  streakCard.classList.toggle("is-locked", !on);
  streakCard.dataset.state = view.state;

  let valueText;
  let hintText;
  if (!on) {
    valueText = t("streak.locked");
    hintText = t("streak.lockedHint", { done: view.done, goal: view.goal });
  } else {
    valueText = view.days === 1 ? t("streak.day") : t("streak.days", { n: view.days });
    hintText =
      view.state === "active"
        ? t("streak.keepToday")
        : view.state === "dueToday"
          ? t("streak.keepTomorrow")
          : t("streak.broken");
  }

  if (streakValue) streakValue.textContent = valueText;
  if (streakHint) streakHint.textContent = hintText;
  if (streakBestEl) {
    const best = toSafeCount(view.best);
    if (best > 0) {
      streakBestEl.textContent = best === 1 ? t("streak.bestOne") : t("streak.best", { n: best });
      streakBestEl.hidden = false;
    } else {
      streakBestEl.textContent = "";
      streakBestEl.hidden = true;
    }
  }
  if (streakProgress) {
    const clamped = Math.min(view.goal, Math.max(0, view.done));
    streakProgress.hidden = on;
    streakProgress.setAttribute("aria-valuemax", String(view.goal));
    streakProgress.setAttribute("aria-valuenow", String(clamped));
    streakProgress.setAttribute("aria-valuetext", hintText);
    if (streakProgressFill) streakProgressFill.style.width = `${(clamped / view.goal) * 100}%`;
  }

  renderWater();
}

function renderFarm(animation = {}) {
  farmTitleEl.textContent = farm.name || t("farm.defaultName");

  // The plant the current (or next) focus timer will grow.
  const nextMinutes = focusSessionMinutes != null ? focusSessionMinutes : settings.focus;
  const nextType = plantTypeForMinutes(nextMinutes);

  // Garden: one dirt plot per plant type, each showing its real growth stage.
  // Fruit only appears on the plot for the harvest moment. Under the plots is
  // the farm pond, which stays locked until the focus streak is complete.
  if (farmPlotsEl) {
    const plots = PLANT_TYPES.map((type) => {
      const upgrades = toSafeCount(farm.plants[type], PLANT_MAX_UPGRADES - 1);
      const level = plantLevelFor(upgrades);
      const harvestShow = Boolean(harvestFx && harvestFx.type === type);
      const shownStage = harvestShow ? 4 : level;

      const plot = document.createElement("div");
      plot.className =
        `plot plot--${type} stage-${shownStage}` +
        (level >= 3 && !harvestShow ? " is-mature" : "") +
        (harvestShow ? " is-harvested" : "");
      plot.dataset.plant = type;
      plot.dataset.stage = String(shownStage);
      if (animation.type === type && !animation.harvested) plot.classList.add("is-new");

      const dropsEl = document.createElement("span");
      dropsEl.className = "plot-drops";
      dropsEl.setAttribute("aria-hidden", "true");

      const plantEl = document.createElement("span");
      plantEl.className = "plant";
      plantEl.innerHTML = plantSvg(type, shownStage); // stage 0 = bare soil with a seed hole

      const signEl = document.createElement("span");
      signEl.className = "plot-sign";
      signEl.textContent = t(`plant.short.${type}`);

      plot.append(dropsEl, plantEl, signEl);
      return plot;
    });
    farmPlotsEl.replaceChildren(...plots);
  }

  if (plantCardsEl) {
    plantCardsEl.replaceChildren(...PLANT_TYPES.map((type) => createPlantCard(type, nextType, animation)));
  }

  if (farmNextEl) {
    farmNextEl.textContent = nextType
      ? t("farm.next", { minutes: nextMinutes, plant: t(`plant.${nextType}`) })
      : t("farm.nextNone", { minutes: nextMinutes });
  }

  if (fruitBasketEl) {
    const chips = PLANT_TYPES.map((type) => {
      const n = toSafeCount(farm.fruits[type]);
      const label = t("farm.basketItem", { fruit: t(`fruit.${type}`), n });
      const harvestShow = Boolean(harvestFx && harvestFx.type === type);
      const chip = document.createElement("span");
      chip.className = "fruit-chip" + (harvestShow ? " is-new" : "");
      chip.dataset.fruit = type;
      chip.setAttribute("aria-label", label);
      chip.title = label;

      const icon = document.createElement("span");
      icon.className = "fruit-chip-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = fruitSvg(type);

      const count = document.createElement("span");
      count.className = "fruit-chip-count";
      count.textContent = String(n);
      chip.append(icon, count);
      return chip;
    });
    fruitBasketEl.replaceChildren(...chips);
  }

  const totalFruits = PLANT_TYPES.reduce((sum, type) => sum + toSafeCount(farm.fruits[type]), 0);
  farmCountEl.textContent = t("farm.harvestCount", { n: totalFruits });

  renderDecor();
  renderStreak();
}

// ---- Character ----
// Draw the chosen character in the farm scene and keep both pickers (onboarding
// and farm header) in sync. The speech bubble follows the timer state.
function characterLabel(type) {
  return `${t(`character.${type}`)} · ${t(`character.${type}Tag`)}`;
}

function updateCompanionMood() {
  if (!companionBubbleEl) return;
  const key = timerId ? (timerMode === "focus" ? "character.focus" : "character.rest") : "character.idle";
  const text = t(key);
  if (companionBubbleEl.textContent !== text) companionBubbleEl.textContent = text;
  if (companionEl) companionEl.classList.toggle("is-focusing", Boolean(timerId));
}

function renderCharacter() {
  const type = CHARACTERS.includes(farm.character) ? farm.character : DEFAULT_CHARACTER;
  characterChoiceBtns.forEach((btn) => {
    const choice = btn.dataset.characterChoice;
    const active = choice === type;
    const avatarItem = AVATAR_SHOP_ITEMS.find((item) => item.id === choice);
    const locked = Boolean(avatarItem) && !isAvatarUnlocked(choice);
    btn.classList.toggle("is-selected", active);
    btn.classList.toggle("is-locked", locked);
    btn.dataset.locked = String(locked);
    btn.setAttribute("aria-pressed", String(active));
    const lockEl = btn.querySelector("[data-character-lock]");
    if (lockEl) {
      lockEl.hidden = !locked;
      lockEl.textContent = locked ? `🔒 ${avatarItem.cost} 🍊` : "";
    }
    if (locked) btn.title = t("shop.lockedOranges", { cost: avatarItem.cost });
    else btn.removeAttribute("title");
  });
  if (companionEl) companionEl.dataset.character = type;
  if (companionArtEl) {
    companionArtEl.innerHTML = characterSvg(type);
    companionArtEl.setAttribute("role", "img");
    companionArtEl.setAttribute("aria-label", characterLabel(type));
  }
  updateCompanionMood();
}

// ---- Onboarding ----

function syncOnboardingSoundUI() {
  soundChoiceBtns.forEach((btn) => {
    btn.classList.toggle("is-selected", Boolean(farm.sound) && btn.dataset.sound === farm.sound);
  });
  if (soundContinueBtn) soundContinueBtn.hidden = !farm.sound;
}

function onboardingResumeStep() {
  const step = readOnboardingStep(farm && farm.onboardingStep);
  if (step === 3) return farm.sound ? 3 : 2;
  return step;
}

function showOnboardingStep(step) {
  // Never show the onboarding picker behind the language gate, account gate or
  // the mandatory intro video.
  if (
    !isLoggedIn() ||
    needsIntroVideo() ||
    (languageGate && !languageGate.hidden)
  ) {
    onboardingEl.hidden = true;
    syncModalState();
    return;
  }
  onboardingEl.hidden = false;
  syncOnboardingSoundUI();
  onboardingSteps.forEach((el) => {
    el.hidden = Number(el.dataset.step) !== step;
  });
  if (step === 1) {
    farmNameInput.focus();
  } else {
    // The clicked "Continue" button is now inside a hidden step: move focus to
    // the first control of the new step so keyboard users are not left behind.
    const current = document.activeElement;
    if (!current || !onboardingEl.contains(current) || current.closest("[hidden]")) {
      const first = focusableIn(onboardingEl)[0];
      if (first) first.focus();
    }
  }
  if (step === 3) introFarmName.textContent = farm.name || t("farm.defaultName");
  syncModalState();
}

// ---- Study timer ----

function formatClock(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function renderTimer() {
  const modeName = t(timerMode === "focus" ? "timer.focus" : "timer.break");
  timerDisplay.textContent = formatClock(remainingSeconds);
  timerToggle.textContent = timerId ? t("timer.pause") : t("timer.start");
  timerModeLabel.textContent = modeName;

  // Drain the ring as time passes: full circle at the start, empty at 0.
  const total = getTimerMinutes(timerMode) * 60;
  const elapsedFraction = Math.min(1, Math.max(0, 1 - remainingSeconds / total));
  timerProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * elapsedFraction);

  timerPanel.classList.toggle("is-running", Boolean(timerId));
  updateCompanionMood();

  document.title = timerId ? `${formatClock(remainingSeconds)} · ${modeName}` : t("app.title");
}

// The timer is saved after every change, so a refresh, a closed tab or a phone
// switching apps never sends it back to the starting time. A running timer
// stores its real end time (Date.now() ms), so time spent away is counted.
function saveTimerState() {
  try {
    localStorage.setItem(
      TIMER_KEY,
      JSON.stringify({
        mode: timerMode,
        running: Boolean(timerId),
        endAt: timerId ? timerEndAt : null,
        remainingSeconds,
        sessionMinutes: timerMode === "focus" ? focusSessionMinutes : null,
        serverSessionId: timerMode === "focus" ? serverFocusId : null,
        focusStartedAt: timerMode === "focus" ? focusStartedAt : null,
        focusServerPaused: timerMode === "focus" ? focusServerPaused : false,
      })
    );
  } catch {
    // ignore storage errors
  }
}

function loadTimerState() {
  try {
    const raw = localStorage.getItem(TIMER_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object") return null;
    const mode = TIMER_MODES.includes(parsed.mode) ? parsed.mode : "focus";
    const maxSeconds = getTimerMinutes(mode) * 60;
    const savedRemaining = Number(parsed.remainingSeconds);
    const remaining = Number.isFinite(savedRemaining)
      ? Math.min(maxSeconds, Math.max(0, Math.round(savedRemaining)))
      : maxSeconds;
    const endAtRaw = Number(parsed.endAt);
    const endAt = Number.isFinite(endAtRaw) && endAtRaw > 0 ? endAtRaw : null;
    const sessionRaw = Number(parsed.sessionMinutes);
    const sessionMinutes = Number.isFinite(sessionRaw) && sessionRaw > 0 ? Math.round(sessionRaw) : null;
    const serverRaw = typeof parsed.serverSessionId === "string" ? parsed.serverSessionId : "";
    const serverSessionId = isSessionIdValue(serverRaw) ? serverRaw : null;
    const startedRaw = Number(parsed.focusStartedAt);
    const focusStartedAt = Number.isFinite(startedRaw) && startedRaw > 0 ? startedRaw : null;
    return {
      mode,
      running: parsed.running === true && endAt !== null,
      endAt,
      remainingSeconds: remaining,
      sessionMinutes,
      serverSessionId,
      focusStartedAt,
      focusServerPaused: parsed.focusServerPaused === true,
    };
  } catch {
    return null;
  }
}

function applyTimerModeUI() {
  timerPanel.classList.toggle("is-break", timerMode === "break");
  modeButtons.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.mode === timerMode));
}

// ---- Finish notification + one focus/break cycle ----

function renderTimerNotice() {
  if (!noticeFinishedMode || !timerNotice) return;
  const focusFinished = noticeFinishedMode === "focus";
  timerNotice.dataset.kind = focusFinished ? "break" : "done";
  timerNoticeIcon.textContent = focusFinished ? "🎉" : "✅";
  timerNoticeTitle.textContent = t(focusFinished ? "timer.focusDoneTitle" : "timer.breakDoneTitle");
  timerNoticeText.textContent = focusFinished
    ? t("timer.breakStarted", { minutes: getTimerMinutes("break") })
    : t("timer.cycleDone");

  // Extra line shown when a finished focus session grew or harvested a plant.
  timerNotice.dataset.harvest = noticeHarvest && noticeHarvest.harvested ? "true" : "false";
  if (timerNoticeFarm) {
    if (noticeHarvest) {
      timerNoticeFarm.hidden = false;
      if (!noticeHarvest.type) {
        // A focus session under 10 minutes adds no plant growth.
        timerNoticeFarm.dataset.kind = "short";
        timerNoticeFarm.textContent = t("timer.farmTooShort");
      } else {
        timerNoticeFarm.dataset.kind = noticeHarvest.harvested ? "harvest" : "growth";
        timerNoticeFarm.textContent = noticeHarvest.harvested
          ? t("timer.farmHarvest", { fruit: t(`fruit.${noticeHarvest.type}`) })
          : t("timer.farmGrow", {
              plant: t(`plant.${noticeHarvest.type}`),
              n: noticeHarvest.upgrades,
            });
      }
    } else {
      timerNoticeFarm.hidden = true;
      timerNoticeFarm.textContent = "";
      delete timerNoticeFarm.dataset.kind;
    }
  }
}

function showTimerNotice(finishedMode, harvest = null) {
  noticeFinishedMode = finishedMode;
  noticeHarvest = finishedMode === "focus" ? harvest : null;
  // The notice is optional markup: if an older cached index.html is missing
  // it, the timer cycle should still work.
  if (!timerNotice) return;
  renderTimerNotice();
  timerNotice.hidden = false;
  // Restart the pop animation even if a notice is already on screen
  timerNotice.classList.remove("is-popping");
  void timerNotice.offsetWidth;
  timerNotice.classList.add("is-popping");
  if (noticeTimeoutId) clearTimeout(noticeTimeoutId);
  noticeTimeoutId = setTimeout(hideTimerNotice, 10000);
}

function hideTimerNotice() {
  if (noticeTimeoutId) {
    clearTimeout(noticeTimeoutId);
    noticeTimeoutId = null;
  }
  noticeFinishedMode = null;
  noticeHarvest = null;
  if (!timerNotice) return;
  timerNotice.hidden = true;
  timerNotice.classList.remove("is-popping");
}

// Called when a period reaches 0. One focus + break cycle only:
//   focus -> award the session, switch to the break and start it automatically.
//   break -> stop completely and get ready for the next focus (press Start again).
// Only a finished FOCUS session grows the garden; breaks never give plants.
function finishTimerPeriod(finishedMode, finishedAt = trustedNow(), options = {}) {
  stopTimer();
  if (finishedMode === "focus") {
    // Use the focus length chosen when this session started, not a number the
    // user may have typed while it was counting down.
    const minutes = focusSessionMinutes != null ? focusSessionMinutes : getTimerMinutes("focus");
    const creditId = options.serverSessionId || serverFocusId || null;
    const harvest = awardFocusSession(minutes);
    // Strict anti-cheat: only a session whose start was registered on the
    // server can earn leaderboard credit.
    if (creditId) submitFocusSession(minutes, finishedAt, creditId);
    clearFocusState();
    deferredRestore = null;
    restoredPendingFocus = false;
    focusSessionMinutes = null;
    timerMode = "break";
    remainingSeconds = getTimerMinutes("break") * 60;
    applyTimerModeUI();
    startTimer(); // starts counting the break automatically, saves state and redraws
    showTimerNotice("focus", harvest);
    showFinishNotification("focus");
    return;
  }

  // Break finished: the single cycle is complete, so stop and reset to focus.
  focusSessionMinutes = null;
  timerMode = "focus";
  remainingSeconds = getTimerMinutes("focus") * 60;
  applyTimerModeUI();
  saveTimerState();
  renderTimer();
  showTimerNotice("break", null);
  showFinishNotification("break");
}

function resumeRestoredRunningTimer(saved, serverSession) {
  const now = trustedNow();
  const maxMs =
    (serverSession && serverSession.minutes
      ? serverSession.minutes
      : getTimerMinutes(saved.mode)) *
    60 *
    1000;
  let leftMs = serverSession ? Number(serverSession.remainingMs) : NaN;
  if (!Number.isFinite(leftMs)) leftMs = saved.endAt - now;
  if (leftMs > maxMs) leftMs = maxMs;
  if (leftMs > 0) {
    timerEndAt = now + leftMs;
    remainingSeconds = Math.ceil(leftMs / 1000);
    timerMode = saved.mode;
    focusSessionMinutes =
      saved.mode === "focus"
        ? saved.sessionMinutes != null
          ? saved.sessionMinutes
          : getTimerMinutes("focus")
        : null;
    applyTimerModeUI();
    stopTimer();
    timerEndAt = now + leftMs;
    timerId = setInterval(timerTick, 250);
    saveTimerState();
    renderTimer();
    return;
  }
  stopTimer();
  remainingSeconds = 0;
  finishTimerPeriod(saved.mode, now, {
    serverSessionId: saved.mode === "focus" ? saved.serverSessionId || null : null,
  });
}

function restoreTimer() {
  const saved = loadTimerState();
  if (!saved) {
    applyTimerModeUI();
    return;
  }
  timerMode = saved.mode;
  // Restore the planned length of a focus session so a timer that finished
  // while the page was closed still grows the right plant.
  focusSessionMinutes =
    saved.mode === "focus"
      ? saved.sessionMinutes != null
        ? saved.sessionMinutes
        : getTimerMinutes("focus")
      : null;
  serverFocusId = saved.mode === "focus" ? saved.serverSessionId || null : null;
  focusStartedAt = saved.mode === "focus" ? saved.focusStartedAt || null : null;
  focusServerPaused = saved.focusServerPaused === true;
  applyTimerModeUI();

  if (saved.running) {
    remainingSeconds = saved.remainingSeconds;
    if (!clockVerifiedThisSession) {
      // Wait for the server-anchored clock before deciding whether a restored
      // session finished. Nothing is awarded from the device clock.
      deferredRestore = saved;
      stopTimer();
      renderTimer();
      return;
    }
    const serverSession =
      saved.mode === "focus" && saved.serverSessionId && isLoggedIn() ? null : null;
    resumeRestoredRunningTimer(saved, serverSession);
    return;
  }

  // Paused: keep the partial countdown; 0 means "fresh start"
  const maxSeconds = getTimerMinutes(timerMode) * 60;
  remainingSeconds = saved.remainingSeconds > 0 ? saved.remainingSeconds : maxSeconds;
  timerId = null;
  timerEndAt = null;
  renderTimer();
}

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
  timerEndAt = null;
}

// Leaving the account (logout, expired token, reset) must not leave a timer
// running in the background. Stop it, drop any finish notice and go back to a
// fresh focus countdown.
function haltActiveTimer() {
  cancelServerFocus();
  stopTimer();
  hideTimerNotice();
  timerMode = "focus";
  focusSessionMinutes = null;
  remainingSeconds = getTimerMinutes("focus") * 60;
  applyTimerModeUI();
  saveTimerState();
  renderTimer();
}

function startLocalTimer() {
  if (remainingSeconds <= 0) remainingSeconds = getTimerMinutes(timerMode) * 60;
  if (timerMode === "focus" && focusSessionMinutes == null) focusSessionMinutes = getTimerMinutes("focus");
  if (timerMode === "focus" && !focusStartedAt && !serverFocusId) focusStartedAt = trustedNow();
  // Count against the trusted clock, so the timer stays exact even if the
  // browser slows down background tabs and cannot be sped up by changing the
  // device date.
  stopTimer();
  timerEndAt = trustedNow() + remainingSeconds * 1000;
  persistTrustedClock(true);
  timerId = setInterval(timerTick, 250);
  saveTimerState();
  renderTimer();
}

function clearFocusState() {
  serverFocusId = null;
  focusStartedAt = null;
  focusServerPaused = false;
  focusServerPending = false;
  focusPausePromise = null;
  focusStartRequestId += 1;
}

function cancelServerFocus() {
  const id = serverFocusId;
  if (id && isLoggedIn()) {
    apiRequest("/focus/stop", { method: "POST", body: { sessionId: id } }).catch(() => {});
  }
  clearFocusState();
}

function beginFocusSession() {
  if (focusServerPending) return;
  if (deferredRestore) {
    syncServerClock(true).then(() => {
      resolveDeferredRestore();
      if (restoredPendingFocus) return; // wait for /me reconciliation
      if (!deferredRestore) {
        if (!timerId && !focusStartedAt && timerMode === "focus") beginFocusSession();
        return;
      }
      // Still unverified (offline): run locally without leaderboard credit.
      deferredRestore = null;
      focusSessionMinutes = getTimerMinutes("focus");
      remainingSeconds = focusSessionMinutes * 60;
      serverFocusId = null;
      focusStartedAt = trustedNow();
      focusServerPaused = false;
      startLocalTimer();
    });
    return;
  }
  focusSessionMinutes = getTimerMinutes("focus");
  remainingSeconds = focusSessionMinutes * 60;
  const finishLocal = () => {
    serverFocusId = null;
    focusStartedAt = trustedNow();
    focusServerPaused = false;
    startLocalTimer();
  };
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  if (!isLoggedIn() || offline) {
    // Strict offline policy: a session started offline still runs the local
    // timer and farm, but can never earn leaderboard credit.
    finishLocal();
    return;
  }
  const run = async () => {
    if (!clockVerifiedThisSession) {
      await syncServerClock(true);
    }
    if (!clockVerifiedThisSession) {
      finishLocal();
      return;
    }
    const minutes = focusSessionMinutes;
    const sessionId = randomHex(16);
    focusServerPending = true;
    const requestId = ++focusStartRequestId;
    try {
      const data = await apiRequest("/focus/start", {
        method: "POST",
        body: { sessionId, minutes },
      });
      if (requestId !== focusStartRequestId) return;
      focusServerPending = false;
      const active = data && data.active ? data.active : { sessionId, minutes, startedAt: trustedNow(), pausedAt: 0, pausedTotal: 0 };
      serverFocusId = active.sessionId;
      focusStartedAt = active.startedAt;
      focusServerPaused = active.pausedAt > 0;
      const elapsedMs = Math.max(
        0,
        (active.pausedAt > 0 ? active.pausedAt : trustedNow()) - active.startedAt - (active.pausedTotal || 0)
      );
      const leftMs = active.minutes * 60000 - elapsedMs;
      remainingSeconds = Math.max(1, Math.ceil(leftMs / 1000));
      if (leftMs <= 0) {
        finishTimerPeriod("focus", trustedNow(), { serverSessionId: active.sessionId });
        return;
      }
      startLocalTimer();
    } catch (err) {
      if (requestId !== focusStartRequestId) return;
      focusServerPending = false;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (err && err.code === "focus_active" && err.data && err.data.active) {
        showToast(t("focus.activeElsewhere"));
        reconcileActiveFocus(err.data.active);
        return;
      }
      if (err && err.code === "focus_paused") {
        showToast(t("focus.activeElsewhere"));
        return;
      }
      // Network / server hiccup: run locally without leaderboard credit.
      finishLocal();
    }
  };
  run();
}

function startTimer() {
  if (focusServerPending) return;
  if (timerMode === "focus" && !focusStartedAt && !serverFocusId) {
    beginFocusSession();
    return;
  }
  if (timerMode === "focus" && serverFocusId && focusServerPaused) {
    resumeFocusOnServer();
    return;
  }
  startLocalTimer();
}

function resumeFocusOnServer() {
  const id = serverFocusId;
  if (!id) {
    startLocalTimer();
    return;
  }
  focusServerPaused = false;
  const local = () => startLocalTimer();
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    local();
    return;
  }
  const ready = focusPausePromise ? focusPausePromise.catch(() => {}) : Promise.resolve();
  ready
    .then(() => apiRequest("/focus/resume", { method: "POST", body: { sessionId: id } }))
    .then((data) => {
      if (data && data.active) {
        const active = data.active;
        focusStartedAt = active.startedAt;
        const elapsedMs = Math.max(0, trustedNow() - active.startedAt - (active.pausedTotal || 0));
        const leftMs = active.minutes * 60000 - elapsedMs;
        remainingSeconds = Math.max(1, Math.ceil(leftMs / 1000));
        if (leftMs <= 0) {
          finishTimerPeriod("focus", trustedNow(), { serverSessionId: id });
          return;
        }
      }
      local();
    })
    .catch((err) => {
      if (err && err.code === "no_active_focus") {
        serverFocusId = null;
        focusServerPaused = false;
      }
      local();
    });
}

function pauseTimer() {
  if (!timerId) return;
  const leftMs = Math.max(0, timerEndAt - trustedNow());
  clearInterval(timerId);
  timerId = null;
  timerEndAt = null;
  remainingSeconds = Math.ceil(leftMs / 1000);
  if (timerMode === "focus" && serverFocusId && !focusServerPaused) {
    focusServerPaused = true;
    if (isLoggedIn()) {
      focusPausePromise = apiRequest("/focus/pause", { method: "POST", body: { sessionId: serverFocusId } }).catch(
        () => null
      );
    }
  }
  saveTimerState();
  renderTimer();
}

function setTimerMode(mode) {
  cancelServerFocus();
  stopTimer();
  hideTimerNotice();
  timerMode = mode;
  focusSessionMinutes = null;
  remainingSeconds = getTimerMinutes(mode) * 60;
  applyTimerModeUI();
  saveTimerState();
  renderFarm(); // refresh the "Focus N min -> plant" hint and highlighted card
  renderTimer();
}

let lastTimerPersistMono = 0;

function timerTick() {
  const nowMono = monoNow();
  const leftMs = timerEndAt - trustedNow();
  remainingSeconds = Math.max(0, Math.ceil(leftMs / 1000));
  if (nowMono - lastTimerPersistMono > 2000) {
    lastTimerPersistMono = nowMono;
    saveTimerState();
  }
  if (leftMs <= 0) {
    const finishedMode = timerMode;
    const finishedAt = timerEndAt || trustedNow();
    stopTimer();
    playFinishSound();
    // Focus finished -> auto-start the single break (which then stops).
    // Break finished -> finishTimerPeriod stops the timer for good.
    finishTimerPeriod(finishedMode, finishedAt);
    return;
  }
  renderTimer();
}

// ---- Timer duration inputs + day/night theme ----

function renderDurationInputs() {
  focusMinutesInput.value = String(settings.focus);
  breakMinutesInput.value = String(settings.break);
  focusModeBtn.textContent = t("timer.focusBtn", { n: settings.focus });
  breakModeBtn.textContent = t("timer.breakBtn", { n: settings.break });
}

function handleDurationChange(mode) {
  const field = mode === "focus" ? focusMinutesInput : breakMinutesInput;
  const previous = settings[mode];
  const next = clampSettingMinutes(field.value, previous);
  field.value = String(next); // always show the clean, clamped value

  if (next === previous) return;
  settings[mode] = next;
  saveSettings();
  renderDurationInputs();
  renderFarm(); // the highlighted plant follows the chosen focus length

  // If we just changed the length of the active mode AND the timer is not
  // running, reset it to show the new time. A running timer keeps counting —
  // editing a number must never wipe out study progress.
  if (mode === timerMode && !timerId) setTimerMode(timerMode);
}

function isDaytime(date = new Date()) {
  const hour = date.getHours();
  return hour >= DAY_START_HOUR && hour < DAY_END_HOUR;
}

function resolvedTheme() {
  if (settings.themeMode === "day" || settings.themeMode === "sepia" || settings.themeMode === "rose") return "light";
  if (settings.themeMode === "night") return "dark";
  return isDaytime() ? "light" : "dark";
}

// The sun and moon cross the farm sky along an arc based on the real clock:
// sunrise at 06:00 on the left, noon at the top, sunset at 18:00 on the right,
// then the moon rises on the left at 18:00 and sets on the right at 06:00.
const SKY_START_X = 8; // percent from the left edge
const SKY_TRAVEL_X = 84; // percent travelled from left to right
const SKY_HORIZON_Y = 27; // percent from the top: behind the hills
const SKY_PEAK_LIFT = 19; // percent the arc rises at mid-session
let farmSkyReady = false;

function placeCelestialBody(el, progress) {
  const clamped = Math.min(1, Math.max(0, progress));
  const x = SKY_START_X + clamped * SKY_TRAVEL_X;
  const y = SKY_HORIZON_Y - Math.sin(clamped * Math.PI) * SKY_PEAK_LIFT;
  el.style.left = `${x.toFixed(2)}%`;
  el.style.top = `${y.toFixed(2)}%`;
}

function updateFarmSky(date = new Date()) {
  if (!farmScene || !farmSun || !farmMoon) return;

  // The first placement must be instant (no 10s slide from the CSS defaults).
  // Force a style flush with transitions off, then re-enable them for later
  // updates so the bodies drift smoothly as time passes.
  if (!farmSkyReady) {
    farmSun.style.transition = "none";
    farmMoon.style.transition = "none";
    if (farmGlow) farmGlow.style.transition = "none";
  }

  let showSun = false;
  let showMoon = false;
  let sunProgress = 0.5;
  let moonProgress = 0.5;

  if (settings.themeMode === "day") {
    // Forced Day: a bright high sun, no moon.
    showSun = true;
    sunProgress = 0.55;
  } else if (settings.themeMode === "night") {
    // Forced Night: a high moon at midnight.
    showMoon = true;
    moonProgress = 0.5;
  } else {
    // Auto: follow the real local time.
    const minutes = date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
    const dayStart = DAY_START_HOUR * 60;
    const dayEnd = DAY_END_HOUR * 60;
    const nightEnd = (24 + DAY_START_HOUR) * 60;
    if (minutes >= dayStart && minutes < dayEnd) {
      showSun = true;
      sunProgress = (minutes - dayStart) / (dayEnd - dayStart);
    } else {
      showMoon = true;
      const nightMinutes = minutes >= dayEnd ? minutes : minutes + 24 * 60;
      moonProgress = (nightMinutes - dayEnd) / (nightEnd - dayEnd);
    }
  }

  if (showSun) {
    placeCelestialBody(farmSun, sunProgress);
    farmSun.style.opacity = "1";
  } else {
    farmSun.style.opacity = "0";
  }

  if (showMoon) {
    placeCelestialBody(farmMoon, moonProgress);
    farmMoon.style.opacity = "1";
  } else {
    farmMoon.style.opacity = "0";
  }

  if (farmGlow) {
    if (showSun) {
      // Warm horizon glow that peaks while the sun is low (sunrise / sunset).
      const low = Math.max(0, 1 - Math.sin(sunProgress * Math.PI));
      const glow = Math.pow(low, 2) * 0.85;
      const x = SKY_START_X + sunProgress * SKY_TRAVEL_X;
      farmGlow.style.setProperty("--glow-x", `${x.toFixed(2)}%`);
      farmGlow.style.opacity = glow > 0.02 ? glow.toFixed(2) : "0";
    } else {
      farmGlow.style.opacity = "0";
    }
  }

  if (!farmSkyReady) {
    void farmScene.offsetWidth; // commit the initial positions without animating
    farmSun.style.transition = "";
    farmMoon.style.transition = "";
    if (farmGlow) farmGlow.style.transition = "";
    farmSkyReady = true;
  }
}

// Each accent colour also changes the farm scene to one of the four seasons:
// violet = spring, forest = summer, ocean = winter, sunset = autumn.
function renderSeason() {
  const accent = resolvedAccent();
  const season = ACCENT_SEASONS[accent] || "spring";
  if (farmScene) farmScene.dataset.season = season;
  if (!farmSeasonEl) return;
  const chars = SEASON_PARTICLES[season] || SEASON_PARTICLES.spring;
  const nodes = chars.map((char, index) => {
    const span = document.createElement("span");
    span.className = "season-particle";
    span.setAttribute("aria-hidden", "true");
    span.textContent = char;
    const left = Math.round(((index * 37 + 7) % 100) + ((index % 3) - 1) * 3);
    const duration = 7 + ((index * 3) % 7);
    const delay = -((index * 1.7) % duration);
    const size = 12 + ((index * 5) % 12);
    const drift = (index % 2 === 0 ? 1 : -1) * (12 + ((index * 7) % 26));
    const spin = (index % 2 === 0 ? 1 : -1) * (160 + ((index * 31) % 180));
    const top = season === "summer" ? `${18 + ((index * 17) % 62)}%` : "-10px";
    span.style.left = `${Math.max(2, Math.min(96, left))}%`;
    span.style.top = top;
    span.style.fontSize = `${size}px`;
    span.style.setProperty("--dur", `${duration}s`);
    span.style.setProperty("--delay", `${delay.toFixed(2)}s`);
    span.style.setProperty("--drift", `${drift}px`);
    span.style.setProperty("--spin", `${spin}deg`);
    span.style.setProperty("--opacity", String(0.55 + (index % 4) * 0.12));
    return span;
  });
  farmSeasonEl.replaceChildren(...nodes);
}

function applyAccent() {
  const accent = resolvedAccent();
  document.documentElement.dataset.accent = accent;
  accentButtons.forEach((btn) => {
    const choice = btn.dataset.accentOption;
    const active = choice === accent;
    const seasonId = ACCENT_SEASONS[choice] || "spring";
    const seasonItem = SEASON_SHOP_ITEMS.find((item) => item.id === seasonId);
    const locked = Boolean(seasonItem) && !isSeasonUnlocked(seasonId);
    btn.classList.toggle("is-active", active);
    btn.classList.toggle("is-locked", locked);
    btn.dataset.locked = String(locked);
    btn.setAttribute("aria-pressed", String(active));
    const lockEl = btn.querySelector("[data-accent-lock]");
    if (lockEl) {
      lockEl.hidden = !locked;
      lockEl.textContent = locked ? `🔒 ${seasonItem.cost} 🍎` : "";
    }
    if (locked) btn.title = t("shop.lockedApples", { cost: seasonItem.cost });
    else btn.removeAttribute("title");
  });
  renderSeason();
}

function applyTheme() {
  const theme = resolvedTheme();
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.themeMode = settings.themeMode;
  applyAccent();
  const metaColor =
    settings.themeMode === "sepia"
      ? "#F1E7D3"
      : settings.themeMode === "rose"
        ? "#FBEAEE"
        : theme === "dark"
          ? "#0D1126"
          : "#F4F1EA";
  if (themeColorMeta) themeColorMeta.setAttribute("content", metaColor);
  updateFarmSky(new Date());

  skyIcon.textContent =
    settings.themeMode === "sepia" || settings.themeMode === "rose"
      ? "🎨"
      : theme === "dark"
        ? "🌙"
        : "☀️";
  if (settings.themeMode === "auto") {
    skyLabel.textContent = t(theme === "dark" ? "sky.autoNight" : "sky.autoDay");
  } else if (settings.themeMode === "day") {
    skyLabel.textContent = t("sky.dayMode");
  } else if (settings.themeMode === "night") {
    skyLabel.textContent = t("sky.nightMode");
  } else {
    skyLabel.textContent = t(`theme.${settings.themeMode}`);
  }
  skyClock.textContent = new Date().toLocaleTimeString(TIME_LOCALES[currentLang] || TIME_LOCALES.en, {
    hour: "numeric",
    minute: "2-digit",
  });

  themeButtons.forEach((btn) => {
    const active = btn.dataset.themeMode === settings.themeMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  syncClockWarning();
}

// ---- Language ----
// 1) Copy text from the dictionary onto every element that has a data-i18n* attribute.
// 2) Switch <html lang dir> so the layout flips for Arabic (RTL).
// 3) Redraw the parts built in JavaScript (tasks, farm, timer, sounds, theme bar).

function applyStaticText() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAriaLabel));
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.setAttribute("title", t(el.dataset.i18nTitle));
  });

  langButtons.forEach((btn) => {
    const active = btn.dataset.lang === currentLang;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

function applyLanguage(lang) {
  currentLang = LANGUAGES.includes(lang) ? lang : "en";
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === "ar" ? "rtl" : "ltr";

  applyStaticText();
  introFarmName.textContent = farm.name || t("farm.defaultName");
  render();
  renderFarm();
  renderCharacter();
  renderTimer();
  renderDurationInputs();
  updateSoundUI();
  if (noticeFinishedMode) renderTimerNotice();
  applyTheme();
  syncResetButton();
  renderAccountUI();
  renderAuthGate();
  renderLeaderboard();
  renderBoardFilters();
  renderFriends();
  renderProfileCard();
  renderStats();
  renderAchievements();
  renderShop();
  renderIntroSettings();
  renderRecoveryCode();
  renderSyncStatus();
  renderPushSettings();
  renderPasskeys();
  updateIntroVideoUI();
}

// ---- Accounts + leaderboard API ----
// The app needs an account (username + password). The Worker stores only a
// salted PBKDF2 hash of the password and a SHA-256 of the login token; the
// browser keeps the token in localStorage. Focus sessions are queued on the
// device first and credited one finished session at a time.

function isTokenValue(value) {
  return typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
}

function isSessionIdValue(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(value);
}

function randomHex(bytes) {
  const arr = new Uint8Array(bytes);
  if (window.crypto && typeof window.crypto.getRandomValues === "function") {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

// ---- Device id (non-secret label shown to the account owner) ----
function deviceId() {
  try {
    let id = localStorage.getItem("lazy-list-device-id");
    if (!id || !/^[a-z0-9-]{8,64}$/.test(id)) {
      id = "web-" + randomHex(8);
      try {
        localStorage.setItem("lazy-list-device-id", id);
      } catch {
        // ignore storage errors
      }
    }
    return id;
  } catch {
    return "web";
  }
}

// ---- Recovery codes (kept locally per account, never shown to anyone else) ----
function recoveryKeyFor(username) {
  return RECOVERY_PREFIX + String(username || "").trim().toLowerCase();
}

function getStoredRecoveryCode(username = auth.username) {
  const name = String(username || "").trim();
  if (!name) return "";
  try {
    return String(localStorage.getItem(recoveryKeyFor(name)) || "");
  } catch {
    return "";
  }
}

function storeRecoveryCode(username, code) {
  const name = String(username || "").trim();
  const value = String(code || "").trim();
  if (!name || !value) return;
  try {
    localStorage.setItem(recoveryKeyFor(name), value);
  } catch {
    // ignore storage errors
  }
  renderRecoveryCode();
}

function renderRecoveryCode() {
  if (!recoveryCodeEl) return;
  const code = isLoggedIn() ? getStoredRecoveryCode(auth.username) : "";
  recoveryCodeEl.textContent = code || t("account.recoveryNotStored");
  if (regenRecoverySubmitBtn) {
    regenRecoverySubmitBtn.disabled = !isLoggedIn() || Boolean(accountBusy);
  }
}

// ---- Password strength meter ----
function passwordStrengthLevel(password) {
  const value = String(password || "");
  if (!value) return "";
  let score = 0;
  if (value.length >= 6) score += 1;
  if (value.length >= 10) score += 1;
  if (value.length >= 14) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/[0-9]/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  if (value.length < 6) return "weak";
  if (score >= 5) return "strong";
  if (score >= 4) return "good";
  if (score >= 2) return "fair";
  return "weak";
}

function renderPasswordStrength(el, password) {
  if (!el) return;
  const level = passwordStrengthLevel(password);
  if (!level) {
    el.textContent = "";
    el.removeAttribute("data-level");
    return;
  }
  el.dataset.level = level;
  el.textContent = t("strength.label", { level: t(`strength.${level}`) });
}

// ---- Unsent focus sessions (offline queue) ----
// Kept separately from the login and grouped by username, so logging out,
// resetting, or an expired token never throws finished sessions away, and a
// different account on the same device can never send someone else's queue.

function pendingKeyFor(username) {
  return String(username || "").trim().toLowerCase();
}

function cleanPendingItem(item) {
  if (!item || typeof item !== "object") return null;
  if (!isSessionIdValue(item.sessionId)) return null;
  const minutes = Math.round(Number(item.minutes));
  if (!Number.isFinite(minutes) || minutes < MIN_MINUTES || minutes > MAX_MINUTES) return null;
  let finishedAt = Number(item.finishedAt);
  const now = trustedNow();
  if (!Number.isFinite(finishedAt) || finishedAt <= 0 || finishedAt > now + 5 * 60 * 1000) {
    finishedAt = now;
  }
  // Strict offline policy: only sessions that were started on the server
  // (serverStarted) can ever be sent for leaderboard credit.
  if (item.serverStarted !== true) return null;
  return {
    sessionId: item.sessionId,
    minutes,
    finishedAt: Math.round(finishedAt),
    streak: 0,
    serverStarted: true,
  };
}

function readPendingMap() {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out = {};
    Object.keys(parsed).forEach((name) => {
      if (!Array.isArray(parsed[name])) return;
      const items = parsed[name]
        .map(cleanPendingItem)
        .filter(Boolean)
        .slice(-MAX_PENDING_PER_USER);
      if (items.length) out[pendingKeyFor(name)] = items;
    });
    return out;
  } catch {
    return {};
  }
}

function writePendingMap(map) {
  try {
    if (Object.keys(map).length === 0) localStorage.removeItem(PENDING_KEY);
    else localStorage.setItem(PENDING_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function loadPendingSessions(username) {
  return readPendingMap()[pendingKeyFor(username)] || [];
}

function savePendingSessions(username, items) {
  const key = pendingKeyFor(username);
  if (!key) return;
  const map = readPendingMap();
  const cleaned = items
    .map(cleanPendingItem)
    .filter(Boolean)
    .slice(-MAX_PENDING_PER_USER);
  if (cleaned.length) map[key] = cleaned;
  else delete map[key];
  writePendingMap(map);
}

function loadAuth() {
  const fresh = () => ({ token: "", username: "" });
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object") return fresh();
    const token = isTokenValue(parsed.token) ? parsed.token : "";
    const username = typeof parsed.username === "string" ? parsed.username.trim().slice(0, 16) : "";
    // Older versions stored the queue inside the login object. Move it to the
    // per-username queue with the old session ids, counted as finishing now.
    if (username && Array.isArray(parsed.pending)) {
      const migrated = parsed.pending
        .map((item) =>
          item
            ? cleanPendingItem({
                sessionId: item.sessionId,
                minutes: item.minutes,
                finishedAt: trustedNow(),
                streak: 0,
              })
            : null
        )
        .filter(Boolean);
      if (migrated.length) {
        const current = loadPendingSessions(username);
        const known = new Set(current.map((item) => item.sessionId));
        const merged = current.concat(migrated.filter((item) => !known.has(item.sessionId)));
        savePendingSessions(username, merged);
      }
      delete parsed.pending;
      try {
        localStorage.setItem(AUTH_KEY, JSON.stringify(parsed));
      } catch {
        // ignore storage errors
      }
    }
    if (!token || !username) return fresh();
    return { token, username };
  } catch {
    return fresh();
  }
}

function saveAuth() {
  try {
    // Never store the queue inside the login object any more; it lives in
    // PENDING_KEY, grouped by username.
    localStorage.setItem(AUTH_KEY, JSON.stringify({ token: auth.token, username: auth.username }));
  } catch {
    // ignore storage errors
  }
}

function isLoggedIn() {
  return Boolean(auth.token);
}

function hasReturningAccount() {
  try {
    return localStorage.getItem(RETURNING_KEY) === "1";
  } catch {
    return false;
  }
}

function markReturningAccount() {
  try {
    localStorage.setItem(RETURNING_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

// Fresh device -> offer account creation. If this device already has tasks, a
// farm, progress through onboarding, or has logged in before -> show the log-in
// tab first.
function defaultAuthMode() {
  if (
    tasks.length > 0 ||
    farm.onboarded ||
    farm.name ||
    farm.sound ||
    farm.onboardingStep > 1 ||
    hasReturningAccount()
  ) {
    return "login";
  }
  return "signup";
}

function apiError(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

function apiRequest(path, options = {}) {
  if (typeof fetch !== "function") return Promise.reject(apiError("network"));
  const init = { method: options.method || "GET", headers: {} };
  if (options.body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }
  const token = options.token !== undefined ? options.token : auth.token;
  if (token) init.headers["Authorization"] = `Bearer ${token}`;
  // Never wait forever on a stuck request: give up after 15 seconds.
  let controller = null;
  let timeoutId = null;
  if (typeof AbortController === "function") {
    controller = new AbortController();
    init.signal = controller.signal;
    timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  }
  const startedMono = monoNow();
  return fetch(LEADERBOARD_API + path, init)
    .catch(() => {
      // The browser never got a reply (offline, DNS, CORS, blocked request, timeout).
      throw apiError("network");
    })
    .then((res) =>
      res
        .json()
        .catch(() => ({}))
        .then((data) => {
          // Server time is authoritative for the anti-cheat clock, even on
          // error replies such as daily/time limits. Adding half the round
          // trip gives a close estimate of the time on receipt.
          if (data && data.serverTime !== undefined) {
            applyServerTime(data.serverTime, (monoNow() - startedMono) / 2);
          }
          if (!res.ok || !data || data.ok !== true) {
            const code =
              (data && data.error) || (res.status >= 500 ? "server_error" : "http_error");
            const err = apiError(code);
            err.data = data;
            err.status = res.status;
            throw err;
          }
          return data;
        })
    )
    .finally(() => {
      if (timeoutId) clearTimeout(timeoutId);
    });
}

let clockSyncPromise = null;
let lastClockSyncMono = -Infinity;

// Ask the lightweight /health endpoint for the server clock (throttled).
// Failures are silent: offline the trusted clock keeps advancing monotonically.
function syncServerClock(force = false) {
  if (clockSyncPromise) return clockSyncPromise;
  const mono = monoNow();
  if (!force && mono - lastClockSyncMono < CLOCK_SYNC_INTERVAL_MS) return Promise.resolve(false);
  lastClockSyncMono = mono;
  clockSyncPromise = apiRequest("/health", { token: "" })
    .then((data) => Boolean(data && Number.isFinite(Number(data.serverTime))))
    .catch(() => false)
    .finally(() => {
      clockSyncPromise = null;
    });
  return clockSyncPromise;
}

// Same list as BANNED_WORDS in leaderboard/worker.js: keep them in sync.
const BANNED_USERNAME_WORDS = [
  "fuck", "shit", "bitch", "asshole", "dick", "porn", "slut", "whore",
  "كس", "شرموط", "خرا", "قحبة", "عاهرة",
];

let usernamePattern = null;
try {
  usernamePattern = new RegExp("^[\\p{L}\\p{N}][\\p{L}\\p{N} ._-]*$", "u");
} catch {
  usernamePattern = /^[A-Za-z0-9][A-Za-z0-9 ._-]*$/;
}

function validateUsername(raw) {
  const name = String(raw == null ? "" : raw)
    .replace(/\s+/g, " ")
    .trim();
  if (name.length < 2 || name.length > 16) return { ok: false, key: "auth.usernameInvalid", name };
  if (!usernamePattern.test(name)) return { ok: false, key: "auth.usernameInvalid", name };
  if (/(https?:|www\.|\.com|\.net|\.org|@)/i.test(name)) {
    return { ok: false, key: "auth.usernameInvalid", name };
  }
  const normalized = name.normalize("NFKC").toLowerCase();
  if (BANNED_USERNAME_WORDS.some((word) => normalized.includes(word))) {
    return { ok: false, key: "auth.usernameBanned", name };
  }
  return { ok: true, name };
}

function validatePassword(raw) {
  const password = typeof raw === "string" ? raw : "";
  return password.length >= 6 && password.length <= 128;
}

// ---- Intro video gate ----
function introLanguage() {
  return LANGUAGES.includes(settings.lang) ? settings.lang : "en";
}

function isPortraitViewport() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(orientation: portrait)").matches);
  } catch {
    return false;
  }
}

function introVideoSourceFor(lang = introLanguage()) {
  if (isPortraitViewport()) {
    return INTRO_VIDEO_VERTICAL_FILES[lang] || INTRO_VIDEO_VERTICAL_FILES.en || INTRO_VIDEO_FILES[lang] || INTRO_VIDEO_FILES.en;
  }
  return INTRO_VIDEO_FILES[lang] || INTRO_VIDEO_FILES.en;
}

function syncIntroCaptions(lang = introLanguage()) {
  if (!introVideoEl) return;
  const existing = introVideoEl.querySelector("track[data-intro-captions]");
  if (existing) existing.remove();
  if (!introCaptionsOn) return;
  const src = INTRO_VIDEO_CAPTIONS[lang] || INTRO_VIDEO_CAPTIONS.en;
  if (!src) return;
  const track = document.createElement("track");
  track.kind = "captions";
  track.label = t("intro.captions");
  track.srclang = lang;
  track.src = src;
  track.default = true;
  track.dataset.introCaptions = "1";
  introVideoEl.appendChild(track);
  try {
    if (introVideoEl.textTracks && introVideoEl.textTracks.length) {
      Array.from(introVideoEl.textTracks).forEach((t) => {
        t.mode = "showing";
      });
    }
  } catch {
    // captions are progressive enhancement
  }
}

function syncIntroToolButtons() {
  if (introMuteBtn) {
    introMuteBtn.setAttribute("aria-pressed", String(introMuted));
    introMuteBtn.textContent = t(introMuted ? "intro.muteOn" : "intro.mute");
  }
  if (introCaptionsBtn) {
    introCaptionsBtn.setAttribute("aria-pressed", String(introCaptionsOn));
  }
  if (introSkipBtn) {
    introSkipBtn.hidden = !(settings.skipIntro && !introReplay && needsIntroVideo());
  }
  if (introVideoEl) {
    try {
      introVideoEl.muted = introMuted;
    } catch {
      // ignore media errors
    }
  }
}

function introProgressKey(lang = introLanguage()) {
  return "lazy-list-intro-progress:" + lang;
}

function saveIntroProgress() {
  if (!introVideoEl || introReplay || introEnded) return;
  const now = Date.now();
  if (now - introProgressSavedAt < 1000) return;
  introProgressSavedAt = now;
  const time = Number(introVideoEl.currentTime) || 0;
  if (time <= 0) return;
  try {
    localStorage.setItem(introProgressKey(introSourceLang || introLanguage()), String(time));
  } catch {
    // ignore storage errors
  }
}

function introVideoPosterFor(lang = introLanguage()) {
  return INTRO_VIDEO_POSTERS_WEBP[lang] || INTRO_VIDEO_POSTERS_WEBP.en || INTRO_VIDEO_POSTERS[lang] || INTRO_VIDEO_POSTERS.en;
}

function updateIntroVideoUI() {
  if (!introVideoGate) return;
  const failed = introError;
  if (introVideoErrorEl) {
    introVideoErrorEl.textContent = failed ? t("intro.error") : "";
    introVideoErrorEl.hidden = !failed;
  }
  if (introVideoRetryBtn) introVideoRetryBtn.hidden = !failed;
  if (introVideoContinueBtn) {
    introVideoContinueBtn.disabled = !introReplay && !introEnded;
    const labelKey = introReplay ? "intro.back" : "intro.continue";
    introVideoContinueBtn.textContent = t(labelKey);
    introVideoContinueBtn.dataset.i18n = labelKey;
  }
  if (introVideoStatusEl) {
    let key = "";
    if (introReplay) key = introLoaded ? "intro.statusReplay" : "intro.loading";
    else if (failed) key = "";
    else if (introEnded) key = "intro.statusWatched";
    else if (!introLoaded) key = "intro.loading";
    else key = "intro.statusRequired";
    introVideoStatusEl.textContent = key ? t(key) : "";
    introVideoStatusEl.hidden = !key || failed;
    introVideoStatusEl.classList.toggle("is-ready", !introReplay && !failed && introEnded);
  }
}

function syncIntroVideoSource(force = false) {
  if (!introVideoEl) return;
  if (introVideoGate && introVideoGate.hidden && !force) return;
  const lang = introLanguage();
  if (!force && lang === introSourceLang) return;
  introSourceLang = lang;
  introEnded = false;
  introLoaded = false;
  introError = false;
  introVideoEl.pause();
  introVideoEl.setAttribute("poster", introVideoPosterFor(lang));
  introVideoEl.src = introVideoSourceFor(lang);
  introProgressApplied = false;
  syncIntroCaptions(lang);
  syncIntroToolButtons();
  introVideoEl.load();
  if (settings.cacheIntro) syncIntroCache(true);
  updateIntroVideoUI();
}

function openIntroVideoGate(replay = false) {
  if (!introVideoGate || !isLoggedIn()) return;
  const nextReplay = Boolean(replay);
  if (!nextReplay && !needsIntroVideo()) return;
  introReplay = nextReplay;
  introEnded = false;
  introLoaded = false;
  introError = false;
  introProgressApplied = false;
  if (introReplay && introVideoEl) {
    try {
      introVideoEl.currentTime = 0;
    } catch {
      // ignore
    }
  }
  if (onboardingEl) onboardingEl.hidden = true;
  introVideoGate.hidden = false;
  syncIntroVideoSource(true);
  if (introReplay && introVideoEl) {
    // Opened from a menu click, so the browser allows playback with sound.
    const attempt = introVideoEl.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
  }
  updateIntroVideoUI();
  syncModalState();
}

function hideIntroVideoGate() {
  if (!introVideoGate) return;
  if (introVideoEl) introVideoEl.pause();
  introVideoGate.hidden = true;
  introReplay = false;
  introEnded = false;
  introError = false;
  introLoaded = false;
  updateIntroVideoUI();
  syncModalState();
}

function closeIntroReplay() {
  if (!introReplay) return;
  hideIntroVideoGate();
  if (input) input.focus();
}

function renderIntroVideoGate() {
  if (!introVideoGate) {
    syncModalState();
    return;
  }
  const languageReady = Boolean(settings.lang) && !(languageGate && !languageGate.hidden);
  const mandatory = needsIntroVideo();
  if (mandatory && languageReady && isLoggedIn()) {
    if (introVideoGate.hidden || introReplay) {
      openIntroVideoGate(false);
      return;
    }
    syncIntroVideoSource(false);
  } else if (!introVideoGate.hidden && (!introReplay || !isLoggedIn())) {
    hideIntroVideoGate();
    return;
  }
  if (!introVideoGate.hidden && introReplay) syncIntroVideoSource(false);
  syncModalState();
}

function renderIntroSettings() {
  if (skipIntroToggle) skipIntroToggle.checked = settings.skipIntro === true;
  if (cacheIntroToggle) cacheIntroToggle.checked = settings.cacheIntro === true;
  if (notifyToggle) notifyToggle.checked = settings.notifications === true;
  if (installAppBtn) installAppBtn.hidden = !installPromptEvent;
}

function handleIntroVideoContinue() {
  if (!introVideoGate || introVideoGate.hidden) return;
  if (introReplay) {
    closeIntroReplay();
    return;
  }
  if (!introEnded) return;
  if (needsIntroVideo()) {
    markIntroVideoSeen(auth.username);
    recordIntroSeenServer();
    try {
      localStorage.removeItem(introProgressKey(introSourceLang || introLanguage()));
    } catch {
      // ignore storage errors
    }
  }
  hideIntroVideoGate();
  if (!farm.onboarded) {
    showOnboardingStep(onboardingResumeStep());
  } else if (input) {
    input.focus();
  }
}

function recordIntroSeenServer() {
  if (!isLoggedIn()) return;
  apiRequest("/intro/seen", { method: "POST", body: { lang: introLanguage() } }).catch(() => {});
}

function skipIntroVideo() {
  if (!introVideoGate || introVideoGate.hidden || introReplay) return;
  if (!(settings.skipIntro && needsIntroVideo())) return;
  markIntroVideoSeen(auth.username);
  recordIntroSeenServer();
  try {
    localStorage.removeItem(introProgressKey(introSourceLang || introLanguage()));
  } catch {
    // ignore storage errors
  }
  hideIntroVideoGate();
  if (!farm.onboarded) showOnboardingStep(onboardingResumeStep());
  else if (input) input.focus();
}

function retryIntroVideo() {
  if (!introVideoEl || !introVideoGate || introVideoGate.hidden) return;
  introEnded = false;
  introLoaded = false;
  introError = false;
  updateIntroVideoUI();
  introVideoEl.load();
  const attempt = introVideoEl.play();
  if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
}

// ---- Modal locks: gates, onboarding and the menu ----
// Only the topmost dialog may receive focus or clicks. Everything behind it is
// marked `inert`, Tab / Shift+Tab loop inside the dialog, and focus that tries
// to escape is pulled back in.

const FOCUSABLE_SELECTOR =
  'a[href], button, input, select, textarea, video[controls], [tabindex]:not([tabindex="-1"])';

function activeOverlay() {
  if (languageGate && !languageGate.hidden) return languageGate;
  if (authGate && !authGate.hidden) return authGate;
  if (introVideoGate && !introVideoGate.hidden) return introVideoGate;
  if (onboardingEl && !onboardingEl.hidden) return onboardingEl;
  if (appMenu && !appMenu.hidden) return appMenu;
  if (achievementsModal && !achievementsModal.hidden) return achievementsModal;
  if (shopModal && !shopModal.hidden) return shopModal;
  return null;
}

function hasBlockingOverlay() {
  return (
    !isLoggedIn() ||
    Boolean(languageGate && !languageGate.hidden) ||
    Boolean(authGate && !authGate.hidden) ||
    Boolean(introVideoGate && !introVideoGate.hidden) ||
    Boolean(onboardingEl && !onboardingEl.hidden) ||
    Boolean(achievementsModal && !achievementsModal.hidden) ||
    Boolean(shopModal && !shopModal.hidden)
  );
}

function focusableIn(root) {
  if (!root) return [];
  return Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.disabled) return false;
    if (el.tabIndex < 0) return false;
    if (el.closest("[hidden]")) return false;
    if (el.getAttribute("aria-hidden") === "true") return false;
    return el.getClientRects().length > 0;
  });
}

function syncModalState() {
  const active = activeOverlay();
  [topbarEl, timerNotice, mainEl, appMenu, achievementsModal, shopModal, onboardingEl, languageGate, authGate, introVideoGate].forEach((root) => {
    if (!root) return;
    if (active && root !== active) root.setAttribute("inert", "");
    else root.removeAttribute("inert");
  });
  if (active !== lastOverlayRoot) {
    lastOverlayRoot = active;
    if (active && !active.contains(document.activeElement)) {
      const first = focusableIn(active)[0];
      if (first) first.focus();
    }
  }
}

// ---- Account gate ----

function renderAuthError() {
  if (!authErrorEl) return;
  if (authErrorKey) {
    authErrorEl.textContent = t(authErrorKey);
    authErrorEl.hidden = false;
  } else {
    authErrorEl.textContent = "";
    authErrorEl.hidden = true;
  }
}

// Show or hide the password text in both password fields (password + confirm).
function syncPasswordToggle() {
  const type = authPasswordVisible ? "text" : "password";
  if (authPasswordInput) authPasswordInput.type = type;
  if (authConfirmInput) authConfirmInput.type = type;
  if (authPasswordToggle) {
    authPasswordToggle.textContent = t(authPasswordVisible ? "auth.hidePassword" : "auth.showPassword");
  }
}

function setPasswordVisible(visible) {
  authPasswordVisible = Boolean(visible);
  syncPasswordToggle();
}

function renderAuthGate() {
  if (!authGate) return;
  // The language gate comes first; the account gate follows right after it.
  const blocked = !isLoggedIn() && Boolean(languageGate && languageGate.hidden);
  authGate.hidden = !blocked;
  authTabs.forEach((btn) => {
    const active = btn.dataset.authMode === authMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
    btn.disabled = authBusy || passkeyBusy;
  });
  if (authTitleEl) {
    authTitleEl.textContent = t(
      authMode === "signup" ? "auth.signupTitle" : authMode === "reset" ? "auth.resetTitle" : "auth.loginTitle"
    );
  }
  if (authCopyEl) {
    authCopyEl.textContent = t(
      authMode === "signup" ? "auth.signupCopy" : authMode === "reset" ? "auth.resetCopy" : "auth.loginCopy"
    );
  }
  if (authPasswordInput) {
    authPasswordInput.setAttribute(
      "autocomplete",
      authMode === "signup" || authMode === "reset" ? "new-password" : "current-password"
    );
  }
  if (authRecoveryField) authRecoveryField.hidden = authMode !== "reset";
  if (authConfirmField) authConfirmField.hidden = authMode === "login";
  if (authPasswordInput) {
    const label = authPasswordInput.closest(".auth-field")?.querySelector("label");
    if (label) label.textContent = t(authMode === "reset" ? "auth.newPasswordLabel" : "auth.passwordLabel");
  }
  syncPasswordToggle();
  if (authSubmitBtn) {
    const key = authBusy
      ? authMode === "signup"
        ? "auth.signingUp"
        : authMode === "reset"
          ? "auth.resetting"
          : "auth.loggingIn"
      : authMode === "signup"
        ? "auth.signupBtn"
        : authMode === "reset"
          ? "auth.resetBtn"
          : "auth.loginBtn";
    authSubmitBtn.textContent = t(key);
    authSubmitBtn.disabled = authBusy || passkeyBusy;
  }
  if (passkeyLoginWrap) passkeyLoginWrap.hidden = !(authMode === "login" && passkeySupported());
  if (passkeyLoginBtn) {
    passkeyLoginBtn.disabled = authBusy || passkeyBusy;
    passkeyLoginBtn.textContent = t(passkeyBusy ? "passkey.loginBusy" : "passkey.loginBtn");
    passkeyLoginBtn.setAttribute("aria-busy", String(passkeyBusy));
  }
  renderAuthError();
  if (authNoticeEl) {
    if (authNoticeKey) {
      authNoticeEl.textContent = t(authNoticeKey);
      authNoticeEl.hidden = false;
    } else {
      authNoticeEl.textContent = "";
      authNoticeEl.hidden = true;
    }
  }
  renderIntroVideoGate();
}

// One small status/error line in the menu or on the account gate.
function renderAccountMessage(el, message) {
  if (!el) return;
  if (!message || !message.key) {
    el.textContent = "";
    el.hidden = true;
    el.classList.remove("is-error");
    return;
  }
  el.textContent = t(message.key);
  el.hidden = false;
  el.classList.toggle("is-error", Boolean(message.error));
}

function renderAccountUI() {
  if (!accountNameEl) return;
  const loggedIn = isLoggedIn();
  accountNameEl.textContent = loggedIn ? t("account.signedInAs", { name: auth.username }) : "";
  if (authLogoutBtn) authLogoutBtn.disabled = !loggedIn || Boolean(accountBusy);
  if (authLogoutOthersBtn) {
    authLogoutOthersBtn.disabled = !loggedIn || Boolean(accountBusy);
    authLogoutOthersBtn.textContent = t(
      accountBusy === "logoutAll" ? "account.logoutOthersBusy" : "account.logoutOthers"
    );
  }
  if (authLogoutEverywhereBtn) authLogoutEverywhereBtn.disabled = !loggedIn || Boolean(accountBusy);
  renderRecoveryCode();
  if (changePasswordSubmitBtn) {
    changePasswordSubmitBtn.disabled = !loggedIn || Boolean(accountBusy);
    changePasswordSubmitBtn.textContent = t(
      accountBusy === "changePassword" ? "account.changePasswordBusy" : "account.changePasswordBtn"
    );
  }
  if (deleteAccountSubmitBtn) {
    deleteAccountSubmitBtn.disabled = !loggedIn || Boolean(accountBusy);
    deleteAccountSubmitBtn.textContent = t(
      accountBusy === "deleteAccount" ? "account.deleteAccountBusy" : "account.deleteAccountBtn"
    );
  }
  // Close the account panels whenever there is nobody signed in.
  if (!loggedIn) {
    if (changePasswordPanel) changePasswordPanel.open = false;
    if (deleteAccountPanel) deleteAccountPanel.open = false;
    if (recoveryPanel) recoveryPanel.open = false;
    if (passkeysPanel) passkeysPanel.open = false;
  }
  renderAccountMessage(accountMessageEl, accountMessage);
  renderAccountMessage(changePasswordMessageEl, changePasswordMessage);
  renderAccountMessage(deleteAccountMessageEl, deleteAccountMessage);
  renderSyncStatus();
  renderPushSettings();
  renderPasskeys();
}

function resetAccountForms() {
  [currentPasswordInput, newPasswordInput, confirmNewPasswordInput, deleteAccountPasswordInput].forEach(
    (input) => {
      if (!input) return;
      input.value = "";
      input.removeAttribute("aria-invalid");
    }
  );
  if (changePasswordPanel) changePasswordPanel.open = false;
  if (deleteAccountPanel) deleteAccountPanel.open = false;
  if (passkeysPanel) passkeysPanel.open = false;
  if (passkeyNameInput) passkeyNameInput.value = "";
  passkeyLoadedFor = "";
  accountMessage = null;
  changePasswordMessage = null;
  deleteAccountMessage = null;
  passkeyMessage = null;
}

function setChangePasswordMessage(key, isError) {
  changePasswordMessage = key ? { key, error: Boolean(isError) } : null;
  renderAccountMessage(changePasswordMessageEl, changePasswordMessage);
}

function setDeleteAccountMessage(key, isError) {
  deleteAccountMessage = key ? { key, error: Boolean(isError) } : null;
  renderAccountMessage(deleteAccountMessageEl, deleteAccountMessage);
}

function setAccountMessage(key, isError) {
  accountMessage = key ? { key, error: Boolean(isError) } : null;
  renderAccountMessage(accountMessageEl, accountMessage);
}

// Maps Worker error codes for account actions to the text shown in the menu.
function accountErrorKey(err) {
  const code = err && err.code;
  if (code === "wrong_password") return "account.wrongPassword";
  if (code === "same_password") return "account.samePassword";
  if (code === "weak_password") return "auth.passwordTooShort";
  if (code === "rate_limited") return "auth.rateLimited";
  if (code === "network" || code === "no_fetch") return "auth.offline";
  return "auth.serverError";
}

function setAuthError(key) {
  authErrorKey = key || "";
  renderAuthError();
}

function setAuthNotice(key) {
  authNoticeKey = key || "";
  if (authNoticeEl) {
    authNoticeEl.textContent = authNoticeKey ? t(authNoticeKey) : "";
    authNoticeEl.hidden = !authNoticeKey;
  }
}

function setAuthMode(mode) {
  if (authBusy || passkeyBusy) return;
  authMode = mode === "login" ? "login" : mode === "reset" ? "reset" : "signup";
  authErrorKey = "";
  setAuthNotice("");
  if (authUsernameInput) authUsernameInput.removeAttribute("aria-invalid");
  if (authPasswordInput) authPasswordInput.removeAttribute("aria-invalid");
  if (authRecoveryInput) authRecoveryInput.removeAttribute("aria-invalid");
  if (authConfirmInput) {
    authConfirmInput.removeAttribute("aria-invalid");
    authConfirmInput.value = "";
  }
  renderAuthGate();
}

function clearAuthState() {
  // Stop any server-registered focus session with the token that still works.
  haltActiveTimer();
  const expiredToken = auth.token;
  cleanupPushOnSessionEnd(expiredToken);
  resetSyncRuntime();
  authRequestId += 1; // ignore any signup/login/me reply still on its way
  passkeyRequestId += 1;
  passkeyBusy = false;
  passkeyList = [];
  passkeyLoadedFor = "";
  passkeyMessage = null;
  pendingFlush = null;
  pendingSessions = []; // queued sessions stay in PENDING_KEY for this username
  boardRequestId += 1; // ignore any leaderboard reply still on its way
  boardState = "idle";
  boardData = null;
  currentProfile = null;
  profileRequestId += 1;
  auth = { token: "", username: "" };
  syncAccountScopedData();
  authBusy = false;
  authErrorKey = "";
  accountBusy = "";
  resetAccountForms();
  if (authConfirmInput) {
    authConfirmInput.value = "";
    authConfirmInput.removeAttribute("aria-invalid");
  }
  setPasswordVisible(false);
  if (onboardingEl) onboardingEl.hidden = true;
  if (introVideoGate && !introVideoGate.hidden) hideIntroVideoGate();
  try {
    localStorage.removeItem(AUTH_KEY);
  } catch {
    // ignore storage errors
  }
  renderAccountUI();
  renderLeaderboard();
  syncModalState();
}

// Log out on this device and bring the account gate back (tasks/farm stay).
function logout() {
  const token = auth.token;
  if (token) {
    apiRequest("/auth/logout", { method: "POST", token }).catch(() => {});
  }
  authMode = "login";
  setAuthNotice("");
  clearAuthState();
  closeMenu();
  renderAuthGate();
  if (authGate && !authGate.hidden && authUsernameInput) authUsernameInput.focus();
}

// Sign out every other device while keeping this one logged in.
function logoutOtherDevices() {
  if (!isLoggedIn() || accountBusy) return;
  const token = auth.token;
  accountBusy = "logoutAll";
  setAccountMessage("");
  renderAccountUI();
  apiRequest("/auth/logout-all", { method: "POST", body: {} })
    .then(() => {
      if (auth.token !== token) return;
      accountBusy = "";
      setAccountMessage("account.logoutOthersDone");
      renderAccountUI();
    })
    .catch((err) => {
      if (auth.token !== token) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      accountBusy = "";
      setAccountMessage(accountErrorKey(err), true);
      renderAccountUI();
    });
}

// Sign out this device and every other device, then return to the account gate.
function logoutEverywhere() {
  if (!isLoggedIn() || accountBusy) return;
  const token = auth.token;
  accountBusy = "logoutAll";
  setAccountMessage("");
  renderAccountUI();
  apiRequest("/auth/logout-all", { method: "POST", token, body: {} })
    .catch(() => null)
    .then(() => apiRequest("/auth/logout", { method: "POST", token }).catch(() => null))
    .then(() => {
      if (auth.token !== token) return;
      accountBusy = "";
      authMode = "login";
      setAuthNotice("");
      clearAuthState();
      closeMenu();
      renderAuthGate();
      if (authGate && !authGate.hidden && authUsernameInput) authUsernameInput.focus();
    });
}

function handleRegenRecoverySubmit(event) {
  if (event) event.preventDefault();
  if (!isLoggedIn() || accountBusy) return;
  const password = regenRecoveryPasswordInput ? regenRecoveryPasswordInput.value : "";
  if (!password) {
    if (regenRecoveryMessageEl) {
      regenRecoveryMessageEl.textContent = t("account.passwordRequired");
      regenRecoveryMessageEl.hidden = false;
      regenRecoveryMessageEl.classList.add("is-error");
    }
    if (regenRecoveryPasswordInput) regenRecoveryPasswordInput.focus();
    return;
  }
  accountBusy = "recovery";
  renderAccountUI();
  const token = auth.token;
  const username = auth.username;
  apiRequest("/auth/recovery", { method: "POST", token, body: { password } })
    .then((data) => {
      if (auth.token !== token) return;
      accountBusy = "";
      if (regenRecoveryPasswordInput) regenRecoveryPasswordInput.value = "";
      if (data && data.recoveryCode) storeRecoveryCode(username, data.recoveryCode);
      if (regenRecoveryMessageEl) {
        regenRecoveryMessageEl.textContent = t("account.recoveryDone");
        regenRecoveryMessageEl.hidden = false;
        regenRecoveryMessageEl.classList.remove("is-error");
      }
      renderRecoveryCode();
      renderAccountUI();
      showToast(t("account.recoveryDone"));
    })
    .catch((err) => {
      if (auth.token !== token) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      accountBusy = "";
      if (regenRecoveryMessageEl) {
        regenRecoveryMessageEl.textContent = t(accountErrorKey(err));
        regenRecoveryMessageEl.hidden = false;
        regenRecoveryMessageEl.classList.add("is-error");
      }
      renderAccountUI();
    });
}

function copyRecoveryCode() {
  const code = getStoredRecoveryCode(auth.username);
  if (!code) {
    showToast(t("account.copyFailed"));
    return;
  }
  const done = () => showToast(t("account.copied"));
  const fallback = () => {
    try {
      const area = document.createElement("textarea");
      area.value = code;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand && document.execCommand("copy");
      area.remove();
      if (ok) done();
      else showToast(t("account.copyFailed"));
    } catch {
      showToast(t("account.copyFailed"));
    }
  };
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(code).then(done).catch(fallback);
    } else {
      fallback();
    }
  } catch {
    fallback();
  }
}

function handleChangePasswordSubmit(event) {
  if (event) event.preventDefault();
  if (!isLoggedIn() || accountBusy) return;
  const current = currentPasswordInput ? currentPasswordInput.value : "";
  const next = newPasswordInput ? newPasswordInput.value : "";
  const confirm = confirmNewPasswordInput ? confirmNewPasswordInput.value : "";
  [currentPasswordInput, newPasswordInput, confirmNewPasswordInput].forEach((input) => {
    if (input) input.removeAttribute("aria-invalid");
  });
  if (!current) {
    if (currentPasswordInput) {
      currentPasswordInput.setAttribute("aria-invalid", "true");
      currentPasswordInput.focus();
    }
    setChangePasswordMessage("account.passwordRequired", true);
    return;
  }
  if (!validatePassword(next)) {
    if (newPasswordInput) {
      newPasswordInput.setAttribute("aria-invalid", "true");
      newPasswordInput.focus();
    }
    setChangePasswordMessage("auth.passwordTooShort", true);
    return;
  }
  if (next !== confirm) {
    if (confirmNewPasswordInput) {
      confirmNewPasswordInput.setAttribute("aria-invalid", "true");
      confirmNewPasswordInput.focus();
    }
    setChangePasswordMessage("auth.passwordMismatch", true);
    return;
  }
  if (next === current) {
    if (newPasswordInput) {
      newPasswordInput.setAttribute("aria-invalid", "true");
      newPasswordInput.focus();
    }
    setChangePasswordMessage("account.samePassword", true);
    return;
  }
  const token = auth.token;
  accountBusy = "changePassword";
  setChangePasswordMessage("");
  setAccountMessage("");
  renderAccountUI();
  apiRequest("/auth/change-password", {
    method: "POST",
    token,
    body: { currentPassword: current, newPassword: next },
  })
    .then(() => {
      if (auth.token !== token) return;
      accountBusy = "";
      [currentPasswordInput, newPasswordInput, confirmNewPasswordInput].forEach((input) => {
        if (!input) return;
        input.value = "";
        input.removeAttribute("aria-invalid");
      });
      if (changePasswordPanel) changePasswordPanel.open = false;
      setChangePasswordMessage("");
      setAccountMessage("account.changePasswordDone");
      renderAccountUI();
    })
    .catch((err) => {
      if (auth.token !== token) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      accountBusy = "";
      if (err && err.code === "wrong_password" && currentPasswordInput) {
        currentPasswordInput.setAttribute("aria-invalid", "true");
        currentPasswordInput.focus();
      }
      setChangePasswordMessage(accountErrorKey(err), true);
      renderAccountUI();
    });
}

function handleDeleteAccountSubmit(event) {
  if (event) event.preventDefault();
  if (!isLoggedIn() || accountBusy) return;
  const password = deleteAccountPasswordInput ? deleteAccountPasswordInput.value : "";
  if (deleteAccountPasswordInput) deleteAccountPasswordInput.removeAttribute("aria-invalid");
  if (!password) {
    if (deleteAccountPasswordInput) {
      deleteAccountPasswordInput.setAttribute("aria-invalid", "true");
      deleteAccountPasswordInput.focus();
    }
    setDeleteAccountMessage("account.passwordRequired", true);
    return;
  }
  const token = auth.token;
  const username = auth.username;
  accountBusy = "deleteAccount";
  setDeleteAccountMessage("");
  setAccountMessage("");
  renderAccountUI();
  apiRequest("/auth/delete-account", { method: "POST", token, body: { password } })
    .then(() => {
      if (auth.token !== token) return;
      // Forget sessions queued for the deleted account so they can never be
      // credited to a future account with the same username.
      savePendingSessions(username, []);
      authMode = "login";
      authNoticeKey = "account.deleted";
      clearAuthState();
      closeMenu();
      renderAuthGate();
      if (authGate && !authGate.hidden && authUsernameInput) authUsernameInput.focus();
    })
    .catch((err) => {
      if (auth.token !== token) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      accountBusy = "";
      if (err && err.code === "wrong_password" && deleteAccountPasswordInput) {
        deleteAccountPasswordInput.setAttribute("aria-invalid", "true");
        deleteAccountPasswordInput.focus();
      }
      setDeleteAccountMessage(accountErrorKey(err), true);
      renderAccountUI();
    });
}

// The server no longer knows this token (logged out elsewhere, deleted, ...).
function handleUnauthorized() {
  authMode = "login";
  clearAuthState();
  authErrorKey = "auth.sessionExpired";
  closeMenu();
  renderAuthGate();
  if (authGate && !authGate.hidden && authUsernameInput) authUsernameInput.focus();
}

let boardRankBefore = null;

function rememberBoardRank(player) {
  if (!player) return;
  if (typeof player.rank === "number" && player.rank > 0) {
    boardRankBefore = player.rank;
  }
}

function adoptServerFocus(active) {
  if (!active || !isSessionIdValue(active.sessionId)) return;
  const now = trustedNow();
  stopTimer();
  hideTimerNotice();
  timerMode = "focus";
  focusSessionMinutes = Math.max(MIN_MINUTES, Math.min(MAX_MINUTES, Number(active.minutes) || getTimerMinutes("focus")));
  focusStartedAt = Number(active.startedAt) || now;
  serverFocusId = active.sessionId;
  focusServerPaused = Number(active.pausedAt) > 0;
  applyTimerModeUI();
  const elapsedMs = Math.max(
    0,
    ((Number(active.pausedAt) > 0 ? Number(active.pausedAt) : now) - focusStartedAt - (Number(active.pausedTotal) || 0))
  );
  const leftMs = focusSessionMinutes * 60000 - elapsedMs;
  if (leftMs <= 0 && !focusServerPaused) {
    remainingSeconds = 0;
    finishTimerPeriod("focus", now, { serverSessionId: active.sessionId });
    return;
  }
  remainingSeconds = Math.max(1, Math.ceil(leftMs / 1000));
  if (focusServerPaused) {
    stopTimer();
    timerEndAt = null;
    saveTimerState();
    renderTimer();
    return;
  }
  timerEndAt = now + leftMs;
  timerId = setInterval(timerTick, 250);
  saveTimerState();
  renderTimer();
}

function reconcileActiveFocus(active) {
  if (!isLoggedIn()) return;
  if (active) {
    // The server's active_focus row is the single source of truth for a focus
    // session: remaining time is computed from server timestamps only.
    adoptServerFocus(active);
    restoredPendingFocus = false;
    deferredRestore = null;
    return;
  }
  if (restoredPendingFocus) {
    // The server has no active session for the restored timer: run the local
    // finish without leaderboard credit (strict policy).
    restoredPendingFocus = false;
    deferredRestore = null;
    stopTimer();
    remainingSeconds = 0;
    finishTimerPeriod("focus", trustedNow(), { serverSessionId: null });
    return;
  }
  if (serverFocusId && !focusServerPending) {
    // Another device cancelled/expired this session: it can no longer earn
    // leaderboard credit, but the local countdown may continue for the farm.
    serverFocusId = null;
    focusServerPaused = false;
    saveTimerState();
  }
}

function verifyAuth() {
  if (!isLoggedIn()) return Promise.resolve();
  const activeAuth = auth;
  return apiRequest("/me")
    .then((data) => {
      if (auth !== activeAuth) return;
      markReturningAccount();
      const username = data.user && typeof data.user.username === "string" ? data.user.username : "";
      if (username && username !== auth.username) {
        auth.username = username;
        saveAuth();
        renderAccountUI();
        if (appMenu && !appMenu.hidden) loadLeaderboard(boardRange, { silent: true });
      }
      if (data.user && typeof data.user.country === "string") {
        myCountry = data.user.country.toUpperCase();
      }
      if (data.introSeen === true && isLoggedIn()) {
        markIntroVideoSeen(auth.username);
        renderIntroVideoGate();
      }
      if (data.player && typeof data.player.streak === "number") {
        // Keep the local streak alive if it was cleared but the server knows it.
        if (!farm.streak || toSafeCount(farm.streak.best) < data.player.streak) {
          farm.streak = farm.streak || freshStreak();
          farm.streak.best = toSafeCount(data.player.streak);
          saveFarm();
          renderStreak();
        }
      }
      reconcileActiveFocus(data.activeFocus || null);
      renderRecoveryCode();
      maybeRestoreFarmFromServer(data.farmUpdatedAt);
      refreshPushAfterLogin();
      syncNow();
    })
    .catch((err) => {
      if (auth !== activeAuth) return;
      if (err && err.code === "unauthorized") handleUnauthorized();
    });
}

function applyLoginSuccess(data, fallbackUsername) {
  if (!isTokenValue(data.token)) throw new Error("bad_token");
  const username =
    data.user && typeof data.user.username === "string" && data.user.username.trim()
      ? data.user.username.trim().slice(0, 16)
      : fallbackUsername;
  authBusy = false;
  passkeyBusy = false;
  auth = { token: data.token, username };
  syncAccountScopedData();
  pendingSessions = loadPendingSessions(username);
  pendingFlush = null;
  if (data.recoveryCode) {
    storeRecoveryCode(username, data.recoveryCode);
    showToast(t("account.recoveryReady"));
  }
  if (data.introSeen === true) markIntroVideoSeen(username);
  saveAuth();
  markReturningAccount();
  if (authPasswordInput) authPasswordInput.value = "";
  if (authConfirmInput) {
    authConfirmInput.value = "";
    authConfirmInput.removeAttribute("aria-invalid");
  }
  if (authRecoveryInput) authRecoveryInput.value = "";
  if (authUsernameInput) authUsernameInput.value = "";
  authPasswordVisible = false;
  syncPasswordToggle();
  authErrorKey = "";
  passkeyLoadedFor = "";
  passkeyMessage = null;
  syncState = "idle";
  syncLastAt = loadSyncMeta(username).lastSyncAt || 0;
  renderAccountUI();
  renderAuthGate();
  renderLeaderboard();
  // Existing tasks and farm on this device stay; unfinished onboarding resumes
  // only after the mandatory intro video has been watched.
  if (!farm.onboarded) {
    showOnboardingStep(onboardingResumeStep());
  } else if (!needsIntroVideo() && input) {
    input.focus();
  }
  flushPendingSessions();
  if (appMenu && !appMenu.hidden) loadLeaderboard(boardRange);
  refreshPushAfterLogin();
  // Pull account data from the other devices and merge it with local changes.
  syncNow();
}

// ---- Passkeys (WebAuthn) ----
// Passwords stay available; passkeys are additive. The Worker verifies the
// WebAuthn assertion and issues the same session token as a password login.

function passkeySupported() {
  return Boolean(
    typeof window !== "undefined" &&
      window.isSecureContext !== false &&
      typeof window.PublicKeyCredential !== "undefined" &&
      typeof navigator !== "undefined" &&
      navigator.credentials &&
      typeof navigator.credentials.create === "function" &&
      typeof navigator.credentials.get === "function"
  );
}

function decodeCredentialDescriptors(list) {
  const core = window.LazySyncCore;
  const out = [];
  if (!Array.isArray(list) || !core) return out;
  for (const item of list) {
    if (!item || typeof item.id !== "string" || !item.id) continue;
    const descriptor = {
      type: item.type === "public-key" ? "public-key" : "public-key",
      id: core.base64UrlToBytes(item.id),
    };
    if (Array.isArray(item.transports) && item.transports.length) {
      descriptor.transports = item.transports.filter((t) =>
        ["usb", "nfc", "ble", "internal", "hybrid"].includes(t)
      );
    }
    out.push(descriptor);
  }
  return out;
}

function serializeAttestationCredential(credential) {
  const core = window.LazySyncCore;
  const response = credential && credential.response ? credential.response : {};
  const rawId = core.bytesToBase64Url(new Uint8Array(credential.rawId));
  const transports =
    typeof response.getTransports === "function"
      ? response.getTransports().filter((t) => ["usb", "nfc", "ble", "internal", "hybrid"].includes(t))
      : [];
  const serialized = {
    id: rawId,
    rawId,
    type: "public-key",
    transports,
    response: {
      clientDataJSON: core.bytesToBase64Url(new Uint8Array(response.clientDataJSON)),
      attestationObject: core.bytesToBase64Url(new Uint8Array(response.attestationObject)),
      transports,
    },
  };
  return serialized;
}

function serializeAssertionCredential(credential) {
  const core = window.LazySyncCore;
  const response = credential && credential.response ? credential.response : {};
  const rawId = core.bytesToBase64Url(new Uint8Array(credential.rawId));
  const serializedResponse = {
    clientDataJSON: core.bytesToBase64Url(new Uint8Array(response.clientDataJSON)),
    authenticatorData: core.bytesToBase64Url(new Uint8Array(response.authenticatorData)),
    signature: core.bytesToBase64Url(new Uint8Array(response.signature)),
  };
  if (response.userHandle) {
    serializedResponse.userHandle = core.bytesToBase64Url(new Uint8Array(response.userHandle));
  }
  return { id: rawId, rawId, type: "public-key", response: serializedResponse };
}

function passkeyErrorKey(err) {
  const code = err && err.code;
  const name = err && err.name;
  if (name === "NotAllowedError" || name === "AbortError") return "passkey.cancelled";
  if (name === "SecurityError" || name === "NotSupportedError") return "passkey.unavailable";
  if (code === "challenge_expired") return "passkey.expired";
  if (code === "passkey_limit") return "passkey.limit";
  if (code === "passkey_exists") return "passkey.exists";
  if (code === "network" || code === "no_fetch") return "auth.offline";
  if (code === "rate_limited") return "auth.rateLimited";
  return "passkey.failed";
}

function formatPasskeyDate(ms) {
  const value = Number(ms) || 0;
  if (!(value > 0)) return "";
  try {
    return new Date(value).toLocaleDateString(TIME_LOCALES[currentLang] || TIME_LOCALES.en, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

function setPasskeyMessage(key, isError) {
  passkeyMessage = key ? { key, error: Boolean(isError) } : null;
  renderPasskeyMessage();
}

function renderPasskeyMessage() {
  renderAccountMessage(passkeyMessageEl, passkeyMessage);
}

function renderPasskeys() {
  if (!passkeyListEl) return;
  const loggedIn = isLoggedIn();
  const supported = passkeySupported();
  const busy = Boolean(passkeyBusy);
  if (passkeyAddForm) passkeyAddForm.hidden = !loggedIn;
  if (passkeyNameInput) passkeyNameInput.disabled = busy || !loggedIn;
  if (passkeyAddBtn) {
    passkeyAddBtn.disabled = busy || !loggedIn || !supported;
    passkeyAddBtn.textContent = t(busy ? "passkey.adding" : "passkey.add");
  }
  const items = loggedIn ? passkeyList : [];
  passkeyListEl.textContent = "";
  for (const item of items) {
    const li = document.createElement("li");
    li.className = "passkey-item";
    const info = document.createElement("div");
    info.className = "passkey-info";
    const nameEl = document.createElement("span");
    nameEl.className = "passkey-name";
    nameEl.textContent = item.name || t("passkey.nameDefault");
    const metaEl = document.createElement("span");
    metaEl.className = "passkey-meta";
    const parts = [];
    const created = formatPasskeyDate(item.createdAt);
    if (created) parts.push(t("passkey.created", { date: created }));
    const lastUsed = Number(item.lastUsedAt) > 0 ? formatPasskeyDate(item.lastUsedAt) : "";
    parts.push(lastUsed ? t("passkey.lastUsed", { date: lastUsed }) : t("passkey.neverUsed"));
    metaEl.textContent = parts.join(" · ");
    info.appendChild(nameEl);
    info.appendChild(metaEl);
    const action = document.createElement("button");
    action.type = "button";
    action.className = "menu-secondary-btn passkey-remove";
    action.dataset.passkeyDelete = item.id;
    action.disabled = busy;
    action.textContent = t("passkey.remove");
    action.setAttribute("aria-label", t("passkey.removeAria", { name: item.name || t("passkey.nameDefault") }));
    li.appendChild(info);
    li.appendChild(action);
    passkeyListEl.appendChild(li);
  }
  if (passkeyEmptyEl) {
    passkeyEmptyEl.hidden = !loggedIn || items.length > 0;
    passkeyEmptyEl.textContent = t(
      loggedIn && !supported ? "passkey.unsupported" : "passkey.empty"
    );
  }
  renderPasskeyMessage();
}

function loadPasskeys(force) {
  if (!isLoggedIn()) {
    passkeyList = [];
    passkeyLoadedFor = "";
    renderPasskeys();
    return Promise.resolve();
  }
  const username = auth.username;
  if (!force && passkeyLoadedFor === username) return Promise.resolve();
  const requestId = ++passkeyRequestId;
  const activeAuth = auth;
  return apiRequest("/auth/passkeys")
    .then((data) => {
      if (requestId !== passkeyRequestId || auth !== activeAuth) return;
      passkeyList = Array.isArray(data.passkeys) ? data.passkeys : [];
      passkeyLoadedFor = username;
      renderPasskeys();
    })
    .catch((err) => {
      if (requestId !== passkeyRequestId || auth !== activeAuth) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      passkeyList = [];
      if (!passkeyMessage) setPasskeyMessage("passkey.loadError", true);
      renderPasskeys();
    });
}

async function handlePasskeyAdd() {
  if (passkeyBusy || !isLoggedIn()) return;
  if (!passkeySupported()) {
    setPasskeyMessage("passkey.unsupported", true);
    renderPasskeys();
    return;
  }
  const core = window.LazySyncCore;
  if (!core) return;
  const activeAuth = auth;
  const requestId = authRequestId;
  const name = passkeyNameInput ? passkeyNameInput.value.replace(/\s+/g, " ").trim().slice(0, 40) : "";
  passkeyBusy = true;
  setPasskeyMessage("");
  renderPasskeys();
  let credential;
  try {
    const optionsData = await apiRequest("/auth/passkeys/register/options", { method: "POST", body: {} });
    if (auth !== activeAuth || requestId !== authRequestId) return;
    const options = optionsData && optionsData.options;
    if (!options || typeof options.challenge !== "string" || !options.user) throw apiError("bad_passkey_options");
    const publicKey = {
      challenge: core.base64UrlToBytes(options.challenge),
      rp: options.rp,
      user: {
        id: core.base64UrlToBytes(options.user.id),
        name: options.user.name,
        displayName: options.user.displayName || options.user.name,
      },
      pubKeyCredParams: Array.isArray(options.pubKeyCredParams) ? options.pubKeyCredParams : [],
      timeout: Number(options.timeout) || 60000,
      attestation: options.attestation || "none",
      excludeCredentials: decodeCredentialDescriptors(options.excludeCredentials),
    };
    if (options.authenticatorSelection) publicKey.authenticatorSelection = options.authenticatorSelection;
    credential = await navigator.credentials.create({ publicKey });
    if (!credential) throw apiError("passkey_failed");
    if (auth !== activeAuth || requestId !== authRequestId) return;
    await apiRequest("/auth/passkeys/register", {
      method: "POST",
      body: {
        challengeId: optionsData.challengeId,
        name: name || t("passkey.nameDefault"),
        credential: serializeAttestationCredential(credential),
      },
    });
    if (auth !== activeAuth || requestId !== authRequestId) return;
    passkeyBusy = false;
    if (passkeyNameInput) passkeyNameInput.value = "";
    setPasskeyMessage("passkey.added", false);
    passkeyLoadedFor = "";
    await loadPasskeys(true);
  } catch (err) {
    if (auth !== activeAuth || requestId !== authRequestId) return;
    passkeyBusy = false;
    if (err && err.code === "unauthorized") {
      handleUnauthorized();
      return;
    }
    let key = passkeyErrorKey(err);
    if (key === "passkey.failed" || key === "passkey.cancelled") {
      const code = err && err.code;
      if (code === "unsupported_passkey" || code === "passkey_limit" || code === "passkey_exists") {
        key = code === "unsupported_passkey" ? "passkey.registerFailed" : key;
      } else if (!(err && err.name)) {
        key = "passkey.registerFailed";
      }
    }
    setPasskeyMessage(key, true);
  } finally {
    if (auth === activeAuth && requestId === authRequestId) {
      passkeyBusy = false;
      renderPasskeys();
    }
  }
}

async function handlePasskeyDelete(id) {
  if (!id || passkeyBusy || !isLoggedIn()) return;
  const activeAuth = auth;
  const requestId = authRequestId;
  passkeyBusy = true;
  setPasskeyMessage("");
  renderPasskeys();
  try {
    await apiRequest("/auth/passkeys/delete", { method: "POST", body: { id } });
    if (auth !== activeAuth || requestId !== authRequestId) return;
    passkeyList = passkeyList.filter((item) => item.id !== id);
    setPasskeyMessage("passkey.deleted", false);
  } catch (err) {
    if (auth !== activeAuth || requestId !== authRequestId) return;
    if (err && err.code === "unauthorized") {
      handleUnauthorized();
      return;
    }
    setPasskeyMessage(err && err.code === "passkey_not_found" ? "passkey.deleteError" : "passkey.deleteError", true);
  } finally {
    if (auth === activeAuth && requestId === authRequestId) {
      passkeyBusy = false;
      renderPasskeys();
    }
  }
}

async function handlePasskeyLogin() {
  if (authBusy || passkeyBusy) return;
  if (!passkeySupported()) {
    setAuthError("passkey.unsupported");
    return;
  }
  const core = window.LazySyncCore;
  if (!core) return;
  const rawName = authUsernameInput ? authUsernameInput.value.trim() : "";
  let username = "";
  if (rawName) {
    const usernameResult = validateUsername(rawName);
    if (!usernameResult.ok) {
      if (authUsernameInput) {
        authUsernameInput.setAttribute("aria-invalid", "true");
        authUsernameInput.focus();
      }
      setAuthError(usernameResult.key || "auth.usernameInvalid");
      return;
    }
    username = usernameResult.name;
    if (authUsernameInput) authUsernameInput.value = username;
  }
  const requestId = authRequestId;
  passkeyBusy = true;
  authErrorKey = "";
  renderAuthGate();
  try {
    const optionsData = await apiRequest("/auth/passkeys/login/options", {
      method: "POST",
      token: "",
      body: { username },
    });
    if (requestId !== authRequestId) return;
    const options = optionsData && optionsData.options;
    if (!options || typeof options.challenge !== "string") throw apiError("bad_passkey_options");
    const publicKey = {
      challenge: core.base64UrlToBytes(options.challenge),
      rpId: options.rpId,
      timeout: Number(options.timeout) || 60000,
      userVerification: options.userVerification || "preferred",
      allowCredentials: decodeCredentialDescriptors(options.allowCredentials),
    };
    const credential = await navigator.credentials.get({ publicKey });
    if (!credential) throw apiError("passkey_failed");
    if (requestId !== authRequestId) return;
    const data = await apiRequest("/auth/passkeys/login", {
      method: "POST",
      token: "",
      body: {
        challengeId: optionsData.challengeId,
        device: deviceId(),
        credential: serializeAssertionCredential(credential),
      },
    });
    if (requestId !== authRequestId) return;
    passkeyBusy = false;
    applyLoginSuccess(data, username || (data && data.user && data.user.username) || "");
  } catch (err) {
    if (requestId !== authRequestId) return;
    passkeyBusy = false;
    let key = passkeyErrorKey(err);
    if (key === "passkey.failed") {
      const code = err && err.code;
      if (code === "invalid_credentials" || code === "passkey_counter") key = "passkey.loginFailed";
      else if (err && (err.name === "NotAllowedError" || err.name === "AbortError")) key = "passkey.cancelled";
    } else if (key === "passkey.cancelled" && err && err.code === "invalid_credentials") {
      key = "passkey.loginFailed";
    }
    setAuthError(key);
    renderAuthGate();
  }
}

function handleAuthSubmit() {
  if (authBusy || passkeyBusy) return;
  const mode = authMode;
  const usernameResult = validateUsername(authUsernameInput ? authUsernameInput.value : "");
  const password = authPasswordInput ? authPasswordInput.value : "";
  if (!usernameResult.ok) {
    if (authUsernameInput) authUsernameInput.setAttribute("aria-invalid", "true");
    setAuthError(usernameResult.key || "auth.usernameInvalid");
    if (authUsernameInput) authUsernameInput.focus();
    return;
  }
  if (authUsernameInput) {
    authUsernameInput.removeAttribute("aria-invalid");
    authUsernameInput.value = usernameResult.name;
  }
  if (!validatePassword(password)) {
    if (authPasswordInput) authPasswordInput.setAttribute("aria-invalid", "true");
    setAuthError("auth.passwordTooShort");
    if (authPasswordInput) authPasswordInput.focus();
    return;
  }
  if (authConfirmInput) {
    if ((mode === "signup" || mode === "reset") && authConfirmInput.value !== password) {
      authConfirmInput.setAttribute("aria-invalid", "true");
      authConfirmInput.focus();
      setAuthError("auth.passwordMismatch");
      return;
    }
    authConfirmInput.removeAttribute("aria-invalid");
  }
  if (authPasswordInput) authPasswordInput.removeAttribute("aria-invalid");
  if (mode === "reset") {
    const recovery = authRecoveryInput ? authRecoveryInput.value.trim() : "";
    if (!recovery) {
      if (authRecoveryInput) {
        authRecoveryInput.setAttribute("aria-invalid", "true");
        authRecoveryInput.focus();
      }
      setAuthError("auth.recoveryRequired");
      return;
    }
    if (authRecoveryInput) authRecoveryInput.removeAttribute("aria-invalid");
  }

  const requestId = authRequestId;
  authBusy = true;
  authErrorKey = "";
  renderAuthGate();
  const path =
    mode === "signup" ? "/auth/signup" : mode === "reset" ? "/auth/reset-password" : "/auth/login";
  const body =
    mode === "reset"
      ? {
          username: usernameResult.name,
          recoveryCode: authRecoveryInput ? authRecoveryInput.value.trim().toUpperCase() : "",
          newPassword: password,
          device: deviceId(),
        }
      : { username: usernameResult.name, password, device: deviceId() };
  apiRequest(path, {
    method: "POST",
    body,
    token: "", // not logged in yet
  })
    .then((data) => {
      if (requestId !== authRequestId) return;
      if (mode === "reset") {
        authBusy = false;
        const name =
          data.user && typeof data.user.username === "string" && data.user.username.trim()
            ? data.user.username.trim().slice(0, 16)
            : usernameResult.name;
        if (data.recoveryCode) storeRecoveryCode(name, data.recoveryCode);
        if (authPasswordInput) authPasswordInput.value = "";
        if (authConfirmInput) {
          authConfirmInput.value = "";
          authConfirmInput.removeAttribute("aria-invalid");
        }
        if (authRecoveryInput) authRecoveryInput.value = "";
        if (authUsernameInput) authUsernameInput.value = "";
        authMode = "login";
        authErrorKey = "";
        setAuthNotice("auth.resetDone");
        renderAuthGate();
        return;
      }
      applyLoginSuccess(data, usernameResult.name);
    })
    .catch((err) => {
      if (requestId !== authRequestId) return;
      authBusy = false;
      const code = err && err.code;
      if (code === "username_taken") setAuthError("auth.usernameTaken");
      else if (code === "username_banned") setAuthError("auth.usernameBanned");
      else if (code === "weak_password") setAuthError("auth.passwordTooShort");
      else if (code === "invalid_username") setAuthError("auth.usernameInvalid");
      else if (code === "invalid_credentials") setAuthError("auth.badCredentials");
      else if (code === "invalid_recovery") setAuthError("auth.invalidRecovery");
      else if (code === "rate_limited") setAuthError("auth.rateLimited");
      else if (code === "network" || code === "no_fetch") setAuthError("auth.offline");
      else setAuthError("auth.serverError");
      if (code === "invalid_recovery" && authRecoveryInput) {
        authRecoveryInput.setAttribute("aria-invalid", "true");
      }
      renderAuthGate();
    });
}

// ---- Leaderboard ----

// Credit one finished focus session. It is queued on the device first, so a
// dropped connection never loses it; the queue is retried on the next visit.
// The real finish time and streak travel with the session so the leaderboard
// credits it to the day/week it actually happened.
function submitFocusSession(minutes, finishedAt = trustedNow(), sessionId = null) {
  const rounded = Math.round(Number(minutes));
  if (!Number.isFinite(rounded) || rounded < MIN_MINUTES || rounded > MAX_MINUTES) return;
  if (!isLoggedIn()) return;
  if (!isSessionIdValue(sessionId)) return;
  const item = cleanPendingItem({
    sessionId,
    minutes: rounded,
    finishedAt,
    serverStarted: true,
  });
  if (!item) return;
  pendingSessions.push(item);
  if (pendingSessions.length > MAX_PENDING_PER_USER) {
    pendingSessions = pendingSessions.slice(-MAX_PENDING_PER_USER);
  }
  savePendingSessions(auth.username, pendingSessions);
  flushPendingSessions();
  requestBackgroundSync();
}

function flushPendingSessions() {
  if (pendingFlush) return pendingFlush;
  if (!isLoggedIn() || pendingSessions.length === 0) {
    if (syncBatchCount > 0) {
      const count = syncBatchCount;
      syncBatchCount = 0;
      if (appMenu && !appMenu.hidden) loadLeaderboard(boardRange, { silent: true });
      showToast(t("sync.done", { n: count }));
    }
    return Promise.resolve();
  }
  const item = pendingSessions[0];
  // The server ignores client timestamps completely: it validates sessionId
  // against its own active_focus row and computes elapsed time itself.
  const payload = {
    sessionId: item.sessionId,
    minutes: item.minutes,
  };
  const activeAuth = auth; // a logout/reset replaces this object
  const activeName = auth.username;
  let flushPromise = null;
  const finishFlush = () => {
    if (pendingFlush === flushPromise) pendingFlush = null;
  };
  flushPromise = apiRequest("/session", { method: "POST", body: payload })
    .then((data) => {
      if (auth !== activeAuth) {
        finishFlush();
        return null;
      }
      finishFlush();
      // Remove the sent item (and only it) from the current queue.
      pendingSessions = pendingSessions.filter((p) => p.sessionId !== item.sessionId);
      savePendingSessions(activeName, pendingSessions);
      if (syncBatchCount === 0) syncToastTimer = Date.now();
      syncBatchCount += 1;
      rememberBoardRank(data && data.player ? data.player : null);
      if (appMenu && !appMenu.hidden) loadLeaderboard(boardRange, { silent: true });
      return flushPendingSessions();
    })
    .catch((err) => {
      if (auth !== activeAuth) {
        finishFlush();
        return null;
      }
      finishFlush();
      const code = err && err.code;
      if (code === "unauthorized") {
        handleUnauthorized();
        return null;
      }
      if (code === "too_early") {
        // The server clock says a little more real time must pass (clock skew
        // or network delay). Keep the session queued and retry automatically.
        const waitMs = Math.max(1000, Math.min(120000, Number(err.data && err.data.waitMs) || 2000)) + 600;
        setTimeout(() => {
          if (isLoggedIn()) flushPendingSessions();
        }, waitMs);
        return null;
      }
      if (
        code === "bad_minutes" ||
        code === "bad_session" ||
        code === "no_active_focus" ||
        code === "focus_paused"
      ) {
        // The server rejected this session for good (not started on the server
        // or cancelled/paused elsewhere): drop it.
        pendingSessions = pendingSessions.filter((p) => p.sessionId !== item.sessionId);
        savePendingSessions(activeName, pendingSessions);
        return flushPendingSessions();
      }
      if (code === "rate_limited") {
        const waitMs = Math.max(2000, Math.min(120000, Number(err.data && err.data.retryAfter) * 1000 || 15000));
        setTimeout(() => {
          if (isLoggedIn()) flushPendingSessions();
        }, waitMs);
        return null;
      }
      // Network problem, server hiccup or daily_limit: keep the session queued
      // and try again later (next online event, menu open, reload or login).
      if (code === "network" || code === "server_error" || code === "http_error") {
        requestBackgroundSync();
      }
      return null;
    });
  pendingFlush = flushPromise;
  return flushPromise;
}

function boardMessage(text) {
  const p = document.createElement("p");
  p.className = "board-message";
  p.textContent = text;
  return p;
}

let lastBoardCountries = [];
let profileLoadingName = "";

function updateBoardCountries(countries) {
  if (Array.isArray(countries)) {
    lastBoardCountries = countries
      .filter((c) => c && typeof c.code === "string" && c.code)
      .map((c) => ({ code: c.code, count: Number(c.count) || 0 }));
  }
  renderBoardFilters();
}

function renderBoardFilters() {
  if (boardCountrySelect) {
    const current = boardCountry;
    boardCountrySelect.replaceChildren();
    const all = document.createElement("option");
    all.value = "";
    all.textContent = t("leaderboard.allCountries");
    boardCountrySelect.append(all);
    const seen = new Set();
    lastBoardCountries.forEach((c) => {
      if (seen.has(c.code)) return;
      seen.add(c.code);
      const opt = document.createElement("option");
      opt.value = c.code;
      opt.textContent = `${c.code} (${c.count})`;
      boardCountrySelect.append(opt);
    });
    if (current && !seen.has(current)) {
      const opt = document.createElement("option");
      opt.value = current;
      opt.textContent = current;
      boardCountrySelect.append(opt);
    }
    boardCountrySelect.value = current;
  }
  if (boardFriendsOnlyInput) boardFriendsOnlyInput.checked = boardFriendsOnly;
  renderFriends();
}

function saveBoardFilters() {
  try {
    localStorage.setItem(
      BOARD_FILTER_KEY,
      JSON.stringify({ country: boardCountry, friendsOnly: boardFriendsOnly })
    );
  } catch {
    // ignore storage errors
  }
}

function loadBoardFilters() {
  try {
    const parsed = JSON.parse(localStorage.getItem(BOARD_FILTER_KEY) || "null");
    if (parsed && typeof parsed === "object") {
      boardCountry = typeof parsed.country === "string" ? parsed.country.toUpperCase().slice(0, 3) : "";
      boardFriendsOnly = parsed.friendsOnly === true;
    }
  } catch {
    boardCountry = "";
    boardFriendsOnly = false;
  }
}

function syncAccountScopedData() {
  if (isLoggedIn()) {
    loadFriends(auth.username);
    loadBoardFilters();
  } else {
    friends = [];
    boardCountry = "";
    boardFriendsOnly = false;
  }
  renderFriends();
  renderBoardFilters();
}

function loadFriends(username = auth.username) {
  const name = String(username || "").trim();
  let list = [];
  if (name) {
    try {
      const parsed = JSON.parse(localStorage.getItem(FRIENDS_PREFIX + name.toLowerCase()) || "[]");
      if (Array.isArray(parsed)) {
        const seen = new Set();
        parsed.forEach((value) => {
          const result = validateUsername(value);
          if (!result.ok) return;
          const key = result.name.toLowerCase();
          if (seen.has(key)) return;
          seen.add(key);
          list.push(result.name);
        });
      }
    } catch {
      list = [];
    }
  }
  friends = list;
  renderFriends();
}

function saveFriends() {
  if (!isLoggedIn()) return;
  try {
    localStorage.setItem(FRIENDS_PREFIX + auth.username.toLowerCase(), JSON.stringify(friends));
  } catch {
    // ignore storage errors
  }
}

function addFriend() {
  if (!isLoggedIn() || !friendInput) return;
  const result = validateUsername(friendInput.value);
  if (!result.ok) {
    showToast(t("leaderboard.friendInvalid"));
    friendInput.focus();
    return;
  }
  if (result.name.toLowerCase() === auth.username.toLowerCase()) {
    showToast(t("leaderboard.friendInvalid"));
    friendInput.focus();
    return;
  }
  if (friends.some((n) => n.toLowerCase() === result.name.toLowerCase())) {
    friendInput.value = "";
    return;
  }
  friends.push(result.name);
  saveFriends();
  friendInput.value = "";
  renderFriends();
  showToast(t("leaderboard.friendAdded", { name: result.name }));
  if (boardFriendsOnly) loadLeaderboard(boardRange);
}

function removeFriend(name) {
  friends = friends.filter((n) => n.toLowerCase() !== String(name || "").toLowerCase());
  saveFriends();
  renderFriends();
  if (boardFriendsOnly) loadLeaderboard(boardRange);
}

function renderFriends() {
  if (!friendListEl) return;
  const items = friends.map((name) => {
    const chip = document.createElement("span");
    chip.className = "friend-chip";
    chip.dataset.friend = name;
    const label = document.createElement("span");
    label.textContent = name;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "friend-remove";
    remove.dataset.removeFriend = name;
    remove.setAttribute("aria-label", t("leaderboard.removeFriend"));
    remove.title = t("leaderboard.removeFriend");
    remove.textContent = "×";
    chip.append(label, remove);
    return chip;
  });
  friendListEl.replaceChildren(...items);
}

function openProfile(name) {
  const result = validateUsername(name);
  if (!result.ok) return;
  const id = ++profileRequestId;
  currentProfile = { loading: true, username: result.name };
  profileLoadingName = result.name;
  renderProfileCard();
  apiRequest(`/profile?name=${encodeURIComponent(result.name)}`)
    .then((data) => {
      if (id !== profileRequestId) return;
      currentProfile = data && data.profile ? data.profile : { error: "not_found" };
      profileLoadingName = "";
      renderProfileCard();
    })
    .catch((err) => {
      if (id !== profileRequestId) return;
      profileLoadingName = "";
      currentProfile = {
        error:
          err && err.code === "user_not_found"
            ? "not_found"
            : "error",
      };
      renderProfileCard();
    });
}

function closeProfile() {
  profileRequestId += 1;
  currentProfile = null;
  profileLoadingName = "";
  renderProfileCard();
}

function renderProfileCard() {
  if (!profileCardEl) return;
  if (!currentProfile) {
    profileCardEl.hidden = true;
    profileCardEl.replaceChildren();
    return;
  }
  profileCardEl.hidden = false;
  profileCardEl.replaceChildren();
  const back = document.createElement("button");
  back.type = "button";
  back.className = "profile-back";
  back.textContent = t("profile.back");
  back.addEventListener("click", closeProfile);
  if (currentProfile.loading) {
    const p = document.createElement("p");
    p.className = "profile-loading";
    p.textContent = t("profile.loading");
    profileCardEl.append(p, back);
    return;
  }
  if (currentProfile.error) {
    const p = document.createElement("p");
    p.className = "profile-error";
    p.textContent = t(
      currentProfile.error === "not_found" ? "profile.notFound" : "leaderboard.profileError"
    );
    profileCardEl.append(p, back);
    return;
  }
  const profile = currentProfile;
  const head = document.createElement("div");
  head.className = "profile-head";
  const title = document.createElement("h4");
  title.className = "profile-name";
  title.textContent = profile.username;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "profile-close";
  close.setAttribute("aria-label", t("leaderboard.profileClose"));
  close.textContent = "×";
  close.addEventListener("click", closeProfile);
  head.append(title, close);
  if (profile.country) {
    const country = document.createElement("span");
    country.className = "profile-country";
    country.textContent = profile.country;
    head.append(country);
  }
  const joined = document.createElement("p");
  joined.className = "profile-joined";
  const joinedDate = new Date(Number(profile.joinedAt) || trustedNow());
  joined.textContent = t("leaderboard.profileJoined", {
    date: joinedDate.toLocaleDateString(LOCALES[currentLang] || LOCALES.en, {
      year: "numeric",
      month: "short",
      day: "numeric",
    }),
  });
  const player = profile.player || {};
  const stats = document.createElement("dl");
  stats.className = "profile-stats";
  const rows = [
    ["leaderboard.profileWeek", `${Number(player.weekMinutes) || 0} ${t("leaderboard.minShort")}`],
    ["leaderboard.profileMonth", `${Number(player.monthMinutes) || 0} ${t("leaderboard.minShort")}`],
    ["leaderboard.profileAll", `${Number(player.totalMinutes) || 0} ${t("leaderboard.minShort")}`],
    ["leaderboard.profileStreak", `${Number(player.streak) || 0}`],
  ];
  rows.forEach(([key, value]) => {
    const dt = document.createElement("dt");
    dt.textContent = t(key);
    const dd = document.createElement("dd");
    dd.textContent = value;
    stats.append(dt, dd);
  });
  const ranks = profile.ranks || {};
  const rankLine = document.createElement("p");
  rankLine.className = "profile-ranks";
  const parts = [];
  if (ranks.week && ranks.week.rank) parts.push(`#${ranks.week.rank} ${t("leaderboard.week")}`);
  if (ranks.month && ranks.month.rank) parts.push(`#${ranks.month.rank} ${t("leaderboard.month")}`);
  if (ranks.all && ranks.all.rank) parts.push(`#${ranks.all.rank} ${t("leaderboard.all")}`);
  rankLine.textContent = parts.join(" · ");
  profileCardEl.append(head, joined, stats);
  if (parts.length) profileCardEl.append(rankLine);
  profileCardEl.append(back);
}

function loadLeaderboard(range = boardRange, options = {}) {
  if (!boardListEl) return Promise.resolve();
  boardRange = range === "all" ? "all" : range === "month" || range === "year" ? range : "week";
  const requestId = ++boardRequestId;
  if (!isLoggedIn()) {
    boardState = "idle";
    boardData = null;
    renderLeaderboard();
    return Promise.resolve();
  }
  const silent = Boolean(options.silent) && boardState === "loaded";
  if (!silent) {
    boardState = "loading";
    boardData = null;
  }
  if (boardFriendsOnly && friends.length === 0) {
    boardState = "loaded";
    boardData = { range: boardRange, top: [], me: null, countries: lastBoardCountries };
    renderLeaderboard();
    return Promise.resolve();
  }
  renderLeaderboard();
  const params = new URLSearchParams();
  params.set("range", boardRange);
  if (boardCountry) params.set("country", boardCountry);
  if (boardFriendsOnly) params.set("names", friends.join(","));
  return apiRequest(`/leaderboard?${params.toString()}`)
    .then((data) => {
      if (requestId !== boardRequestId) return;
      const previousRank =
        boardData && boardData.me && typeof boardData.me.rank === "number" ? boardData.me.rank : null;
      boardState = "loaded";
      boardData = data;
      updateBoardCountries(data && data.countries);
      if (
        silent &&
        previousRank &&
        data &&
        data.me &&
        typeof data.me.rank === "number" &&
        data.me.rank > 0 &&
        data.me.rank < previousRank
      ) {
        showToast(t("leaderboard.rankUp", { rank: data.me.rank }));
      }
      renderLeaderboard();
    })
    .catch((err) => {
      if (requestId !== boardRequestId) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (silent) return; // keep showing the last good board
      boardState = "error";
      boardErrorKey =
        err && (err.code === "network" || err.code === "no_fetch")
          ? "leaderboard.error"
          : "leaderboard.errorServer";
      boardData = null;
      renderLeaderboard();
    });
}

function renderLeaderboard() {
  if (!boardListEl) return;
  boardTabs.forEach((btn) => {
    const active = btn.dataset.boardRange === boardRange;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  renderBoardFilters();
  boardListEl.replaceChildren();

  if (boardState === "loading") {
    boardListEl.append(boardMessage(t("leaderboard.loading")));
  } else if (boardState === "error") {
    const wrap = document.createElement("div");
    wrap.className = "board-message";
    const p = document.createElement("p");
    p.textContent = t(boardErrorKey);
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "board-retry";
    retry.textContent = t("leaderboard.retry");
    retry.addEventListener("click", () => loadLeaderboard(boardRange));
    wrap.append(p, retry);
    boardListEl.append(wrap);
  } else if (boardState === "loaded" && boardData) {
    const top = Array.isArray(boardData.top) ? boardData.top : [];
    if (top.length === 0) {
      const emptyKey =
        boardFriendsOnly && friends.length === 0 ? "leaderboard.friendsEmpty" : "leaderboard.empty";
      boardListEl.append(boardMessage(t(emptyKey)));
    } else {
      const rows = document.createElement("ol");
      rows.className = "board-rows";
      top.forEach((row, index) => {
        const li = document.createElement("li");
        li.className = "board-row";
        const rank = document.createElement("span");
        rank.className = "board-rank";
        rank.textContent = String(index + 1);
        const player = document.createElement("span");
        player.className = "board-player" + (row.name ? "" : " is-anonymous");
        if (row.name) {
          const nameBtn = document.createElement("button");
          nameBtn.type = "button";
          nameBtn.className = "board-player-btn";
          nameBtn.dataset.profilePlayer = row.name;
          nameBtn.textContent = row.name;
          nameBtn.title = t("leaderboard.profile");
          player.append(nameBtn);
        } else {
          player.textContent = t("leaderboard.anonymous");
        }
        const meta = document.createElement("span");
        meta.className = "board-meta";
        const minutes = document.createElement("span");
        minutes.textContent = `${row.minutes} ${t("leaderboard.minShort")}`;
        meta.append(minutes);
        if (row.streak > 0) {
          const streak = document.createElement("span");
          streak.className = "board-streak";
          streak.textContent = `🔥 ${row.streak}`;
          streak.title = t("leaderboard.streakTitle");
          meta.append(streak);
        }
        li.append(rank, player, meta);
        rows.append(li);
      });
      boardListEl.append(rows);
    }
  }

  if (boardMeEl) {
    let meText = "";
    if (boardState === "loaded" && boardData && isLoggedIn()) {
      meText =
        boardData.me && boardData.me.rank
          ? t("leaderboard.yourRank", { rank: boardData.me.rank, minutes: boardData.me.minutes })
          : t("leaderboard.unranked");
    }
    boardMeEl.textContent = meText;
    boardMeEl.hidden = !meText;
  }
}

// ---- Settings menu ----
// Everything that changes how the app looks or behaves lives in one menu list:
// language, character, appearance, calm sounds, timer lengths and data.

function syncResetButton() {
  if (!resetDataBtn) return;
  resetDataBtn.textContent = t(menuResetArmed ? "menu.resetConfirm" : "menu.reset");
  resetDataBtn.classList.toggle("is-armed", menuResetArmed);
  resetDataBtn.dataset.armed = String(menuResetArmed);
}

function disarmResetButton() {
  if (menuResetTimer) clearTimeout(menuResetTimer);
  menuResetTimer = null;
  menuResetArmed = false;
  syncResetButton();
}

function openAchievements() {
  if (!achievementsModal) return;
  if (hasBlockingOverlay()) return;
  achievementsModal.hidden = false;
  if (achievementsOpenBtn) achievementsOpenBtn.setAttribute("aria-expanded", "true");
  renderAchievements();
  syncModalState();
  if (achievementsCloseBtn) achievementsCloseBtn.focus();
}

function closeAchievements() {
  if (!achievementsModal || achievementsModal.hidden) return;
  achievementsModal.hidden = true;
  if (achievementsOpenBtn) achievementsOpenBtn.setAttribute("aria-expanded", "false");
  syncModalState();
  if (achievementsOpenBtn && !hasBlockingOverlay()) achievementsOpenBtn.focus();
}

function openShop() {
  if (!shopModal) return;
  if (hasBlockingOverlay()) return;
  shopModal.hidden = false;
  if (shopOpenBtn) shopOpenBtn.setAttribute("aria-expanded", "true");
  renderShop();
  syncModalState();
  if (shopCloseBtn) shopCloseBtn.focus();
}

function closeShop() {
  if (!shopModal || shopModal.hidden) return;
  shopModal.hidden = true;
  if (shopOpenBtn) shopOpenBtn.setAttribute("aria-expanded", "false");
  syncModalState();
  if (shopOpenBtn && !hasBlockingOverlay()) shopOpenBtn.focus();
}

function openMenu() {
  if (!appMenu) return;
  // The menu never opens on top of a gate or the onboarding picker.
  if (hasBlockingOverlay()) return;
  appMenu.hidden = false;
  document.body.classList.add("is-menu-open");
  if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "true");
  disarmResetButton();
  renderAccountUI();
  syncModalState();
  if (menuCloseBtn) menuCloseBtn.focus();
  syncAccountScopedData();
  loadLeaderboard(boardRange);
  flushPendingSessions();
  if (isLoggedIn()) verifyAuth();
  if (pushSupported()) refreshPushConfig();
}

function closeMenu() {
  if (!appMenu || appMenu.hidden) return;
  appMenu.hidden = true;
  document.body.classList.remove("is-menu-open");
  if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "false");
  disarmResetButton();
  resetAccountForms();
  renderAccountUI();
  syncModalState();
  if (menuOpenBtn && !hasBlockingOverlay()) menuOpenBtn.focus();
}

// Reset everything on this device: clear saved tasks, farm, settings and timer
// and return to the very first screen (language gate + onboarding step 1).
function resetEverything() {
  cancelPendingEditBlur();
  editDeletePointer = false;
  // Invalidate the login token on the server too (best effort: offline reset
  // still clears everything locally).
  if (auth.token) {
    apiRequest("/auth/logout", { method: "POST", token: auth.token }).catch(() => {});
  }
  stopTimer();
  hideTimerNotice();
  stopAmbient();
  closeAchievements();
  closeShop();
  clearHarvestFx();
  if (waterFxTimer) {
    clearTimeout(waterFxTimer);
    waterFxTimer = null;
  }
  if (farmGardenEl) farmGardenEl.classList.remove("is-watering");
  if (farmWaterBtn) farmWaterBtn.classList.remove("is-watering");
  try {
    [STORAGE_KEY, FARM_KEY, SETTINGS_KEY, TIMER_KEY, RETURNING_KEY, "lazy-list-profile", CLOCK_KEY].forEach((k) =>
      localStorage.removeItem(k)
    );
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith(INTRO_SEEN_PREFIX)) localStorage.removeItem(key);
      if (key.startsWith(SYNC_META_PREFIX)) localStorage.removeItem(key);
    });
  } catch {
    // ignore storage errors
  }
  // Forget the previous trusted clock anchor on a full reset. The next login
  // syncs it to server time again.
  trustedClock.base = Date.now();
  trustedClock.highWater = trustedClock.base;
  trustedClock.lastMono = monoNow();
  trustedClock.persistedAtMono = trustedClock.lastMono;
  trustedClock.verified = false;
  authMode = "signup";
  setAuthNotice("");
  clearAuthState(); // wipes the saved login (AUTH_KEY) + leaderboard state
  if (authUsernameInput) authUsernameInput.value = "";
  if (authPasswordInput) authPasswordInput.value = "";
  if (authConfirmInput) authConfirmInput.value = "";
  if (authUsernameInput) authUsernameInput.removeAttribute("aria-invalid");
  if (authPasswordInput) authPasswordInput.removeAttribute("aria-invalid");
  if (authConfirmInput) authConfirmInput.removeAttribute("aria-invalid");
  boardRange = "week";
  tasks = [];
  farm = loadFarm();
  settings = loadSettings();
  currentTopic = "today";
  todayFilter = "active";
  taskErrorKey = null;
  editingId = null;
  timerMode = "focus";
  timerEndAt = null;
  focusSessionMinutes = null;
  remainingSeconds = getTimerMinutes("focus") * 60;
  closeMenu();
  applyTimerModeUI();
  saveTimerState();
  applyLanguage("en");
  languageGate.hidden = false;
  renderAuthGate();
  showOnboardingStep(1);
}

// ---- Rendering: tasks ----

// Tasks are split into three topics:
//   Today    = due today (or created today with no date) -> Active / Done sub-topics
//   Upcoming = not done yet and scheduled for a future day
//   Delayed  = not done and the day it belonged to has already passed
// Done tasks (from any day) always live under Today -> Done.
function getTaskBuckets(today = todayString()) {
  const delayed = [];
  const upcoming = [];
  const todayActive = [];
  const done = [];
  for (const task of tasks) {
    if (task.done) {
      done.push(task);
      continue;
    }
    const day = taskDay(task);
    if (day < today) delayed.push(task);
    else if (day > today) upcoming.push(task);
    else todayActive.push(task);
  }
  // Sort copies (never mutate `tasks`): soonest date first
  const byDay = (a, b) => taskDay(a).localeCompare(taskDay(b));
  return {
    todayActive,
    done,
    upcoming: [...upcoming].sort(byDay),
    delayed: [...delayed].sort(byDay),
  };
}

function createTaskElement(task, bucket = "today") {
  const li = document.createElement("li");
  li.className = "task-item" + (task.done ? " is-done" : "");
  li.dataset.id = task.id;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.setAttribute("aria-label", t("a11y.markDone"));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.setAttribute("aria-label", t("a11y.deleteTask"));
  deleteBtn.textContent = "×";

  // Edit mode: show a text field instead of the task text
  if (task.id === editingId) {
    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "edit-input";
    editInput.value = task.text;
    editInput.maxLength = 120;
    editInput.setAttribute("aria-label", t("a11y.editTask"));

    editInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        commitEdit(task.id, editInput.value);
      } else if (event.key === "Escape") {
        cancelEdit();
      }
    });
    // Clicking outside the field also saves. The save is deferred by a tick,
    // and skipped when the pointer went to the delete button, so deleting a
    // task while editing it works on the first click.
    editInput.addEventListener("blur", (event) => {
      const related = event.relatedTarget;
      if (editDeletePointer || (related && related.closest && related.closest(".delete-btn"))) return;
      cancelPendingEditBlur();
      const id = task.id;
      const value = editInput.value;
      editBlurTimer = setTimeout(() => {
        editBlurTimer = null;
        commitEdit(id, value);
      }, 0);
    });
    const holdDelete = () => {
      editDeletePointer = true;
      cancelPendingEditBlur();
    };
    deleteBtn.addEventListener("pointerdown", holdDelete);
    deleteBtn.addEventListener("mousedown", holdDelete);

    li.append(checkbox, editInput, deleteBtn);
    return li;
  }

  const body = document.createElement("div");
  body.className = "task-body";

  const span = document.createElement("span");
  span.className = "task-text";
  span.textContent = task.text; // textContent keeps user input safe (no HTML injection)
  body.append(span);

  // Date badge: every Delayed task shows the day it was meant for, Upcoming
  // tasks show their chosen date, and Today tasks only show "Due today".
  const meta = document.createElement("span");
  meta.className = "task-meta";
  if (bucket === "delayed") {
    meta.classList.add("is-overdue");
    meta.textContent = t("meta.overdue", { date: formatDue(taskDay(task)) });
    body.append(meta);
  } else if (bucket === "upcoming") {
    meta.textContent = t("meta.due", { date: formatDue(taskDay(task)) });
    body.append(meta);
  } else if (bucket === "today" && task.due) {
    meta.classList.add("is-today");
    meta.textContent = t("meta.dueToday");
    body.append(meta);
  } else if (bucket === "done" && task.due) {
    meta.textContent = t("meta.due", { date: formatDue(task.due) });
    body.append(meta);
  }

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "edit-btn";
  editBtn.setAttribute("aria-label", t("a11y.editTask"));
  editBtn.textContent = t("task.edit");

  li.append(checkbox, body, editBtn, deleteBtn);
  return li;
}

function render() {
  const today = todayString();
  lastRenderedDay = today;
  const buckets = getTaskBuckets(today);

  // Pick what the current topic (and Today sub-topic) shows
  let visible;
  let emptyKey;
  let bucket;
  if (currentTopic === "upcoming") {
    visible = buckets.upcoming;
    emptyKey = "empty.upcoming";
    bucket = "upcoming";
  } else if (currentTopic === "delayed") {
    visible = buckets.delayed;
    emptyKey = "empty.delayed";
    bucket = "delayed";
  } else if (todayFilter === "done") {
    visible = buckets.done;
    emptyKey = "empty.done";
    bucket = "done";
  } else {
    visible = buckets.todayActive;
    emptyKey = tasks.length === 0 ? "empty.initial" : "empty.active";
    bucket = "today";
  }

  // Rebuild the list from scratch
  list.replaceChildren(...visible.map((task) => createTaskElement(task, bucket)));

  // Empty-state message
  if (visible.length === 0) {
    emptyMessage.textContent = t(emptyKey);
    emptyMessage.classList.remove("is-hidden");
  } else {
    emptyMessage.classList.add("is-hidden");
  }

  // Topic tabs + their counters
  const counts = {
    today: buckets.todayActive.length,
    "today-active": buckets.todayActive.length,
    "today-done": buckets.done.length,
    upcoming: buckets.upcoming.length,
    delayed: buckets.delayed.length,
  };
  tabCountEls.forEach((el) => {
    el.textContent = String(counts[el.dataset.tabCount] ?? 0);
  });

  topicButtons.forEach((btn) => {
    const active = btn.dataset.topic === currentTopic;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });

  // Active / Done sub-tabs only exist inside Today
  todayTabs.hidden = currentTopic !== "today";
  todayTabButtons.forEach((btn) => {
    const active = btn.dataset.todayFilter === todayFilter;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });

  // The date field only appears in Upcoming, where it is required
  const showDate = currentTopic === "upcoming";
  dueInput.hidden = !showDate;
  if (showDate) dueInput.min = tomorrowString();
  else dueInput.value = "";
  if (taskErrorKey) taskError.textContent = t(taskErrorKey);
  input.placeholder = t(
    currentTopic === "upcoming"
      ? "tasks.placeholderUpcoming"
      : currentTopic === "delayed"
        ? "tasks.placeholderDelayed"
        : "tasks.placeholder"
  );

  // Footer counter
  const doneCount = buckets.done.length;
  countEl.textContent = t("count.done", { done: doneCount, total: tasks.length });

  // "Clear completed" only makes sense when something is completed
  clearBtn.hidden = doneCount === 0;
}

// ---- Events: tasks ----

function showTaskError(key) {
  taskErrorKey = key;
  taskError.textContent = t(key);
  taskError.hidden = false;
  dueInput.setAttribute("aria-invalid", "true");
}

function hideTaskError() {
  taskErrorKey = null;
  taskError.hidden = true;
  taskError.textContent = "";
  dueInput.removeAttribute("aria-invalid");
}

// Add a task (button click or Enter key both submit the form)
form.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }

  // Only Upcoming asks for a date — and it cannot be added without a future one
  let due = null;
  if (currentTopic === "upcoming") {
    due = dueInput.value;
    if (!due) {
      showTaskError("tasks.dateRequired");
      dueInput.focus();
      return;
    }
    if (due <= todayString()) {
      showTaskError("tasks.dateFuture");
      dueInput.focus();
      return;
    }
  }

  hideTaskError();
  // New tasks are always "today" tasks unless added from Upcoming. Jump to
  // Today > Active so the new task is visible (even when adding from Delayed
  // or while Today > Done is open).
  if (currentTopic === "delayed") currentTopic = "today";
  if (currentTopic === "today") todayFilter = "active";

  addTask(text, due);
  input.value = "";
  dueInput.value = "";
  saveUiState();
  input.focus();
});

// The error disappears as soon as a date is picked
dueInput.addEventListener("input", hideTaskError);
dueInput.addEventListener("change", hideTaskError);

function handleListChange(event) {
  if (event.target.matches('input[type="checkbox"]')) {
    const id = event.target.closest(".task-item").dataset.id;
    toggleTask(id);
  }
}

// Toggle or delete — one listener on the list handles every task (event delegation)
list.addEventListener("change", handleListChange);

list.addEventListener("click", (event) => {
  const deleteBtn = event.target.closest(".delete-btn");
  if (deleteBtn) {
    deleteTask(deleteBtn.closest(".task-item").dataset.id);
    return;
  }
  const editBtn = event.target.closest(".edit-btn");
  if (editBtn) {
    startEdit(editBtn.closest(".task-item").dataset.id);
  }
});

// Clicking the task text also toggles it
list.addEventListener("click", (event) => {
  const textEl = event.target.closest(".task-text");
  if (textEl) {
    toggleTask(textEl.closest(".task-item").dataset.id);
  }
});

// Double-clicking the task text edits it
list.addEventListener("dblclick", (event) => {
  const textEl = event.target.closest(".task-text");
  if (textEl) {
    startEdit(textEl.closest(".task-item").dataset.id);
  }
});

// Main topics: Today / Upcoming / Delayed
topicButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (currentTopic === btn.dataset.topic) return;
    currentTopic = btn.dataset.topic;
    hideTaskError();
    dueInput.value = "";
    render();
    saveUiState();
  });
});

// Sub-topics inside Today: Active / Done
todayTabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    todayFilter = btn.dataset.todayFilter;
    render();
    saveUiState();
  });
});

// Clear completed
clearBtn.addEventListener("click", clearCompleted);

// ---- Events: characters ----
// Both the onboarding cards and the farm-header switch share the same handler.
characterChoiceBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const choice = btn.dataset.characterChoice;
    if (!CHARACTERS.includes(choice)) return;
    if (LOCKED_AVATARS.has(choice) && !isAvatarUnlocked(choice)) {
      showToast(t("shop.lockedToast", { item: t(`character.${choice}`) }));
      // Setup happens before the store is available; let the player finish
      // onboarding first, then unlock the character from the store.
      if (onboardingEl && !onboardingEl.hidden) return;
      closeMenu();
      openShop();
      return;
    }
    if (farm.character === choice) return;
    farm.character = choice;
    saveFarm();
    renderCharacter();
  });
});

// ---- Events: onboarding ----

farmNameForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = farmNameInput.value.trim();
  // An empty name means "use the localized My Farm default", so it can keep
  // following the language if the visitor switches later.
  farm.name = isDefaultFarmName(name) ? "" : name;
  farm.onboardingStep = 2;
  saveFarm();
  showOnboardingStep(2);
});

soundChoiceBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    farm.sound = btn.dataset.sound;
    farm.soundOn = true;
    saveFarm();

    syncOnboardingSoundUI();
    startAmbient(farm.sound); // preview the sound right away
  });
});

soundContinueBtn.addEventListener("click", () => {
  if (!farm.sound) return;
  farm.onboardingStep = 3;
  saveFarm();
  showOnboardingStep(3);
});

introDoneBtn.addEventListener("click", () => {
  farm.onboarded = true;
  farm.onboardingStep = 1;
  saveFarm();
  onboardingEl.hidden = true;
  renderFarm();
  syncModalState();
  input.focus();
});

// ---- Events: farm sound controls ----

songBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    farm.sound = btn.dataset.sound;
    farm.soundOn = true;
    saveFarm();
    startAmbient(farm.sound);
  });
});

soundToggle.addEventListener("click", () => {
  if (ambient) {
    farm.soundOn = false;
    saveFarm();
    stopAmbient();
  } else {
    if (!farm.sound) farm.sound = "rain";
    farm.soundOn = true;
    saveFarm();
    startAmbient(farm.sound);
  }
});

// ---- Events: study timer ----

timerToggle.addEventListener("click", () => {
  hideTimerNotice();
  if (timerId) pauseTimer();
  else startTimer();
});

timerReset.addEventListener("click", () => {
  setTimerMode(timerMode);
});

if (timerNoticeClose) timerNoticeClose.addEventListener("click", hideTimerNotice);

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    // Clicking the mode that is already active must not stop or reset the timer
    if (btn.dataset.mode === timerMode) return;
    setTimerMode(btn.dataset.mode);
  });
});

// Custom timer lengths ("change" fires on Enter, blur, or spinner arrows)
focusMinutesInput.addEventListener("change", () => handleDurationChange("focus"));
breakMinutesInput.addEventListener("change", () => handleDurationChange("break"));

// Scrolling the page while the mouse is over a number field can change its
// value by accident (and then reset the timer). Blur the field instead.
[focusMinutesInput, breakMinutesInput].forEach((field) => {
  field.addEventListener(
    "wheel",
    (event) => {
      if (document.activeElement === field) {
        event.preventDefault();
        field.blur();
      }
    },
    { passive: false }
  );
});

// ---- Events: day / night appearance ----

themeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    settings.themeMode = btn.dataset.themeMode;
    saveSettings();
    applyTheme();
  });
});

// ---- Events: settings menu ----

if (menuOpenBtn) menuOpenBtn.addEventListener("click", openMenu);
if (menuCloseBtn) menuCloseBtn.addEventListener("click", closeMenu);
if (appMenu) {
  appMenu.addEventListener("click", (event) => {
    if (event.target.closest("[data-menu-close]") || event.target === appMenu) closeMenu();
  });
  // Clicking a language or character choice keeps the menu open while the
  // whole app (including the menu itself) updates behind it.
}
if (achievementsOpenBtn) achievementsOpenBtn.addEventListener("click", openAchievements);
if (achievementsCloseBtn) achievementsCloseBtn.addEventListener("click", closeAchievements);
if (achievementsModal) {
  achievementsModal.addEventListener("click", (event) => {
    if (event.target.closest("[data-achievements-close]") || event.target === achievementsModal) closeAchievements();
  });
}
if (shopOpenBtn) shopOpenBtn.addEventListener("click", openShop);
if (shopCloseBtn) shopCloseBtn.addEventListener("click", closeShop);
if (shopModal) {
  shopModal.addEventListener("click", (event) => {
    if (event.target.closest("[data-shop-close]") || event.target === shopModal) closeShop();
  });
}
// ---- Events: accent, presets, premium UI controls ----
accentButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const choice = btn.dataset.accentOption;
    if (!ACCENT_MODES.includes(choice)) return;
    const seasonId = ACCENT_SEASONS[choice] || "spring";
    if (!isSeasonUnlocked(seasonId)) {
      showToast(t("shop.lockedToast", { item: t(`season.${seasonId}`) }));
      closeMenu();
      openShop();
      return;
    }
    settings.accent = choice;
    saveSettings();
    applyAccent();
  });
});

document.querySelectorAll("[data-timer-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const parts = String(btn.dataset.timerPreset || "").split("-").map(Number);
    if (parts.length !== 2 || !parts.every((n) => Number.isFinite(n) && n >= MIN_MINUTES && n <= MAX_MINUTES)) return;
    settings.focus = clampSettingMinutes(parts[0], settings.focus);
    settings.break = clampSettingMinutes(parts[1], settings.break);
    saveSettings();
    renderDurationInputs();
    renderFarm();
    if (!timerId) setTimerMode(timerMode);
  });
});

if (shopItemsEl) {
  shopItemsEl.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-shop-buy]");
    if (btn && !btn.disabled) buyShopItem(btn.dataset.shopBuy);
  });
}

if (clockWarningClose) {
  clockWarningClose.addEventListener("click", () => {
    clockWarningDismissed = true;
    if (clockWarning) clockWarning.hidden = true;
  });
}

if (skipIntroToggle) {
  skipIntroToggle.addEventListener("change", () => {
    settings.skipIntro = skipIntroToggle.checked === true;
    saveSettings();
    syncIntroToolButtons();
    syncClockWarning();
    renderIntroSettings();
  });
}
if (cacheIntroToggle) {
  cacheIntroToggle.addEventListener("change", () => {
    settings.cacheIntro = cacheIntroToggle.checked === true;
    saveSettings();
    renderIntroSettings();
    syncIntroCache(settings.cacheIntro);
    showToast(t(settings.cacheIntro ? "intro.cacheOn" : "intro.cacheOff"));
  });
}
if (notifyToggle) {
  notifyToggle.addEventListener("change", () => {
    if (notifyToggle.checked) {
      requestNotifyPermission();
    } else {
      settings.notifications = false;
      saveSettings();
      renderIntroSettings();
    }
  });
}

if (exportDataBtn) exportDataBtn.addEventListener("click", exportAllData);
if (importDataInput) {
  importDataInput.addEventListener("change", () => {
    const file = importDataInput.files && importDataInput.files[0];
    importDataInput.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast(t("data.importError"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => importAllData(String(reader.result || ""));
    reader.onerror = () => showToast(t("data.importError"));
    reader.readAsText(file);
  });
}
if (restoreFarmBtn) restoreFarmBtn.addEventListener("click", restoreFarmFromCloud);

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPromptEvent = event;
  renderIntroSettings();
});
window.addEventListener("appinstalled", () => {
  installPromptEvent = null;
  renderIntroSettings();
  showToast(t("pwa.installDone"));
});
if (installAppBtn) {
  installAppBtn.addEventListener("click", () => {
    if (!installPromptEvent) {
      renderIntroSettings();
      return;
    }
    const promptEvent = installPromptEvent;
    installPromptEvent = null;
    renderIntroSettings();
    try {
      promptEvent.prompt();
      if (promptEvent.userChoice && typeof promptEvent.userChoice.then === "function") {
        promptEvent.userChoice.catch(() => {}).then((choice) => {
          if (choice && choice.outcome === "accepted") showToast(t("pwa.installDone"));
        });
      }
    } catch {
      // ignore
    }
  });
}

// ---- Keyboard shortcuts ----
document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (activeOverlay()) return;
  const target = event.target instanceof Element ? event.target : null;
  const typing =
    target &&
    (target.closest("input, textarea, select, button, a, summary, [contenteditable='true']") ||
      (target.isContentEditable === true));
  if (typing) return;
  if (event.key === " " || event.code === "Space") {
    if (!timerToggle || !timerPanel) return;
    event.preventDefault();
    hideTimerNotice();
    if (timerId) pauseTimer();
    else startTimer();
    return;
  }
  if (event.key === "n" || event.key === "N") {
    if (!input) return;
    event.preventDefault();
    input.focus();
  }
});

// ---- Events: intro video ----
if (introVideoEl) {
  introVideoEl.addEventListener("loadedmetadata", () => {
    if (!introVideoGate || introVideoGate.hidden || !introSourceLang) return;
    introLoaded = true;
    introError = false;
    if (!introReplay && !introProgressApplied) {
      introProgressApplied = true;
      try {
        const savedTime = Number(localStorage.getItem(introProgressKey(introSourceLang)) || 0);
        const duration = Number(introVideoEl.duration);
        if (savedTime > 1 && Number.isFinite(duration) && savedTime < duration - 1) {
          introVideoEl.currentTime = savedTime;
        }
      } catch {
        // ignore storage errors
      }
    }
    updateIntroVideoUI();
  });
  introVideoEl.addEventListener("timeupdate", () => {
    if (!introVideoGate || introVideoGate.hidden || introReplay || introEnded) return;
    saveIntroProgress();
  });
  introVideoEl.addEventListener("playing", () => {
    if (!introVideoGate || introVideoGate.hidden) return;
    introError = false;
    updateIntroVideoUI();
  });
  introVideoEl.addEventListener("ended", () => {
    if (!introVideoGate || introVideoGate.hidden) return;
    introEnded = true;
    introLoaded = true;
    introError = false;
    try {
      localStorage.removeItem(introProgressKey(introSourceLang || introLanguage()));
    } catch {
      // ignore storage errors
    }
    updateIntroVideoUI();
  });
  introVideoEl.addEventListener("error", () => {
    if (!introVideoGate || introVideoGate.hidden || !introSourceLang) return;
    // Ignore the abort event produced when the language source is swapped.
    if (introVideoEl.error && introVideoEl.error.code === 1) return;
    introError = true;
    introLoaded = false;
    introEnded = false;
    updateIntroVideoUI();
  });
}
if (introMuteBtn) {
  introMuteBtn.addEventListener("click", () => {
    introMuted = !introMuted;
    syncIntroToolButtons();
  });
}
if (introCaptionsBtn) {
  introCaptionsBtn.addEventListener("click", () => {
    introCaptionsOn = !introCaptionsOn;
    syncIntroCaptions(introSourceLang || introLanguage());
    syncIntroToolButtons();
  });
}
if (introSkipBtn) introSkipBtn.addEventListener("click", skipIntroVideo);
if (introVideoContinueBtn) {
  introVideoContinueBtn.addEventListener("click", handleIntroVideoContinue);
}
if (introVideoRetryBtn) {
  introVideoRetryBtn.addEventListener("click", retryIntroVideo);
}
if (introReplayBtn) {
  introReplayBtn.addEventListener("click", () => {
    if (!isLoggedIn()) return;
    closeMenu();
    openIntroVideoGate(true);
  });
}
if (introVideoGate) {
  introVideoGate.addEventListener("click", (event) => {
    if (event.target === introVideoGate && introReplay) closeIntroReplay();
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && introVideoGate && !introVideoGate.hidden) {
    if (introReplay) {
      event.preventDefault();
      closeIntroReplay();
    }
    return;
  }
  if (event.key === "Escape" && achievementsModal && !achievementsModal.hidden) {
    closeAchievements();
    return;
  }
  if (event.key === "Escape" && shopModal && !shopModal.hidden) {
    closeShop();
    return;
  }
  if (event.key === "Escape" && appMenu && !appMenu.hidden) {
    closeMenu();
    return;
  }
  if (event.key !== "Tab") return;
  // Keep keyboard focus inside the open gate / onboarding / menu.
  const active = activeOverlay();
  if (!active) return;
  const items = focusableIn(active);
  if (items.length === 0) {
    event.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const current = document.activeElement;
  if (!active.contains(current) || !items.includes(current)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey && current === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && current === last) {
    event.preventDefault();
    first.focus();
  }
});

document.addEventListener("focusin", (event) => {
  const active = activeOverlay();
  if (!active) return;
  if (event.target instanceof Node && active.contains(event.target)) return;
  const first = focusableIn(active)[0];
  if (first) first.focus();
});

// Let go of the "pressing delete while editing" guard when the pointer is released.
["pointerup", "pointercancel", "mouseup"].forEach((type) => {
  window.addEventListener(
    type,
    () => {
      if (editDeletePointer) editDeletePointer = false;
    },
    true
  );
});
if (resetDataBtn) {
  resetDataBtn.addEventListener("click", () => {
    if (!menuResetArmed) {
      menuResetArmed = true;
      syncResetButton();
      if (menuResetTimer) clearTimeout(menuResetTimer);
      menuResetTimer = setTimeout(disarmResetButton, 4000);
      return;
    }
    disarmResetButton();
    resetEverything();
  });
}

// ---- Events: leaderboard ----

boardTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    loadLeaderboard(btn.dataset.boardRange);
  });
});

if (boardCountrySelect) {
  boardCountrySelect.addEventListener("change", () => {
    boardCountry = String(boardCountrySelect.value || "").toUpperCase().slice(0, 3);
    saveBoardFilters();
    if (isLoggedIn()) loadLeaderboard(boardRange);
  });
}
if (boardFriendsOnlyInput) {
  boardFriendsOnlyInput.addEventListener("change", () => {
    boardFriendsOnly = boardFriendsOnlyInput.checked === true;
    saveBoardFilters();
    if (isLoggedIn()) loadLeaderboard(boardRange);
  });
}
if (friendAddBtn) friendAddBtn.addEventListener("click", addFriend);
if (friendInput) {
  friendInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addFriend();
    }
  });
}
if (friendListEl) {
  friendListEl.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-remove-friend]");
    if (btn) removeFriend(btn.dataset.removeFriend);
  });
}
if (boardListEl) {
  boardListEl.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-profile-player]");
    if (btn) openProfile(btn.dataset.profilePlayer);
  });
}
if (profileCardEl) {
  profileCardEl.addEventListener("click", (event) => {
    if (event.target.closest(".profile-back")) closeProfile();
  });
}

authTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    setAuthMode(btn.dataset.authMode);
  });
});

if (authForm) {
  authForm.addEventListener("submit", (event) => {
    event.preventDefault();
    handleAuthSubmit();
  });
}

if (passkeyLoginBtn) {
  passkeyLoginBtn.addEventListener("click", () => {
    handlePasskeyLogin();
  });
}

if (passkeysPanel) {
  passkeysPanel.addEventListener("toggle", () => {
    if (passkeysPanel.open) {
      if (passkeyMessage) setPasskeyMessage("");
      loadPasskeys(false);
    }
  });
}
if (passkeyAddForm) {
  passkeyAddForm.addEventListener("submit", (event) => {
    event.preventDefault();
    handlePasskeyAdd();
  });
}
if (passkeyNameInput) {
  passkeyNameInput.addEventListener("input", () => {
    if (passkeyMessage) setPasskeyMessage("");
  });
}
if (passkeyListEl) {
  passkeyListEl.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-passkey-delete]");
    if (!btn) return;
    handlePasskeyDelete(btn.dataset.passkeyDelete);
  });
}
if (syncNowBtn) {
  syncNowBtn.addEventListener("click", () => {
    syncNow({ manual: true });
  });
}
if (pushToggle) {
  pushToggle.addEventListener("change", () => {
    if (pushToggle.checked) enablePushNotifications();
    else disablePushNotifications();
  });
}
if (pushRemindersToggle) {
  pushRemindersToggle.addEventListener("change", () => {
    const wanted = pushRemindersToggle.checked;
    if (wanted && !settings.pushEnabled) {
      pushRemindersToggle.checked = false;
      showToast(t("push.remindersNeedPush"));
      renderPushSettings();
      return;
    }
    settings.remindersEnabled = wanted;
    saveSettings();
    renderPushSettings();
    showToast(t("push.saved"));
    schedulePushPrefsSync();
  });
}
if (pushReminderTime) {
  pushReminderTime.addEventListener("change", () => {
    const value = String(pushReminderTime.value || "");
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
      renderPushSettings();
      return;
    }
    settings.reminderTime = value;
    saveSettings();
    renderPushSettings();
    showToast(t("push.saved"));
    schedulePushPrefsSync();
  });
}
if (pushTestBtn) {
  pushTestBtn.addEventListener("click", () => {
    sendPushTestNotification();
  });
}

[authUsernameInput, authPasswordInput, authConfirmInput, authRecoveryInput].forEach((field) => {
  if (!field) return;
  field.addEventListener("input", () => {
    field.removeAttribute("aria-invalid");
    if (field === authPasswordInput && authConfirmInput) {
      authConfirmInput.removeAttribute("aria-invalid");
    }
    if (field === authPasswordInput) renderPasswordStrength(authPasswordStrengthEl, field.value);
    if (authErrorKey) setAuthError("");
    if (authNoticeKey) setAuthNotice("");
  });
});

if (authPasswordToggle) {
  authPasswordToggle.addEventListener("click", () => {
    setPasswordVisible(!authPasswordVisible);
  });
}

if (authLogoutBtn) {
  authLogoutBtn.addEventListener("click", logout);
}
if (authLogoutOthersBtn) {
  authLogoutOthersBtn.addEventListener("click", logoutOtherDevices);
}
if (authLogoutEverywhereBtn) {
  authLogoutEverywhereBtn.addEventListener("click", logoutEverywhere);
}
if (copyRecoveryBtn) copyRecoveryBtn.addEventListener("click", copyRecoveryCode);
if (regenRecoveryForm) {
  regenRecoveryForm.addEventListener("submit", handleRegenRecoverySubmit);
}
if (regenRecoveryPasswordInput) {
  regenRecoveryPasswordInput.addEventListener("input", () => {
    regenRecoveryPasswordInput.removeAttribute("aria-invalid");
    if (regenRecoveryMessageEl) {
      regenRecoveryMessageEl.hidden = true;
      regenRecoveryMessageEl.textContent = "";
    }
  });
}
if (changePasswordForm) {
  changePasswordForm.addEventListener("submit", handleChangePasswordSubmit);
}
if (deleteAccountForm) {
  deleteAccountForm.addEventListener("submit", handleDeleteAccountSubmit);
}
[currentPasswordInput, newPasswordInput, confirmNewPasswordInput].forEach((input) => {
  if (!input) return;
  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    if (changePasswordMessage) setChangePasswordMessage("");
    if (input === newPasswordInput) renderPasswordStrength(changePasswordStrengthEl, input.value);
  });
});
if (deleteAccountPasswordInput) {
  deleteAccountPasswordInput.addEventListener("input", () => {
    deleteAccountPasswordInput.removeAttribute("aria-invalid");
    if (deleteAccountMessage) setDeleteAccountMessage("");
  });
}

window.addEventListener("online", () => {
  syncOnlineStatus();
  syncServerClock(true);
  flushPendingSessions();
  if (isLoggedIn()) verifyAuth();
  if (isLoggedIn()) syncNow();
  if (appMenu && !appMenu.hidden) loadLeaderboard(boardRange, { silent: true });
});
window.addEventListener("offline", syncOnlineStatus);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (event) => {
    const data = event.data;
    if (data && data.type === "sync-pending") {
      syncOnlineStatus();
      if (isLoggedIn()) verifyAuth();
      flushPendingSessions();
    } else if (data && data.type === "push-subscription-change") {
      if (isLoggedIn() && settings.pushEnabled) refreshPushAfterLogin();
    }
  });
}

window.addEventListener("error", (event) => {
  if (!event || !event.message) return;
  reportClientError(event.message, event.filename || "", event.lineno || 0, "client");
});
window.addEventListener("unhandledrejection", (event) => {
  const reason = event && event.reason;
  if (!reason) return;
  const message = typeof reason === "string" ? reason : reason.message || "";
  if (!message || /abort/i.test(message)) return;
  reportClientError(message, "promise", 0, "promise");
});

// ---- Events: language ----

// Top-bar switch: changes the language at any time and saves the choice
langButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.dataset.lang === settings.lang) return;
    settings.lang = btn.dataset.lang;
    saveSettings();
    applyLanguage(settings.lang);
  });
});

// First-visit gate: the page waits until the visitor picks a language
gateButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    settings.lang = btn.dataset.gateLang;
    saveSettings();
    applyLanguage(settings.lang);
    languageGate.hidden = true;
    renderAuthGate();
    if (authGate && !authGate.hidden) {
      if (authUsernameInput) authUsernameInput.focus();
    } else if (introVideoGate && !introVideoGate.hidden) {
      // The intro gate's own focus lock moves focus to the video.
    } else if (!farm.onboarded) farmNameInput.focus();
    else input.focus();
  });
});

// ---- Events: farm pond ----
if (farmWaterBtn) {
  farmWaterBtn.addEventListener("click", waterPlants);
}

// ---- PWA: offline status + service worker updates ----
function syncOnlineStatus() {
  if (!offlineBanner) return;
  const offline = typeof navigator.onLine === "boolean" && !navigator.onLine;
  offlineBanner.hidden = !offline;
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.protocol !== "http:") return;

  let hasController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // First install claims an uncontrolled page: remember that it is now
    // controlled but keep the page open. A later update to an already-controlled
    // page reloads once so the new version applies.
    if (!hasController) {
      hasController = Boolean(navigator.serviceWorker.controller);
      return;
    }
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  let registration = null;
  let lastUpdateCheck = 0;
  const checkForUpdate = (force) => {
    if (!registration) return;
    if (typeof navigator.onLine === "boolean" && !navigator.onLine) return;
    const now = Date.now();
    if (!force && now - lastUpdateCheck < 5 * 60 * 1000) return;
    lastUpdateCheck = now;
    registration.update().catch(() => {});
  };

  try {
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then((reg) => {
        registration = reg;
        swRegistration = reg;
        if (isLoggedIn() && settings.pushEnabled) refreshPushAfterLogin();
      })
      .catch(() => {});
  } catch {
    return;
  }
  window.addEventListener("online", () => checkForUpdate(true));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkForUpdate(false);
  });
}

window.addEventListener(
  "scroll",
  () => {
    if (scrollSaveTimer) return;
    scrollSaveTimer = setTimeout(() => {
      scrollSaveTimer = null;
      saveUiState();
    }, 250);
  },
  { passive: true }
);

// ---- Start ----
loadUiState();
loadBoardFilters();
if (isLoggedIn()) loadFriends();
timerProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
paintGuideIcons(); // draw the small plant icons in the onboarding guide
paintCharacterArt(); // draw Milo and Perla in the onboarding picker
restoreTimer(); // bring back the countdown saved in localStorage (if any)
applyLanguage(settings.lang || "en");
if (isLoggedIn()) {
  syncLastAt = loadSyncMeta(auth.username).lastSyncAt || 0;
  renderSyncStatus();
}
// Check the saved login in the background and retry unsent focus sessions.
verifyAuth();
if (!isLoggedIn()) syncServerClock(true);
flushPendingSessions();
syncOnlineStatus();
registerServiceWorker();
if (isLoggedIn()) refreshPushAfterLogin();
window.setTimeout(restoreScrollPosition, 0);

// In Auto mode the theme and clock refresh by themselves (e.g. at sunset).
// Re-render the streak too, so a missed day shows up without a reload.
function refreshLiveUI() {
  applyTheme();
  renderStreak();
  // Re-anchor the anti-cheat clock to server time while online (throttled).
  if (!document.hidden) syncServerClock(false);
  // When the day changes, move unfinished tasks from Today into Delayed
  if (todayString() !== lastRenderedDay) render();
}
setInterval(refreshLiveUI, 10000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    persistTrustedClock(true);
    return;
  }
  refreshLiveUI();
  syncServerClock(false);
  if (isLoggedIn()) syncNow();
});
window.addEventListener("pagehide", () => persistTrustedClock(true));

if (!farm.onboarded) {
  showOnboardingStep(onboardingResumeStep());
}
if (!settings.lang) {
  // No saved choice yet: block the page with the language gate
  languageGate.hidden = false;
}
// Without an account the app stays blocked on the account gate.
renderAuthGate();
if (authGate && !authGate.hidden && authUsernameInput) {
  authUsernameInput.focus();
}

if (farm.onboarded && farm.sound && farm.soundOn) {
  // Browsers block audio until the first user gesture, so start the chosen
  // soundscape on the first click or key press after loading the page.
  const startOnFirstGesture = (event) => {
    if (event.target instanceof Element && event.target.closest("#sound-toggle, .song-btn")) return;
    window.removeEventListener("pointerdown", startOnFirstGesture);
    window.removeEventListener("keydown", startOnFirstGesture);
    if (farm.onboarded && farm.sound && farm.soundOn && !ambient) {
      startAmbient(farm.sound);
    }
  };
  window.addEventListener("pointerdown", startOnFirstGesture);
  window.addEventListener("keydown", startOnFirstGesture);
}
