(function exposeCalendar(root) {
  const weekdays = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

  function escapeText(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n")
      .replace(/;/g, "\\;").replace(/,/g, "\\,");
  }

  function foldLine(line) {
    const encoder = new TextEncoder();
    const lines = [];
    let part = "";
    let length = 0;
    for (const char of line) {
      const bytes = encoder.encode(char).length;
      if (length + bytes > 75) {
        lines.push(part);
        part = " ";
        length = 1;
      }
      part += char;
      length += bytes;
    }
    lines.push(part);
    return lines.join("\r\n");
  }

  function localDateTime(date) {
    const part = (value) => String(value).padStart(2, "0");
    return `${date.getFullYear()}${part(date.getMonth() + 1)}${part(date.getDate())}T${part(date.getHours())}${part(date.getMinutes())}${part(date.getSeconds())}`;
  }

  function createCalendar({ id, title, start, days }) {
    if (!(start instanceof Date) || Number.isNaN(start.getTime())) throw new Error("Invalid calendar date.");
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Steady Days//Personal Planner//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${escapeText(id)}@steady-days.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${localDateTime(start)}`,
      `DTEND:${localDateTime(end)}`,
      `SUMMARY:${escapeText(title)}`,
    ];
    if (days?.length) lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${days.map((day) => weekdays[day]).join(",")}`);
    lines.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Steady Days reminder",
      "TRIGGER:-PT15M",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    );
    return `${lines.map(foldLine).join("\r\n")}\r\n`;
  }

  function nextRoutineDate(routine, now = new Date()) {
    if (!routine.days?.length || !/^\d{2}:\d{2}$/.test(routine.time || "")) {
      throw new Error("A routine needs a time and at least one day for calendar export.");
    }
    const [hour, minute] = routine.time.split(":").map(Number);
    for (let offset = 0; offset <= 7; offset += 1) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour, minute);
      if (routine.days.includes(date.getDay()) && date >= now) return date;
    }
    throw new Error("Could not find the next routine date.");
  }

  const api = { createCalendar, nextRoutineDate };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (!root.document) return;

  let state;
  let saveState;
  const form = root.document.querySelector("#upcoming-form");
  const list = root.document.querySelector("#upcoming-list");
  const status = root.document.querySelector("#status-note");

  function download(content) {
    const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "steady-days-reminder.ics";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function downloadEvent(event) {
    try {
      download(createCalendar(event));
      status.textContent = "Open the downloaded calendar file and confirm the alert in your calendar app.";
    } catch (error) {
      console.error("Could not create the calendar reminder.", error);
      status.textContent = "Could not create a calendar reminder. Check the date and time.";
    }
  }

  function render() {
    list.replaceChildren();
    const items = state.upcoming.slice().sort((a, b) => (
      Number(a.done) - Number(b.done) || `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
    ));
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No appointments or bills added yet.";
      list.append(empty);
      return;
    }
    for (const item of items) {
      const card = document.createElement("article");
      card.className = "upcoming-card";
      const details = document.createElement("div");
      const title = document.createElement("h3");
      title.textContent = item.title;
      const when = document.createElement("p");
      const start = new Date(`${item.date}T${item.time}:00`);
      when.textContent = `${item.category === "bill" ? "Bill" : item.category === "appointment" ? "Appointment" : "Other"} · ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(start)}${item.done ? " · Done" : start < new Date() ? " · Past due" : ""}`;
      details.append(title, when);
      const actions = document.createElement("div");
      actions.className = "upcoming-actions";
      const done = document.createElement("button");
      done.type = "button";
      done.className = "secondary-button compact-button";
      done.textContent = item.done ? "Reopen" : "Mark done";
      done.setAttribute("aria-label", `${item.done ? "Reopen" : "Mark done"}: ${item.title}`);
      done.addEventListener("click", () => {
        item.done = !item.done;
        saveState();
        render();
      });
      const calendar = document.createElement("button");
      calendar.type = "button";
      calendar.className = "secondary-button compact-button";
      calendar.textContent = "Phone calendar";
      calendar.setAttribute("aria-label", `Add ${item.title} to phone calendar`);
      calendar.addEventListener("click", () => downloadEvent({ id: item.id, title: item.title, start }));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-routine";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove: ${item.title}`);
      remove.addEventListener("click", () => {
        state.upcoming = state.upcoming.filter((entry) => entry.id !== item.id);
        saveState();
        render();
      });
      actions.append(done, calendar, remove);
      card.append(details, actions);
      list.append(card);
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = form.elements.title.value.trim();
    if (!title) {
      form.elements.title.setCustomValidity("Enter a name for this item.");
      form.elements.title.reportValidity();
      return;
    }
    state.upcoming.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title,
      category: form.elements.category.value,
      date: form.elements.date.value,
      time: form.elements.time.value,
      done: false,
    });
    saveState();
    form.reset();
    render();
  });
  form.elements.title.addEventListener("input", () => form.elements.title.setCustomValidity(""));

  api.initialize = (nextState, save) => {
    state = nextState;
    saveState = save;
    render();
  };
  api.downloadRoutine = (routine) => {
    try {
      downloadEvent({ id: routine.id, title: routine.title, start: nextRoutineDate(routine), days: routine.days });
    } catch (error) {
      console.error("Could not schedule the routine in a calendar.", error);
      status.textContent = "Could not create a reminder. Set a time and repeat days for this routine.";
    }
  };
  root.SteadyDaysCalendar = api;
}(typeof globalThis === "undefined" ? this : globalThis));
