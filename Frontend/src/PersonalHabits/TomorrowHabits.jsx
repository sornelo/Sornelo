import React, { useState } from 'react';
import CompactDropdown from '../shared/CompactDropdown';
import CompactTimePicker from '../shared/CompactTimePicker';
import './stylesheet/TomorrowHabits.css';

function formatTime(value) {
  if (!value) return '';
  const [hoursText, minutes] = value.split(':');
  const hours = Number(hoursText);
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

export default function TomorrowHabits({ habits, onAdd, onRemove, onReset, maxHabits }) {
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
    <section className="davrilo-tomorrow-view" aria-label="Tomorrow's habit routine">
      <div className="davrilo-routine-note">
        <span className="davrilo-routine-note-icon" aria-hidden="true">↗</span>
        <div>
          <strong>Shape tomorrow, gently.</strong>
          <p>Your routine is ready for tomorrow. Today’s check-in stays separate.</p>
        </div>
      </div>

      <div className="davrilo-tomorrow-list">
        <div className="davrilo-habit-list-heading">
          <span>Tomorrow’s routine</span>
          <span>{habits.length}/{maxHabits}</span>
        </div>
        {habits.map((habit) => (
          <article className="davrilo-tomorrow-habit" key={habit.id}>
            <span className={`davrilo-habit-kind is-${habit.kind}`}>{habit.kind === 'good' ? 'Build' : 'Break'}</span>
            <h2>{habit.title}</h2>
            <span className="davrilo-habit-points-badge" aria-label={`${habit.weight} points`}>{habit.weight} pt</span>
            {habit.targetTime && (
              <time className="davrilo-habit-time-chip" dateTime={habit.targetTime}>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" />
                </svg>
                {formatTime(habit.targetTime)}
              </time>
            )}
            <button className="davrilo-habit-delete" type="button" aria-label={`Remove ${habit.title}`} onClick={() => onRemove(habit.id)}>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5" />
              </svg>
            </button>
          </article>
        ))}
        {habits.length === 0 && <p className="davrilo-habits-empty">Your routine is clear. Add a habit to begin.</p>}
      </div>

      {isAdding ? (
        <form className="davrilo-add-habit-form" onSubmit={submit}>
          <label className="davrilo-add-habit-field">
            <span>Habit name</span>
            <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Take a 20 minute walk" maxLength={80} />
          </label>
          <div className="davrilo-add-habit-field">
            <span>Habit type</span>
            <CompactDropdown
              id="tomorrow-habit-type"
              label="Habit type"
              value={kind}
              options={[{ value: 'good', label: 'Build a habit' }, { value: 'bad', label: 'Break a habit' }]}
              onChange={setKind}
            />
          </div>
          <div className="davrilo-add-habit-field">
            <span>Target time (optional)</span>
            <CompactTimePicker id="tomorrow-habit-target-time" value={targetTime} onChange={setTargetTime} />
          </div>
          <div className="davrilo-add-habit-field">
            <span>Points (fixed after add)</span>
            <CompactDropdown
              id="tomorrow-habit-points"
              label="Habit points"
              value={weight}
              options={[1, 2, 3, 4, 5].map((point) => ({ value: point, label: `${point} ${point === 1 ? 'point' : 'points'}` }))}
              onChange={setWeight}
            />
          </div>
          <div className="davrilo-add-habit-actions">
            <button className="davrilo-secondary-button" type="button" onClick={() => setIsAdding(false)}>Cancel</button>
            <button className="davrilo-primary-button" type="submit" disabled={!title.trim() || habits.length >= maxHabits}>Add habit</button>
          </div>
        </form>
      ) : (
        <button className="davrilo-add-habit-trigger" type="button" onClick={() => setIsAdding(true)} disabled={habits.length >= maxHabits}>
          <span aria-hidden="true">+</span> {habits.length >= maxHabits ? `Habit limit reached (${maxHabits}/${maxHabits})` : 'Add a habit'}
        </button>
      )}

      <div className="davrilo-routine-footer">
        <p className="davrilo-routine-footnote">Set points by effort or importance. More points carry more weight in your score.</p>
        <button className="davrilo-routine-reset" type="button" onClick={onReset}>Reset to match today’s list</button>
      </div>
    </section>
  );
}
