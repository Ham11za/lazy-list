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
    "farm.hint": "Finish a focus timer to grow a plant: under 20 min → 🍎 apple, 20–39 min → 🍌 banana, 40+ min → 🍊 orange. 10 sessions = fruit!",
    "farm.harvestCount": "Fruits: {n}",
    "farm.boardTitle": "Plant development",
    "farm.next": "Focus {minutes} min → {plant}",
    "farm.basket": "Fruits kept on your farm",
    "farm.basketItem": "{fruit}: {n}",
    "plant.apple": "Apple plant",
    "plant.banana": "Banana plant",
    "plant.orange": "Orange plant",
    "plant.rule.apple": "Focus under 20 min",
    "plant.rule.banana": "Focus 20–39 min",
    "plant.rule.orange": "Focus 40+ min",
    "plant.empty": "Empty plot",
    "plant.level1": "Level 1 · Sprout",
    "plant.level2": "Level 2 · Growing",
    "plant.level3": "Level 3 · Almost ripe",
    "plant.reward": "At 10/10 → {fruit}",
    "plant.progress": "{plant} growth",
    "fruit.apple": "apple",
    "fruit.banana": "banana",
    "fruit.orange": "orange",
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
    "timer.focusDoneTitle": "Focus session complete!",
    "timer.breakStarted": "Break time started automatically — {minutes} min. Stretch and relax.",
    "timer.breakDoneTitle": "Break is over!",
    "timer.focusStarted": "Focus time started automatically — {minutes} min. Let's go!",
    "timer.noticeDismiss": "Dismiss notification",
    "timer.farmGrow": "{icon} {plant} +1 — now {n}/10",
    "timer.farmHarvest": "🎉 Harvested! {icon} kept on your farm.",
    "songs.title": "Calm Sounds",
    "songs.toggleOn": "🔊 Sound on",
    "songs.toggleOff": "🔇 Sound off",
    "songs.hint": "Tap a sound to study with.",
    "songs.playing": "Now playing: {name}",
    "songs.credits": "Real recordings · Sound credits",
    "sound.rain": "Rain",
    "sound.ocean": "Ocean",
    "sound.fire": "Flaming Woods",
    "sound.8hz": "8 Hz",
    "sound.8hzHint": "8 Hz binaural theta wave — best with headphones",
    "sound.night": "Night",
    "onboarding.label": "Farm setup",
    "onboarding.step1": "Step 1 of 3",
    "onboarding.step2": "Step 2 of 3",
    "onboarding.step3": "Step 3 of 3",
    "step1.title": "Name your farm",
    "step1.copy": "Welcome to Lazy List! Finish focus timers to grow your farm. What should we call it?",
    "farmName.placeholder": "e.g. Cedar Grove",
    "farmName.aria": "Farm name",
    "general.continue": "Continue",
    "step2.title": "Pick a calm sound",
    "step2.copy": "Pick a real sound to study with. You can change it anytime.",
    "step3.copy": "Finish a focus timer to grow your garden. The focus length decides which plant grows:",
    "step3.grow": "Each finished focus session grows that plant +1. Fill it to 10/10 and it turns into fruit that stays on your farm!",
    "step3.extra": "On the right there is a big study timer with your own minutes, five real sounds, and an Auto day/night theme.",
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
    "farm.hint": "أنهِ مؤقّت تركيز لتنمو نبتة: أقل من 20 دقيقة → 🍎 تفاح، 20–39 دقيقة → 🍌 موز، 40 دقيقة أو أكثر → 🍊 برتقال. 10 مرات = فاكهة!",
    "farm.harvestCount": "الفواكه: {n}",
    "farm.boardTitle": "تطوّر النباتات",
    "farm.next": "تركيز {minutes} دقيقة → {plant}",
    "farm.basket": "الفواكه المحفوظة في مزرعتك",
    "farm.basketItem": "{fruit}: {n}",
    "plant.apple": "نبتة تفاح",
    "plant.banana": "نبتة موز",
    "plant.orange": "نبتة برتقال",
    "plant.rule.apple": "تركيز أقل من 20 دقيقة",
    "plant.rule.banana": "تركيز 20–39 دقيقة",
    "plant.rule.orange": "تركيز 40 دقيقة أو أكثر",
    "plant.empty": "حوض فارغ",
    "plant.level1": "المستوى 1 · برعم",
    "plant.level2": "المستوى 2 · تنمو",
    "plant.level3": "المستوى 3 · شبه ناضجة",
    "plant.reward": "عند 10/10 → {fruit}",
    "plant.progress": "نمو {plant}",
    "fruit.apple": "تفاحة",
    "fruit.banana": "موزة",
    "fruit.orange": "برتقالة",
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
    "timer.focusDoneTitle": "انتهى وقت التركيز!",
    "timer.breakStarted": "بدأ وقت الاستراحة تلقائيًا — {minutes} دقيقة. خد نفسك وارتاح.",
    "timer.breakDoneTitle": "انتهى وقت الاستراحة!",
    "timer.focusStarted": "بدأ وقت التركيز تلقائيًا — {minutes} دقيقة. يلا نكمّل!",
    "timer.noticeDismiss": "إغلاق الإشعار",
    "timer.farmGrow": "{icon} {plant} +1 — الآن {n}/10",
    "timer.farmHarvest": "🎉 حصاد! {icon} محفوظة في مزرعتك.",
    "songs.title": "أصوات هادئة",
    "songs.toggleOn": "🔊 تشغيل الصوت",
    "songs.toggleOff": "🔇 إيقاف الصوت",
    "songs.hint": "اضغط على صوت للدراسة معه.",
    "songs.playing": "يُشغَّل الآن: {name}",
    "songs.credits": "تسجيلات حقيقية · مصادر الأصوات",
    "sound.rain": "مطر",
    "sound.ocean": "محيط",
    "sound.fire": "حطب مشتعل",
    "sound.8hz": "8 هرتز",
    "sound.8hzHint": "موجة ثيتا ثنائية الأذن بتردد 8 هرتز — الأفضل مع سماعات",
    "sound.night": "ليل",
    "onboarding.label": "إعداد المزرعة",
    "onboarding.step1": "الخطوة 1 من 3",
    "onboarding.step2": "الخطوة 2 من 3",
    "onboarding.step3": "الخطوة 3 من 3",
    "step1.title": "سمِّ مزرعتك",
    "step1.copy": "مرحبًا بك في Lazy List! أنهِ مؤقّتات التركيز لتنمو مزرعتك. ماذا نسميها؟",
    "farmName.placeholder": "مثال: حديقة الأرز",
    "farmName.aria": "اسم المزرعة",
    "general.continue": "متابعة",
    "step2.title": "اختر صوتًا هادئًا",
    "step2.copy": "اختر صوتًا حقيقيًا للدراسة معه. يمكنك تغييره في أي وقت.",
    "step3.copy": "أنهِ مؤقّت تركيز لتنمو حديقتك. مدة التركيز هي التي تحدد أي نبتة ستنمو:",
    "step3.grow": "كل جلسة تركيز منتهية تزيد النبتة +1. أكملها إلى 10/10 فتتحوّل إلى فاكهة تبقى في مزرعتك!",
    "step3.extra": "على اليمين مؤقّت دراسة كبير بمدد تختارها أنت، وخمسة أصوات حقيقية، ومظهر تلقائي للنهار والليل.",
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
  rain: { key: "sound.rain", emoji: "🌧️", file: "sounds/rain.mp3?v=2" },
  ocean: { key: "sound.ocean", emoji: "🌊", file: "sounds/ocean.mp3" },
  fire: { key: "sound.fire", emoji: "🔥", file: "sounds/fire.mp3?v=2" },
  "8hz": { key: "sound.8hz", emoji: "🎧", file: "sounds/8hz.mp3" },
  night: { key: "sound.night", emoji: "🌙", file: "sounds/night.mp3" },
};

