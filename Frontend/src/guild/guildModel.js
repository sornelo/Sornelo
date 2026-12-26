export const MAX_GUILD_MEMBERS = 5;
export const MAX_GUILDS_PER_PLAYER = 2;

export function getPlayerInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('');
}
