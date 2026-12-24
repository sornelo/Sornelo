import React from 'react';
import './stylesheet/WeeklyHabits.css';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dayScore(date, habits, logs) {
  const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const dayHabits = habits.filter((habit) => !habit.plannedFor || habit.plannedFor === dateKey);
  const totalPoints = dayHabits.reduce((total, habit) => total + habit.weight, 0);
  if (!totalPoints) return 0;
  const dayLogs = logs.filter((entry) => entry.date === dateKey);
  const score = dayHabits.reduce((total, habit) => {
    const entry = dayLogs.find((item) => item.habitId === habit.id);
    if (!entry) return total;
    const completion = entry.status === 'done' || entry.status === 'avoided' ? 1 : entry.status === 'partial' || entry.status === 'slipped' ? 0.5 : 0;
    return total + habit.weight * completion;
  }, 0);
  return Math.round((score / totalPoints) * 100);
}

export default function WeeklyHabits({ habits, logs, days, range, onPrevious, onNext }) {
  const dailyScores = days.map((date) => dayScore(date, habits, logs));
  const average = dailyScores.length ? Math.round(dailyScores.reduce((total, value) => total + value, 0) / dailyScores.length) : 0;
  const currentWeek = days.some((date) => {
    const now = new Date();
    return date.toDateString() === now.toDateString();
  });

  return (
    <section className="sornelo-week-view" aria-label="Weekly habit summary">
      <div className="sornelo-week-range">
        <button type="button" onClick={onPrevious} aria-label="Previous week">‹</button>
        <strong>{range}</strong>
        <button type="button" onClick={onNext} disabled={currentWeek} aria-label="Next week">›</button>
      </div>

      <article className="sornelo-week-average">
        <div className="sornelo-week-average-copy">
          <div>
            <span className="sornelo-section-eyebrow">A little progress, every day</span>
            <h2>Weekly average</h2>
          </div>
          <strong>{average}%</strong>
        </div>
        <div className="sornelo-habit-progress" role="progressbar" aria-label="Weekly habit average" aria-valuemin="0" aria-valuemax="100" aria-valuenow={average}>
          <span style={{ width: `${average}%` }} />
        </div>
      </article>

      <article className="sornelo-week-chart" aria-label="Daily scores this week">
        {days.map((date, index) => {
          const score = dailyScores[index];
          const isToday = date.toDateString() === new Date().toDateString();
          return (
            <div className={`sornelo-week-day ${isToday ? 'is-today' : ''}`} key={date.toISOString()}>
              <div className="sornelo-week-day-track" aria-label={`${DAY_NAMES[index]} score ${score}%`}>
                <span style={{ height: `${score}%` }} />
              </div>
              <strong>{DAY_NAMES[index]}</strong>
              <span>{date.getDate()}</span>
            </div>
          );
        })}
      </article>

      <div className="sornelo-week-habit-heading">
        <h2>This week, by habit</h2>
        <span>{habits.length} {habits.length === 1 ? 'habit' : 'habits'}</span>
      </div>
      <div className="sornelo-week-habit-list">
        {habits.map((habit) => {
          const entries = logs.filter((entry) => entry.habitId === habit.id && days.some((date) => {
            const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
            return entry.date === key;
          }));
          const successful = entries.filter((entry) => entry.status === 'done' || entry.status === 'avoided').length;
          const averageHabit = entries.length ? Math.round(entries.reduce((total, entry) => total + (entry.status === 'done' || entry.status === 'avoided' ? 100 : entry.status === 'partial' || entry.status === 'slipped' ? 50 : 0), 0) / entries.length) : 0;
          return (
            <article className="sornelo-week-habit-row" key={habit.id}>
              <span className={`sornelo-habit-kind is-${habit.kind}`}>{habit.kind === 'good' ? 'Build' : 'Break'}</span>
              <strong>{habit.title}</strong>
              <span className="sornelo-habit-points-badge" aria-label={`${habit.weight} points`}>{habit.weight} pt</span>
              <span className="sornelo-week-habit-stat">{successful}/{Math.max(entries.length, 1)} full <span aria-hidden="true">·</span> avg {averageHabit}%</span>
            </article>
          );
        })}
        {!habits.length && <p className="sornelo-habits-empty">Your weekly habit summary will appear here.</p>}
      </div>
    </section>
  );
}