// ---- Plants and fruits ----
// Finishing a focus timer grows one of three plants, chosen by the focus length:
//   under 20 min -> apple plant, 20-39 min -> banana plant, 40+ min -> orange plant.
// Each finished focus session upgrades that plant by 1. The plant has 3 visible
// growth levels (sprout, growing, almost ripe) and at 10/10 it turns into its
// fruit, which is kept forever in the farm basket. The plant then starts over.
const PLANT_TYPES = ["apple", "banana", "orange"];
const PLANT_MAX_UPGRADES = 10;
const FRUITS = { apple: "🍎", banana: "🍌", orange: "🍊" };
// Index 0 = empty plot, then the three plant levels.
const PLANT_ICONS = {
  apple: ["", "🌱", "🌿", "🌳"],
  banana: ["", "🌱", "🌿", "🌴"],
  orange: ["", "🌱", "🌿", "🌳"],
};

function plantTypeForMinutes(minutes) {
  if (minutes < 20) return "apple";
  if (minutes < 40) return "banana";
  return "orange";
}

function plantLevelFor(upgrades) {
  if (upgrades >= 7) return 3;
  if (upgrades >= 4) return 2;
  if (upgrades >= 1) return 1;
  return 0;
}

function freshCounts() {
  return { apple: 0, banana: 0, orange: 0 };
}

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
const farmScene = document.getElementById("farm-scene");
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

