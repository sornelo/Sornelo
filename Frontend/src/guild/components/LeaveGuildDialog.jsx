import React from 'react';
import '../stylesheet/LeaveGuildDialog.css';
export default function LeaveGuildDialog({ guild, isLeader, currentPlayerId, onCancel, onLeave }) {
  if (!guild) return null;
  const nextLeader = guild.members.find((member) => member.id !== currentPlayerId);
  const message = isLeader && nextLeader
    ? `${nextLeader.name} will become the guild leader.`
    : isLeader
      ? 'You are the last player, so the guild will close.'
      : 'Your membership and guild EXP will be removed from this guild.';

  return (
    <div className="sg-modal-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="sg-leave-dialog" role="alertdialog" aria-modal="true" aria-labelledby="sg-leave-title">
        <span className="sg-eyebrow">Guild membership</span>
        <h2 id="sg-leave-title">Leave {guild.name}?</h2>
        <p>{message}</p>
        <div className="sg-leave-actions"><button type="button" className="sg-secondary-button" onClick={onCancel}>Stay in guild</button><button type="button" className="sg-confirm-leave-button" onClick={onLeave}>Leave guild</button></div>
      </section>
    </div>
  );
}
