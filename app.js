const Planner = window.SteadyDaysPlanner;
const STORAGE_KEY = "steady-days-planner-v2";
const LEGACY_STORAGE_KEY = "tiny-wins-checklist-v1";
const WEEKDAYS = Planner.WEEKDAYS;
const CATEGORY_LABELS = {
  work: "Work prep",
  family: "Family",
  health: "Health",
  cleaning: "Cleaning",
  home: "Home",
  personal: "Personal",
};

const elements = {
  todayLabel: document.querySelector("#today-label"),
  holidayNotice: document.querySelector("#holiday-notice"),
  vacationNotice: document.querySelector("#vacation-notice"),
  nextHoliday: document.querySelector("#next-holiday"),
  workCard: document.querySelector("#work-card"),
  workCardTitle: document.querySelector("#work-card-title"),
  progressTitle: document.querySelector("#progress-title"),
  progressCount: document.querySelector("#progress-count"),
  progressTrack: document.querySelector("#progress-track"),
  progressFill: document.querySelector("#progress-fill"),
  taskList: document.querySelector("#task-list"),
  statusNote: document.querySelector("#status-note"),
  resetButton: document.querySelector("#reset-button"),
  routineList: document.querySelector("#routine-list"),
  newRoutineForm: document.querySelector("#new-routine-form"),
  vacationForm: document.querySelector("#vacation-form"),
  vacationList: document.querySelector("#vacation-list"),
  vacationName: document.querySelector("#vacation-name"),
  vacationStart: document.querySelector("#vacation-start"),
  vacationEnd: document.querySelector("#vacation-end"),
};

const starterRoutineTemplates = [
  { title: "Lay out clothes for tomorrow", days: [0, 1, 2, 3], category: "work", skipOnVacation: true, skipOnHoliday: true },
  { title: "Pack food and water for work", days: [0, 1, 2, 3], category: "work", skipOnVacation: true, skipOnHoliday: true },
  { title: "Get work bag and essentials ready", days: [0, 1, 2, 3], category: "work", skipOnVacation: true, skipOnHoliday: true },
  { title: "Make time for family", days: [0, 1, 2, 3, 4, 5, 6], category: "family", skipOnVacation: false, skipOnHoliday: false },
  { title: "Take my wife to the gym", days: [1, 3, 5], category: "family", skipOnVacation: true, skipOnHoliday: false },
];

const cleaningRoutineTemplates = [
  { title: "10-minute kitchen reset", days: [0], category: "cleaning" },
  { title: "10-minute bathroom 1 reset", days: [1], category: "cleaning" },
  { title: "10-minute living room 1 reset", days: [2], category: "cleaning" },
  { title: "10-minute bedroom reset", days: [3], category: "cleaning" },
  { title: "10-minute loft reset", days: [4], category: "cleaning" },
  { title: "10-minute bathroom 2 reset", days: [5], category: "cleaning" },
  { title: "10-minute living room 2 reset", days: [6], category: "cleaning" },
].map((routine) => ({ ...routine, skipOnVacation: true, skipOnHoliday: true }));

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function createRoutine(template) {
  return {
    id: makeId(),
    title: template.title,
    days: [...template.days],
    category: template.category,
    skipOnVacation: template.skipOnVacation,
    skipOnHoliday: template.skipOnHoliday,
  };
}

function starterRoutines() {
  return [...starterRoutineTemplates, ...cleaningRoutineTemplates].map(createRoutine);
}

function migrateLegacyTasks(saved) {
  const today = Planner.dateKey();
  const starterExamples = new Set([
    "Drink a glass of water",
    "Choose one important thing to focus on",
    "Take five minutes to move or get some fresh air",
  ]);
  const oldTasks = Array.isArray(saved?.tasks) ? saved.tasks : [];
  const customTasks = oldTasks.filter((task) => (
    task && typeof task.text === "string" && !starterExamples.has(task.text)
  ));
  const routines = starterRoutines();
  const completed = [];

  for (const task of customTasks) {
    const routine = createRoutine({
      title: task.text.slice(0, 100),
      days: [0, 1, 2, 3, 4, 5, 6],
      category: "personal",
      skipOnVacation: false,
      skipOnHoliday: false,
    });
    routines.push(routine);
    if (saved.date === today && task.done) completed.push(routine.id);
  }

  return { version: 2, routines, vacations: [], completions: { [today]: completed } };
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.version === 2 && Array.isArray(parsed.routines) && Array.isArray(parsed.vacations)) {
        return {
          version: 2,
          routines: parsed.routines,
          vacations: parsed.vacations,
          completions: parsed.completions && typeof parsed.completions === "object" ? parsed.completions : {},
        };
      }
      throw new Error("Saved routine planner has an invalid format.");
    }

    const oldState = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (oldState) return migrateLegacyTasks(JSON.parse(oldState));
  } catch (error) {
    console.error("Could not read saved planner data.", error);
    elements.statusNote.textContent = "Could not read saved data. Your new changes may not be retained.";
  }

  return { version: 2, routines: starterRoutines(), vacations: [], completions: {} };
}