const timerNotice = document.getElementById("timer-notice");
const timerNoticeIcon = document.getElementById("timer-notice-icon");
const timerNoticeTitle = document.getElementById("timer-notice-title");
const timerNoticeText = document.getElementById("timer-notice-text");
const timerNoticeFarm = document.getElementById("timer-notice-farm");
const timerNoticeClose = document.getElementById("timer-notice-close");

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
let farm = loadFarm(); // { name, sound, soundOn, onboarded, plants: { apple, banana, orange }, fruits: { apple, banana, orange } }
let settings = loadSettings(); // { themeMode: "auto" | "day" | "night", focus, break }

let timerMode = "focus"; // "focus" | "break"
let remainingSeconds = getTimerMinutes("focus") * 60;
let timerId = null;
let timerEndAt = null; // real timestamp (ms) when the running timer reaches 0
let focusSessionMinutes = null; // planned minutes of the current focus session (null outside focus)
let noticeFinishedMode = null; // "focus" | "break" while the finish notice is visible
let noticeHarvest = null; // { type, harvested, upgrades } for the farm line in the notice
let noticeTimeoutId = null;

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
    // Tasks only give a happy chime; the garden grows from focus sessions.
    playCheckSound();
  }
  render();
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
// under 20 min -> apple, 20-39 min -> banana, 40+ min -> orange.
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
        // Old farms (growth/rewarded) simply start with empty plants and fruits.
        plants: readCounts(parsed.plants, PLANT_MAX_UPGRADES - 1),
        fruits: readCounts(parsed.fruits),
      };
    }
  } catch {
    // fall through to a fresh farm
  }
  return { name: "", sound: null, soundOn: true, onboarded: false, plants: freshCounts(), fruits: freshCounts() };
}

function saveFarm() {
  try {
    localStorage.setItem(FARM_KEY, JSON.stringify(farm));
  } catch {
    // ignore storage errors
  }
}

// Give one finished focus session to the matching plant (minutes = the focus
// length that was chosen when that session started). Returns what happened so
// the finish notice can tell the user.
function awardFocusSession(minutes) {
  const type = plantTypeForMinutes(minutes);
  const result = { type, minutes, upgrades: farm.plants[type] + 1, harvested: false };

  if (result.upgrades >= PLANT_MAX_UPGRADES) {
    farm.plants[type] = 0;
    farm.fruits[type] = toSafeCount(farm.fruits[type]) + 1;
    result.harvested = true;
    result.upgrades = 0;
  } else {
    farm.plants[type] = result.upgrades;
  }

  saveFarm();
  renderFarm({ type, harvested: result.harvested });
  return result;
}

