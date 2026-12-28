import React from 'react';
import './stylesheet/HabitHistory.css';

const STATUS_LABELS = {
  done: 'Done',
  partial: 'Partial',
  missed: 'Missed',
  avoided: 'Avoided',
  slipped: 'Slipped',
  relapsed: 'Relapsed',
  pending: 'No check-in',
};

function formatEntryDate(value) {
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(date);
}

export default function HabitHistory({ logs }) {
  const sortedLogs = [...logs].sort((left, right) => right.date.localeCompare(left.date) || right.updatedAt.localeCompare(left.updatedAt));
  const grouped = sortedLogs.reduce((groups, entry) => {
    if (!groups[entry.date]) groups[entry.date] = [];
    groups[entry.date].push(entry);
    return groups;
  }, {});
  const dates = Object.keys(grouped);
  const checkedInCount = logs.filter((entry) => entry.status).length;

  return (
    <section className="davrilo-history-view" aria-label="Habit history">
      <div className="davrilo-view-intro">
        <div>
          <span className="davrilo-section-eyebrow">Your check-ins</span>
          <h2>History</h2>
          <p>Look back at the small promises you kept and the days you learned from.</p>
        </div>
        <span className="davrilo-history-count">{dates.length} {dates.length === 1 ? 'day' : 'days'} · {checkedInCount} {checkedInCount === 1 ? 'check-in' : 'check-ins'}</span>
      </div>

      {dates.length ? (
        <div className="davrilo-history-groups">
          {dates.map((date) => (
            <section className="davrilo-history-day" key={date}>
              <h3>{formatEntryDate(date)}</h3>
              <div>
                {grouped[date].map((entry) => (
                  <article className="davrilo-history-entry" key={`${entry.date}-${entry.habitId}`}>
                    <span className={`davrilo-history-dot is-${entry.kind} ${entry.status ? '' : 'is-pending'}`} />
                    <div className="davrilo-history-entry-copy">
                      <strong>{entry.title}</strong>
                      <span>{entry.kind === 'good' ? 'Build habit' : 'Break habit'}</span>
                    </div>
                    <span className={`davrilo-history-status is-${entry.status || 'pending'}`}>{STATUS_LABELS[entry.status || 'pending']}</span>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="davrilo-history-empty">
          <span className="davrilo-history-empty-mark" aria-hidden="true">↻</span>
          <h3>Your story starts here</h3>
          <p>Planned habit days appear here with their check-in status.</p>
        </div>
      )}
    </section>
  );
}
