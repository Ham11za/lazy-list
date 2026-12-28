// ---- Lazy List ----
// State lives in ONE place: the `tasks` array (plus `farm` for the game).
// Every change updates the data, saves it, then calls render() / renderFarm().
// render() rebuilds the list from the array, so the screen always matches the data.

// ---- Languages ----
// Every visible text lives in this dictionary. English is the fallback, Arabic
// is the second language. `t("key")` returns the text for the active language.

const TRANSLATIONS = {
  en: {
    "app.title": "Lazy List — To-Do",
    "app.subtitle": "Get it out of your head.",
    "topbar.skyTitle": "Auto follows your real local time: day 6:00–18:00, night after that",
    "topbar.appearance": "Appearance",
    "lang.label": "Language",
    "theme.auto": "Auto",
    "theme.day": "☀️ Day",
    "theme.night": "🌙 Night",
    "tasks.newLabel": "New task",
    "tasks.placeholder": "What needs doing?",
    "tasks.dueLabel": "Due date",
    "tasks.dueTitle": "Due date (optional)",
    "tasks.add": "Add",
    "tasks.filtersLabel": "Filter tasks",
    "tasks.clear": "Clear completed",
    "filter.all": "All",
    "filter.active": "Active",
    "filter.done": "Done",
    "task.edit": "edit",
    "empty.initial": "Nothing here yet — add your first task above.",
    "empty.active": "No active tasks. Nice work!",
    "empty.done": "Nothing completed yet.",
    "count.done": "{done} of {total} done",
    "farm.defaultName": "My Farm",
    "farm.hint": "Check off a task to help your farm grow — every 3 growth blooms a plot.",
    "farm.growth": "{n} growth",
    "timer.title": "Study Timer",
    "timer.modesLabel": "Timer mode",
    "timer.focus": "Focus",
    "timer.break": "Break",
    "timer.focusBtn": "Focus {n}",
    "timer.breakBtn": "Break {n}",
    "timer.start": "Start",
    "timer.pause": "Pause",
    "timer.reset": "Reset",
    "timer.durationLabel": "Timer length in minutes",
    "timer.focusMinutesAria": "Focus minutes",
    "timer.breakMinutesAria": "Break minutes",
    "timer.minutes": "min",
    "songs.title": "Calm Sounds",
    "songs.toggleOn": "🔊 Sound on",
    "songs.toggleOff": "🔇 Sound off",
    "songs.hint": "Tap a sound to study with.",
    "songs.playing": "Now playing: {name}",
    "sound.rain": "Rain",
    "sound.ocean": "Ocean",
    "sound.chimes": "Chimes",
    "sound.forest": "Forest",
    "sound.stream": "Stream",
    "sound.fire": "Campfire",
    "sound.night": "Night",
    "onboarding.label": "Farm setup",
    "onboarding.step1": "Step 1 of 3",
    "onboarding.step2": "Step 2 of 3",
    "onboarding.step3": "Step 3 of 3",
    "step1.title": "Name your farm",
    "step1.copy": "Welcome to Lazy List! Every task you finish helps your farm grow. What should we call it?",
    "farmName.placeholder": "e.g. Cedar Grove",
    "farmName.aria": "Farm name",
    "general.continue": "Continue",
    "step2.title": "Pick a calm sound",
    "step2.copy": "Choose a gentle background sound to study with. You can change it anytime.",
    "step3.copy": "Check off a task to earn 1 growth point. Every plot grows in three steps:",
    "stage.sprout": "Sprout",
    "stage.leafy": "Leafy",
    "stage.bloom": "Bloom",
    "step3.extra": "On the right there is a big study timer with your own minutes, seven calm sounds, and an Auto day/night theme.",
    "intro.done": "Visit my farm",
    "section.delayed": "Delayed",
    "section.today": "Today",
    "section.upcoming": "Upcoming",
    "meta.overdue": "Overdue · {date}",
    "meta.dueToday": "Due today",
    "meta.due": "Due {date}",
    "sky.autoDay": "Auto · Day",
    "sky.autoNight": "Auto · Night",
    "sky.dayMode": "Day mode",
    "sky.nightMode": "Night mode",
    "a11y.markDone": "Mark task as done",
    "a11y.deleteTask": "Delete task",
    "a11y.editTask": "Edit task",
  },
  ar: {
    "app.title": "Lazy List — المهام",
    "app.subtitle": "أفرِغ ما في رأسك.",
    "topbar.skyTitle": "تلقائي يتبع وقت جهازك الحقيقي: النهار من 6:00 إلى 18:00، ثم يبدأ الليل",
    "topbar.appearance": "المظهر",
    "lang.label": "اللغة",
    "theme.auto": "تلقائي",
    "theme.day": "☀️ نهاري",
    "theme.night": "🌙 ليلي",
    "tasks.newLabel": "مهمة جديدة",
    "tasks.placeholder": "ما الذي تريد إنجازه؟",
    "tasks.dueLabel": "تاريخ الاستحقاق",
    "tasks.dueTitle": "تاريخ الاستحقاق (اختياري)",
    "tasks.add": "إضافة",
    "tasks.filtersLabel": "تصفية المهام",
    "tasks.clear": "حذف المنجزة",
    "filter.all": "الكل",
    "filter.active": "النشطة",
    "filter.done": "المنجزة",
    "task.edit": "تعديل",
    "empty.initial": "لا توجد مهام بعد — أضف أول مهمة بالأعلى.",
    "empty.active": "لا توجد مهام نشطة. عمل رائع!",
    "empty.done": "لم تنجز أي مهمة بعد.",
    "count.done": "{done} من {total} منجزة",
    "farm.defaultName": "مزرعتي",
    "farm.hint": "أنجز مهمة لتساعد مزرعتك على النمو — كل 3 نقاط نموّ تُزهر حوضًا.",
    "farm.growth": "{n} نموّ",
    "timer.title": "مؤقّت الدراسة",
    "timer.modesLabel": "وضع المؤقّت",
    "timer.focus": "تركيز",
    "timer.break": "استراحة",
    "timer.focusBtn": "تركيز {n}",
    "timer.breakBtn": "استراحة {n}",
    "timer.start": "ابدأ",
    "timer.pause": "إيقاف",
    "timer.reset": "إعادة ضبط",
    "timer.durationLabel": "مدة المؤقّت بالدقائق",
    "timer.focusMinutesAria": "دقائق التركيز",
    "timer.breakMinutesAria": "دقائق الاستراحة",
    "timer.minutes": "دقيقة",
    "songs.title": "أصوات هادئة",
    "songs.toggleOn": "🔊 تشغيل الصوت",
    "songs.toggleOff": "🔇 إيقاف الصوت",
    "songs.hint": "اضغط على صوت للدراسة معه.",
    "songs.playing": "يُشغَّل الآن: {name}",
    "sound.rain": "مطر",
    "sound.ocean": "محيط",
    "sound.chimes": "أجراس",
    "sound.forest": "غابة",
    "sound.stream": "جدول",
    "sound.fire": "نار المخيّم",
    "sound.night": "ليل",
    "onboarding.label": "إعداد المزرعة",
    "onboarding.step1": "الخطوة 1 من 3",
    "onboarding.step2": "الخطوة 2 من 3",
    "onboarding.step3": "الخطوة 3 من 3",
    "step1.title": "سمِّ مزرعتك",
    "step1.copy": "مرحبًا بك في Lazy List! كل مهمة تنجزها تساعد مزرعتك على النمو. ماذا نسميها؟",
    "farmName.placeholder": "مثال: حديقة الأرز",
    "farmName.aria": "اسم المزرعة",
    "general.continue": "متابعة",
    "step2.title": "اختر صوتًا هادئًا",
    "step2.copy": "اختر صوتًا هادئًا للمذاكرة. يمكنك تغييره في أي وقت.",
    "step3.copy": "أنجز مهمة لتحصل على نقطة نمو واحدة. كل حوض ينمو على ثلاث مراحل:",
    "stage.sprout": "برعم",
    "stage.leafy": "أوراق",
    "stage.bloom": "إزهار",
    "step3.extra": "على اليمين مؤقّت دراسة كبير بمدد تختارها أنت، وسبعة أصوات هادئة، ومظهر تلقائي للنهار والليل.",
    "intro.done": "زيارة مزرعتي",
    "section.delayed": "متأخرة",
    "section.today": "اليوم",
    "section.upcoming": "قادمة",
    "meta.overdue": "متأخرة · {date}",
    "meta.dueToday": "مستحقة اليوم",
    "meta.due": "الاستحقاق {date}",
    "sky.autoDay": "تلقائي · نهار",
    "sky.autoNight": "تلقائي · ليل",
    "sky.dayMode": "الوضع النهاري",
    "sky.nightMode": "الوضع الليلي",
    "a11y.markDone": "تحديد المهمة كمنجزة",
    "a11y.deleteTask": "حذف المهمة",
    "a11y.editTask": "تعديل المهمة",
  },
};

