/* Pure helpers shared by the app and the automated tests.
 *
 * - Cross-device merge logic for tasks, settings and stats (3-way merge when a
 *   common base snapshot exists, safe max/union merge when it does not).
 * - base64url helpers used for Web Push keys and WebAuthn payloads.
 *
 * Keeping this file dependency-free means Node can require() it directly while
 * the browser gets the same functions through window.LazySyncCore.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LazySyncCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SYNC_SECTIONS = ["tasks", "settings", "stats"];
  const SYNC_SETTINGS_KEYS = ["themeMode", "accent", "focus", "break", "skipIntro", "cacheIntro"];
  const DEFAULT_SYNC_SETTINGS = {
    themeMode: "auto",
    accent: "violet",
    focus: 25,
    break: 5,
    skipIntro: false,
    cacheIntro: false,
  };
  const THEME_MODES = ["auto", "day", "night", "sepia", "rose"];
  const ACCENT_MODES = ["violet", "forest", "ocean", "sunset"];
  const MAX_TASKS = 1000;
  const MAX_DAILY_DAYS = 800;
  const MAX_ACHIEVEMENTS = 200;
  const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
  const TASK_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

  function clone(value) {
    if (value === undefined || value === null) return value;
    return JSON.parse(JSON.stringify(value));
  }

  // Deterministic JSON so two equal objects compare equal regardless of key order.
  function stableStringify(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) {
      return "[" + value.map((item) => stableStringify(item)).join(",") + "]";
    }
    const keys = Object.keys(value).sort();
    return (
      "{" +
      keys
        .map((key) => JSON.stringify(key) + ":" + stableStringify(value[key]))
        .join(",") +
      "}"
    );
  }

  function equal(a, b) {
    return stableStringify(a) === stableStringify(b);
  }

  function base64UrlToBytes(value) {
    const input = String(value || "").trim();
    if (!input || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(input)) {
      throw new Error("bad base64url");
    }
    let text = input.replace(/-/g, "+").replace(/_/g, "/");
    while (text.length % 4) text += "=";
    let binary;
    if (typeof atob === "function") {
      binary = atob(text);
    } else if (typeof Buffer !== "undefined") {
      binary = Buffer.from(text, "base64").toString("binary");
    } else {
      throw new Error("base64 unavailable");
    }
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  }

  function bytesToBase64Url(bytes) {
    const view = bytes instanceof Uint8Array
      ? bytes
      : bytes instanceof ArrayBuffer
        ? new Uint8Array(bytes)
        : new Uint8Array(bytes && bytes.buffer ? bytes.buffer : []);
    let binary = "";
    for (let i = 0; i < view.length; i++) binary += String.fromCharCode(view[i]);
    let encoded;
    if (typeof btoa === "function") {
      encoded = btoa(binary);
    } else if (typeof Buffer !== "undefined") {
      encoded = Buffer.from(binary, "binary").toString("base64");
    } else {
      throw new Error("base64 unavailable");
    }
    return encoded.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function safeCount(value, max) {
    const n = Math.round(Number(value) || 0);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(max, n);
  }

  function normalizeTask(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const id = typeof raw.id === "string" && TASK_ID_PATTERN.test(raw.id) ? raw.id : "";
    const text = typeof raw.text === "string" ? raw.text.trim().slice(0, 120) : "";
    if (!id || !text) return null;
    const due = typeof raw.due === "string" && DATE_PATTERN.test(raw.due) ? raw.due : null;
    const created =
      typeof raw.created === "string" && DATE_PATTERN.test(raw.created) ? raw.created : null;
    if (!created) return null;
    return { id, text, done: raw.done === true, due, created };
  }

  function normalizeTasks(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    for (const item of raw) {
      if (out.length >= MAX_TASKS) break;
      const task = normalizeTask(item);
      if (!task || seen.has(task.id)) continue;
      seen.add(task.id);
      out.push(task);
    }
    return out;
  }

  function normalizeStats(raw) {
    const defaults = {
      daily: {},
      totalMinutes: 0,
      sessions: 0,
      harvests: 0,
      watered: 0,
      tasksDone: 0,
      achievements: [],
    };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return defaults;
    const daily = {};
    if (raw.daily && typeof raw.daily === "object" && !Array.isArray(raw.daily)) {
      const days = Object.keys(raw.daily)
        .filter((key) => DATE_PATTERN.test(key))
        .sort()
        .slice(-MAX_DAILY_DAYS);
      for (const day of days) daily[day] = safeCount(raw.daily[day], 100000);
    }
    const achievements = [];
    if (Array.isArray(raw.achievements)) {
      for (const id of raw.achievements.slice(0, MAX_ACHIEVEMENTS)) {
        if (typeof id === "string" && id.length > 0 && id.length <= 64 && !achievements.includes(id)) {
          achievements.push(id);
        }
      }
    }
    return {
      daily,
      totalMinutes: safeCount(raw.totalMinutes, 10000000),
      sessions: safeCount(raw.sessions, 1000000),
      harvests: safeCount(raw.harvests, 1000000),
      watered: safeCount(raw.watered, 1000000),
      tasksDone: safeCount(raw.tasksDone, 1000000),
      achievements,
    };
  }

  function normalizeSettingsForSync(raw) {
    const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const focus = Math.round(Number(source.focus));
    const brk = Math.round(Number(source.break));
    return {
      themeMode: THEME_MODES.includes(source.themeMode)
        ? source.themeMode
        : DEFAULT_SYNC_SETTINGS.themeMode,
      accent: ACCENT_MODES.includes(source.accent) ? source.accent : DEFAULT_SYNC_SETTINGS.accent,
      focus:
        Number.isFinite(focus) && focus >= 1 && focus <= 180
          ? focus
          : DEFAULT_SYNC_SETTINGS.focus,
      break:
        Number.isFinite(brk) && brk >= 1 && brk <= 180 ? brk : DEFAULT_SYNC_SETTINGS.break,
      skipIntro: source.skipIntro === true,
      cacheIntro: source.cacheIntro === true,
    };
  }

  function indexTasks(list) {
    const map = new Map();
    for (const task of normalizeTasks(list)) map.set(task.id, task);
    return map;
  }

  function mergedTask(localTask, remoteTask, baseTask) {
    if (!baseTask) {
      // Both devices edited/created the same id without a common base: keep the
      // local text but never lose a completed checkmark from the other device.
      return { ...localTask, done: localTask.done || remoteTask.done };
    }
    const localChanged = !equal(localTask, baseTask);
    const remoteChanged = !equal(remoteTask, baseTask);
    if (!localChanged) return remoteTask;
    if (!remoteChanged) return localTask;
    const textSource = localTask.text !== baseTask.text ? localTask : remoteTask;
    const dueSource = localTask.due !== baseTask.due ? localTask : remoteTask;
    return {
      id: localTask.id,
      text: textSource.text,
      done: localTask.done || remoteTask.done,
      due: dueSource.due,
      created: localTask.created || remoteTask.created,
    };
  }

  function mergeTasks(localRaw, remoteRaw, baseRaw) {
    const local = normalizeTasks(localRaw);
    const remote = normalizeTasks(remoteRaw);
    const baseMap = indexTasks(baseRaw);
    const localMap = indexTasks(local);
    const remoteMap = indexTasks(remote);
    const out = [];
    const seen = new Set();

    const push = (task) => {
      if (!task || seen.has(task.id) || out.length >= MAX_TASKS) return;
      seen.add(task.id);
      out.push(task);
    };

    // Local order first: local additions and remote additions keep a stable place.
    for (const task of local) {
      const id = task.id;
      const remoteTask = remoteMap.get(id);
      const baseTask = baseMap.get(id);
      if (remoteTask) {
        push(mergedTask(task, remoteTask, baseTask));
      } else if (!baseTask) {
        push(task); // added locally, not on the server yet
      } else if (!equal(task, baseTask)) {
        push(task); // local edit survives even if another device deleted it
      }
      // else: deleted on the server while unchanged here -> stays deleted
    }
    for (const task of remote) {
      const id = task.id;
      if (localMap.has(id)) continue;
      const baseTask = baseMap.get(id);
      if (!baseTask) {
        push(task); // added on another device
      } else if (!equal(task, baseTask)) {
        push(task); // edited on another device even though deleted locally
      }
      // else: deleted locally while unchanged on the server -> stays deleted
    }
    return out;
  }

  function mergeCounter(localValue, remoteValue, baseValue) {
    if (baseValue === null || baseValue === undefined) {
      return Math.max(localValue || 0, remoteValue || 0);
    }
    const value = (Number(baseValue) || 0) + ((localValue || 0) - (Number(baseValue) || 0)) + ((remoteValue || 0) - (Number(baseValue) || 0));
    return Math.max(0, Math.round(value));
  }

  function mergeStats(localRaw, remoteRaw, baseRaw) {
    const local = normalizeStats(localRaw);
    const remote = normalizeStats(remoteRaw);
    const base = baseRaw === null || baseRaw === undefined ? null : normalizeStats(baseRaw);
    const out = {
      daily: {},
      totalMinutes: mergeCounter(local.totalMinutes, remote.totalMinutes, base ? base.totalMinutes : null),
      sessions: mergeCounter(local.sessions, remote.sessions, base ? base.sessions : null),
      harvests: mergeCounter(local.harvests, remote.harvests, base ? base.harvests : null),
      watered: mergeCounter(local.watered, remote.watered, base ? base.watered : null),
      tasksDone: mergeCounter(local.tasksDone, remote.tasksDone, base ? base.tasksDone : null),
      achievements: [],
    };
    const days = new Set([...Object.keys(local.daily), ...Object.keys(remote.daily)]);
    if (base) Object.keys(base.daily).forEach((day) => days.add(day));
    const sortedDays = [...days].filter((day) => DATE_PATTERN.test(day)).sort().slice(-MAX_DAILY_DAYS);
    let dailySum = 0;
    for (const day of sortedDays) {
      const l = local.daily[day] || 0;
      const r = remote.daily[day] || 0;
      const b = base ? base.daily[day] || 0 : null;
      const value = mergeCounter(l, r, b);
      if (value > 0) {
        out.daily[day] = value;
        dailySum += value;
      }
    }
    // totalMinutes should never be less than the visible daily history.
    if (out.totalMinutes < dailySum) out.totalMinutes = dailySum;
    const achievements = [];
    for (const id of [...local.achievements, ...remote.achievements]) {
      if (!achievements.includes(id) && achievements.length < MAX_ACHIEVEMENTS) achievements.push(id);
    }
    out.achievements = achievements;
    return out;
  }

  function mergeSettings(localRaw, remoteRaw, baseRaw, defaultsRaw) {
    const defaults = normalizeSettingsForSync(
      defaultsRaw && typeof defaultsRaw === "object" ? { ...DEFAULT_SYNC_SETTINGS, ...defaultsRaw } : DEFAULT_SYNC_SETTINGS
    );
    const local = normalizeSettingsForSync(localRaw);
    const remote = normalizeSettingsForSync(remoteRaw);
    const base = baseRaw === null || baseRaw === undefined ? null : normalizeSettingsForSync(baseRaw);
    const out = {};
    for (const key of SYNC_SETTINGS_KEYS) {
      if (!base) {
        // New device with default settings should adopt the account's settings;
        // a deliberate local choice wins over the server copy.
        out[key] = equal(local[key], defaults[key]) ? remote[key] : local[key];
      } else if (equal(local[key], base[key])) {
        // Nothing changed on this device: follow the other device.
        out[key] = remote[key];
      } else {
        // Local change wins; it is also pushed back to the server.
        out[key] = local[key];
      }
    }
    return out;
  }

  function mergeSection(section, localData, remoteData, baseData, defaults) {
    if (section === "tasks") return mergeTasks(localData, remoteData, baseData);
    if (section === "stats") return mergeStats(localData, remoteData, baseData);
    if (section === "settings") return mergeSettings(localData, remoteData, baseData, defaults);
    return clone(localData);
  }

  return {
    SYNC_SECTIONS,
    SYNC_SETTINGS_KEYS,
    DEFAULT_SYNC_SETTINGS,
    MAX_TASKS,
    MAX_DAILY_DAYS,
    clone,
    stableStringify,
    equal,
    base64UrlToBytes,
    bytesToBase64Url,
    normalizeTasks,
    normalizeStats,
    normalizeSettingsForSync,
    mergeTasks,
    mergeStats,
    mergeSettings,
    mergeSection,
  };
});
