const test = require("node:test");
const assert = require("node:assert/strict");
const {
  dateFromKey,
  getActiveVacation,
  getHoliday,
  getNevadaHolidays,
  isRoutineDue,
  getRoutineDeadline,
  getRoutineStatus,
} = require("../planner.js");

test("Nevada calendar includes observed federal and Nevada-specific holidays", () => {
  const holidays = getNevadaHolidays(2026);
  const dates = Object.fromEntries(holidays.map(({ name, date }) => [name, date]));

  assert.equal(dates["Independence Day"], "2026-07-03");
  assert.equal(dates["Nevada Day"], "2026-10-30");
  assert.equal(dates["Thanksgiving"], "2026-11-26");
  assert.equal(dates["Family Day"], "2026-11-27");
  assert.equal(getHoliday(dateFromKey("2026-11-27"), holidays).name, "Family Day");
});

test("vacation dates include both their start and end dates", () => {
  const vacation = { name: "Trip", start: "2026-12-24", end: "2026-12-28" };

  assert.equal(getActiveVacation([vacation], dateFromKey("2026-12-24")), vacation);
  assert.equal(getActiveVacation([vacation], dateFromKey("2026-12-28")), vacation);
  assert.equal(getActiveVacation([vacation], dateFromKey("2026-12-29")), null);
});

test("routine schedule respects weekday, holiday, and vacation pause rules", () => {
  const monday = dateFromKey("2026-11-23");
  const thanksgiving = dateFromKey("2026-11-26");
  const routine = {
    days: [1, 4],
    skipOnHoliday: true,
    skipOnVacation: true,
  };
  const holiday = getHoliday(thanksgiving, getNevadaHolidays(2026));
  const vacation = { start: "2026-11-23", end: "2026-11-23" };

  assert.equal(isRoutineDue(routine, monday, null, null), true);
  assert.equal(isRoutineDue(routine, monday, null, vacation), false);
  assert.equal(isRoutineDue(routine, thanksgiving, holiday, null), false);
});

test("routine deadlines distinguish upcoming, due, and overdue check-ins", () => {
  const date = dateFromKey("2026-11-30");
  const routine = { time: "20:00" };

  assert.equal(getRoutineDeadline(routine, date).getHours(), 20);
  assert.equal(getRoutineStatus(routine, date, false, new Date(2026, 10, 30, 19, 59)), "upcoming");
  assert.equal(getRoutineStatus(routine, date, false, new Date(2026, 10, 30, 20, 0)), "due");
  assert.equal(getRoutineStatus(routine, date, false, new Date(2026, 10, 30, 20, 30)), "overdue");
  assert.equal(getRoutineStatus(routine, date, true, new Date(2026, 10, 30, 21, 0)), "done");
});