let currentLang = "en";

function t(key, vars = {}) {
  const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
  let text = key in dict ? dict[key] : key;
  for (const name in vars) text = text.replaceAll(`{${name}}`, String(vars[name]));
  return text;
}

const STORAGE_KEY = "lazy-list-tasks";
const FARM_KEY = "lazy-list-farm";
const FARM_PLOTS = 6; // number of plots on the farm
const GROWTH_PER_PLOT = 3; // check-offs needed to fully grow one plot
const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // matches r="88" in the SVG ring

const SETTINGS_KEY = "lazy-list-settings";
const TIMER_KEY = "lazy-list-timer";
const TIMER_MODES = ["focus", "break"];
const THEME_MODES = ["auto", "day", "night"];
const LANGUAGES = ["en", "ar"];
const DAY_START_HOUR = 6; // 06:00 local time = day starts (same rule in index.html)
const DAY_END_HOUR = 18; // 18:00 local time = sunset, night starts
const MIN_MINUTES = 1;
const MAX_MINUTES = 180;

const SOUND_TRACKS = {
  rain: { key: "sound.rain", emoji: "🌧️" },
  ocean: { key: "sound.ocean", emoji: "🌊" },
  chimes: { key: "sound.chimes", emoji: "🎐" },
  forest: { key: "sound.forest", emoji: "🌲" },
  stream: { key: "sound.stream", emoji: "🏞️" },
  fire: { key: "sound.fire", emoji: "🔥" },
  night: { key: "sound.night", emoji: "🦗" },
};

