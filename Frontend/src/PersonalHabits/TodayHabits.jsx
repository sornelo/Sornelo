import React, { useState } from 'react';
import './stylesheet/TodayHabits.css';

const STATUS_OPTIONS = {
  good: [
    { id: 'done', label: 'Done' },
    { id: 'partial', label: 'Partial' },
    { id: 'missed', label: 'Missed' },
  ],
  bad: [
    { id: 'avoided', label: 'Avoided' },
    { id: 'slipped', label: 'Slipped' },
    { id: 'relapsed', label: 'Relapsed' },
  ],
};

function formatTime(value) {
  if (!value) return '';
  const [hoursText, minutes] = value.split(':');
  const hours = Number(hoursText);
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

export default function TodayHabits({ habits, logs, score, onStatusChange, onAdd, onRemove, maxHabits }) {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('good');
  const [weight, setWeight] = useState(3);
  const [targetTime, setTargetTime] = useState('');

  const submit = (event) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    onAdd(cleanTitle, kind, weight, targetTime);
    setTitle('');
    setKind('good');
    setWeight(3);
    setTargetTime('');
    setIsAdding(false);
  };

  return (
    <section className="sornelo-today-view" aria-label="Today's habits">
      <div className="sornelo-habit-score-card">
        <div className="sornelo-habit-score-copy">
          <div>
            <span className="sornelo-section-eyebrow">Daily check-in</span>
            <h2>Today’s score</h2>
          </div>
          <strong>{score}%</strong>
        </div>
        <div className="sornelo-habit-progress" role="progressbar" aria-label="Today's habit score" aria-valuemin="0" aria-valuemax="100" aria-valuenow={score}>
          <span style={{ width: `${score}%` }} />
        </div>
        <p>Small steps count. Mark each habit as it happens.</p>
      </div>

      <div className="sornelo-habit-list">
        <div className="sornelo-habit-list-heading">
          <span>Today’s habits</span>
          <span>{habits.length}/{maxHabits}</span>
        </div>
        {habits.map((habit) => {
          const selected = logs.find((entry) => entry.habitId === habit.id)?.status;
          return (
            <article className={`sornelo-habit-card is-${habit.kind}`} key={habit.id}>
              <div className="sornelo-habit-card-heading">
                <span className={`sornelo-habit-kind is-${habit.kind}`}>{habit.kind === 'good' ? 'Build' : 'Break'}</span>
                <h3>{habit.title}</h3>
                <span className="sornelo-habit-points-badge" aria-label={`${habit.weight} points`}>{habit.weight} pt</span>
                <button
                  className="sornelo-habit-delete"
                  type="button"
                  aria-label={`Remove ${habit.title} from today`}
                  onClick={() => onRemove(habit.id)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5" />
                  </svg>
                </button>
                {habit.streak > 0 && <span className="sornelo-habit-streak">{habit.streak} day streak</span>}
              </div>
              {habit.targetTime && (
                <time className="sornelo-habit-time-chip" dateTime={habit.targetTime}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" />
                  </svg>
                  {formatTime(habit.targetTime)}
                </time>
              )}
              <div className="sornelo-habit-status-options" role="group" aria-label={`Status for ${habit.title}`}>
                {STATUS_OPTIONS[habit.kind].map((option) => (
                  <button
                    type="button"
                    key={option.id}
                    className={`sornelo-habit-status ${selected === option.id ? `is-selected is-${option.id}` : ''}`}
                    aria-pressed={selected === option.id}
                    onClick={() => onStatusChange(habit, selected === option.id ? 'unset' : option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </article>
          );
        })}
        {habits.length === 0 && <p className="sornelo-habits-empty">Add a habit to start your check-in list.</p>}
      </div>

      {isAdding ? (
        <form className="sornelo-add-habit-form" onSubmit={submit}>
          <label className="sornelo-add-habit-field">
            <span>Habit name</span>
            <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Take a 20 minute walk" maxLength={80} />
          </label>
          <label className="sornelo-add-habit-field">
            <span>Habit type</span>
            <select value={kind} onChange={(event) => setKind(event.target.value)}>
              <option value="good">Build a habit</option>
              <option value="bad">Break a habit</option>
            </select>
          </label>
          <label className="sornelo-add-habit-field">
            <span>Target time (optional)</span>
            <input type="time" value={targetTime} onChange={(event) => setTargetTime(event.target.value)} />
          </label>
          <label className="sornelo-add-habit-field">
            <span>Points (fixed after add)</span>
            <select value={weight} onChange={(event) => setWeight(Number(event.target.value))}>
              {[1, 2, 3, 4, 5].map((point) => <option value={point} key={point}>{point} {point === 1 ? 'point' : 'points'}</option>)}
            </select>
          </label>
          <div className="sornelo-add-habit-actions">
            <button className="sornelo-secondary-button" type="button" onClick={() => setIsAdding(false)}>Cancel</button>
            <button className="sornelo-primary-button" type="submit" disabled={!title.trim() || habits.length >= maxHabits}>Add habit</button>
          </div>
        </form>
      ) : (
        <button className="sornelo-add-habit-trigger" type="button" onClick={() => setIsAdding(true)} disabled={habits.length >= maxHabits}>
          <span aria-hidden="true">+</span> {habits.length >= maxHabits ? `Habit limit reached (${maxHabits}/${maxHabits})` : 'Add a habit'}
        </button>
      )}
    </section>
  );
}