let state = loadState();

function saveState() {
  const today = Planner.dateKey();
  for (const key of Object.keys(state.completions)) {
    if (key < today && key < shiftDateKey(today, -45)) delete state.completions[key];
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    elements.statusNote.textContent = "Saved on this device only.";
  } catch (error) {
    console.error("Could not save planner data on this device.", error);
    elements.statusNote.textContent = "Could not save your changes. Check this device's browser storage.";
  }
}

function shiftDateKey(key, amount) {
  const date = Planner.dateFromKey(key);
  date.setDate(date.getDate() + amount);
  return Planner.dateKey(date);
}

function formatDate(key, options = { weekday: "short", month: "short", day: "numeric" }) {
  return new Intl.DateTimeFormat(undefined, options).format(Planner.dateFromKey(key));
}

function getTodayContext() {
  const today = new Date();
  const holidays = Planner.holidaysAround(today);
  const holiday = Planner.getHoliday(today, holidays);
  const vacation = Planner.getActiveVacation(state.vacations, today);
  return { today, holiday, vacation, holidays };
}

function renderToday() {
  const { today, holiday, vacation, holidays } = getTodayContext();
  const todayKey = Planner.dateKey(today);
  const completions = new Set(state.completions[todayKey] || []);
  const dueRoutines = state.routines.filter((routine) => (
    Planner.isRoutineDue(routine, today, holiday, vacation)
  ));
  const completedCount = dueRoutines.filter((routine) => completions.has(routine.id)).length;
  const percent = dueRoutines.length === 0 ? 0 : Math.round((completedCount / dueRoutines.length) * 100);
  const holidayForWork = holiday && today.getDay() >= 1 && today.getDay() <= 4;

  elements.todayLabel.textContent = formatDate(todayKey, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  elements.holidayNotice.hidden = !holiday;
  elements.holidayNotice.textContent = holiday ? `${holiday.name} · Nevada holiday calendar` : "";
  elements.vacationNotice.hidden = !vacation;
  elements.vacationNotice.textContent = vacation ? `${vacation.name} · time away` : "";

  const nextHoliday = holidays.find((item) => item.date > todayKey);
  elements.nextHoliday.textContent = nextHoliday
    ? `Next Nevada holiday: ${nextHoliday.name} · ${formatDate(nextHoliday.date)}`
    : "";
  elements.workCard.hidden = today.getDay() < 1 || today.getDay() > 4 || Boolean(vacation);
  elements.workCardTitle.textContent = holidayForWork
    ? "Usual workday — confirm your holiday schedule"
    : "Your usual workday · Monday–Thursday";

  elements.progressCount.textContent = `${completedCount} of ${dueRoutines.length} done`;
  elements.progressTitle.textContent = dueRoutines.length > 0 && completedCount === dueRoutines.length
    ? "You took care of what matters today"
    : "Today's plan";
  elements.progressFill.style.width = `${percent}%`;
  elements.progressTrack.setAttribute("aria-valuenow", String(percent));
  elements.taskList.replaceChildren();

  if (dueRoutines.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = vacation
      ? "Your paused routines are taking a break, too. Enjoy your time away."
      : "Nothing scheduled. Take the breathing room, or add a routine on the Routines tab.";
    elements.taskList.append(empty);
    return;
  }

  for (const routine of dueRoutines) {
    const row = document.createElement("li");
    row.className = `task-row${completions.has(routine.id) ? " is-done" : ""}`;

    const toggle = document.createElement("button");
    toggle.className = "task-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-label", `${completions.has(routine.id) ? "Mark as not done" : "Mark as done"}: ${routine.title}`);
    toggle.setAttribute("aria-pressed", String(completions.has(routine.id)));
    toggle.addEventListener("click", () => {
      const current = new Set(state.completions[todayKey] || []);
      if (current.has(routine.id)) current.delete(routine.id);
      else current.add(routine.id);
      state.completions[todayKey] = [...current];
      saveState();
      renderToday();
    });

    const checkmark = document.createElement("span");
    checkmark.className = "checkmark";
    checkmark.setAttribute("aria-hidden", "true");
    checkmark.textContent = "✓";
    toggle.append(checkmark);

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = routine.title;

    const category = document.createElement("span");
    category.className = `category-tag category-${routine.category}`;
    category.textContent = CATEGORY_LABELS[routine.category] || "Personal";

    row.append(toggle, text, category);
    elements.taskList.append(row);
  }
}

