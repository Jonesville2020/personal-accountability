const test = require("node:test");
const assert = require("node:assert/strict");
const { createCalendar, nextRoutineDate } = require("../calendar.js");

test("calendar export escapes text, folds UTF-8 lines and includes a phone alert", () => {
  const content = createCalendar({
    id: "123",
    title: `Kids, school; check\\in\n${"é".repeat(80)}`,
    start: new Date(2026, 11, 1, 9, 0),
  });
  assert.match(content, /SUMMARY:Kids\\, school\\; check\\\\in\\n/);
  assert.match(content, /DTSTART:20261201T090000\r\n/);
  assert.match(content, /TRIGGER:-PT15M\r\n/);
  assert.ok(content.split("\r\n").every((line) => Buffer.byteLength(line) <= 75));
});

test("recurring routine starts on its next scheduled day and repeats on selected days", () => {
  const routine = { time: "20:00", days: [0, 1, 2, 3] };
  const next = nextRoutineDate(routine, new Date(2026, 10, 30, 21, 0));
  assert.equal(next.getDate(), 1);
  const calendar = createCalendar({ id: "routine", title: "Work prep", start: next, days: routine.days });
  assert.match(calendar, /DTSTART:20261201T200000/);
  assert.match(calendar, /RRULE:FREQ=WEEKLY;BYDAY=SU,MO,TU,WE/);
});