function createPlantCard(type, nextType, animation = {}) {
  const upgrades = toSafeCount(farm.plants[type], PLANT_MAX_UPGRADES - 1);
  const level = plantLevelFor(upgrades);

  const card = document.createElement("div");
  card.className = "plant-card" + (type === nextType ? " is-next" : "");
  card.dataset.plant = type;
  if (animation.type === type) card.classList.add(animation.harvested ? "is-harvested" : "is-growing");

  const head = document.createElement("div");
  head.className = "plant-card-head";

  const stage = document.createElement("span");
  stage.className = "plant-card-stage" + (level === 0 ? " is-empty" : "");
  stage.setAttribute("aria-hidden", "true");
  stage.textContent = PLANT_ICONS[type][level] || FRUITS[type];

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
  levelEl.textContent = t(level === 0 ? "plant.empty" : `plant.level${level}`);
  const rewardEl = document.createElement("span");
  rewardEl.className = "plant-card-reward";
  rewardEl.textContent = t("plant.reward", { fruit: FRUITS[type] });
  foot.append(levelEl, rewardEl);

  card.append(head, pips, foot);
  return card;
}

function renderFarm(animation = {}) {
  farmTitleEl.textContent = farm.name || t("farm.defaultName");

  // The plant the current (or next) focus timer will grow.
  const nextMinutes = focusSessionMinutes != null ? focusSessionMinutes : settings.focus;
  const nextType = plantTypeForMinutes(nextMinutes);

  // Garden: one plot per plant type, showing its current visual level (0-3).
  if (farmPlotsEl) {
    const plots = PLANT_TYPES.map((type) => {
      const upgrades = toSafeCount(farm.plants[type], PLANT_MAX_UPGRADES - 1);
      const level = plantLevelFor(upgrades);
      const plot = document.createElement("div");
      plot.className = `plot plot--${type} stage-${level}` + (level >= 3 ? " is-bloomed" : "");
      plot.dataset.plant = type;
      if (animation.type === type && !animation.harvested) plot.classList.add("is-new");

      const plantEl = document.createElement("span");
      plantEl.className = "plant";
      plantEl.textContent = PLANT_ICONS[type][level]; // level 0 = bare soil with a seed hole

      const fruitTag = document.createElement("span");
      fruitTag.className = "plot-fruit";
      fruitTag.textContent = FRUITS[type]; // tells the three plots apart

      plot.append(plantEl, fruitTag);
      return plot;
    });
    farmPlotsEl.replaceChildren(...plots);
  }

  if (plantCardsEl) {
    plantCardsEl.replaceChildren(...PLANT_TYPES.map((type) => createPlantCard(type, nextType, animation)));
  }

  if (farmNextEl) {
    farmNextEl.textContent = t("farm.next", { minutes: nextMinutes, plant: t(`plant.${nextType}`) });
  }

  if (fruitBasketEl) {
    const chips = PLANT_TYPES.map((type) => {
      const n = toSafeCount(farm.fruits[type]);
      const label = t("farm.basketItem", { fruit: t(`fruit.${type}`), n });
      const chip = document.createElement("span");
      chip.className = "fruit-chip" + (animation.harvested && animation.type === type ? " is-new" : "");
      chip.dataset.fruit = type;
      chip.setAttribute("aria-label", label);
      chip.title = label;

      const icon = document.createElement("span");
      icon.className = "fruit-chip-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = FRUITS[type];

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
        sessionMinutes: timerMode === "focus" ? focusSessionMinutes : null,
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
    const sessionRaw = Number(parsed.sessionMinutes);
    const sessionMinutes = Number.isFinite(sessionRaw) && sessionRaw > 0 ? Math.round(sessionRaw) : null;
    return { mode, running: parsed.running === true && endAt !== null, endAt, remainingSeconds: remaining, sessionMinutes };
  } catch {
    return null;
  }
}

function applyTimerModeUI() {
  timerPanel.classList.toggle("is-break", timerMode === "break");
  modeButtons.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.mode === timerMode));
}

