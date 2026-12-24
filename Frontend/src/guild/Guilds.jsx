import React from 'react';
import { useLocation, useOutletContext } from 'react-router-dom';
import CreateGuildForm from './components/CreateGuildForm';
import GuildHabits from './components/GuildHabits';
import GuildInterface from './components/GuildInterface';
import GuildProfileDialog from './components/GuildProfileDialog';
import GuildSwitcher from './components/GuildSwitcher';
import LeaveGuildDialog from './components/LeaveGuildDialog';
import ConfirmActionDialog from '../shared/ConfirmActionDialog';
import { GuildNavigation, GuildSectionNav } from './components/GuildNavigation';
import useGuilds from './hooks/useGuilds';
import PageSkeleton from '../shared/PageSkeleton';
import './style.css';
import { getGuildTotalXp, MAX_GUILD_MEMBERS, MAX_GUILDS_PER_PLAYER } from './guildModel';

export default function Guilds() {
  const player = useOutletContext();
  const location = useLocation();
  const guild = useGuilds(player.id, location.state?.acceptedGuildId || '', location.key);

  if (guild.isLoading) return <PageSkeleton label="Loading your guilds" />;

  return (
    <main className="sg-page">
      <div className="sg-shell">
        <GuildNavigation />
        <section className="sg-intro">
          <div>
            <span className="sg-eyebrow">Grow together, guild by guild</span>
            <h1>Guild <span>Hall</span></h1>
            <p>Each clan has its own players, habits, levels, and EXP.</p>
          </div>
          <button className="sg-primary-button" type="button" onClick={guild.openCreateForm} disabled={!guild.canCreateGuild}>
            <span aria-hidden="true">+</span> Create guild
          </button>
        </section>

        <section className="sg-limit-strip" aria-label="Guild limits">
          <div className="sg-limit-item"><span>Your guilds</span><strong>{guild.joinedCount} / {MAX_GUILDS_PER_PLAYER}</strong></div>
          <span className="sg-limit-divider" aria-hidden="true" />
          <div className="sg-limit-item"><span>Players per guild</span><strong>Up to {MAX_GUILD_MEMBERS}</strong></div>
          <p>Guild levels and EXP stay with that guild.</p>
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
          onSelect={guild.selectGuild}
          onCreate={guild.openCreateForm}
        />

        <GuildSectionNav section={guild.section} onChange={guild.setSection} />

        {guild.notice && (
          <div className="sg-notice" role="status"><span>{guild.notice}</span><button type="button" onClick={guild.dismissNotice} aria-label="Dismiss message">×</button></div>
        )}

        {guild.activeGuild ? (
          <>
            <section className="sg-current-guild-heading">
              <div><span className="sg-eyebrow">{guild.isLeader ? 'Your clan · Leader' : 'Your clan profile'}</span><h2>{guild.activeGuild.name}</h2></div>
              <div className="sg-current-actions">
                <div className="sg-current-stats"><span><strong>{guild.activeGuild.members.length}/{MAX_GUILD_MEMBERS}</strong> players</span><span><strong>{getGuildTotalXp(guild.activeGuild)}</strong> total guild EXP</span></div>
                <button type="button" className="sg-leave-button" onClick={guild.openLeaveConfirm}>Leave guild</button>
              </div>
            </section>

            <div className="sg-workspace">
              <div className={`sg-mobile-panel ${guild.section === 'overview' ? 'is-mobile-active' : ''}`}>
                <GuildInterface
                  guild={guild.activeGuild}
                  isLeader={guild.isLeader}
                  onViewHabits={() => guild.setSection('habits')}
                  onOpenProfile={guild.openPlayerProfile}
                  showInviteForm={guild.showInviteForm}
                  onToggleInvite={guild.toggleInviteForm}
                  inviteName={guild.inviteName}
                  setInviteName={guild.setInviteName}
                  inviteError={guild.inviteError}
                  onSendInvite={guild.sendInvite}
                  onRemoveInvite={guild.removeInvite}
                  onRemoveMember={guild.removeMember}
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
                  xp={guild.habitXp}
                  setXp={guild.setHabitXp}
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
          </>
        ) : (
          <div className="sg-empty-state sg-no-guild-state">
            <span className="sg-empty-mark">+</span><h2>Your guild interface is ready</h2><p>Create your first guild or accept a leader's invitation to join one.</p>
            <button type="button" className="sg-primary-button" onClick={guild.openCreateForm} disabled={!guild.canCreateGuild}>Create a guild</button>
          </div>
        )}
      </div>

      <GuildProfileDialog
        member={guild.activeProfileMember}
        guild={guild.activeGuild}
        isLeader={guild.isLeader}
        currentPlayerId={player.id}
        xp={guild.guildXpDraft}
        setXp={guild.setGuildXpDraft}
        onSaveXp={guild.saveGuildXp}
        onChooseAvatar={guild.updateMyGuildAvatar}
        onClose={guild.closePlayerProfile}
      />
      {guild.showLeaveConfirm && <LeaveGuildDialog guild={guild.activeGuild} isLeader={guild.isLeader} currentPlayerId={player.id} onCancel={guild.closeLeaveConfirm} onLeave={guild.leaveActiveGuild} />}
      {guild.pendingKickMember && guild.activeGuild && (
        <ConfirmActionDialog
          eyebrow={`Remove from ${guild.activeGuild.name}`}
          title={`Kick ${guild.pendingKickMember.name}?`}
          message="This player will lose their membership and guild-specific EXP."
          confirmText="Kick player"
          cancelText="Keep player"
          errorMessage={guild.removeMemberError}
          isPending={guild.isRemovingMember}
          onCancel={guild.cancelRemoveMember}
          onConfirm={guild.confirmRemoveMember}
        />
      )}
    </main>
  );
}
