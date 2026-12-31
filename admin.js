// ---- Lazy List admin panel ----
// Read-only dashboard for the accounts stored in the lazy-list-api Worker.
// The admin key is entered by the operator, kept in sessionStorage (this tab
// only), and sent only to the Worker as an Authorization: Bearer header.

const API_BASE = "https://lazy-list-api.itismehamza65232.workers.dev";
const PREFS_KEY = "lazy-list-admin-prefs";
const KEY_STORAGE = "lazy-list-admin-key";
const LANGS = ["en", "ar", "fr", "pt"];
const LOCALES = { en: "en-US", ar: "ar-EG", fr: "fr-FR", pt: "pt-BR" };
const USERS_PAGE_SIZE = 50;
const SESSIONS_PAGE_SIZE = 100;

const state = {
  lang: "en",
  theme: "light",
  key: "",
  unlocked: false,
  loginBusy: false,
  loginError: null, // { code, retryAfter }
  keyVisible: false,
  users: [],
  total: 0,
  stats: null,
  weekKey: "",
  query: "",
  usersLoaded: false,
  loadingUsers: false,
  loadingMoreUsers: false,
  usersError: null,
  selectedId: null,
  detail: null,
  sessions: [],
  loadingDetail: false,
  loadingMoreSessions: false,
  detailError: null,
  refreshBusy: false,
  copied: false,
  listRequestId: 0,
  detailRequestId: 0,
  sessionsRequestId: 0,
};

let copiedTimer = null;

const $ = (id) => document.getElementById(id);

const adminLang = $("admin-lang");
const themeToggle = $("theme-toggle");
const themeIcon = $("theme-icon");
const themeLabel = $("theme-label");

const loginView = $("login-view");
const loginForm = $("login-form");
const adminKey = $("admin-key");
const keyToggle = $("key-toggle");
const keyToggleLabel = $("key-toggle-label");
const loginError = $("login-error");
const loginSubmit = $("login-submit");
const loginSubmitLabel = $("login-submit-label");

const dashboardView = $("dashboard-view");
const dashRefresh = $("dash-refresh");
const dashRefreshLabel = $("dash-refresh-label");
const lockBtn = $("lock-btn");

const statUsers = $("stat-users");
const statTotalMinutes = $("stat-total-minutes");
const statActiveWeek = $("stat-active-week");
const statActiveWeekHint = $("stat-active-week-hint");
const statSessions30d = $("stat-sessions-30d");
const statSessions30dHint = $("stat-sessions-30d-hint");
const statActiveTokens = $("stat-active-tokens");

const usersCount = $("users-count");
const searchForm = $("search-form");
const searchInput = $("search-input");
const searchClear = $("search-clear");
const listStatus = $("list-status");
const usersErrorBox = $("users-error");
const usersErrorText = $("users-error-text");
const usersErrorRetry = $("users-error-retry");
const usersList = $("users-list");
const usersMore = $("users-more");

const detailPanel = $("detail-panel");
const detailPlaceholder = $("detail-placeholder");
const detailLoading = $("detail-loading");
const detailErrorBox = $("detail-error");
const detailErrorText = $("detail-error-text");
const detailErrorRetry = $("detail-error-retry");
const detailContent = $("detail-content");

const detailAvatar = $("detail-avatar");
const detailUsername = $("detail-username");
const detailId = $("detail-id");
const copyIdBtn = $("copy-id");
const detailRefresh = $("detail-refresh");
const detailJoined = $("detail-joined");
const detailLastActive = $("detail-last-active");

const tileTotal = $("tile-total");
const tileWeek = $("tile-week");
const tileWeekSub = $("tile-week-sub");
const tileToday = $("tile-today");
const tileTodaySub = $("tile-today-sub");
const tileStreak = $("tile-streak");
const tileStreakSub = $("tile-streak-sub");
const tileSessions = $("tile-sessions");
const tileSessionsSub = $("tile-sessions-sub");
const tileLogins = $("tile-logins");
const tileLoginsSub = $("tile-logins-sub");
const tileRankAll = $("tile-rank-all");
const tileRankAllSub = $("tile-rank-all-sub");
const tileRankWeek = $("tile-rank-week");
const tileRankWeekSub = $("tile-rank-week-sub");

const recordUserId = $("record-user-id");
const recordUsername = $("record-username");
const recordCreated = $("record-created");
const recordPlayerName = $("record-player-name");
const recordPlayerUpdated = $("record-player-updated");
const recordWeekKey = $("record-week-key");
const recordWeekMinutes = $("record-week-minutes");
const recordDayKey = $("record-day-key");
const recordDayMinutes = $("record-day-minutes");
const recordStreak = $("record-streak");
const recordStreakDay = $("record-streak-day");