const FLOWERS = ["🌷", "🌻", "🌼", "🌺", "🌸", "🪷"];

// ---- DOM references ----
const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const dueInput = document.getElementById("due-input");
const list = document.getElementById("task-list");
const emptyMessage = document.getElementById("empty-message");
const countEl = document.getElementById("task-count");
const clearBtn = document.getElementById("clear-completed");
const filterButtons = document.querySelectorAll(".filter");

const farmTitleEl = document.getElementById("farm-title");
const farmPlotsEl = document.getElementById("farm-plots");
const farmCountEl = document.getElementById("farm-count");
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

const themeButtons = document.querySelectorAll(".theme-btn");
const skyStatus = document.getElementById("sky-status");
const skyIcon = document.getElementById("sky-icon");
const skyLabel = document.getElementById("sky-label");
const skyClock = document.getElementById("sky-clock");

const langButtons = document.querySelectorAll(".lang-btn");
const languageGate = document.getElementById("language-gate");
const gateButtons = document.querySelectorAll("[data-gate-lang]");

// ---- State ----
// Each task looks like: { id: "abc123", text: "Buy milk", done: false, due: "2026-12-31" | null }
let tasks = loadTasks();
let currentFilter = "all"; // "all" | "active" | "done"
let editingId = null; // id of the task being edited right now, or null
let farm = loadFarm(); // { name, sound, soundOn, onboarded, growth, rewarded }
let settings = loadSettings(); // { themeMode: "auto" | "day" | "night", focus, break }

let timerMode = "focus"; // "focus" | "break"
let remainingSeconds = getTimerMinutes("focus") * 60;
let timerId = null;
let timerEndAt = null; // real timestamp (ms) when the running timer reaches 0

// ---- Settings (theme choice + timer minutes) ----
// Saved separately from the farm so both stay simple to read in localStorage.

function clampSettingMinutes(value, fallback) {
  if (value === "" || value === null || value === undefined) return fallback;
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, n));
}

