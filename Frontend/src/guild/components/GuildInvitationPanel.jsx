import React from 'react';
import { useGuildInvitations } from '../../shared/GuildInvitationContext';
import { GuildSectionIcon } from './GuildIcons';
import '../stylesheet/GuildInvitationPanel.css';

export default function GuildInvitationPanel() {
  const { invites, loading, busyInviteId, message, respondToInvite } = useGuildInvitations();

  return (
    <section className="sg-panel sg-invitations-panel" aria-labelledby="sg-invitations-title">
      <div className="sg-panel-heading">
        <div>
          <span className="sg-eyebrow">Incoming requests</span>
          <h2 id="sg-invitations-title">Group invitations <span>{invites.length}</span></h2>
        </div>
        <span className="sg-panel-icon" aria-hidden="true"><GuildSectionIcon name="invites" /></span>
      </div>
      <p className="sg-panel-description">Group leaders can invite you to join their players and shared habits.</p>

      {message && <p className="sg-invitation-message" role="status">{message}</p>}
      {loading ? (
        <div className="sg-invitation-loading" role="status">Checking for invitations…</div>
      ) : invites.length > 0 ? (
        <div className="sg-invitation-list">
          {invites.map((invite) => (
            <article className="sg-invitation-card" key={invite.id}>
              <div className="sg-invitation-copy">
                <span className="sg-invitation-new-label"><i aria-hidden="true" />Invitation received</span>
                <p><strong>{invite.invitedBy}</strong> invited you to join the group <strong>{invite.guildName}</strong>.</p>
              </div>
              <div className="sg-invitation-actions">
                <button type="button" className="sg-secondary-button" disabled={busyInviteId === invite.id} onClick={() => respondToInvite(invite, false)}>Decline</button>
                <button type="button" className="sg-primary-button" disabled={busyInviteId === invite.id} onClick={() => respondToInvite(invite, true)}>Accept</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="sg-invitation-empty">
          <span aria-hidden="true"><GuildSectionIcon name="invites" /></span>
          <strong>No pending invitations</strong>
          <p>New group invitations will appear here.</p>
        </div>
      )}
    </section>
  );
}