const tokensSummary = $("tokens-summary");
const tokensBody = $("tokens-body");
const tokensEmpty = $("tokens-empty");
const tokensTableWrap = tokensBody.closest(".table-wrap");

const sessionsSummary = $("sessions-summary");
const sessionsBody = $("sessions-body");
const sessionsEmpty = $("sessions-empty");
const sessionsTableWrap = sessionsBody.closest(".table-wrap");
const sessionsMore = $("sessions-more");

// ---- Helpers ----

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function t(key, params) {
  const dict = ADMIN_TRANSLATIONS[state.lang] || ADMIN_TRANSLATIONS.en;
  let text = Object.prototype.hasOwnProperty.call(dict, key)
    ? dict[key]
    : ADMIN_TRANSLATIONS.en[key];
  if (text === undefined) text = key;
  if (params) {
    text = text.replace(/\{(\w+)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
    );
  }
  return text;
}

function readJsonStorage(storage, key) {
  try {
    const parsed = JSON.parse(storage.getItem(key) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function formatNumber(value) {
  const number = Number(value) || 0;
  try {
    return number.toLocaleString(LOCALES[state.lang] || "en-US");
  } catch {
    return String(number);
  }
}

function formatDuration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0 && m > 0) return t("admin.duration.hm", { h: formatNumber(h), m: formatNumber(m) });
  if (h > 0) return t("admin.duration.h", { h: formatNumber(h) });
  return t("admin.duration.m", { m: formatNumber(m) });
}

function formatDays(days) {
  const number = Math.max(0, Math.round(Number(days) || 0));
  if (number === 1) return t("admin.days.one");
  return t("admin.days.other", { n: formatNumber(number) });
}

function formatDateTime(ms, options) {
  const number = Number(ms);
  if (!Number.isFinite(number) || number <= 0) return t("admin.value.none");
  const date = new Date(number);
  if (Number.isNaN(date.getTime())) return t("admin.value.none");
  try {
    return new Intl.DateTimeFormat(
      LOCALES[state.lang] || "en-US",
      options || { dateStyle: "medium", timeStyle: "short" }
    ).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace("T", " ") + " UTC";
  }
}

function formatDate(ms) {
  return formatDateTime(ms, { year: "numeric", month: "short", day: "numeric" });
}

function isoTitle(ms) {
  const number = Number(ms);
  if (!Number.isFinite(number) || number <= 0) return "";
  const date = new Date(number);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
}

function setDateTime(node, ms) {
  node.textContent = formatDateTime(ms);
  const title = isoTitle(ms);
  if (title) node.title = title + " UTC";
  else node.removeAttribute("title");
}

function initialOf(name) {
  const chars = Array.from(String(name || "").trim());
  return chars.length ? chars[0].toUpperCase() : "?";
}

function errorSeconds(err) {
  const seconds = Number(err && err.retryAfter);
  return Math.max(1, Math.ceil(Number.isFinite(seconds) && seconds > 0 ? seconds : 30));
}

// ---- Preferences (language + theme) ----

function loadInitialPrefs() {
  const prefs = readJsonStorage(localStorage, PREFS_KEY);
  const main = readJsonStorage(localStorage, "lazy-list-settings");
  const lang = LANGS.includes(prefs.lang) ? prefs.lang : (LANGS.includes(main.lang) ? main.lang : "en");
  let theme = prefs.theme === "dark" || prefs.theme === "light" ? prefs.theme : "";
  if (!theme) {
    const hour = new Date().getHours();
    const mode = main.themeMode === "night" ? "night" : (main.themeMode === "day" ? "day" : "auto");
    theme = mode === "day" || (mode === "auto" && hour >= 6 && hour < 18) ? "light" : "dark";
  }
  return { lang, theme };
}

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ lang: state.lang, theme: state.theme }));
  } catch {
    // ignore storage errors
  }
}

function applyTheme(theme, persist) {
  state.theme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = state.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", state.theme === "dark" ? "#0D1020" : "#F4F1EA");
  renderThemeButton();
  if (persist) savePrefs();
}

function renderThemeButton() {
  const dark = state.theme === "dark";
  themeIcon.textContent = dark ? "☀️" : "🌙";
  themeLabel.textContent = t(dark ? "admin.theme.day" : "admin.theme.night");
  const label = t(dark ? "admin.theme.toLight" : "admin.theme.toDark");
  themeToggle.setAttribute("aria-label", label);
  themeToggle.title = label;
}