function loadSettings() {
  // lang is null until the visitor picks one in the language gate
  const defaults = { themeMode: "auto", focus: 25, break: 5, lang: null };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      themeMode: THEME_MODES.includes(parsed.themeMode) ? parsed.themeMode : defaults.themeMode,
      focus: clampSettingMinutes(parsed.focus, defaults.focus),
      break: clampSettingMinutes(parsed.break, defaults.break),
      lang: LANGUAGES.includes(parsed.lang) ? parsed.lang : null,
    };
  } catch {
    return defaults;
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

function getTimerMinutes(mode) {
  return mode === "focus" ? settings.focus : settings.break;
}

// ---- Persistence: tasks ----

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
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
}

// ---- Actions: tasks ----

function addTask(text, due = null) {
  tasks.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    text,
    done: false,
    due, // "YYYY-MM-DD" or null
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
    playCheckSound();
    const grownPlot = growFarm(id);
    render();
    renderFarm(grownPlot);
  } else {
    // Unticking does not take growth away — the farm only moves forward
    render();
  }
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  if (editingId === id) editingId = null;
  saveTasks();
  render();
}

function startEdit(id) {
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
  const text = value.trim();
  const task = tasks.find((t) => t.id === id);
  if (task && text) task.text = text; // empty text = cancel, keep the old text
  editingId = null;
  saveTasks();
  render();
}

