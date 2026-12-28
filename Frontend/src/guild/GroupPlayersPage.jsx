import React from 'react';
import { Link, Navigate, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import ConfirmActionDialog from '../shared/ConfirmActionDialog';
import PageSkeleton from '../shared/PageSkeleton';
import { useGuildInvitations } from '../shared/GuildInvitationContext';
import GuildProfileDialog from './components/GuildProfileDialog';
import GuildSwitcher from './components/GuildSwitcher';
import { GuildNavigation } from './components/GuildNavigation';
import GroupAvatar from './components/GroupAvatar';
import ProfilePhotoPlaceholder from '../shared/ProfilePhotoPlaceholder';
import useGuilds from './hooks/useGuilds';
import { MAX_GUILD_MEMBERS } from './guildModel';
import './stylesheet/GuildInterface.css';
import './stylesheet/GroupPlayersPage.css';
import './style.css';

export default function GroupPlayersPage() {
  const player = useOutletContext();
  const { groupId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const groupState = useGuilds(player.id, groupId, location.key);
  const { invites } = useGuildInvitations();
  const selectedGroup = groupState.joinedGuilds.find((group) => group.id === groupId);
  const isLeader = selectedGroup?.leaderId === player.id;

  if (groupState.isLoading) return <PageSkeleton label="Loading group players" />;
  if (!selectedGroup) return <Navigate to="/guilds" replace />;

  const selectGroup = (nextGroupId) => {
    groupState.selectGuild(nextGroupId);
    if (nextGroupId === groupId) {
      return;
    }
    navigate(`/groups/${nextGroupId}/players`);
  };

  return (
    <main className="sg-page sg-players-page">
      <div className="sg-shell">
        <GuildNavigation pendingInviteCount={invites.length} hasUnclaimedLoginReward={player.pendingLoginReward?.pendingXp > 0} />

        <GuildSwitcher
          guilds={groupState.joinedGuilds}
          activeGuild={selectedGroup}
          currentPlayerId={player.id}
          isLeader={isLeader}
          isOpen={groupState.showGuildPicker}
          canCreate={false}
          onToggle={() => groupState.setShowGuildPicker((open) => !open)}
          onClose={() => groupState.setShowGuildPicker(false)}
          onSelect={selectGroup}
          onCreate={() => navigate('/guilds', { state: { groupId } })}
        />

        {groupState.notice && (
          <div className="sg-notice" role="status">
            <span>{groupState.notice}</span>
            <button type="button" onClick={groupState.dismissNotice} aria-label="Dismiss message">×</button>
          </div>
        )}

        <header className="sg-players-heading">
          <span className="sg-players-group-avatar" aria-hidden="true">
            <GroupAvatar variant={selectedGroup.profileAvatar || 'orbit'} />
          </span>
          <div>
            <span className="sg-eyebrow">Group roster</span>
            <h1>Players</h1>
            <p>Showing members of <strong>{selectedGroup.name}</strong>.</p>
          </div>
          <Link className="sg-back-to-group" to="/guilds" state={{ groupId }}>
            <span aria-hidden="true">←</span> Group info
          </Link>
        </header>

        <section className="sg-panel sg-players-panel" aria-labelledby="sg-players-title">
          <div className="sg-panel-heading">
            <div>
              <span className="sg-eyebrow">Everyone in this group</span>
              <h2 id="sg-players-title">Group players <span>{selectedGroup.members.length}/{MAX_GUILD_MEMBERS}</span></h2>
            </div>
          </div>
          <p className="sg-panel-description">Player photos come from their Davrilo profiles. A neutral placeholder appears when a player has not added a photo.</p>

          <div className="sg-player-roster">
            {selectedGroup.members.map((member) => {
              return (
                <article className="sg-member-card sg-directory-card" key={member.id}>
                  <span className="sg-avatar" role="img" aria-label={`${member.name}'s profile photo`}>
                    {member.profilePhoto ? <img className="sg-avatar-photo" src={member.profilePhoto} alt="" /> : <ProfilePhotoPlaceholder name={member.name} />}
                  </span>
                  <div className="sg-member-info">
                    <div className="sg-member-name-line">
                      <h3>{member.name}</h3>
                      {member.id === selectedGroup.leaderId && <span className="sg-leader-badge">Group leader</span>}
                    </div>
                  </div>
                  <div className="sg-member-actions">
                    <button type="button" className="sg-profile-button" onClick={() => groupState.openPlayerProfile(member)}>
                      View profile
                    </button>
                    {isLeader && member.id !== player.id && (
                      <button type="button" className="sg-kick-button" onClick={() => groupState.removeMember(member)}>
                        Remove
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      <GuildProfileDialog
        member={groupState.activeProfileMember}
        guild={selectedGroup}
        onClose={groupState.closePlayerProfile}
      />

      {groupState.pendingKickMember && (
        <ConfirmActionDialog
          eyebrow={`Remove from ${selectedGroup.name}`}
          title={`Remove ${groupState.pendingKickMember.name}?`}
          message="They will leave this group and its shared habits."
          confirmText="Remove player"
          cancelText="Keep player"
          errorMessage={groupState.removeMemberError}
          isPending={groupState.isRemovingMember}
          onCancel={groupState.cancelRemoveMember}
          onConfirm={groupState.confirmRemoveMember}
        />
      )}
    </main>
  );
}
