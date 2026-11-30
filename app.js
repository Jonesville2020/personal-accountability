const STORAGE_KEY = "tiny-wins-checklist-v1";

const starterTasks = [
  "Drink a glass of water",
  "Choose one important thing to focus on",
  "Take five minutes to move or get some fresh air",
];

const listElement = document.querySelector("#task-list");
const formElement = document.querySelector("#add-form");
const inputElement = document.querySelector("#new-task");
const progressCountElement = document.querySelector("#progress-count");
const progressTitleElement = document.querySelector("#progress-title");
const progressTrackElement = document.querySelector("#progress-track");
const progressFillElement = document.querySelector("#progress-fill");
const dateElement = document.querySelector("#today-label");
const resetButton = document.querySelector("#reset-button");
const privacyNoteElement = document.querySelector(".privacy-note");

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function makeTask(text) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    text,
    done: false,
  };
}

function loadState() {
  const today = localDateKey();
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) {
    return { date: today, tasks: starterTasks.map(makeTask) };
  }

  try {
    const parsed = JSON.parse(saved);
    if (!parsed || !Array.isArray(parsed.tasks)) {
      throw new Error("Saved checklist has an invalid format.");
    }

    const tasks = parsed.tasks
      .filter((task) => task && typeof task.id === "string" && typeof task.text === "string")
      .map((task) => ({
        id: task.id,
        text: task.text.slice(0, 100),
        done: parsed.date === today && task.done === true,
      }));

    return { date: today, tasks };
  } catch (error) {
    console.error("Could not read the saved checklist.", error);
    return { date: today, tasks: starterTasks.map(makeTask) };
  }
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    privacyNoteElement.textContent = "Just for you. Your list stays on this device.";
  } catch (error) {
    console.error("Could not save the checklist to this device.", error);
    privacyNoteElement.textContent = "Could not save your list. Check this device's browser storage.";
  }
}

function render() {
  const completed = state.tasks.filter((task) => task.done).length;
  const total = state.tasks.length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  progressCountElement.textContent = `${completed} of ${total} done`;
  progressTitleElement.textContent = total > 0 && completed === total
    ? "You showed up for yourself today"
    : "Your daily check-in";
  progressFillElement.style.width = `${percentage}%`;
  progressTrackElement.setAttribute("aria-valuenow", String(percentage));
  dateElement.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date());
  listElement.replaceChildren();

  if (total === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "Start with one small thing you want to do today. You can always add more later.";
    listElement.append(empty);
    return;
  }

  for (const task of state.tasks) {
    const row = document.createElement("li");
    row.className = `task-row${task.done ? " is-done" : ""}`;

    const toggle = document.createElement("button");
    toggle.className = "task-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-label", `${task.done ? "Mark as not done" : "Mark as done"}: ${task.text}`);
    toggle.setAttribute("aria-pressed", String(task.done));
    toggle.addEventListener("click", () => {
      task.done = !task.done;
      saveState();
      render();
    });

    const checkmark = document.createElement("span");
    checkmark.className = "checkmark";
    checkmark.setAttribute("aria-hidden", "true");
    checkmark.textContent = "✓";
    toggle.append(checkmark);

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove: ${task.text}`);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      state.tasks = state.tasks.filter((item) => item.id !== task.id);
      saveState();
      render();
    });

    row.append(toggle, text, remove);
    listElement.append(row);
  }
}

formElement.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = inputElement.value.trim();
  if (!text) return;

  state.tasks.push(makeTask(text));
  saveState();
  render();
  inputElement.value = "";
  inputElement.focus();
});

resetButton.addEventListener("click", () => {
  state.tasks = state.tasks.map((task) => ({ ...task, done: false }));
  saveState();
  render();
});

render();

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Could not register the offline app worker.", error);
    });
  });
}
