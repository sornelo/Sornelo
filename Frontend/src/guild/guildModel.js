export const MAX_GUILD_MEMBERS = 5;
export const MAX_GUILDS_PER_PLAYER = 2;
export const XP_PER_LEVEL = 100;
export const AVATAR_OPTIONS = [
  { id: 'ember', label: 'Ember' },
  { id: 'leaf', label: 'Leaf' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'spark', label: 'Spark' },
];

export function getGuildLevel(xp) {
  const safeXp = Math.max(0, Number(xp) || 0);
  return {
    level: Math.floor(safeXp / XP_PER_LEVEL) + 1,
    currentLevelXp: safeXp % XP_PER_LEVEL,
    nextLevelXp: XP_PER_LEVEL,
  };
}

export function getGuildTotalXp(guild) {
  return guild.members.reduce((total, member) => total + member.xp, 0);
}

export function getPlayerInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('');
}