function makeDayPicker(selectedDays) {
  const fieldset = document.createElement("fieldset");
  fieldset.className = "day-picker";
  const legend = document.createElement("legend");
  legend.textContent = "Repeat on";
  fieldset.append(legend);

  const options = document.createElement("div");
  options.className = "day-options";
  for (const day of WEEKDAYS) {
    const label = document.createElement("label");
    label.className = "day-option";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = "days";
    input.value = String(day.value);
    input.checked = selectedDays.includes(day.value);
    input.setAttribute("aria-label", day.full);
    const shortName = document.createElement("span");
    shortName.textContent = day.short;
    label.append(input, shortName);
    options.append(label);
  }
  fieldset.append(options);
  return fieldset;
}

function makeRoutineForm(routine = null, onCancel = null) {
  const form = document.createElement("form");
  form.className = routine ? "routine-editor" : "routine-editor new-routine-form";
  const titleLabel = document.createElement("label");
  titleLabel.className = "field-label";
  titleLabel.innerHTML = "<span>Routine</span>";
  const titleInput = document.createElement("input");
  titleInput.name = "title";
  titleInput.maxLength = 100;
  titleInput.placeholder = "e.g. Pack lunch for work";
  titleInput.value = routine?.title || "";
  titleInput.required = true;
  titleLabel.append(titleInput);

  const categoryLabel = document.createElement("label");
  categoryLabel.className = "field-label";
  categoryLabel.innerHTML = "<span>Part of life</span>";
  const category = document.createElement("select");
  category.name = "category";
  for (const [value, label] of Object.entries(CATEGORY_LABELS)) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    category.append(option);
  }
  category.value = routine?.category || "personal";
  categoryLabel.append(category);

  const days = makeDayPicker(routine?.days || []);
  const pauseOptions = document.createElement("div");
  pauseOptions.className = "pause-options";
  pauseOptions.append(
    makeCheckbox("skipOnVacation", "Pause on vacation", routine?.skipOnVacation ?? true),
    makeCheckbox("skipOnHoliday", "Pause on Nevada holidays", routine?.skipOnHoliday ?? false),
  );

  const actions = document.createElement("div");
  actions.className = "form-actions";
  const save = document.createElement("button");
  save.className = "primary-button";
  save.type = "submit";
  save.textContent = routine ? "Save changes" : "Add routine";
  actions.append(save);
  if (onCancel) {
    const cancel = document.createElement("button");
    cancel.className = "secondary-button";
    cancel.type = "button";
    cancel.textContent = "Cancel";
    cancel.addEventListener("click", onCancel);
    actions.append(cancel);
  }

  form.append(titleLabel, categoryLabel, days, pauseOptions, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const selected = [...form.querySelectorAll('input[name="days"]:checked')]
      .map((input) => Number(input.value));
    if (selected.length === 0) {
      form.querySelector(".day-picker").classList.add("has-error");
      form.querySelector(".day-picker legend").textContent = "Choose at least one day";
      return;
    }

    const updated = {
      id: routine?.id || makeId(),
      title: titleInput.value.trim(),
      days: selected,
      category: category.value,
      skipOnVacation: form.elements.skipOnVacation.checked,
      skipOnHoliday: form.elements.skipOnHoliday.checked,
    };
    if (!updated.title) return;

    if (routine) {
      state.routines = state.routines.map((item) => item.id === routine.id ? updated : item);
    } else {
      state.routines.push(updated);
    }
    saveState();
    renderRoutines();
    renderToday();
  });
  return form;
}

function makeCheckbox(name, text, checked) {
  const label = document.createElement("label");
  label.className = "pause-option";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.name = name;
  input.checked = checked;
  const labelText = document.createElement("span");
  labelText.textContent = text;
  label.append(input, labelText);
  return label;
}