function cancelEdit() {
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

function todayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDue(due) {
  // new Date("2026-12-28") is read as UTC midnight, which can show the wrong
  // day in some time zones — so we build the date from its parts in local time.
  const [y, m, d] = due.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(currentLang === "ar" ? "ar" : "en-US", {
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
  [659.25, 783.99, 1046.5].forEach((freq, i) => {
    playTone(ctx, freq, now + i * 0.14, 0.6, 0.2); // E5, G5, C6
  });
}

// ---- Calm background soundscapes ----
// All three are generated live with the Web Audio API, so there is nothing to
// download and no copyright to worry about. Master volume fades in/out gently.

let ambient = null; // { master, sources, timers, track }

function makeNoiseBuffer(ctx, seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function buildRain(ctx) {
  const src = ctx.createBufferSource();
  src.buffer = makeNoiseBuffer(ctx, 3);
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1400;

  const gain = ctx.createGain();
  gain.gain.value = 0.2;

  // Slow sway so the rain doesn't sound static
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.2;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.04;
  lfo.connect(lfoGain).connect(gain.gain);

  src.connect(filter).connect(gain);
  return { input: gain, sources: [src, lfo], timers: [] };
}

function buildOcean(ctx) {
  const src = ctx.createBufferSource();
  src.buffer = makeNoiseBuffer(ctx, 4);
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 500;

  const gain = ctx.createGain();
  gain.gain.value = 0.13;

  // One slow wave every ~11 seconds: volume rises and falls
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.1;
  lfo.connect(lfoGain).connect(gain.gain);

  // ...and the tone opens up a little with each wave
  const filterLfo = ctx.createOscillator();
  filterLfo.frequency.value = 0.09;
  const filterLfoGain = ctx.createGain();
  filterLfoGain.gain.value = 180;
  filterLfo.connect(filterLfoGain).connect(filter.frequency);

  src.connect(filter).connect(gain);
  return { input: gain, sources: [src, lfo, filterLfo], timers: [] };
}

const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; // C D E G A C

function buildChimes(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;

  const playNote = () => {
    const freq = CHIME_NOTES[Math.floor(Math.random() * CHIME_NOTES.length)];
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * (Math.random() < 0.3 ? 0.5 : 1); // occasional lower octave
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 1.9);
  };

  playNote();
  const timer = setInterval(playNote, 2400);
  return { input: out, sources: [], timers: [timer] };
}

// ---- Four more natural soundscapes ----

function buildForest(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;

  // Low wind through the trees
  const wind = ctx.createBufferSource();
  wind.buffer = makeNoiseBuffer(ctx, 4);
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "lowpass";
  windFilter.frequency.value = 520;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.16;
  const sway = ctx.createOscillator();
  sway.frequency.value = 0.08;
  const swayGain = ctx.createGain();
  swayGain.gain.value = 0.07;
  sway.connect(swayGain).connect(windGain.gain);
  wind.connect(windFilter).connect(windGain).connect(out);

  // Dry leaf rustle on top
  const leaves = ctx.createBufferSource();
  leaves.buffer = makeNoiseBuffer(ctx, 2);
  leaves.loop = true;
  const leafFilter = ctx.createBiquadFilter();
  leafFilter.type = "bandpass";
  leafFilter.frequency.value = 2200;
  leafFilter.Q.value = 0.6;
  const leafGain = ctx.createGain();
  leafGain.gain.value = 0.035;
  const rustle = ctx.createOscillator();
  rustle.frequency.value = 0.31;
  const rustleGain = ctx.createGain();
  rustleGain.gain.value = 0.022;
  rustle.connect(rustleGain).connect(leafGain.gain);
  leaves.connect(leafFilter).connect(leafGain).connect(out);

  return { input: out, sources: [wind, leaves, sway, rustle], timers: [] };
}

function buildStream(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;

  const src = ctx.createBufferSource();
  src.buffer = makeNoiseBuffer(ctx, 3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 950;
  filter.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  src.connect(filter).connect(gain).connect(out);

  // Two slow wobbles make the water "gurgle" instead of hiss
  const gurgle = ctx.createOscillator();
  gurgle.frequency.value = 0.7;
  const gurgleGain = ctx.createGain();
  gurgleGain.gain.value = 0.05;
  gurgle.connect(gurgleGain).connect(gain.gain);

  const wobble = ctx.createOscillator();
  wobble.frequency.value = 0.45;
  const wobbleGain = ctx.createGain();
  wobbleGain.gain.value = 260;
  wobble.connect(wobbleGain).connect(filter.frequency);

  // Little rising "bloop" bubbles
  const bubble = () => {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const base = 500 + Math.random() * 500;
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.8, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.16);
  };
  const timer = setInterval(bubble, 650);

  return { input: out, sources: [src, gurgle, wobble], timers: [timer] };
}

function buildCampfire(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;

  // Low warm rumble
  const rumble = ctx.createBufferSource();
  rumble.buffer = makeNoiseBuffer(ctx, 4);
  rumble.loop = true;
  const rumbleFilter = ctx.createBiquadFilter();
  rumbleFilter.type = "lowpass";
  rumbleFilter.frequency.value = 280;
  const rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0.2;
  const flicker = ctx.createOscillator();
  flicker.frequency.value = 1.6;
  const flickerGain = ctx.createGain();
  flickerGain.gain.value = 0.06;
  flicker.connect(flickerGain).connect(rumbleGain.gain);
  rumble.connect(rumbleFilter).connect(rumbleGain).connect(out);

  // Random sharp crackles
  const crackleBuffer = makeNoiseBuffer(ctx, 0.08);
  const crackle = () => {
    if (Math.random() < 0.35) return; // leave little silences between pops
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = crackleBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1200 + Math.random() * 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.07 + Math.random() * 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + Math.random() * 0.06);
    src.connect(filter).connect(g).connect(out);
    src.start(t);
  };
  const timer = setInterval(crackle, 260);

  return { input: out, sources: [rumble, flicker], timers: [timer] };
}

function buildNight(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;

  // Soft night air
  const air = ctx.createBufferSource();
  air.buffer = makeNoiseBuffer(ctx, 4);
  air.loop = true;
  const airFilter = ctx.createBiquadFilter();
  airFilter.type = "lowpass";
  airFilter.frequency.value = 360;
  const airGain = ctx.createGain();
  airGain.gain.value = 0.09;
  air.connect(airFilter).connect(airGain).connect(out);

  // Crickets: a short run of high pulses every couple of seconds
  const chirp = () => {
    const t0 = ctx.currentTime;
    const base = 3900 + Math.random() * 500;
    const pulses = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < pulses; i++) {
      const t = t0 + i * 0.075;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = base;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.03, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.07);
    }
  };
  const timer = setInterval(chirp, 1700);

  return { input: out, sources: [air], timers: [timer] };
}

const SOUND_BUILDERS = {
  rain: buildRain,
  ocean: buildOcean,
  chimes: buildChimes,
  forest: buildForest,
  stream: buildStream,
  fire: buildCampfire,
  night: buildNight,
};

function startAmbient(track) {
  const ctx = getAudioContext();
  if (!ctx || !SOUND_BUILDERS[track]) return;

  stopAmbient();

  const master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.5);
  master.connect(ctx.destination);

  const sound = SOUND_BUILDERS[track](ctx);
  sound.input.connect(master);
  sound.sources.forEach((node) => node.start());

  ambient = { master, sources: sound.sources, timers: sound.timers, track };
  updateSoundUI();
}

