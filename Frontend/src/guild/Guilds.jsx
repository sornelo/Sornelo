import React from 'react';
import { useLocation, useOutletContext } from 'react-router-dom';
import CreateGuildForm from './components/CreateGuildForm';
import GuildHabits from './components/GuildHabits';
import GuildInterface from './components/GuildInterface';
import GuildInvitationPanel from './components/GuildInvitationPanel';
import GuildSwitcher from './components/GuildSwitcher';
import LeaveGuildDialog from './components/LeaveGuildDialog';
import { useGuildInvitations } from '../shared/GuildInvitationContext';
import { GuildNavigation, GuildSectionNav } from './components/GuildNavigation';
import useGuilds from './hooks/useGuilds';
import PageSkeleton from '../shared/PageSkeleton';
import './style.css';

export default function Guilds() {
  const player = useOutletContext();
  const location = useLocation();
  const guild = useGuilds(player.id, location.state?.groupId || location.state?.acceptedGuildId || '', location.key);
  const invitations = useGuildInvitations();
  const pendingInviteCount = invitations.invites.length;

  if (guild.isLoading) return <PageSkeleton label="Loading your groups" />;

  return (
    <main className="sg-page">
      <div className="sg-shell">
        <GuildNavigation pendingInviteCount={pendingInviteCount} hasUnclaimedLoginReward={player.pendingLoginReward?.pendingXp > 0} />
        <section className="sg-intro">
          <div>
            <span className="sg-eyebrow">Make progress together</span>
            <h1>Your <span>groups</span></h1>
            <p>Shared habits, friendly support, and progress that belongs to your group.</p>
          </div>
          <button className="sg-primary-button" type="button" onClick={guild.openCreateForm} disabled={!guild.canCreateGuild}>
            <span aria-hidden="true">+</span> Create group
          </button>
        </section>

        {guild.showCreateForm && (
          <CreateGuildForm name={guild.guildName} setName={guild.setGuildName} error={guild.createError} onSubmit={guild.createGuild} onClose={guild.closeCreateForm} />
        )}

        <GuildSwitcher
          guilds={guild.joinedGuilds}
          activeGuild={guild.activeGuild}
          currentPlayerId={player.id}
          isLeader={guild.isLeader}
          isOpen={guild.showGuildPicker}
          canCreate={guild.canCreateGuild}
          onToggle={() => guild.setShowGuildPicker((open) => !open)}
          onClose={() => guild.setShowGuildPicker(false)}
          onSelect={guild.selectGuild}
          onCreate={guild.openCreateForm}
        />

        <GuildSectionNav section={guild.section} onChange={guild.setSection} pendingInviteCount={pendingInviteCount} />

        {guild.notice && (
          <div className="sg-notice" role="status"><span>{guild.notice}</span><button type="button" onClick={guild.dismissNotice} aria-label="Dismiss message">×</button></div>
        )}

        {guild.activeGuild && guild.section !== 'invitations' ? (
          <div className="sg-workspace">
            <div className={`sg-mobile-panel ${guild.section === 'overview' ? 'is-mobile-active' : ''}`}>
              <GuildInterface
                key={guild.activeGuild.id}
                guild={guild.activeGuild}
                isLeader={guild.isLeader}
                onLeaveGroup={guild.openLeaveConfirm}
                onSaveGroupAvatar={guild.updateGroupProfileAvatar}
                showInviteForm={guild.showInviteForm}
                onToggleInvite={guild.toggleInviteForm}
                inviteName={guild.inviteName}
                setInviteName={guild.setInviteName}
                inviteError={guild.inviteError}
                onSendInvite={guild.sendInvite}
                onRemoveInvite={guild.removeInvite}
              />
            </div>
            <div className={`sg-mobile-panel ${guild.section === 'habits' ? 'is-mobile-active' : ''}`}>
              <GuildHabits
                guild={guild.activeGuild}
                isLeader={guild.isLeader}
                currentPlayerId={player.id}
                formOpen={guild.habitFormOpen}
                editingHabitId={guild.editingHabitId}
                name={guild.habitName}
                setName={guild.setHabitName}
                detail={guild.habitDetail}
                setDetail={guild.setHabitDetail}
                error={guild.habitError}
                onToggleForm={guild.toggleHabitForm}
                onStartEdit={guild.startHabitEdit}
                onResetForm={guild.resetHabitForm}
                onSave={guild.saveHabit}
                onDelete={guild.deleteHabit}
                onComplete={guild.completeHabit}
              />
            </div>
          </div>
        ) : !guild.activeGuild && guild.section !== 'invitations' ? (
          <div className="sg-empty-state sg-no-guild-state">
            <span className="sg-empty-mark">+</span><h2>Your group space is ready</h2><p>Create a group, or ask a friend's group leader to invite your Sornelo username.</p>
            <button type="button" className="sg-primary-button" onClick={guild.openCreateForm} disabled={!guild.canCreateGuild}>Create a group</button>
          </div>
        ) : null}

        {guild.section === 'invitations' && (
          <div className="sg-workspace is-invitations-active">
            <div className="sg-mobile-panel is-mobile-active">
              <GuildInvitationPanel />
            </div>
          </div>
        )}
      </div>

      {guild.showLeaveConfirm && <LeaveGuildDialog guild={guild.activeGuild} isLeader={guild.isLeader} currentPlayerId={player.id} onCancel={guild.closeLeaveConfirm} onLeave={guild.leaveActiveGuild} />}
    </main>
  );
}
