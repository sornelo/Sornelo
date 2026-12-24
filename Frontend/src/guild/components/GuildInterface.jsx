import React from 'react';
import '../stylesheet/GuildInterface.css';
import { getGuildLevel, MAX_GUILD_MEMBERS } from '../guildModel';
import { GuildAvatar, GuildSectionIcon } from './GuildIcons';

export default function GuildInterface({
  guild,
  isLeader,
  onViewHabits,
  onOpenProfile,
  showInviteForm,
  onToggleInvite,
  inviteName,
  setInviteName,
  inviteError,
  onSendInvite,
  onRemoveInvite,
  onRemoveMember,
}) {
  const remainingSlots = MAX_GUILD_MEMBERS - guild.members.length - guild.invites.length;

  return (
    <section className="sg-panel sg-overview-panel" aria-labelledby="sg-roster-title">
      <div className="sg-panel-heading">
        <div><span className="sg-eyebrow">Guild interface</span><h2 id="sg-roster-title">Players <span>{guild.members.length}/{MAX_GUILD_MEMBERS}</span></h2></div>
        <span className="sg-panel-icon" aria-hidden="true"><GuildSectionIcon name="interface" /></span>
      </div>
      <p className="sg-panel-description">See each player's level and EXP for this guild.</p>
      <button type="button" className="sg-watch-habits" onClick={onViewHabits}>
        <GuildSectionIcon name="habits" /> View guild habits <span aria-hidden="true">→</span>
      </button>

      <div className="sg-roster">
        {guild.members.map((member) => {
          const progress = getGuildLevel(member.xp);
          return (
            <article className="sg-member-card" key={member.id}>
              <span className={`sg-avatar is-${member.avatar || 'ember'}`} role="img" aria-label={`${member.name}'s profile photo`}>
                {member.profilePhoto ? <img className="sg-avatar-photo" src={member.profilePhoto} alt="" /> : <GuildAvatar name={member.avatar} />}
              </span>
              <div className="sg-member-info">
                <div className="sg-member-name-line"><h3>{member.name}</h3>{member.id === guild.leaderId && <span className="sg-leader-badge">Leader</span>}</div>
                <div className="sg-member-level-line"><span>Level {progress.level}</span><span>{progress.currentLevelXp} / {progress.nextLevelXp} EXP</span></div>
                <div className="sg-meter" role="progressbar" aria-label={`${member.name} guild level progress`} aria-valuemin="0" aria-valuemax={progress.nextLevelXp} aria-valuenow={progress.currentLevelXp}><span style={{ width: `${progress.currentLevelXp}%` }} /></div>
              </div>
              <div className="sg-member-actions">
                <button type="button" className="sg-profile-button" onClick={() => onOpenProfile(member)}>Profile</button>
                {isLeader && member.id !== guild.leaderId && (
                  <button type="button" className="sg-kick-button" onClick={() => onRemoveMember(member)}>Kick</button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="sg-invite-block">
        <div className="sg-invite-heading">
          <div><h3>Invite a player</h3><p>{isLeader ? `${remainingSlots} player slots open.` : 'Only the guild leader can invite players.'}</p></div>
          {isLeader && <button type="button" className="sg-small-button" disabled={remainingSlots <= 0} onClick={onToggleInvite}>+ Invite</button>}
        </div>
        {showInviteForm && isLeader && (
          <form className="sg-invite-form" onSubmit={onSendInvite}>
            <label className="sg-field"><span>Player name</span><input value={inviteName} onChange={(event) => setInviteName(event.target.value)} maxLength={32} placeholder="Enter the player's name" autoFocus /></label>
            {inviteError && <p className="sg-error" role="alert">{inviteError}</p>}
            <button type="submit" className="sg-primary-button" disabled={!inviteName.trim()}>Send invite</button>
          </form>
        )}
        {guild.invites.length > 0 && (
          <div className="sg-pending-list">
            <h4>Pending invites <span>{guild.invites.length}</span></h4>
            {guild.invites.map((invite) => (
              <div className="sg-pending-invite" key={invite.id}>
                <span>{invite.name}</span><span className="sg-pending-label">Pending</span>
                {isLeader && <button type="button" className="sg-remove-invite" onClick={() => onRemoveInvite(guild.id, invite.id)} aria-label={`Cancel invite for ${invite.name}`}>Cancel</button>}
              </div>
            ))}
          </div>
        )}
        <p className="sg-form-hint">Invites go to verified Sornelo players and reserve a guild slot.</p>
      </div>
    </section>
  );
}