function stopAmbient() {
  if (!ambient) return;
  const { master, sources, timers } = ambient;
  const ctx = master.context;

  timers.forEach(clearInterval);
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(0, t + 0.25);
  sources.forEach((node) => {
    try {
      node.stop(t + 0.3);
    } catch {
      // already stopped
    }
  });
  setTimeout(() => {
    try {
      master.disconnect();
    } catch {
      // already disconnected
    }
  }, 400);

  ambient = null;
  updateSoundUI();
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
// Checking a task gives 1 growth point. Each plot needs 3 points to bloom:
// 1 = sprout, 2 = leafy plant, 3 = flower. A task only rewards once (we remember
// its id in `farm.rewarded`), so unticking and re-ticking cannot farm points.

function loadFarm() {
  try {
    const raw = localStorage.getItem(FARM_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") {
      return {
        name: typeof parsed.name === "string" ? parsed.name : "",
        sound: typeof parsed.sound === "string" && parsed.sound in SOUND_TRACKS ? parsed.sound : null,
        soundOn: parsed.soundOn !== false, // sound is on by default once chosen
        onboarded: Boolean(parsed.onboarded),
        growth: typeof parsed.growth === "number" ? parsed.growth : 0,
        rewarded: Array.isArray(parsed.rewarded) ? parsed.rewarded : [],
      };
    }
  } catch {
    // fall through to a fresh farm
  }
  return { name: "", sound: null, soundOn: true, onboarded: false, growth: 0, rewarded: [] };
}

function saveFarm() {
  try {
    localStorage.setItem(FARM_KEY, JSON.stringify(farm));
  } catch {
    // ignore storage errors
  }
}

function growFarm(taskId) {
  if (farm.rewarded.includes(taskId)) return -1; // this task already helped once
  farm.rewarded.push(taskId);
  farm.growth += 1;
  saveFarm();
  return Math.floor((farm.growth - 1) / GROWTH_PER_PLOT); // index of the plot that grew
}

function renderFarm(animatedPlot = -1) {
  farmTitleEl.textContent = farm.name || t("farm.defaultName");

  const plots = [];
  for (let i = 0; i < FARM_PLOTS; i++) {
    const growth = Math.max(0, Math.min(GROWTH_PER_PLOT, farm.growth - i * GROWTH_PER_PLOT));

    let icon = "";
    if (growth === 1) icon = "🌱";
    else if (growth === 2) icon = "🌿";
    else if (growth >= 3) icon = FLOWERS[i % FLOWERS.length];

    const plot = document.createElement("div");
    plot.className = `plot stage-${growth}` + (growth >= 3 ? " is-bloomed" : "");
    if (i === animatedPlot) plot.classList.add("is-new");

    const plantEl = document.createElement("span");
    plantEl.className = "plant";
    plantEl.textContent = icon; // empty = bare soil (seed hole drawn by CSS)
    plot.append(plantEl);

    plots.push(plot);
  }

  farmPlotsEl.replaceChildren(...plots);
  farmCountEl.textContent = t("farm.growth", { n: farm.growth });
}

// ---- Onboarding ----

function showOnboardingStep(step) {
  onboardingEl.hidden = false;
  onboardingSteps.forEach((el) => {
    el.hidden = Number(el.dataset.step) !== step;
  });
  if (step === 1) farmNameInput.focus();
  if (step === 3) introFarmName.textContent = farm.name || t("farm.defaultName");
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
    const endAt = Number.isFinite(Number(parsed.endAt)) ? Number(parsed.endAt) : null;
    return { mode, running: parsed.running === true && endAt !== null, endAt, remainingSeconds: remaining };
  } catch {
    return null;
  }
}

function applyTimerModeUI() {
  timerPanel.classList.toggle("is-break", timerMode === "break");
  modeButtons.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.mode === timerMode));
}

