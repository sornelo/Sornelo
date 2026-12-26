function previousUtcDates(todayValue, count = 7) {
  const today = new Date(`${String(todayValue).slice(0, 10)}T00:00:00.000Z`);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - (count - index - 1));
    return date.toISOString().slice(0, 10);
  });
}

function buildWeeklyRecap(todayValue, personalRows = [], groupRows = []) {
  const personalByDate = new Map(personalRows.map((row) => [String(row.activity_date).slice(0, 10), row]));
  const groupByDate = new Map(groupRows.map((row) => [String(row.activity_date).slice(0, 10), row]));
  const days = previousUtcDates(todayValue).map((date) => {
    const personal = personalByDate.get(date) || {};
    const group = groupByDate.get(date) || {};
    return {
      date,
      scheduledHabits: Number(personal.scheduled_habits || 0),
      completedHabits: Number(personal.completed_habits || 0),
      partialCheckins: Number(personal.partial_checkins || 0),
      groupCompletions: Number(group.group_completions || 0),
    };
  });
  const scheduledHabits = days.reduce((total, day) => total + day.scheduledHabits, 0);
  const completedHabits = days.reduce((total, day) => total + day.completedHabits, 0);
  const partialCheckins = days.reduce((total, day) => total + day.partialCheckins, 0);
  const groupCompletions = days.reduce((total, day) => total + day.groupCompletions, 0);
  const activeDays = days.filter((day) => day.completedHabits + day.partialCheckins + day.groupCompletions > 0).length;
  return {
    period: "past 7 UTC days",
    scheduledHabits,
    completedHabits,
    partialCheckins,
    groupCompletions,
    activeDays,
    completionRate: scheduledHabits ? Math.round((completedHabits / scheduledHabits) * 100) : null,
    days,
  };
}

module.exports = { previousUtcDates, buildWeeklyRecap };
