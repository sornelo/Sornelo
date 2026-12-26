const test = require("node:test");
const assert = require("node:assert/strict");
const { buildWeeklyRecap, previousUtcDates } = require("../src/modules/progress/progress-calculations");

test("weekly recap uses seven consecutive UTC dates including today", () => {
  assert.deepEqual(previousUtcDates("2026-12-26"), [
    "2026-12-20",
    "2026-12-21",
    "2026-12-22",
    "2026-12-23",
    "2026-12-24",
    "2026-12-25",
    "2026-12-26",
  ]);
});

test("weekly recap totals personal and group progress and counts active days", () => {
  const recap = buildWeeklyRecap("2026-12-26", [
    { activity_date: "2026-12-25", scheduled_habits: 3, completed_habits: 2, partial_checkins: 1 },
    { activity_date: "2026-12-24", scheduled_habits: 2, completed_habits: 1, partial_checkins: 0 },
  ], [
    { activity_date: "2026-12-25", group_completions: 2 },
    { activity_date: "2026-12-23", group_completions: 1 },
  ]);

  assert.equal(recap.scheduledHabits, 5);
  assert.equal(recap.completedHabits, 3);
  assert.equal(recap.partialCheckins, 1);
  assert.equal(recap.groupCompletions, 3);
  assert.equal(recap.activeDays, 3);
  assert.equal(recap.completionRate, 60);
  assert.equal(recap.days[5].date, "2026-12-25");
  assert.equal(recap.days[5].groupCompletions, 2);
});

test("weekly recap leaves completion rate empty when no habits were scheduled", () => {
  const recap = buildWeeklyRecap("2026-12-26");
  assert.equal(recap.activeDays, 0);
  assert.equal(recap.completionRate, null);
  assert.equal(recap.days.length, 7);
});