function restoreTimer() {
  const saved = loadTimerState();
  if (!saved) {
    applyTimerModeUI();
    return;
  }
  timerMode = saved.mode;
  applyTimerModeUI();

  if (saved.running) {
    const leftMs = saved.endAt - Date.now();
    if (leftMs > 0) {
      // Still running: keep counting against the same real end time
      remainingSeconds = Math.ceil(leftMs / 1000);
      timerEndAt = saved.endAt;
      timerId = setInterval(timerTick, 250);
      renderTimer();
      return;
    }
    // It reached 0 while the page was closed: finish it silently and move to
    // the next mode, paused at its full length.
    stopTimer();
    remainingSeconds = 0;
    setTimerMode(saved.mode === "focus" ? "break" : "focus");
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

function startTimer() {
  if (remainingSeconds <= 0) remainingSeconds = getTimerMinutes(timerMode) * 60;
  // Count against a real clock time, so the timer stays exact even if the
  // browser slows down timers in a background tab.
  timerEndAt = Date.now() + remainingSeconds * 1000;
  timerId = setInterval(timerTick, 250);
  saveTimerState();
  renderTimer();
}

function pauseTimer() {
  if (!timerId) return;
  const leftMs = Math.max(0, timerEndAt - Date.now());
  clearInterval(timerId);
  timerId = null;
  timerEndAt = null;
  remainingSeconds = Math.ceil(leftMs / 1000);
  saveTimerState();
  renderTimer();
}

function setTimerMode(mode) {
  stopTimer();
  timerMode = mode;
  remainingSeconds = getTimerMinutes(mode) * 60;
  applyTimerModeUI();
  saveTimerState();
  renderTimer();
}

function timerTick() {
  const leftMs = timerEndAt - Date.now();
  remainingSeconds = Math.max(0, Math.ceil(leftMs / 1000));
  if (leftMs <= 0) {
    const finishedMode = timerMode;
    stopTimer();
    playFinishSound();
    // Focus finished -> switch to a break; break finished -> back to focus
    setTimerMode(finishedMode === "focus" ? "break" : "focus");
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
  if (settings.themeMode === "day") return "light";
  if (settings.themeMode === "night") return "dark";
  return isDaytime() ? "light" : "dark";
}

function applyTheme() {
  const theme = resolvedTheme();
  document.documentElement.dataset.theme = theme;

  skyIcon.textContent = theme === "dark" ? "🌙" : "☀️";
  if (settings.themeMode === "auto") {
    skyLabel.textContent = t(theme === "dark" ? "sky.autoNight" : "sky.autoDay");
  } else {
    skyLabel.textContent = t(settings.themeMode === "day" ? "sky.dayMode" : "sky.nightMode");
  }
  skyClock.textContent = new Date().toLocaleTimeString(currentLang === "ar" ? "ar-u-nu-latn" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  themeButtons.forEach((btn) => {
    const active = btn.dataset.themeMode === settings.themeMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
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
  currentLang = lang === "ar" ? "ar" : "en";
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === "ar" ? "rtl" : "ltr";

  applyStaticText();
  introFarmName.textContent = farm.name || t("farm.defaultName");
  render();
  renderFarm();
  renderTimer();
  renderDurationInputs();
  updateSoundUI();
  applyTheme();
}

// ---- Rendering: tasks ----

function createSectionTitle(text, extraClass = "") {
  const li = document.createElement("li");
  li.className = "section-title" + (extraClass ? ` ${extraClass}` : "");
  li.textContent = text;
  return li;
}

function getVisibleTasks() {
  let visible = tasks;
  if (currentFilter === "active") visible = tasks.filter((t) => !t.done);
  else if (currentFilter === "done") visible = tasks.filter((t) => t.done);

  // Sort a COPY (never mutate `tasks`): soonest due first, tasks with no date last
  return [...visible].sort((a, b) => {
    if (!a.due && !b.due) return 0;
    if (!a.due) return 1;
    if (!b.due) return -1;
    return a.due.localeCompare(b.due);
  });
}

function createTaskElement(task) {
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
    // Clicking outside the field also saves
    editInput.addEventListener("blur", () => commitEdit(task.id, editInput.value));

    li.append(checkbox, editInput, deleteBtn);
    return li;
  }

  const body = document.createElement("div");
  body.className = "task-body";

  const span = document.createElement("span");
  span.className = "task-text";
  span.textContent = task.text; // textContent keeps user input safe (no HTML injection)
  body.append(span);

  // Due-date badge (only when the task has a date)
  if (task.due) {
    const meta = document.createElement("span");
    meta.className = "task-meta";
    const today = todayString();

    if (!task.done && task.due < today) {
      meta.classList.add("is-overdue");
      meta.textContent = t("meta.overdue", { date: formatDue(task.due) });
    } else if (!task.done && task.due === today) {
      meta.classList.add("is-today");
      meta.textContent = t("meta.dueToday");
    } else {
      meta.textContent = t("meta.due", { date: formatDue(task.due) });
    }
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
  const visible = getVisibleTasks();
  const today = todayString();

  // Split into three sections:
  // Delayed  = due date is in the past
  // Today    = due today, or no date at all
  // Upcoming = due date is in the future
  const delayedTasks = [];
  const todaysTasks = [];
  const upcomingTasks = [];
  for (const task of visible) {
    if (task.due && task.due < today) delayedTasks.push(task);
    else if (task.due && task.due > today) upcomingTasks.push(task);
    else todaysTasks.push(task);
  }

  const items = [];
  if (delayedTasks.length > 0) {
    items.push(createSectionTitle(t("section.delayed"), "section-title--delayed"));
    items.push(...delayedTasks.map(createTaskElement));
  }
  if (todaysTasks.length > 0) {
    items.push(createSectionTitle(t("section.today")));
    items.push(...todaysTasks.map(createTaskElement));
  }
  if (upcomingTasks.length > 0) {
    items.push(createSectionTitle(t("section.upcoming")));
    items.push(...upcomingTasks.map(createTaskElement));
  }

  // Rebuild the list from scratch
  list.replaceChildren(...items);

  // Empty-state message
  if (visible.length === 0) {
    emptyMessage.classList.remove("is-hidden");
    if (tasks.length === 0) {
      emptyMessage.textContent = t("empty.initial");
    } else if (currentFilter === "active") {
      emptyMessage.textContent = t("empty.active");
    } else if (currentFilter === "done") {
      emptyMessage.textContent = t("empty.done");
    }
  } else {
    emptyMessage.classList.add("is-hidden");
  }

  // Footer counter
  const doneCount = tasks.filter((t) => t.done).length;
  countEl.textContent = t("count.done", { done: doneCount, total: tasks.length });

  // "Clear completed" only makes sense when something is completed
  clearBtn.hidden = doneCount === 0;

  // Highlight the active filter
  filterButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.filter === currentFilter);
  });
}

// ---- Events: tasks ----

// Add a task (button click or Enter key both submit the form)
form.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  addTask(text, dueInput.value || null);
  input.value = "";
  dueInput.value = "";
  input.focus();
});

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

// Filter tabs
filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    render();
  });
});

