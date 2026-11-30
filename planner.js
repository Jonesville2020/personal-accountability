(function exposePlanner(root) {
  const WEEKDAYS = [
    { short: "Sun", full: "Sunday", value: 0 },
    { short: "Mon", full: "Monday", value: 1 },
    { short: "Tue", full: "Tuesday", value: 2 },
    { short: "Wed", full: "Wednesday", value: 3 },
    { short: "Thu", full: "Thursday", value: 4 },
    { short: "Fri", full: "Friday", value: 5 },
    { short: "Sat", full: "Saturday", value: 6 },
  ];

  function dateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function dateFromKey(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  }

  function nthWeekday(year, month, weekday, occurrence) {
    const first = new Date(year, month - 1, 1, 12).getDay();
    return 1 + ((weekday - first + 7) % 7) + ((occurrence - 1) * 7);
  }

  function lastWeekday(year, month, weekday) {
    const lastDate = new Date(year, month, 0, 12).getDate();
    const last = new Date(year, month - 1, lastDate, 12).getDay();
    return lastDate - ((last - weekday + 7) % 7);
  }

  function observedFixedDate(year, month, day) {
    const date = new Date(year, month - 1, day, 12);
    if (date.getDay() === 6) date.setDate(date.getDate() - 1);
    if (date.getDay() === 0) date.setDate(date.getDate() + 1);
    return date;
  }

  function getNevadaHolidays(year) {
    const holidays = [];
    const add = (name, date) => holidays.push({ name, date: dateKey(date) });
    const addNth = (name, month, weekday, occurrence) => {
      add(name, new Date(year, month - 1, nthWeekday(year, month, weekday, occurrence), 12));
    };

    add("New Year's Day", observedFixedDate(year, 1, 1));
    addNth("Martin Luther King Jr. Day", 1, 1, 3);
    addNth("Presidents' Day", 2, 1, 3);
    add("Memorial Day", new Date(year, 4, lastWeekday(year, 5, 1), 12));
    add("Juneteenth", observedFixedDate(year, 6, 19));
    add("Independence Day", observedFixedDate(year, 7, 4));
    addNth("Labor Day", 9, 1, 1);
    add("Nevada Day", new Date(year, 9, lastWeekday(year, 10, 5), 12));
    add("Veterans Day", observedFixedDate(year, 11, 11));
    addNth("Thanksgiving", 11, 4, 4);
    add("Family Day", new Date(year, 10, nthWeekday(year, 11, 4, 4) + 1, 12));
    add("Christmas Day", observedFixedDate(year, 12, 25));

    return holidays.sort((a, b) => a.date.localeCompare(b.date));
  }

  function holidaysAround(date) {
    const year = date.getFullYear();
    return [year - 1, year, year + 1]
      .flatMap(getNevadaHolidays)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  function getHoliday(date, holidays = holidaysAround(date)) {
    const key = dateKey(date);
    return holidays.find((holiday) => holiday.date === key) || null;
  }

  function getActiveVacation(vacations, date) {
    const key = dateKey(date);
    return vacations.find((vacation) => vacation.start <= key && key <= vacation.end) || null;
  }

  function isRoutineDue(routine, date, holiday, vacation) {
    if (!routine.days.includes(date.getDay())) return false;
    if (holiday && routine.skipOnHoliday) return false;
    if (vacation && routine.skipOnVacation) return false;
    return true;
  }

  function getRoutineDeadline(routine, date) {
    if (!/^\d{2}:\d{2}$/.test(routine.time || "")) return null;
    const [hours, minutes] = routine.time.split(":").map(Number);
    if (hours > 23 || minutes > 59) return null;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes);
  }

  function getRoutineStatus(routine, date, completed, now = new Date()) {
    if (completed) return "done";
    const deadline = getRoutineDeadline(routine, date);
    if (!deadline || deadline.getTime() > now.getTime()) return "upcoming";
    return now.getTime() - deadline.getTime() >= 30 * 60 * 1000 ? "overdue" : "due";
  }

  const planner = {
    WEEKDAYS,
    dateKey,
    dateFromKey,
    getNevadaHolidays,
    holidaysAround,
    getHoliday,
    getActiveVacation,
    isRoutineDue,
    getRoutineDeadline,
    getRoutineStatus,
  };

  root.SteadyDaysPlanner = planner;
  if (typeof module !== "undefined" && module.exports) module.exports = planner;
}(typeof globalThis === "undefined" ? this : globalThis));