function applyLanguage(lang) {
  state.lang = LANGS.includes(lang) ? lang : "en";
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  adminLang.value = state.lang;
  adminLang.setAttribute("aria-label", t("admin.language"));
  document.title = t("admin.pageTitle");

  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(node.getAttribute("data-i18n"));
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
    node.setAttribute("placeholder", t(node.getAttribute("data-i18n-placeholder")));
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((node) => {
    node.setAttribute("aria-label", t(node.getAttribute("data-i18n-aria-label")));
  });

  renderAll();
}

// ---- Status + rendering ----

function loginErrorText(err) {
  if (!err) return "";
  switch (err.code) {
    case "required":
      return t("admin.login.errorRequired");
    case "invalid_admin_key":
      return t("admin.login.errorInvalid");
    case "admin_not_configured":
      return t("admin.login.errorNotConfigured");
    case "rate_limited":
      return t("admin.login.errorRateLimited", { seconds: formatNumber(errorSeconds(err)) });
    case "network":
      return t("admin.login.errorNetwork");
    default:
      return t("admin.login.errorServer");
  }
}

function dashboardErrorText(err) {
  if (!err) return "";
  switch (err.code) {
    case "invalid_admin_key":
      return t("admin.error.invalidKey");
    case "admin_not_configured":
      return t("admin.error.notConfigured");
    case "rate_limited":
      return t("admin.error.rateLimited", { seconds: formatNumber(errorSeconds(err)) });
    case "network":
      return t("admin.error.network");
    case "user_not_found":
      return t("admin.error.userNotFound");
    default:
      return t("admin.error.server");
  }
}

function renderKeyToggle() {
  keyToggleLabel.textContent = t(state.keyVisible ? "admin.login.hide" : "admin.login.show");
  keyToggle.setAttribute("aria-label", t(state.keyVisible ? "admin.login.hideAria" : "admin.login.showAria"));
  adminKey.type = state.keyVisible ? "text" : "password";
}

function renderLoginState() {
  loginView.hidden = state.unlocked;
  dashboardView.hidden = !state.unlocked;
  loginError.hidden = !state.loginError;
  loginError.textContent = loginErrorText(state.loginError);
  loginSubmit.disabled = state.loginBusy;
  adminKey.disabled = state.loginBusy;
  keyToggle.disabled = state.loginBusy;
  loginSubmitLabel.textContent = t(state.loginBusy ? "admin.login.checking" : "admin.login.submit");
}

function renderHeaderActions() {
  dashRefresh.disabled = state.refreshBusy;
  dashRefreshLabel.textContent = t(state.refreshBusy ? "admin.refreshing" : "admin.refresh");
}

function renderStats() {
  const s = state.stats;
  const data = s || {
    users: 0,
    totalMinutes: 0,
    activeThisWeek: 0,
    sessions30d: 0,
    minutes30d: 0,
    activeTokens: 0,
  };
  statUsers.textContent = s ? formatNumber(data.users) : "—";
  statTotalMinutes.textContent = s ? formatDuration(data.totalMinutes) : "—";
  statActiveWeek.textContent = s ? formatNumber(data.activeThisWeek) : "—";
  statActiveWeekHint.textContent = state.weekKey
    ? t("admin.stats.activeWeekHint", { week: state.weekKey })
    : "—";
  statSessions30d.textContent = s ? formatNumber(data.sessions30d) : "—";
  statSessions30dHint.textContent = s
    ? t("admin.stats.sessions30dHint", { duration: formatDuration(data.minutes30d) })
    : "—";
  statActiveTokens.textContent = s ? formatNumber(data.activeTokens) : "—";
}

function buildUserRow(user) {
  const li = document.createElement("li");
  const selected = user.id === state.selectedId;
  const button = el("button", "user-row" + (selected ? " is-selected" : ""));
  button.type = "button";
  button.setAttribute("aria-label", t("admin.users.openAria", { name: user.username }));
  if (selected) button.setAttribute("aria-current", "true");

  const avatar = el("span", "avatar", initialOf(user.username));
  avatar.setAttribute("aria-hidden", "true");

  const main = el("span", "user-row-main");
  const name = el("span", "user-row-name", user.username);
  const meta = el(
    "span",
    "user-row-meta",
    t("admin.users.meta", {
      date: formatDate(user.createdAt),
      duration: formatDuration(user.totalMinutes),
    })
  );
  main.append(name, meta);
  button.append(avatar, main);

  if (Number(user.activeTokens) > 0) {
    button.append(
      el("span", "active-pill", t("admin.users.activePill", { n: formatNumber(user.activeTokens) }))
    );
  }

  button.addEventListener("click", () => selectUser(user.id, { scroll: true }));
  li.append(button);
  return li;
}

