// ---- Lazy List ----
// State lives in ONE place: the `tasks` array (plus `farm` for the game).
// Every change updates the data, saves it, then calls render() / renderFarm().
// render() rebuilds the list from the array, so the screen always matches the data.

const APP_TITLE = "Lazy List — To-Do";
const STORAGE_KEY = "lazy-list-tasks";
const FARM_KEY = "lazy-list-farm";
const FARM_PLOTS = 6; // number of plots on the farm
const GROWTH_PER_PLOT = 3; // check-offs needed to fully grow one plot
const TIMER_MINUTES = { focus: 25, break: 5 };
const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // matches r="88" in the SVG ring

const SOUND_TRACKS = {
  rain: { label: "Rain", emoji: "🌧️" },
  ocean: { label: "Ocean", emoji: "🌊" },
  chimes: { label: "Chimes", emoji: "🎐" },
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

// ---- State ----
// Each task looks like: { id: "abc123", text: "Buy milk", done: false, due: "2026-12-31" | null }
let tasks = loadTasks();
let currentFilter = "all"; // "all" | "active" | "done"
let editingId = null; // id of the task being edited right now, or null
let farm = loadFarm(); // { name, sound, soundOn, onboarded, growth, rewarded }

let timerMode = "focus"; // "focus" | "break"
let remainingSeconds = TIMER_MINUTES.focus * 60;
let timerId = null;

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
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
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

const SOUND_BUILDERS = { rain: buildRain, ocean: buildOcean, chimes: buildChimes };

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
  soundToggle.textContent = on ? "🔇 Sound off" : "🔊 Sound on";
  soundToggle.setAttribute("aria-pressed", String(on));

  songBtns.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.sound === farm.sound);
    btn.classList.toggle("is-playing", on && btn.dataset.sound === farm.sound);
  });

  songsHint.textContent =
    on && ambient
      ? `Now playing: ${SOUND_TRACKS[ambient.track].label}`
      : "Tap a sound to study with.";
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
  farmTitleEl.textContent = farm.name || "My Farm";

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
  farmCountEl.textContent = `${farm.growth} growth`;
}

// ---- Onboarding ----

function showOnboardingStep(step) {
  onboardingEl.hidden = false;
  onboardingSteps.forEach((el) => {
    el.hidden = Number(el.dataset.step) !== step;
  });
  if (step === 1) farmNameInput.focus();
  if (step === 3) introFarmName.textContent = farm.name || "My Farm";
}

// ---- Study timer ----

function formatClock(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function renderTimer() {
  timerDisplay.textContent = formatClock(remainingSeconds);
  timerToggle.textContent = timerId ? "Pause" : "Start";
  timerModeLabel.textContent = timerMode === "focus" ? "Focus" : "Break";

  // Drain the ring as time passes: full circle at the start, empty at 0.
  const total = TIMER_MINUTES[timerMode] * 60;
  const elapsedFraction = 1 - remainingSeconds / total;
  timerProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * elapsedFraction);

  timerPanel.classList.toggle("is-running", Boolean(timerId));

  document.title = timerId
    ? `${formatClock(remainingSeconds)} · ${timerMode === "focus" ? "Focus" : "Break"}`
    : APP_TITLE;
}

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
}

function setTimerMode(mode) {
  stopTimer();
  timerMode = mode;
  remainingSeconds = TIMER_MINUTES[mode] * 60;
  timerPanel.classList.toggle("is-break", mode === "break");
  modeButtons.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.mode === mode));
  renderTimer();
}

function timerTick() {
  remainingSeconds -= 1;
  if (remainingSeconds <= 0) {
    const finishedMode = timerMode;
    stopTimer();
    playFinishSound();
    // Focus finished -> switch to a break; break finished -> back to focus
    setTimerMode(finishedMode === "focus" ? "break" : "focus");
    return;
  }
  renderTimer();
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
  checkbox.setAttribute("aria-label", "Mark task as done");

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.setAttribute("aria-label", "Delete task");
  deleteBtn.textContent = "×";

  // Edit mode: show a text field instead of the task text
  if (task.id === editingId) {
    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "edit-input";
    editInput.value = task.text;
    editInput.maxLength = 120;
    editInput.setAttribute("aria-label", "Edit task");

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
      meta.textContent = `Overdue · ${formatDue(task.due)}`;
    } else if (!task.done && task.due === today) {
      meta.classList.add("is-today");
      meta.textContent = "Due today";
    } else {
      meta.textContent = `Due ${formatDue(task.due)}`;
    }
    body.append(meta);
  }

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "edit-btn";
  editBtn.setAttribute("aria-label", "Edit task");
  editBtn.textContent = "edit";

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
    items.push(createSectionTitle("Delayed", "section-title--delayed"));
    items.push(...delayedTasks.map(createTaskElement));
  }
  if (todaysTasks.length > 0) {
    items.push(createSectionTitle("Today"));
    items.push(...todaysTasks.map(createTaskElement));
  }
  if (upcomingTasks.length > 0) {
    items.push(createSectionTitle("Upcoming"));
    items.push(...upcomingTasks.map(createTaskElement));
  }

  // Rebuild the list from scratch
  list.replaceChildren(...items);

  // Empty-state message
  if (visible.length === 0) {
    emptyMessage.classList.remove("is-hidden");
    if (tasks.length === 0) {
      emptyMessage.textContent = "Nothing here yet — add your first task above.";
    } else if (currentFilter === "active") {
      emptyMessage.textContent = "No active tasks. Nice work!";
    } else if (currentFilter === "done") {
      emptyMessage.textContent = "Nothing completed yet.";
    }
  } else {
    emptyMessage.classList.add("is-hidden");
  }

  // Footer counter
  const doneCount = tasks.filter((t) => t.done).length;
  countEl.textContent = `${doneCount} of ${tasks.length} done`;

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
  farm.name = name || "My Farm";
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
  if (timerId) {
    stopTimer();
    renderTimer();
  } else {
    timerId = setInterval(timerTick, 1000);
    renderTimer();
  }
});

timerReset.addEventListener("click", () => {
  setTimerMode(timerMode);
});

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setTimerMode(btn.dataset.mode);
  });
});

// ---- Start ----
timerProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
render();
renderFarm();
renderTimer();
updateSoundUI();

if (!farm.onboarded) {
  showOnboardingStep(1);
} else if (farm.sound && farm.soundOn) {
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
