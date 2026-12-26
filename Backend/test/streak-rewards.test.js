const test = require("node:test");
const assert = require("node:assert/strict");
const {
  DAILY_LOGIN_XP,
  STREAK_MILESTONE_BONUSES,
  nextLoginStreak,
  loginRewardForStreak,
} = require("../src/modules/auth/streak-rewards");

test("a daily visit advances the streak and one missed UTC date is recoverable", () => {
  assert.deepEqual(nextLoginStreak({ currentStreak: 0, daysSinceLastVisit: null }), {
    streak: 1,
    recoveredFromGap: false,
    reset: false,
  });
  assert.deepEqual(nextLoginStreak({ currentStreak: 4, daysSinceLastVisit: 1 }), {
    streak: 5,
    recoveredFromGap: false,
    reset: false,
  });
  assert.deepEqual(nextLoginStreak({ currentStreak: 4, daysSinceLastVisit: 2 }), {
    streak: 5,
    recoveredFromGap: true,
    reset: false,
  });
});

test("two missed UTC dates reset the next streak to day one", () => {
  assert.deepEqual(nextLoginStreak({ currentStreak: 18, daysSinceLastVisit: 3 }), {
    streak: 1,
    recoveredFromGap: false,
    reset: true,
  });
});

test("daily and milestone XP awards are explicit and cumulative", () => {
  assert.equal(DAILY_LOGIN_XP, 10);
  assert.deepEqual(STREAK_MILESTONE_BONUSES, { 7: 50, 14: 100, 30: 300, 60: 600, 100: 1000 });
  assert.deepEqual(loginRewardForStreak(1), {
    dailyXp: 10,
    streakBonusXp: 0,
    totalXp: 10,
    currentStreak: 1,
    milestoneDays: null,
  });
  assert.equal(loginRewardForStreak(7).totalXp, 60);
  assert.equal(loginRewardForStreak(7).milestoneDays, 7);
  assert.equal(loginRewardForStreak(8).totalXp, 10);
});