function renderUsers(options = {}) {
  if (!state.unlocked) return;
  const previousScroll = options.resetScroll ? 0 : usersList.scrollTop;

  usersCount.textContent = state.usersLoaded
    ? t("admin.users.count", {
        shown: formatNumber(state.users.length),
        total: formatNumber(state.total),
      })
    : "";

  if (state.loadingUsers) listStatus.textContent = t("admin.users.loading");
  else listStatus.textContent = "";

  usersErrorBox.hidden = !state.usersError || state.loadingUsers;
  if (state.usersError) usersErrorText.textContent = dashboardErrorText(state.usersError);

  clearNode(usersList);
  if (!state.loadingUsers || state.users.length > 0) {
    if (state.users.length === 0 && state.usersLoaded) {
      const empty = el(
        "li",
        "list-empty",
        state.query
          ? t("admin.users.noMatch", { query: state.query })
          : t("admin.users.empty")
      );
      usersList.append(empty);
    } else {
      const fragment = document.createDocumentFragment();
      state.users.forEach((user) => fragment.append(buildUserRow(user)));
      usersList.append(fragment);
    }
  }

  const canLoadMore =
    state.usersLoaded &&
    !state.loadingUsers &&
    !state.loadingMoreUsers &&
    state.users.length < state.total;
  usersMore.hidden = !canLoadMore;
  usersMore.disabled = state.loadingMoreUsers;
  usersMore.textContent = t(state.loadingMoreUsers ? "admin.users.loadingMore" : "admin.users.loadMore");
  usersList.scrollTop = previousScroll;
}

function renderCopyButton() {
  copyIdBtn.textContent = t(state.copied ? "admin.detail.copied" : "admin.detail.copyId");
  copyIdBtn.classList.toggle("is-copied", state.copied);
}

function renderDetailState() {
  const showLoading = state.unlocked && state.loadingDetail;
  const showError = state.unlocked && !showLoading && Boolean(state.detailError);
  const showContent = state.unlocked && !showLoading && !showError && Boolean(state.detail);
  const showPlaceholder = state.unlocked && !showLoading && !showError && !state.detail;

  detailPlaceholder.hidden = !showPlaceholder;
  detailLoading.hidden = !showLoading;
  detailErrorBox.hidden = !showError;
  detailContent.hidden = !showContent;

  if (showError) detailErrorText.textContent = dashboardErrorText(state.detailError);
  if (showContent) fillDetail();
}

function renderAll() {
  renderThemeButton();
  renderKeyToggle();
  renderLoginState();
  if (!state.unlocked) return;
  renderHeaderActions();
  renderStats();
  renderUsers();
  renderDetailState();
}

// ---- Detail fill ----

function renderTokens(detail) {
  const tokens = (detail.tokens && detail.tokens.items) || [];
  const total = Number(detail.tokens && detail.tokens.total) || 0;
  const active = Number(detail.tokens && detail.tokens.active) || 0;

  tokensSummary.textContent = t("admin.tokens.summary", {
    active: formatNumber(active),
    total: formatNumber(total),
  });

  clearNode(tokensBody);
  const fragment = document.createDocumentFragment();
  tokens.forEach((token) => {
    const tr = document.createElement("tr");
    const created = el("td", "nowrap");
    setDateTime(created, token.createdAt);
    const expires = el("td", "nowrap");
    setDateTime(expires, token.expiresAt);
    const status = document.createElement("td");
    status.append(
      el(
        "span",
        "status-pill " + (token.active ? "active" : "expired"),
        t(token.active ? "admin.tokens.active" : "admin.tokens.expired")
      )
    );
    tr.append(created, expires, status);
    fragment.append(tr);
  });
  tokensBody.append(fragment);
  tokensTableWrap.hidden = tokens.length === 0;
  tokensEmpty.hidden = tokens.length !== 0;
}

