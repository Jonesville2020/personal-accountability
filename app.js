const Planner = window.SteadyDaysPlanner;
const STORAGE_KEY = "steady-days-planner-v3";
const PREVIOUS_STORAGE_KEY = "steady-days-planner-v2";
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
  activityList: document.querySelector("#activity-list"),
  resetButton: document.querySelector("#reset-button"),
  enableNotifications: document.querySelector("#enable-notifications"),
  reminderStatus: document.querySelector("#reminder-status"),
  routineList: document.querySelector("#routine-list"),
  newRoutineForm: document.querySelector("#new-routine-form"),
  vacationForm: document.querySelector("#vacation-form"),
  vacationList: document.querySelector("#vacation-list"),
  vacationName: document.querySelector("#vacation-name"),
  vacationStart: document.querySelector("#vacation-start"),
  vacationEnd: document.querySelector("#vacation-end"),
};

const starterRoutineTemplates = [
  { title: "Lay out clothes for tomorrow", days: [0, 1, 2, 3], time: "20:00", category: "work", skipOnVacation: true, skipOnHoliday: true },
  { title: "Pack food and water for work", days: [0, 1, 2, 3], time: "20:00", category: "work", skipOnVacation: true, skipOnHoliday: true },
  { title: "Get work bag and essentials ready", days: [0, 1, 2, 3], time: "20:00", category: "work", skipOnVacation: true, skipOnHoliday: true },
  { title: "Make time for family", days: [0, 1, 2, 3, 4, 5, 6], time: "19:00", category: "family", skipOnVacation: false, skipOnHoliday: false },
  { title: "Take my wife to the gym", days: [1, 3, 5], time: "17:30", category: "family", skipOnVacation: true, skipOnHoliday: false },
];

const cleaningRoutineTemplates = [
  { title: "10-minute kitchen reset", days: [0], time: "18:00", category: "cleaning" },
  { title: "10-minute bathroom 1 reset", days: [1], time: "18:00", category: "cleaning" },
  { title: "10-minute living room 1 reset", days: [2], time: "18:00", category: "cleaning" },
  { title: "10-minute bedroom reset", days: [3], time: "18:00", category: "cleaning" },
  { title: "10-minute loft reset", days: [4], time: "18:00", category: "cleaning" },
  { title: "10-minute bathroom 2 reset", days: [5], time: "10:00", category: "cleaning" },
  { title: "10-minute living room 2 reset", days: [6], time: "10:00", category: "cleaning" },
].map((routine) => ({ ...routine, skipOnVacation: true, skipOnHoliday: true }));

const resetRoutineTemplates = [
  { title: "Check tomorrow's calendar and family needs", days: [0, 1, 2, 3], time: "20:00", category: "family", skipOnVacation: true },
  { title: "Quick kitchen reset", days: [0, 1, 2, 3, 4, 5, 6], time: "19:30", category: "cleaning", skipOnVacation: true },
  { title: "Plan meals and check pantry before shopping", days: [5], time: "10:00", category: "home", skipOnVacation: true },
  { title: "Do laundry and check kids' clothes for fit and shortages", days: [5], time: "10:00", category: "family", skipOnVacation: true },
  { title: "Review appointments, school needs and upcoming bills", days: [5], time: "10:00", category: "home", skipOnVacation: false },
  { title: "Take out trash and recycling", days: [5], time: "10:00", category: "home", skipOnVacation: true },
  { title: "Declutter a little or prepare a donation", days: [5], time: "10:00", category: "home", skipOnVacation: true },
].map((routine) => ({ ...routine, skipOnHoliday: false }));

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function createRoutine(template) {
  return {
    id: makeId(),
    title: template.title,
    days: [...template.days],
    time: template.time || "18:00",
    category: template.category,
    skipOnVacation: template.skipOnVacation,
    skipOnHoliday: template.skipOnHoliday,
  };
}

function starterRoutines() {
  return [...starterRoutineTemplates, ...cleaningRoutineTemplates].map(createRoutine);
}

function defaultRoutineTime(routine) {
  if (routine.category === "work") return "20:00";
  if (routine.title?.toLowerCase().includes("gym")) return "17:30";
  if (routine.category === "family") return "19:00";
  return "18:00";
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
      time: "18:00",
      category: "personal",
      skipOnVacation: false,
      skipOnHoliday: false,
    });
    routines.push(routine);
    if (saved.date === today && task.done) completed.push(routine.id);
  }

  return {
    version: 3,
    routines,
    vacations: [],
    completions: { [today]: completed },
    completionLogs: [],
    notified: {},
    snoozes: {},
    inventory: [],
    shoppingList: [],
    donationPile: [],
  };
}