// ---- Finish notification + automatic focus/break cycle ----

function renderTimerNotice() {
  if (!noticeFinishedMode || !timerNotice) return;
  const nextMode = noticeFinishedMode === "focus" ? "break" : "focus";
  timerNotice.dataset.kind = nextMode;
  timerNoticeIcon.textContent = nextMode === "break" ? "🎉" : "⚡";
  timerNoticeTitle.textContent = t(nextMode === "break" ? "timer.focusDoneTitle" : "timer.breakDoneTitle");
  timerNoticeText.textContent = t(nextMode === "break" ? "timer.breakStarted" : "timer.focusStarted", {
    minutes: getTimerMinutes(nextMode),
  });

  // Extra line shown when a finished focus session grew or harvested a plant.
  timerNotice.dataset.harvest = noticeHarvest && noticeHarvest.harvested ? "true" : "false";
  if (timerNoticeFarm) {
    if (noticeHarvest) {
      timerNoticeFarm.hidden = false;
      timerNoticeFarm.dataset.kind = noticeHarvest.harvested ? "harvest" : "growth";
      timerNoticeFarm.textContent = noticeHarvest.harvested
        ? t("timer.farmHarvest", { icon: FRUITS[noticeHarvest.type] })
        : t("timer.farmGrow", {
            icon: FRUITS[noticeHarvest.type],
            plant: t(`plant.${noticeHarvest.type}`),
            n: noticeHarvest.upgrades,
          });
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

// Called when a period reaches 0: switch to the other mode and start it right
// away, so focus -> break -> focus keeps cycling until the user pauses/resets.
// Only a finished FOCUS session grows the garden; breaks never give plants.
function startNextTimerCycle(finishedMode) {
  stopTimer();
  let harvest = null;
  if (finishedMode === "focus") {
    // Use the focus length chosen when this session started, not a number the
    // user may have typed while it was counting down.
    const minutes = focusSessionMinutes != null ? focusSessionMinutes : getTimerMinutes("focus");
    harvest = awardFocusSession(minutes);
  }
  focusSessionMinutes = null;
  timerMode = finishedMode === "focus" ? "break" : "focus";
  remainingSeconds = getTimerMinutes(timerMode) * 60;
  applyTimerModeUI();
  startTimer(); // starts counting automatically, saves state and redraws
  showTimerNotice(finishedMode, harvest);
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
  focusSessionMinutes = saved.mode === "focus" ? (saved.sessionMinutes != null ? saved.sessionMinutes : getTimerMinutes("focus")) : null;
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
    // It reached 0 while the page was closed: start the next period right away
    // and tell the user what happened.
    stopTimer();
    remainingSeconds = 0;
    startNextTimerCycle(saved.mode);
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
  if (timerMode === "focus" && focusSessionMinutes == null) focusSessionMinutes = getTimerMinutes("focus");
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
  hideTimerNotice();
  timerMode = mode;
  focusSessionMinutes = null;
  remainingSeconds = getTimerMinutes(mode) * 60;
  applyTimerModeUI();
  saveTimerState();
  renderFarm(); // refresh the "Focus N min -> plant" hint and highlighted card
  renderTimer();
}

function timerTick() {
  const leftMs = timerEndAt - Date.now();
  remainingSeconds = Math.max(0, Math.ceil(leftMs / 1000));
  if (leftMs <= 0) {
    const finishedMode = timerMode;
    stopTimer();
    playFinishSound();
    // Focus finished -> start a break; break finished -> start focus again.
    // The new period starts counting automatically and shows a notice.
    startNextTimerCycle(finishedMode);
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
  if (settings.themeMode === "day") return "light";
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

function applyTheme() {
  const theme = resolvedTheme();
  document.documentElement.dataset.theme = theme;
  updateFarmSky(new Date());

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
  if (noticeFinishedMode) renderTimerNotice();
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