function renderRoutines() {
  elements.newRoutineForm.replaceWith(makeRoutineForm());
  const newForm = document.querySelector("#routines-view .routine-editor");
  newForm.id = "new-routine-form";
  elements.newRoutineForm = newForm;
  elements.routineList.replaceChildren();

  if (state.routines.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No routines yet. Add one above to get started.";
    elements.routineList.append(empty);
    return;
  }

  for (const routine of state.routines) {
    const card = document.createElement("article");
    card.className = "routine-card";

    const top = document.createElement("div");
    top.className = "routine-card-top";
    const description = document.createElement("div");
    description.className = "routine-description";
    const title = document.createElement("h3");
    title.textContent = routine.title;
    const schedule = document.createElement("p");
    schedule.textContent = routine.days
      .slice()
      .sort((a, b) => a - b)
      .map((value) => WEEKDAYS[value]?.short)
      .filter(Boolean)
      .join(", ");
    description.append(title, schedule);

    const category = document.createElement("span");
    category.className = `category-tag category-${routine.category}`;
    category.textContent = CATEGORY_LABELS[routine.category] || "Personal";
    top.append(description, category);

    const flags = document.createElement("div");
    flags.className = "routine-flags";
    if (routine.skipOnVacation) flags.append(makeFlag("Pause on vacation"));
    if (routine.skipOnHoliday) flags.append(makeFlag("Pause on holidays"));

    const actions = document.createElement("div");
    actions.className = "routine-actions";
    const edit = document.createElement("button");
    edit.className = "secondary-button compact-button";
    edit.type = "button";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => {
      const priorEditor = card.querySelector(".routine-editor");
      if (priorEditor) {
        priorEditor.remove();
        edit.textContent = "Edit";
        return;
      }
      edit.textContent = "Close editor";
      card.append(makeRoutineForm(routine, () => {
        card.querySelector(".routine-editor")?.remove();
        edit.textContent = "Edit";
      }));
    });

    const remove = document.createElement("button");
    remove.className = "delete-routine";
    remove.type = "button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove routine: ${routine.title}`);
    remove.addEventListener("click", () => {
      state.routines = state.routines.filter((item) => item.id !== routine.id);
      for (const ids of Object.values(state.completions)) {
        const index = ids.indexOf(routine.id);
        if (index >= 0) ids.splice(index, 1);
      }
      saveState();
      renderRoutines();
      renderToday();
    });
    actions.append(edit, remove);
    card.append(top, flags, actions);
    elements.routineList.append(card);
  }
}

function makeFlag(text) {
  const flag = document.createElement("span");
  flag.className = "routine-flag";
  flag.textContent = text;
  return flag;
}

function renderVacations() {
  elements.vacationList.replaceChildren();
  const vacations = state.vacations.slice().sort((a, b) => a.start.localeCompare(b.start));
  if (vacations.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No time away planned. Add dates whenever you have them.";
    elements.vacationList.append(empty);
    return;
  }

  for (const vacation of vacations) {
    const card = document.createElement("article");
    card.className = "vacation-card";
    const details = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = vacation.name;
    const dates = document.createElement("p");
    dates.textContent = vacation.start === vacation.end
      ? formatDate(vacation.start, { month: "long", day: "numeric", year: "numeric" })
      : `${formatDate(vacation.start, { month: "long", day: "numeric", year: "numeric" })} – ${formatDate(vacation.end, { month: "long", day: "numeric", year: "numeric" })}`;
    details.append(title, dates);
    const remove = document.createElement("button");
    remove.className = "delete-routine";
    remove.type = "button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove time away: ${vacation.name}`);
    remove.addEventListener("click", () => {
      state.vacations = state.vacations.filter((item) => item.id !== vacation.id);
      saveState();
      renderVacations();
      renderToday();
    });
    card.append(details, remove);
    elements.vacationList.append(card);
  }
}

elements.newRoutineForm = makeRoutineForm();
document.querySelector("#new-routine-form").replaceWith(elements.newRoutineForm);
elements.newRoutineForm.id = "new-routine-form";

elements.vacationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const start = elements.vacationStart.value;
  const end = elements.vacationEnd.value;
  if (!start || !end || end < start) {
    elements.vacationEnd.setCustomValidity("The end date must be on or after the start date.");
    elements.vacationEnd.reportValidity();
    return;
  }
  elements.vacationEnd.setCustomValidity("");
  state.vacations.push({
    id: makeId(),
    name: elements.vacationName.value.trim() || "Time away",
    start,
    end,
  });
  saveState();
  renderVacations();
  renderToday();
  elements.vacationForm.reset();
});

elements.vacationStart.addEventListener("input", () => elements.vacationEnd.setCustomValidity(""));
elements.vacationEnd.addEventListener("input", () => elements.vacationEnd.setCustomValidity(""));
elements.resetButton.addEventListener("click", () => {
  state.completions[Planner.dateKey()] = [];
  saveState();
  renderToday();
});

for (const tab of document.querySelectorAll(".view-tab")) {
  tab.addEventListener("click", () => {
    for (const otherTab of document.querySelectorAll(".view-tab")) {
      const selected = otherTab === tab;
      otherTab.classList.toggle("is-active", selected);
      if (selected) otherTab.setAttribute("aria-current", "page");
      else otherTab.removeAttribute("aria-current");
    }
    for (const panel of document.querySelectorAll(".view-panel")) {
      panel.hidden = panel.id !== `${tab.dataset.view}-view`;
    }
  });
}

renderToday();
renderRoutines();
renderVacations();
saveState();

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Could not register the offline app worker.", error);
    });
  });
}
