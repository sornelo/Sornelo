import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest, clearApiCache, getCachedApiData } from '../../shared/api';
import { AVATAR_OPTIONS, MAX_GUILDS_PER_PLAYER } from '../guildModel';

export default function useGuilds(currentPlayerId, preferredGuildId = '', refreshKey = '') {
  const cachedGuilds = getCachedApiData('/api/guilds');
  const initialJoinedGuilds = cachedGuilds?.joined || [];
  const [joinedGuilds, setJoinedGuilds] = useState(initialJoinedGuilds);
  const [activeGuildId, setActiveGuildId] = useState(() => preferredGuildId && initialJoinedGuilds.some((guild) => guild.id === preferredGuildId)
    ? preferredGuildId
    : initialJoinedGuilds[0]?.id || '');
  const [isLoading, setIsLoading] = useState(!cachedGuilds);
  const [section, setSection] = useState('overview');
  const [showGuildPicker, setShowGuildPicker] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [guildName, setGuildName] = useState('');
  const [createError, setCreateError] = useState('');
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [habitFormOpen, setHabitFormOpen] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [habitName, setHabitName] = useState('');
  const [habitDetail, setHabitDetail] = useState('');
  const [habitXp, setHabitXp] = useState('10');
  const [habitError, setHabitError] = useState('');
  const [profileMemberId, setProfileMemberId] = useState(null);
  const [guildXpDraft, setGuildXpDraft] = useState('0');
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [notice, setNotice] = useState('');
  const [pendingKickMember, setPendingKickMember] = useState(null);
  const [isRemovingMember, setIsRemovingMember] = useState(false);
  const [removeMemberError, setRemoveMemberError] = useState('');

  const refresh = useCallback(async (preferredGuildId = '') => {
    const guildData = await apiRequest('/api/guilds');
    const nextJoined = guildData.joined || [];
    setJoinedGuilds(nextJoined);
    setActiveGuildId((currentId) => {
      if (preferredGuildId && nextJoined.some((guild) => guild.id === preferredGuildId)) return preferredGuildId;
      if (currentId && nextJoined.some((guild) => guild.id === currentId)) return currentId;
      return nextJoined[0]?.id || '';
    });
    return nextJoined;
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/guilds')
      .then((guildData) => {
        if (!active) return;
        const nextJoined = guildData.joined || [];
        setJoinedGuilds(nextJoined);
        setActiveGuildId((currentId) => preferredGuildId && nextJoined.some((guild) => guild.id === preferredGuildId)
          ? preferredGuildId
          : currentId && nextJoined.some((guild) => guild.id === currentId)
            ? currentId
            : nextJoined[0]?.id || '');
      })
      .catch((error) => {
        if (active) setNotice(error.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentPlayerId, preferredGuildId, refreshKey]);

  const activeGuild = useMemo(
    () => joinedGuilds.find((guild) => guild.id === activeGuildId) || null,
    [joinedGuilds, activeGuildId],
  );
  const activeProfileMember = activeGuild?.members.find((member) => member.id === profileMemberId);
  const isLeader = Boolean(activeGuild && activeGuild.leaderId === currentPlayerId);
  const joinedCount = joinedGuilds.length;
  const canCreateGuild = joinedCount < MAX_GUILDS_PER_PLAYER;

  const selectGuild = (guildId) => {
    setActiveGuildId(guildId);
    setSection('overview');
    setShowGuildPicker(false);
    setShowInviteForm(false);
    setHabitFormOpen(false);
    setEditingHabitId(null);
    setShowLeaveConfirm(false);
    setPendingKickMember(null);
    setRemoveMemberError('');
  };

  const openCreateForm = () => {
    setSection('overview');
    setCreateError('');
    setShowGuildPicker(false);
    setShowCreateForm((open) => !open);
  };

  const createGuild = async (event) => {
    event.preventDefault();
    const cleanName = guildName.trim();
    if (!cleanName) return setCreateError('Enter a name for your guild.');
    setCreateError('');
    try {
      const { guild } = await apiRequest('/api/guilds', { method: 'POST', body: { name: cleanName } });
      await refresh(guild.id);
      setGuildName('');
      setShowCreateForm(false);
      setNotice(`${cleanName} is ready. You are its leader.`);
    } catch (error) {
      setCreateError(error.message);
    }
  };

  const sendInvite = async (event) => {
    event.preventDefault();
    const cleanName = inviteName.trim();
    if (!activeGuild || !cleanName) return;
    setInviteError('');
    try {
      await apiRequest(`/api/guilds/${activeGuild.id}/invites`, {
        method: 'POST',
        body: { username: cleanName },
      });
      await refresh(activeGuild.id);
      setInviteName('');
      setNotice(`Invite for ${cleanName} is pending.`);
    } catch (error) {
      setInviteError(error.message);
    }
  };

  const removeInvite = async (guildId, inviteId) => {
    try {
      await apiRequest(`/api/guilds/${guildId}/invites/${inviteId}`, { method: 'DELETE' });
      await refresh(guildId);
      setNotice('Guild invite cancelled.');
    } catch (error) {
      setNotice(error.message);
    }
  };

  const removeMember = async (member) => {
    if (!activeGuild || member.id === currentPlayerId) return;
    setRemoveMemberError('');
    setPendingKickMember(member);
  };

  const confirmRemoveMember = async () => {
    if (!activeGuild || !pendingKickMember || isRemovingMember) return;
    const guildId = activeGuild.id;
    const member = pendingKickMember;
    setRemoveMemberError('');
    setIsRemovingMember(true);
    try {
      await apiRequest(`/api/guilds/${guildId}/members/${member.id}`, { method: 'DELETE' });
      if (profileMemberId === member.id) setProfileMemberId(null);
      await refresh(guildId);
      setNotice(`${member.name} was removed from ${activeGuild.name}.`);
      setPendingKickMember(null);
    } catch (error) {
      setRemoveMemberError(error.message);
    } finally {
      setIsRemovingMember(false);
    }
  };

  const resetHabitForm = () => {
    setEditingHabitId(null);
    setHabitName('');
    setHabitDetail('');
    setHabitXp('10');
    setHabitError('');
    setHabitFormOpen(false);
  };

  const toggleHabitForm = () => {
    if (habitFormOpen) return resetHabitForm();
    setEditingHabitId(null);
    setHabitName('');
    setHabitDetail('');
    setHabitXp('10');
    setHabitError('');
    setHabitFormOpen(true);
  };

  const startHabitEdit = (habit) => {
    setEditingHabitId(habit.id);
    setHabitName(habit.name);
    setHabitDetail(habit.detail || '');
    setHabitXp(String(habit.xp));
    setHabitError('');
    setHabitFormOpen(true);
  };

  const saveHabit = async (event) => {
    event.preventDefault();
    const cleanName = habitName.trim();
    const reward = Number(habitXp);
    if (!activeGuild || !cleanName) return setHabitError('Give this guild habit a name.');
    if (!Number.isInteger(reward) || reward < 1 || reward > 100) return setHabitError('EXP reward must be a whole number from 1 to 100.');
    setHabitError('');
    try {
      const path = `/api/guilds/${activeGuild.id}/habits${editingHabitId ? `/${editingHabitId}` : ''}`;
      await apiRequest(path, {
        method: editingHabitId ? 'PUT' : 'POST',
        body: { name: cleanName, detail: habitDetail.trim(), xp: reward },
      });
      clearApiCache();
      await refresh(activeGuild.id);
      setNotice(editingHabitId ? 'Guild habit updated.' : 'Guild habit added.');
      resetHabitForm();
    } catch (error) {
      setHabitError(error.message);
    }
  };

  const deleteHabit = async (habitId) => {
    if (!activeGuild) return;
    try {
      await apiRequest(`/api/guilds/${activeGuild.id}/habits/${habitId}`, { method: 'DELETE' });
      clearApiCache();
      await refresh(activeGuild.id);
      setNotice('Guild habit removed.');
    } catch (error) {
      setNotice(error.message);
    }
  };

  const completeHabit = async (habit) => {
    if (!activeGuild || habit.completedBy?.[currentPlayerId]) return;
    try {
      const result = await apiRequest(`/api/guilds/${activeGuild.id}/habits/${habit.id}/completions`, {
        method: 'POST',
        body: {},
      });
      await refresh(activeGuild.id);
      setNotice(`+${result.xpEarned} guild EXP added to your ${activeGuild.name} profile.`);
    } catch (error) {
      setNotice(error.message);
    }
  };

  const openPlayerProfile = (member) => {
    setProfileMemberId(member.id);
    setGuildXpDraft(String(member.xp));
  };

  const updateMyGuildAvatar = async (avatarId) => {
    if (!activeGuild || !AVATAR_OPTIONS.some((avatar) => avatar.id === avatarId)) return;
    try {
      await apiRequest(`/api/guilds/${activeGuild.id}/my-avatar`, {
        method: 'PUT',
        body: { avatar: avatarId },
      });
      await refresh(activeGuild.id);
    } catch (error) {
      setNotice(error.message);
    }
  };

  const saveGuildXp = async (event) => {
    event.preventDefault();
    const nextXp = Number(guildXpDraft);
    if (!activeGuild || !activeProfileMember || !Number.isInteger(nextXp) || nextXp < 0) return;
    try {
      await apiRequest(`/api/guilds/${activeGuild.id}/members/${activeProfileMember.id}/xp`, {
        method: 'PUT',
        body: { xp: nextXp },
      });
      await refresh(activeGuild.id);
      setNotice(`${activeProfileMember.name}'s EXP was updated in ${activeGuild.name} only.`);
      setProfileMemberId(null);
    } catch (error) {
      setNotice(error.message);
    }
  };

  const leaveActiveGuild = async () => {
    if (!activeGuild) return;
    const leavingGuild = activeGuild;
    try {
      const result = await apiRequest(`/api/guilds/${leavingGuild.id}/membership`, { method: 'DELETE' });
      clearApiCache();
      await refresh('');
      setShowLeaveConfirm(false);
      setSection('overview');
      setNotice(result.closed
        ? `You left ${result.guildName}. It closed because you were its last player.`
        : result.newLeader
          ? `You left ${result.guildName}. ${result.newLeader.name} is now the guild leader.`
          : `You left ${result.guildName}.`);
    } catch (error) {
      setNotice(error.message);
    }
  };

  return {
    joinedGuilds,
    activeGuild,
    activeProfileMember,
    currentPlayerId,
    isLoading,
    isLeader,
    joinedCount,
    canCreateGuild,
    section,
    setSection,
    selectGuild,
    showGuildPicker,
    setShowGuildPicker,
    showCreateForm,
    guildName,
    setGuildName,
    createError,
    createGuild,
    openCreateForm,
    closeCreateForm: () => setShowCreateForm(false),
    removeMember,
    pendingKickMember,
    isRemovingMember,
    removeMemberError,
    confirmRemoveMember,
    cancelRemoveMember: () => {
      if (isRemovingMember) return;
      setPendingKickMember(null);
      setRemoveMemberError('');
    },
    showInviteForm,
    toggleInviteForm: () => {
      setShowInviteForm((open) => !open);
      setInviteError('');
    },
    inviteName,
    setInviteName,
    inviteError,
    sendInvite,
    removeInvite,
    habitFormOpen,
    editingHabitId,
    habitName,
    setHabitName,
    habitDetail,
    setHabitDetail,
    habitXp,
    setHabitXp,
    habitError,
    toggleHabitForm,
    startHabitEdit,
    resetHabitForm,
    saveHabit,
    deleteHabit,
    completeHabit,
    openPlayerProfile,
    closePlayerProfile: () => setProfileMemberId(null),
    guildXpDraft,
    setGuildXpDraft,
    saveGuildXp,
    updateMyGuildAvatar,
    showLeaveConfirm,
    openLeaveConfirm: () => setShowLeaveConfirm(true),
    closeLeaveConfirm: () => setShowLeaveConfirm(false),
    leaveActiveGuild,
    notice,
    dismissNotice: () => setNotice(''),
  };
}