function renderSessions(detail) {
  const total = Number(detail.sessions && detail.sessions.total) || 0;
  const minutes = Number(detail.sessions && detail.sessions.minutes) || 0;

  sessionsSummary.textContent = t("admin.sessions.summary", {
    count: formatNumber(total),
    duration: formatDuration(minutes),
  });

  clearNode(sessionsBody);
  const fragment = document.createDocumentFragment();
  state.sessions.forEach((session) => {
    const tr = document.createElement("tr");
    const when = el("td", "nowrap");
    setDateTime(when, session.createdAt);
    const mins = el("td", "nowrap", t("admin.minutes", { n: formatNumber(session.minutes) }));
    const id = el("td", "mono", session.id);
    tr.append(when, mins, id);
    fragment.append(tr);
  });
  sessionsBody.append(fragment);
  sessionsTableWrap.hidden = state.sessions.length === 0;
  sessionsEmpty.hidden = state.sessions.length !== 0;

  const hasMore = state.sessions.length < total;
  sessionsMore.hidden = !(hasMore || state.loadingMoreSessions);
  sessionsMore.disabled = state.loadingMoreSessions;
  sessionsMore.textContent = t(state.loadingMoreSessions ? "admin.users.loadingMore" : "admin.sessions.loadMore");
}

function fillDetail() {
  const detail = state.detail;
  if (!detail || !detail.user) return;
  const user = detail.user;
  const player = detail.player;
  const none = t("admin.value.none");
  const notStored = t("admin.account.none");
  const ranks = detail.ranks || {};

  detailAvatar.textContent = initialOf(user.username);
  detailUsername.textContent = user.username;
  detailId.textContent = user.id;
  renderCopyButton();

  setDateTime(detailJoined, user.createdAt);
  let lastActive = player ? Number(player.updatedAt) || 0 : 0;
  ((detail.tokens && detail.tokens.items) || []).forEach((token) => {
    if (Number(token.createdAt) > lastActive) lastActive = Number(token.createdAt);
  });
  if (detail.sessions && Number(detail.sessions.lastAt) > lastActive) {
    lastActive = Number(detail.sessions.lastAt);
  }
  setDateTime(detailLastActive, lastActive);

  // Stat tiles
  tileTotal.textContent = formatDuration(player ? player.totalMinutes : 0);
  tileWeek.textContent = formatDuration(player ? player.weekMinutes : 0);
  tileWeekSub.textContent = player && player.weekKey
    ? t("admin.tile.weekKey", { week: player.weekKey })
    : t("admin.tile.weekNone");
  tileToday.textContent = formatDuration(player ? player.dayMinutes : 0);
  tileTodaySub.textContent = player && player.dayKey
    ? t("admin.tile.dayKey", { day: player.dayKey })
    : t("admin.tile.dayNone");
  tileStreak.textContent = formatDays(player ? player.streak : 0);
  tileStreakSub.textContent = player && player.streakDay
    ? t("admin.tile.streakDay", { day: player.streakDay })
    : t("admin.tile.streakNone");

  tileSessions.textContent = formatNumber(totalSessions(detail));
  tileSessionsSub.textContent = t("admin.tile.sessionsSub", {
    days: formatNumber(detail.sessions ? detail.sessions.retentionDays : 90),
  });
  tileLogins.textContent = formatNumber(detail.tokens ? detail.tokens.active : 0);
  tileLoginsSub.textContent = t("admin.tile.loginsSub", {
    total: formatNumber(detail.tokens ? detail.tokens.total : 0),
  });

  const rankAll = ranks.all;
  tileRankAll.textContent = rankAll
    ? t("admin.tile.rank", { rank: formatNumber(rankAll.rank) })
    : t("admin.tile.unranked");
  tileRankAllSub.textContent = rankAll
    ? t("admin.tile.rankOf", { total: formatNumber(rankAll.totalPlayers) })
    : t("admin.tile.rankNone");
  const rankWeek = ranks.week;
  tileRankWeek.textContent = rankWeek
    ? t("admin.tile.rank", { rank: formatNumber(rankWeek.rank) })
    : t("admin.tile.unranked");
  tileRankWeekSub.textContent = rankWeek
    ? t("admin.tile.rankOf", { total: formatNumber(rankWeek.totalPlayers) })
    : t("admin.tile.rankNone");

  // Stored account record
  recordUserId.textContent = user.id;
  recordUsername.textContent = user.username;
  setDateTime(recordCreated, user.createdAt);
  recordPlayerName.textContent = player ? (player.name || notStored) : notStored;
  if (player && player.updatedAt) setDateTime(recordPlayerUpdated, player.updatedAt);
  else {
    recordPlayerUpdated.textContent = notStored;
    recordPlayerUpdated.removeAttribute("title");
  }
  recordWeekKey.textContent = player && player.weekKey ? player.weekKey : notStored;
  recordWeekMinutes.textContent = player
    ? t("admin.minutes", { n: formatNumber(player.weekMinutes) })
    : notStored;
  recordDayKey.textContent = player && player.dayKey ? player.dayKey : notStored;
  recordDayMinutes.textContent = player
    ? t("admin.minutes", { n: formatNumber(player.dayMinutes) })
    : notStored;
  recordStreak.textContent = player ? formatDays(player.streak) : notStored;
  recordStreakDay.textContent = player && player.streakDay ? player.streakDay : notStored;

  renderTokens(detail);
  renderSessions(detail);
}