// Clear completed
clearBtn.addEventListener("click", clearCompleted);

// ---- Events: onboarding ----

farmNameForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = farmNameInput.value.trim();
  farm.name = name || t("farm.defaultName");
  saveFarm();
  showOnboardingStep(2);
});

soundChoiceBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    farm.sound = btn.dataset.sound;
    farm.soundOn = true;
    saveFarm();

    soundChoiceBtns.forEach((b) => b.classList.toggle("is-selected", b === btn));
    soundContinueBtn.hidden = false;

    startAmbient(farm.sound); // preview the sound right away
  });
});

soundContinueBtn.addEventListener("click", () => {
  if (!farm.sound) return;
  showOnboardingStep(3);
});

introDoneBtn.addEventListener("click", () => {
  farm.onboarded = true;
  saveFarm();
  onboardingEl.hidden = true;
  renderFarm();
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
  if (timerId) pauseTimer();
  else startTimer();
});

timerReset.addEventListener("click", () => {
  setTimerMode(timerMode);
});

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
    if (!farm.onboarded) farmNameInput.focus();
    else input.focus();
  });
});

// ---- Start ----
timerProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
restoreTimer(); // bring back the countdown saved in localStorage (if any)
applyLanguage(settings.lang || "en");

// In Auto mode the theme and clock refresh by themselves (e.g. at sunset)
setInterval(applyTheme, 10000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) applyTheme();
});

if (!farm.onboarded) {
  showOnboardingStep(1);
}
if (!settings.lang) {
  // No saved choice yet: block the page with the language gate
  languageGate.hidden = false;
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