function upgradeVersionTwo(parsed) {
  return {
    version: 3,
    routines: parsed.routines.map((routine) => ({
      ...routine,
      time: routine.time || defaultRoutineTime(routine),
    })),
    vacations: parsed.vacations,
    completions: parsed.completions && typeof parsed.completions === "object" ? parsed.completions : {},
    completionLogs: [],
    notified: {},
    snoozes: {},
    inventory: [],
    shoppingList: [],
    donationPile: [],
  };
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.version === 3 && Array.isArray(parsed.routines) && Array.isArray(parsed.vacations)) {
        return {
          version: 3,
          routines: parsed.routines,
          vacations: parsed.vacations,
          completions: parsed.completions && typeof parsed.completions === "object" ? parsed.completions : {},
          completionLogs: Array.isArray(parsed.completionLogs) ? parsed.completionLogs : [],
          notified: parsed.notified && typeof parsed.notified === "object" ? parsed.notified : {},
          snoozes: parsed.snoozes && typeof parsed.snoozes === "object" ? parsed.snoozes : {},
          inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
          shoppingList: Array.isArray(parsed.shoppingList) ? parsed.shoppingList : [],
          donationPile: Array.isArray(parsed.donationPile) ? parsed.donationPile : [],
          upcoming: Array.isArray(parsed.upcoming) ? parsed.upcoming : [],
          resetRoutinesAdded: parsed.resetRoutinesAdded === true,
        };
      }
      throw new Error("Saved life planner has an invalid format.");
    }

    const previousState = localStorage.getItem(PREVIOUS_STORAGE_KEY);
    if (previousState) {
      const parsed = JSON.parse(previousState);
      if (parsed?.version === 2 && Array.isArray(parsed.routines) && Array.isArray(parsed.vacations)) {
        return upgradeVersionTwo(parsed);
      }
    }

    const oldState = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (oldState) return migrateLegacyTasks(JSON.parse(oldState));
  } catch (error) {
    console.error("Could not read saved planner data.", error);
    elements.statusNote.textContent = "Could not read saved data. Your new changes may not be retained.";
  }

  return {
    version: 3,
    routines: starterRoutines(),
    vacations: [],
    completions: {},
    completionLogs: [],
    notified: {},
    snoozes: {},
    inventory: [],
    shoppingList: [],
    donationPile: [],
  };
}

let state = loadState();
if (!state.resetRoutinesAdded) {
  state.routines.push(...resetRoutineTemplates.map(createRoutine));
  state.resetRoutinesAdded = true;
}
if (!state.upcoming) state.upcoming = [];

