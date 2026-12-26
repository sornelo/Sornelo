import React from 'react';
import '../stylesheet/LeaveGuildDialog.css';
export default function LeaveGuildDialog({ guild, isLeader, currentPlayerId, onCancel, onLeave }) {
  if (!guild) return null;
  const nextLeader = guild.members.find((member) => member.id !== currentPlayerId);
  const message = isLeader && nextLeader
    ? `${nextLeader.name} will become the group leader.`
    : isLeader
      ? 'You are the last player, so the group will close.'
      : 'Your membership will be removed from this group.';

  return (
    <div className="sg-modal-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="sg-leave-dialog" role="alertdialog" aria-modal="true" aria-labelledby="sg-leave-title">
        <span className="sg-eyebrow">Group membership</span>
        <h2 id="sg-leave-title">Leave {guild.name}?</h2>
        <p>{message}</p>
        <div className="sg-leave-actions"><button type="button" className="sg-secondary-button" onClick={onCancel}>Stay in group</button><button type="button" className="sg-confirm-leave-button" onClick={onLeave}>Leave group</button></div>
      </section>
    </div>
  );
}
