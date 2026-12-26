const DAILY_LOGIN_XP = 10;
const STREAK_MILESTONE_BONUSES = Object.freeze({
  7: 50,
  14: 100,
  30: 300,
  60: 600,
  100: 1000,
});

function nextLoginStreak({ currentStreak = 0, daysSinceLastVisit = null }) {
  const safeCurrent = Math.max(0, Number(currentStreak) || 0);
  if (daysSinceLastVisit === null || daysSinceLastVisit === undefined || safeCurrent === 0) {
    return { streak: 1, recoveredFromGap: false, reset: false };
  }

  const dayGap = Number(daysSinceLastVisit);
  if (dayGap === 1 || dayGap === 2) {
    return { streak: safeCurrent + 1, recoveredFromGap: dayGap === 2, reset: false };
  }
  if (dayGap >= 3) return { streak: 1, recoveredFromGap: false, reset: true };
  return { streak: safeCurrent, recoveredFromGap: false, reset: false };
}

function loginRewardForStreak(streakValue) {
  const streak = Math.max(1, Number(streakValue) || 1);
  const streakBonusXp = STREAK_MILESTONE_BONUSES[streak] || 0;
  return {
    dailyXp: DAILY_LOGIN_XP,
    streakBonusXp,
    totalXp: DAILY_LOGIN_XP + streakBonusXp,
    currentStreak: streak,
    milestoneDays: streakBonusXp ? streak : null,
  };
}

module.exports = { DAILY_LOGIN_XP, STREAK_MILESTONE_BONUSES, nextLoginStreak, loginRewardForStreak };