function saveState() {
  const today = Planner.dateKey();
  for (const key of Object.keys(state.completions)) {
    if (key < today && key < shiftDateKey(today, -45)) delete state.completions[key];
  }
  const cutoff = shiftDateKey(today, -60);
  state.completionLogs = state.completionLogs.filter((entry) => entry.date >= cutoff);
  for (const key of Object.keys(state.notified)) {
    if (key < cutoff) delete state.notified[key];
  }
  for (const key of Object.keys(state.snoozes)) {
    if (!key.startsWith(`${today}:`)) delete state.snoozes[key];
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

function formatTime(date) {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
}

function currentCompletionTime(routineId, dateKey) {
  const entry = state.completionLogs.slice().reverse().find((log) => (
    log.routineId === routineId && log.date === dateKey
  ));
  return entry?.action === "done" ? formatTime(new Date(entry.at)) : "";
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
  const dueRoutines = state.routines
    .filter((routine) => Planner.isRoutineDue(routine, today, holiday, vacation))
    .sort((a, b) => (a.time || "").localeCompare(b.time || ""));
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
    renderActivity();
    return;
  }

  for (const routine of dueRoutines) {
    const completed = completions.has(routine.id);
    const status = Planner.getRoutineStatus(routine, today, completed);
    const row = document.createElement("li");
    row.className = `task-row${completed ? " is-done" : ""}${status === "overdue" ? " is-overdue" : ""}`;

    const toggle = document.createElement("button");
    toggle.className = "task-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-label", `${completed ? "Mark as not done" : "Mark as done"}: ${routine.title}`);
    toggle.setAttribute("aria-pressed", String(completed));
    toggle.addEventListener("click", () => {
      const current = new Set(state.completions[todayKey] || []);
      const now = new Date();
      const action = current.has(routine.id) ? "undone" : "done";
      if (action === "undone") current.delete(routine.id);
      else current.add(routine.id);
      state.completions[todayKey] = [...current];
      state.completionLogs.push({
        routineId: routine.id,
        title: routine.title,
        date: todayKey,
        at: now.toISOString(),
        action,
      });
      delete state.snoozes[`${todayKey}:${routine.id}`];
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

    const details = document.createElement("span");
    details.className = "task-details";
    details.append(document.createTextNode(routine.time ? formatTime(new Date(`${todayKey}T${routine.time}:00`)) : "No set time"));
    if (completed) {
      const loggedAt = currentCompletionTime(routine.id, todayKey);
      if (loggedAt) details.append(document.createTextNode(` · Logged ${loggedAt}`));
    } else if (status === "overdue") {
      details.append(document.createTextNode(" · Still needs attention"));
    } else if (status === "due") {
      details.append(document.createTextNode(" · Due now"));
    }

    const category = document.createElement("span");
    category.className = `category-tag category-${routine.category}`;
    category.textContent = CATEGORY_LABELS[routine.category] || "Personal";

    const taskCopy = document.createElement("span");
    taskCopy.className = "task-copy";
    taskCopy.append(text, details);
    row.append(toggle, taskCopy, category);
    if (!completed && status !== "upcoming" && routine.time) {
      const snooze = document.createElement("button");
      snooze.className = "snooze-button";
      snooze.type = "button";
      snooze.textContent = "15 min";
      snooze.setAttribute("aria-label", `Remind me about ${routine.title} in 15 minutes`);
      snooze.addEventListener("click", () => {
        state.snoozes[`${todayKey}:${routine.id}`] = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        saveState();
        renderToday();
      });
      row.append(snooze);
    }
    elements.taskList.append(row);
  }

  renderActivity();
}

function renderActivity() {
  const entries = state.completionLogs
    .slice()
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);
  elements.activityList.replaceChildren();
  if (entries.length === 0) {
    const empty = document.createElement("li");
    empty.className = "activity-empty";
    empty.textContent = "Your check-in times will show here as you complete routines.";
    elements.activityList.append(empty);
    return;
  }

  for (const entry of entries) {
    const item = document.createElement("li");
    item.className = "activity-item";
    const action = entry.action === "done" ? "Completed" : "Reopened";
    const dateAndTime = `${formatDate(entry.date)} · ${formatTime(new Date(entry.at))}`;
    item.append(
      Object.assign(document.createElement("span"), { className: "activity-action", textContent: action }),
      Object.assign(document.createElement("span"), { className: "activity-text", textContent: entry.title }),
      Object.assign(document.createElement("time"), { className: "activity-time", dateTime: entry.at, textContent: dateAndTime }),
    );
    elements.activityList.append(item);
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

  const timeLabel = document.createElement("label");
  timeLabel.className = "field-label";
  timeLabel.innerHTML = "<span>Due / reminder time</span>";
  const timeInput = document.createElement("input");
  timeInput.name = "time";
  timeInput.type = "time";
  timeInput.value = routine?.time || "18:00";
  timeLabel.append(timeInput);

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

  form.append(titleLabel, timeLabel, categoryLabel, days, pauseOptions, actions);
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
      time: timeInput.value,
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
    schedule.textContent = `${routine.days
      .slice()
      .sort((a, b) => a - b)
      .map((value) => WEEKDAYS[value]?.short)
      .filter(Boolean)
      .join(", ")} · ${routine.time ? formatTime(new Date(`2000-01-01T${routine.time}:00`)) : "No set time"}`;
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
      state.completionLogs = state.completionLogs.filter((log) => log.routineId !== routine.id);
      saveState();
      renderRoutines();
      renderToday();
    });
    actions.append(edit, remove);
    if (routine.time) {
      const calendar = document.createElement("button");
      calendar.className = "secondary-button compact-button";
      calendar.type = "button";
      calendar.textContent = "Calendar";
      calendar.setAttribute("aria-label", `Add ${routine.title} to phone calendar`);
      calendar.addEventListener("click", () => {
        window.SteadyDaysCalendar.downloadRoutine(routine);
      });
      actions.insertBefore(calendar, remove);
    }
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

function updateReminderStatus() {
  if (!("Notification" in window)) {
    elements.enableNotifications.disabled = true;
    elements.enableNotifications.textContent = "Unavailable";
    elements.reminderStatus.textContent = "This browser does not support phone notifications. Due and overdue tasks still show here.";
    return;
  }

  elements.enableNotifications.disabled = Notification.permission === "granted";
  elements.enableNotifications.textContent = Notification.permission === "granted"
    ? "Alerts on"
    : Notification.permission === "denied"
      ? "Alerts blocked"
      : "Enable alerts";
  elements.reminderStatus.textContent = Notification.permission === "granted"
    ? "Due-time alerts are enabled. Keep the app open for reminders; browsers do not guarantee alarms after it is closed."
    : Notification.permission === "denied"
      ? "Notifications are blocked for this site. Allow them in your browser settings; overdue tasks will still appear here."
      : "Due alerts work while this app is open. Allow notifications for a phone alert.";
}

async function enableNotifications() {
  if (!("Notification" in window)) return;
  try {
    await Notification.requestPermission();
    updateReminderStatus();
    checkDueReminders();
  } catch (error) {
    console.error("Could not request notification permission.", error);
    elements.reminderStatus.textContent = "Could not enable notifications. Check this browser's site settings.";
  }
}

function checkDueReminders() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const { today, holiday, vacation } = getTodayContext();
  const todayKey = Planner.dateKey(today);
  const completed = new Set(state.completions[todayKey] || []);
  const now = new Date();
  let updated = false;

  for (const routine of state.routines) {
    if (completed.has(routine.id) || !Planner.isRoutineDue(routine, today, holiday, vacation)) continue;
    const deadline = Planner.getRoutineDeadline(routine, today);
    if (!deadline || deadline > now) continue;

    const snoozeKey = `${todayKey}:${routine.id}`;
    const snooze = state.snoozes[snoozeKey] ? new Date(state.snoozes[snoozeKey]) : null;
    if (snooze && snooze > now) continue;
    const reminderKey = `${snoozeKey}:${(snooze || deadline).toISOString()}`;
    if (state.notified[reminderKey]) continue;

    try {
      new Notification("Steady Days reminder", {
        body: `${routine.title} · planned for ${formatTime(deadline)}`,
        tag: `steady-days-${snoozeKey}`,
      });
      state.notified[reminderKey] = new Date().toISOString();
      updated = true;
    } catch (error) {
      console.error("Could not display a due-time notification.", error);
      elements.reminderStatus.textContent = "Could not show a notification. Due and overdue tasks remain in the checklist.";
    }
  }

  if (updated) saveState();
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
elements.enableNotifications.addEventListener("click", enableNotifications);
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
    if (tab.dataset.view === "home") window.SteadyDaysHome.render();
  });
}