function totalSessions(detail) {
  return Number(detail && detail.sessions && detail.sessions.total) || 0;
}

// ---- API ----

function readStoredKey() {
  try {
    return sessionStorage.getItem(KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

function clearStoredKey() {
  try {
    sessionStorage.removeItem(KEY_STORAGE);
  } catch {
    // ignore storage errors
  }
}

async function apiGet(path, overrideKey) {
  const key = overrideKey !== undefined ? overrideKey : state.key;
  let controller = null;
  let timer = null;
  if (typeof AbortController === "function") {
    controller = new AbortController();
    timer = setTimeout(() => controller.abort(), 15000);
  }
  let response;
  try {
    response = await fetch(API_BASE + path, {
      method: "GET",
      headers: { Authorization: "Bearer " + key },
      cache: "no-store",
      signal: controller ? controller.signal : undefined,
    });
  } catch {
    const err = new Error("network");
    err.code = "network";
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok || !data || data.ok !== true) {
    const err = new Error((data && data.error) || "server_error");
    err.code = (data && data.error) || (response.status >= 500 ? "server_error" : "http_error");
    err.status = response.status;
    if (data && data.retryAfter !== undefined) err.retryAfter = Number(data.retryAfter);
    else if (response.status === 429) err.retryAfter = Number(response.headers.get("Retry-After")) || 30;
    throw err;
  }
  return data;
}

function handleAuthError(err) {
  const code = err && err.code;
  if (code === "invalid_admin_key" || code === "admin_not_configured") {
    lockPanel({ code });
    return true;
  }
  return false;
}

// ---- Login / lock ----

function clearDetailSelection() {
  state.detailRequestId++;
  state.sessionsRequestId++;
  state.selectedId = null;
  state.detail = null;
  state.sessions = [];
  state.detailError = null;
  state.loadingDetail = false;
  state.loadingMoreSessions = false;
  state.copied = false;
}

function resetDashboardState() {
  state.listRequestId++;
  clearDetailSelection();
  state.users = [];
  state.total = 0;
  state.stats = null;
  state.weekKey = "";
  state.query = "";
  state.usersLoaded = false;
  state.loadingUsers = false;
  state.loadingMoreUsers = false;
  state.usersError = null;
  state.refreshBusy = false;
  searchInput.value = "";
  searchClear.hidden = true;
}

function lockPanel(loginError) {
  clearStoredKey();
  state.key = "";
  state.unlocked = false;
  state.loginBusy = false;
  state.loginError = loginError || null;
  state.keyVisible = false;
  resetDashboardState();
  adminKey.value = "";
  renderAll();
  try {
    adminKey.focus();
  } catch {
    // ignore focus errors
  }
}

async function unlockWithKey(rawKey) {
  const key = String(rawKey || "").trim();
  if (!key) {
    state.loginError = { code: "required" };
    renderLoginState();
    try {
      adminKey.focus();
    } catch {
      // ignore focus errors
    }
    return;
  }
  state.loginBusy = true;
  state.loginError = null;
  renderLoginState();
  try {
    await apiGet("/admin/users?limit=1", key);
  } catch (err) {
    state.loginBusy = false;
    state.loginError = { code: err.code || "server_error", retryAfter: err.retryAfter };
    if (err.code === "invalid_admin_key" || err.code === "admin_not_configured") {
      clearStoredKey();
    }
    renderLoginState();
    return;
  }
  state.loginBusy = false;
  state.loginError = null;
  state.key = key;
  state.keyVisible = false;
  state.unlocked = true;
  try {
    sessionStorage.setItem(KEY_STORAGE, key);
  } catch {
    // ignore storage errors
  }
  adminKey.value = "";
  adminKey.type = "password";
  resetDashboardState();
  renderAll();
  loadUsers({ reset: true, reloadDetail: true });
}

// ---- Loading data ----

function scrollDetailIntoView() {
  try {
    const narrow = window.matchMedia && window.matchMedia("(max-width: 1000px)").matches;
    if (!narrow) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    detailPanel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  } catch {
    // ignore scroll errors
  }
}

function selectUser(id, options = {}) {
  if (!id) return;
  const alreadyLoaded =
    state.selectedId === id &&
    state.detail &&
    state.detail.user &&
    state.detail.user.id === id &&
    !state.detailError &&
    !state.loadingDetail;
  if (alreadyLoaded) {
    if (options.scroll) scrollDetailIntoView();
    return;
  }
  state.selectedId = id;
  state.detail = null;
  state.sessions = [];
  state.detailError = null;
  state.loadingDetail = true;
  state.loadingMoreSessions = false;
  state.copied = false;
  state.detailRequestId++;
  state.sessionsRequestId++;
  renderUsers({ resetScroll: false });
  renderDetailState();
  if (options.scroll) scrollDetailIntoView();
  loadDetail(id);
}

async function loadUsers(options = {}) {
  if (!state.unlocked) return;
  const append = Boolean(options.append);
  if (append) {
    if (state.loadingUsers || state.loadingMoreUsers || state.users.length >= state.total) return;
  }
  const requestId = ++state.listRequestId;
  const reset = !append;
  const offset = append ? state.users.length : 0;
  const query = state.query;
  if (reset) {
    state.loadingUsers = true;
    state.loadingMoreUsers = false;
    state.usersError = null;
  } else {
    state.loadingMoreUsers = true;
    state.usersError = null;
  }
  renderUsers({ resetScroll: reset });
  renderHeaderActions();

  const params = new URLSearchParams();
  if (query) params.set("q", query);
  params.set("limit", String(USERS_PAGE_SIZE));
  params.set("offset", String(offset));

  let data;
  try {
    data = await apiGet("/admin/users?" + params.toString());
  } catch (err) {
    if (requestId !== state.listRequestId) return;
    if (handleAuthError(err)) return;
    if (reset) state.loadingUsers = false;
    else state.loadingMoreUsers = false;
    state.refreshBusy = false;
    state.usersError = { code: err.code || "server_error", retryAfter: err.retryAfter };
    renderUsers({ resetScroll: false });
    renderHeaderActions();
    return;
  }
  if (requestId !== state.listRequestId) return;

  if (reset) {
    state.users = (data.users || []).slice();
    state.loadingUsers = false;
    state.usersLoaded = true;
  } else {
    const known = new Set(state.users.map((user) => user.id));
    (data.users || []).forEach((user) => {
      if (!known.has(user.id)) {
        known.add(user.id);
        state.users.push(user);
      }
    });
    state.loadingMoreUsers = false;
  }
  state.total = Number(data.total) || 0;
  state.stats = data.stats || state.stats;
  state.weekKey = data.weekKey || state.weekKey;
  state.usersError = null;
  state.refreshBusy = false;
  renderHeaderActions();
  renderStats();

  if (!reset) {
    renderUsers({ resetScroll: false });
    return;
  }

  const exists = state.selectedId && state.users.some((user) => user.id === state.selectedId);
  if (exists) {
    renderUsers({ resetScroll: true });
    if (options.reloadDetail !== false) loadDetail(state.selectedId);
    else renderDetailState();
  } else if (state.users.length > 0) {
    selectUser(state.users[0].id, { scroll: false });
  } else {
    clearDetailSelection();
    renderUsers({ resetScroll: true });
    renderDetailState();
  }
}

async function loadDetail(id) {
  if (!state.unlocked || !id) return;
  const requestId = ++state.detailRequestId;
  state.sessionsRequestId++;
  state.loadingDetail = true;
  state.loadingMoreSessions = false;
  state.detailError = null;
  state.copied = false;
  renderDetailState();

  let data;
  try {
    const params = new URLSearchParams({
      id,
      sessionLimit: String(SESSIONS_PAGE_SIZE),
      sessionOffset: "0",
    });
    data = await apiGet("/admin/user?" + params.toString());
  } catch (err) {
    if (requestId !== state.detailRequestId) return;
    if (handleAuthError(err)) return;
    state.loadingDetail = false;
    state.detailError = { code: err.code || "server_error", retryAfter: err.retryAfter };
    renderDetailState();
    return;
  }
  if (requestId !== state.detailRequestId || state.selectedId !== id) return;
  state.loadingDetail = false;
  state.detail = data;
  state.sessions = ((data.sessions && data.sessions.items) || []).slice();
  state.detailError = null;
  state.copied = false;
  renderDetailState();
}

async function loadMoreSessions() {
  if (
    !state.unlocked ||
    !state.selectedId ||
    !state.detail ||
    state.loadingMoreSessions ||
    state.loadingDetail
  ) {
    return;
  }
  if (state.sessions.length >= totalSessions(state.detail)) return;
  const id = state.selectedId;
  const requestId = ++state.sessionsRequestId;
  state.loadingMoreSessions = true;
  renderSessions(state.detail);

  let data;
  try {
    const params = new URLSearchParams({
      id,
      sessionLimit: String(SESSIONS_PAGE_SIZE),
      sessionOffset: String(state.sessions.length),
    });
    data = await apiGet("/admin/user?" + params.toString());
  } catch (err) {
    if (requestId !== state.sessionsRequestId || state.selectedId !== id) return;
    if (handleAuthError(err)) return;
    state.loadingMoreSessions = false;
    state.detailError = { code: err.code || "server_error", retryAfter: err.retryAfter };
    renderDetailState();
    return;
  }
  if (requestId !== state.sessionsRequestId || state.selectedId !== id) return;
  state.loadingMoreSessions = false;

  const known = new Set(state.sessions.map((session) => session.id));
  ((data.sessions && data.sessions.items) || []).forEach((session) => {
    if (!known.has(session.id)) {
      known.add(session.id);
      state.sessions.push(session);
    }
  });
  if (data.sessions) {
    state.detail.sessions = Object.assign({}, state.detail.sessions, {
      total: data.sessions.total,
      minutes: data.sessions.minutes,
      firstAt: data.sessions.firstAt,
      lastAt: data.sessions.lastAt,
      limit: data.sessions.limit,
      offset: 0,
    });
  }
  renderDetailState();
}

function refreshDashboard() {
  if (!state.unlocked || state.refreshBusy) return;
  state.refreshBusy = true;
  renderHeaderActions();
  loadUsers({ reset: true, reloadDetail: true });
}

async function copySelectedId() {
  if (!state.detail || !state.detail.user) return;
  const id = state.detail.user.id;
  let ok = false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(id);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) {
    try {
      const area = document.createElement("textarea");
      area.value = id;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      ok = document.execCommand("copy");
      area.remove();
    } catch {
      ok = false;
    }
  }
  if (!ok) return;
  state.copied = true;
  if (copiedTimer) clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => {
    copiedTimer = null;
    state.copied = false;
    renderCopyButton();
  }, 1600);
  renderCopyButton();
}

// ---- Events + start ----

function wireEvents() {
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.loginBusy) return;
    unlockWithKey(adminKey.value);
  });

  adminKey.addEventListener("input", () => {
    if (state.loginError) {
      state.loginError = null;
      renderLoginState();
    }
  });

  keyToggle.addEventListener("click", () => {
    state.keyVisible = !state.keyVisible;
    renderKeyToggle();
    try {
      adminKey.focus();
    } catch {
      // ignore focus errors
    }
  });

  adminLang.addEventListener("change", () => {
    applyLanguage(adminLang.value);
    savePrefs();
  });

  themeToggle.addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark", true);
  });

  lockBtn.addEventListener("click", () => lockPanel(null));
  dashRefresh.addEventListener("click", refreshDashboard);

  searchInput.addEventListener("input", () => {
    searchClear.hidden = searchInput.value.length === 0;
  });

  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    state.query = searchInput.value.trim();
    searchClear.hidden = searchInput.value.length === 0;
    if (state.unlocked) loadUsers({ reset: true, reloadDetail: true });
  });

  searchClear.addEventListener("click", () => {
    searchInput.value = "";
    searchClear.hidden = true;
    state.query = "";
    if (state.unlocked) loadUsers({ reset: true, reloadDetail: true });
    try {
      searchInput.focus();
    } catch {
      // ignore focus errors
    }
  });

  usersMore.addEventListener("click", () => loadUsers({ append: true }));
  usersErrorRetry.addEventListener("click", () => loadUsers({ reset: true, reloadDetail: true }));

  detailRefresh.addEventListener("click", () => {
    if (state.unlocked && state.selectedId) loadDetail(state.selectedId);
  });

  detailErrorRetry.addEventListener("click", () => {
    if (!state.unlocked || !state.selectedId) return;
    if (state.detailError && state.detailError.code === "user_not_found") {
      clearDetailSelection();
      renderDetailState();
      loadUsers({ reset: true, reloadDetail: true });
    } else {
      loadDetail(state.selectedId);
    }
  });

  copyIdBtn.addEventListener("click", copySelectedId);
  sessionsMore.addEventListener("click", loadMoreSessions);
}

function boot() {
  const prefs = loadInitialPrefs();
  state.lang = prefs.lang;
  state.theme = prefs.theme;
  applyTheme(state.theme, false);
  applyLanguage(state.lang);
  wireEvents();
  const storedKey = readStoredKey();
  if (storedKey) unlockWithKey(storedKey);
  else renderLoginState();
}

boot();
