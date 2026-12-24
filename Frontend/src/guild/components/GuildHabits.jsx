import React from 'react';
import '../stylesheet/GuildHabits.css';
import { GuildSectionIcon } from './GuildIcons';

export default function GuildHabits({
  guild,
  isLeader,
  currentPlayerId,
  formOpen,
  editingHabitId,
  name,
  setName,
  detail,
  setDetail,
  xp,
  setXp,
  error,
  onToggleForm,
  onStartEdit,
  onResetForm,
  onSave,
  onDelete,
  onComplete,
}) {
  return (
    <section className="sg-panel sg-habits-panel" aria-labelledby="sg-habits-title">
      <div className="sg-panel-heading">
        <div><span className="sg-eyebrow">Shared routine</span><h2 id="sg-habits-title">Guild habits</h2></div>
        {isLeader && <button type="button" className="sg-small-button" onClick={onToggleForm}><span aria-hidden="true">+</span> Add habit</button>}
      </div>
      {isLeader
        ? <p className="sg-panel-description">Only the guild leader can add, edit, or remove shared habits.</p>
        : <p className="sg-panel-description">These habits are managed by {guild.members.find((member) => member.id === guild.leaderId)?.name || 'the guild leader'}.</p>}

      {formOpen && isLeader && (
        <form className="sg-habit-form" onSubmit={onSave}>
          <label className="sg-field"><span>Habit name</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={50} placeholder="e.g. Read for 20 minutes" autoFocus /></label>
          <label className="sg-field"><span>Details (optional)</span><input value={detail} onChange={(event) => setDetail(event.target.value)} maxLength={100} placeholder="What counts as completing it?" /></label>
          <label className="sg-field"><span>Guild EXP reward</span><input type="number" min="1" max="100" step="1" value={xp} onChange={(event) => setXp(event.target.value)} /></label>
          {error && <p className="sg-error" role="alert">{error}</p>}
          <div className="sg-form-actions"><button type="button" className="sg-secondary-button" onClick={onResetForm}>Cancel</button><button type="submit" className="sg-primary-button" disabled={!name.trim()}>{editingHabitId ? 'Save habit' : 'Add guild habit'}</button></div>
        </form>
      )}

      <div className="sg-habit-list">
        {guild.habits.map((habit) => {
          const completed = Boolean(habit.completedBy?.[currentPlayerId]);
          return (
            <article className="sg-habit-card" key={habit.id}>
              <div className="sg-habit-card-top"><span className="sg-habit-symbol" aria-hidden="true"><GuildSectionIcon name="habits" /></span><span className="sg-exp-reward">+{habit.xp} EXP</span></div>
              <h3>{habit.name}</h3>
              {habit.detail && <p>{habit.detail}</p>}
              <button type="button" className={`sg-complete-button ${completed ? 'is-complete' : ''}`} disabled={completed} onClick={() => onComplete(habit)}>{completed ? 'Completed today' : `Mark done · +${habit.xp} EXP`}</button>
              {isLeader && <div className="sg-habit-actions"><button type="button" onClick={() => onStartEdit(habit)}>Edit habit</button><button type="button" onClick={() => onDelete(habit.id)}>Remove</button></div>}
            </article>
          );
        })}
        {!guild.habits.length && <div className="sg-empty-state"><span className="sg-empty-mark">+</span><p>No guild habits yet. The leader can add the first one.</p>{!isLeader && <span>Ask your leader to set a shared habit.</span>}</div>}
      </div>
    </section>
  );
}