renderToday();
renderRoutines();
renderVacations();
saveState();
window.SteadyDaysHome.initialize(state, saveState, Planner.dateKey(), formatDate);
window.SteadyDaysCalendar.initialize(state, saveState);
updateReminderStatus();
checkDueReminders();

const rotatePrompt = document.querySelector("#rotate-prompt");
const appShell = document.querySelector(".app-shell");
const portraitViewport = window.matchMedia("(orientation: portrait)");
const coarsePointer = window.matchMedia("(pointer: coarse)");

function updateOrientation() {
  const screenOrientation = window.screen.orientation?.type;
  const portrait = coarsePointer.matches && screenOrientation
    ? screenOrientation.startsWith("portrait")
    : portraitViewport.matches;
  const wasHidden = rotatePrompt.hidden;
  rotatePrompt.hidden = !portrait;
  appShell.inert = portrait;
  if (portrait && wasHidden) rotatePrompt.focus();
  if (!portrait && !wasHidden) document.querySelector(".view-tab.is-active")?.focus();
}

updateOrientation();
portraitViewport.addEventListener("change", updateOrientation);
coarsePointer.addEventListener("change", updateOrientation);
window.screen.orientation?.addEventListener("change", updateOrientation);

window.setInterval(() => {
  renderToday();
  checkDueReminders();
}, 30 * 1000);

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Could not register the offline app worker.", error);
    });
  });
}
