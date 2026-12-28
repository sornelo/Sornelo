import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../stylesheet/GuildInterface.css';
import { MAX_GUILD_MEMBERS } from '../guildModel';
import GroupAvatar, { GROUP_AVATAR_OPTIONS } from './GroupAvatar';

export default function GuildInterface({
  guild,
  isLeader,
  onLeaveGroup,
  onSaveGroupAvatar,
  showInviteForm,
  onToggleInvite,
  inviteName,
  setInviteName,
  inviteError,
  onSendInvite,
  onRemoveInvite,
}) {
  const groupAvatarTriggerRef = useRef(null);
  const groupAvatarPickerRef = useRef(null);
  const [isGroupAvatarPickerOpen, setIsGroupAvatarPickerOpen] = useState(false);
  const [groupAvatarDraft, setGroupAvatarDraft] = useState(guild.profileAvatar || 'orbit');
  const [groupAvatarError, setGroupAvatarError] = useState('');
  const [isSavingGroupAvatar, setIsSavingGroupAvatar] = useState(false);
  const remainingSlots = MAX_GUILD_MEMBERS - guild.members.length - guild.invites.length;

  const openGroupAvatarPicker = () => {
    setGroupAvatarDraft(guild.profileAvatar || 'orbit');
    setGroupAvatarError('');
    setIsGroupAvatarPickerOpen(true);
  };

  const closeGroupAvatarPicker = useCallback(() => {
    setIsGroupAvatarPickerOpen(false);
    groupAvatarTriggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isGroupAvatarPickerOpen) return undefined;
    const dialog = groupAvatarPickerRef.current;
    const focusable = Array.from(dialog?.querySelectorAll('button:not([disabled])') || []);
    const selectedOption = dialog?.querySelector('[aria-pressed="true"]');
    (selectedOption || focusable[0])?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeGroupAvatarPicker();
        return;
      }
      if (event.key !== 'Tab' || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isGroupAvatarPickerOpen, closeGroupAvatarPicker]);

  const saveGroupAvatar = async () => {
    if (isSavingGroupAvatar || groupAvatarDraft === (guild.profileAvatar || 'orbit')) return;
    setIsSavingGroupAvatar(true);
    const result = await onSaveGroupAvatar(groupAvatarDraft);
    setIsSavingGroupAvatar(false);
    if (result === true) {
      setGroupAvatarError('');
      closeGroupAvatarPicker();
    } else {
      setGroupAvatarError(typeof result === 'string' ? result : 'Could not update the group picture. Please try again.');
    }
  };

  return (
    <section className="sg-panel sg-overview-panel" aria-labelledby="sg-group-title">
      <section className="sg-group-card" aria-labelledby="sg-group-title">
        <div className="sg-group-card-top">
          {isLeader ? (
            <button ref={groupAvatarTriggerRef} type="button" className="sg-group-avatar" onClick={openGroupAvatarPicker} aria-label={`Change ${guild.name} group picture`} title="Change group picture">
              <GroupAvatar variant={guild.profileAvatar || 'orbit'} />
              <span className="sg-group-avatar-edit-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m14 5 5 5M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" /></svg></span>
            </button>
          ) : (
            <span className="sg-group-avatar" aria-label={`${guild.name} group picture`}>
              <GroupAvatar variant={guild.profileAvatar || 'orbit'} />
            </span>
          )}
          <div className="sg-group-card-copy">
            <span className="sg-eyebrow">{isLeader ? 'Your group · Leader' : 'Your group'}</span>
            <h2 id="sg-group-title">{guild.name}</h2>
            <p>Small steps add up when you take them together.</p>
          </div>
          <button type="button" className="sg-leave-button" onClick={onLeaveGroup}>Leave group</button>
        </div>
        <div className="sg-group-card-bottom">
          <div className="sg-group-stat"><span>Shared habits</span><strong>{guild.habits.length}</strong></div>
          <div className="sg-group-stat"><span>Players</span><strong>{guild.members.length} / {MAX_GUILD_MEMBERS}</strong></div>
          <Link className="sg-see-players" to={`/groups/${guild.id}/players`}>
            See players <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <div className="sg-invite-block">
        <div className="sg-invite-heading">
          <div><h3>Invite a friend</h3><p>{isLeader ? `${remainingSlots} player slots open. Invite by Davrilo username.` : 'Only the group leader can invite players.'}</p></div>
          {isLeader && <button type="button" className="sg-small-button" disabled={remainingSlots <= 0} onClick={onToggleInvite}>+ Invite</button>}
        </div>
        {showInviteForm && isLeader && (
          <form className="sg-invite-form" onSubmit={onSendInvite}>
            <label className="sg-field"><span>Friend's Davrilo username</span><input value={inviteName} onChange={(event) => setInviteName(event.target.value)} maxLength={32} placeholder="Enter their username" /></label>
            {inviteError && <p className="sg-error" role="alert">{inviteError}</p>}
            <button type="submit" className="sg-primary-button" disabled={!inviteName.trim()}>Send invitation</button>
          </form>
        )}
        {guild.invites.length > 0 && (
          <div className="sg-pending-list">
            <h4>Pending invitations <span>{guild.invites.length}</span></h4>
            {guild.invites.map((invite) => (
              <div className="sg-pending-invite" key={invite.id}>
                <span>{invite.name}</span><span className="sg-pending-label">Pending</span>
                {isLeader && <button type="button" className="sg-remove-invite" onClick={() => onRemoveInvite(guild.id, invite.id)} aria-label={`Cancel invite for ${invite.name}`}>Cancel</button>}
              </div>
            ))}
          </div>
        )}
        <p className="sg-form-hint">Invitations go to verified Davrilo players and reserve a group spot.</p>
      </div>
      {isGroupAvatarPickerOpen && (
        <div className="sg-group-avatar-picker-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) closeGroupAvatarPicker(); }}>
          <section ref={groupAvatarPickerRef} className="sg-group-avatar-picker" role="dialog" aria-modal="true" aria-labelledby="sg-group-avatar-picker-title" aria-describedby="sg-group-avatar-picker-help" tabIndex={-1}>
            <div className="sg-group-avatar-picker-heading">
              <div>
                <span className="sg-eyebrow">{guild.name}</span>
                <h2 id="sg-group-avatar-picker-title">Choose a group picture</h2>
                <p id="sg-group-avatar-picker-help">Pick one of these five designs for your group.</p>
              </div>
              <button type="button" className="sg-group-avatar-picker-close" onClick={closeGroupAvatarPicker} aria-label="Close group picture choices">×</button>
            </div>
            <div className="sg-group-avatar-options" role="group" aria-label="Group picture choices">
              {GROUP_AVATAR_OPTIONS.map((option) => {
                const selected = groupAvatarDraft === option.id;
                return (
                  <button key={option.id} type="button" aria-pressed={selected} className={`sg-group-avatar-option ${selected ? 'is-selected' : ''}`} onClick={() => { setGroupAvatarDraft(option.id); setGroupAvatarError(''); }}>
                    <GroupAvatar variant={option.id} className="sg-group-avatar-option-art" />
                    <span>{option.label}</span>
                    <span className="sg-group-avatar-option-check" aria-hidden="true">{selected ? '✓' : ''}</span>
                  </button>
                );
              })}
            </div>
            {groupAvatarError && <p className="sg-group-avatar-error" role="alert">{groupAvatarError}</p>}
            <div className="sg-group-avatar-picker-actions">
              <button type="button" className="sg-group-avatar-picker-cancel" onClick={closeGroupAvatarPicker} disabled={isSavingGroupAvatar}>Cancel</button>
              <button type="button" className="sg-group-avatar-picker-save" onClick={saveGroupAvatar} disabled={isSavingGroupAvatar || groupAvatarDraft === (guild.profileAvatar || 'orbit')}>
                {isSavingGroupAvatar ? 'Saving…' : 'Use this group picture'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
