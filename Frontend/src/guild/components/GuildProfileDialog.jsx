import React from 'react';
import '../stylesheet/GuildProfileDialog.css';
import { AVATAR_OPTIONS, getGuildLevel } from '../guildModel';
import { GuildAvatar } from './GuildIcons';

export default function GuildProfileDialog({ member, guild, isLeader, currentPlayerId, xp, setXp, onSaveXp, onChooseAvatar, onClose }) {
  if (!member || !guild) return null;
  const level = getGuildLevel(member.xp);

  return (
    <div className="sg-modal-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="sg-profile-modal" role="dialog" aria-modal="true" aria-labelledby="sg-profile-title">
        <div className="sg-profile-modal-heading">
          <div><span className="sg-eyebrow">{guild.name}</span><h2 id="sg-profile-title">Guild profile</h2></div>
          <button type="button" className="sg-icon-button" onClick={onClose} aria-label="Close guild profile">×</button>
        </div>
        <div className="sg-profile-identity">
          <span className={`sg-avatar sg-avatar-large is-${member.avatar || 'ember'}`} role="img" aria-label={`${member.name}'s profile photo`}>
            {member.profilePhoto ? <img className="sg-avatar-photo" src={member.profilePhoto} alt="" /> : <GuildAvatar name={member.avatar} />}
          </span>
          <div><h3>{member.name}</h3>{member.id === guild.leaderId && <span className="sg-leader-badge">Guild leader</span>}</div>
        </div>
        <div className="sg-profile-stats"><div><span>Guild level</span><strong>{level.level}</strong></div><div><span>Guild EXP</span><strong>{member.xp}</strong></div></div>
        <p className="sg-profile-note">This EXP belongs to this guild only. It does not change the player's whole-app profile.</p>

        {member.id === currentPlayerId && (
          <section className="sg-avatar-picker" aria-label="Choose a guild avatar">
            <h3>Choose your avatar</h3>
            <p>Pick any of these four avatars for your profile in this guild.</p>
            <div className="sg-avatar-options">
              {AVATAR_OPTIONS.map((avatar) => (
                <button key={avatar.id} type="button" className={`sg-avatar-option is-${avatar.id} ${member.avatar === avatar.id ? 'is-selected' : ''}`} aria-label={`Use ${avatar.label} avatar`} aria-pressed={member.avatar === avatar.id} onClick={() => onChooseAvatar(avatar.id)}>
                  <GuildAvatar name={avatar.id} /><span>{avatar.label}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {isLeader
          ? <form className="sg-xp-form" onSubmit={onSaveXp}><label className="sg-field"><span>Edit EXP in this guild</span><input type="number" min="0" step="1" value={xp} onChange={(event) => setXp(event.target.value)} /></label><button type="submit" className="sg-primary-button" disabled={!Number.isInteger(Number(xp)) || Number(xp) < 0}>Save guild EXP</button></form>
          : <p className="sg-profile-note">Only the guild leader can edit EXP in this guild profile.</p>}
      </section>
    </div>
  );
}
