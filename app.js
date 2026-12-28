// ---- Lazy List ----
// State lives in ONE place: the `tasks` array.
// Every change updates the array, saves it, then calls render().
// render() rebuilds the list from the array, so the screen always matches the data.

const STORAGE_KEY = "lazy-list-tasks";

const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const list = document.getElementById("task-list");
const emptyMessage = document.getElementById("empty-message");
const countEl = document.getElementById("task-count");
const clearBtn = document.getElementById("clear-completed");
const filterButtons = document.querySelectorAll(".filter");

// Each task looks like: { id: "abc123", text: "Buy milk", done: false }
let tasks = loadTasks();
let currentFilter = "all"; // "all" | "active" | "done"
let editingId = null; // id of the task being edited right now, or null

// ---- Persistence ----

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

// ---- Actions ----

function addTask(text) {
  tasks.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    text,
    done: false,
  });
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();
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

// ---- Rendering ----

function getVisibleTasks() {
  if (currentFilter === "active") return tasks.filter((t) => !t.done);
  if (currentFilter === "done") return tasks.filter((t) => t.done);
  return tasks;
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

  const span = document.createElement("span");
  span.className = "task-text";
  span.textContent = task.text; // textContent keeps user input safe (no HTML injection)

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "edit-btn";
  editBtn.setAttribute("aria-label", "Edit task");
  editBtn.textContent = "edit";

  li.append(checkbox, span, editBtn, deleteBtn);
  return li;
}

function render() {
  const visible = getVisibleTasks();

  // Rebuild the list from scratch
  list.replaceChildren(...visible.map(createTaskElement));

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

// ---- Events ----

// Add a task (button click or Enter key both submit the form)
form.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  addTask(text);
  input.value = "";
  input.focus();
});

// Toggle or delete — one listener on the list handles every task (event delegation)
list.addEventListener("change", (event) => {
  if (event.target.matches('input[type="checkbox"]')) {
    const id = event.target.closest(".task-item").dataset.id;
    toggleTask(id);
  }
});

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

// ---- Start ----
render();
