const service = require("./guilds.service");

async function listGuilds(req, res) {
  return res.status(200).json(await service.listGuilds(req.player.id, req.query));
}

async function createGuild(req, res) {
  const guild = await service.createGuild(req.player.id, req.body || {});
  return res.status(201).json({ guild });
}

async function leaveGuild(req, res) {
  return res.status(200).json(await service.leaveGuild(req.player.id, req.params.guildId));
}

async function removeMember(req, res) {
  return res.status(200).json(await service.removeMember(req.player.id, req.params.guildId, req.params.playerId));
}

async function invitePlayer(req, res) {
  const invite = await service.invitePlayer(req.player.id, req.params.guildId, req.body || {});
  return res.status(201).json({ invite });
}

async function listInvites(req, res) {
  return res.status(200).json({ invites: await service.listInvites(req.player.id) });
}

async function acceptInvite(req, res) {
  return res.status(200).json(await service.respondToInvite(req.player.id, req.params.inviteId, true));
}

async function declineInvite(req, res) {
  return res.status(200).json(await service.respondToInvite(req.player.id, req.params.inviteId, false));
}

async function removeInvite(req, res) {
  await service.removeInvite(req.player.id, req.params.guildId, req.params.inviteId);
  return res.status(200).json({ message: "Invite cancelled" });
}

async function createHabit(req, res) {
  const habit = await service.saveGuildHabit(req.player.id, req.params.guildId, null, req.body || {});
  return res.status(201).json({ habit });
}

async function updateHabit(req, res) {
  const habit = await service.saveGuildHabit(req.player.id, req.params.guildId, req.params.habitId, req.body || {});
  return res.status(200).json({ habit });
}

async function deleteHabit(req, res) {
  await service.deleteGuildHabit(req.player.id, req.params.guildId, req.params.habitId);
  return res.status(200).json({ message: "Guild habit removed" });
}

async function completeHabit(req, res) {
  return res.status(201).json(await service.completeGuildHabit(req.player.id, req.params.guildId, req.params.habitId));
}

async function updateMemberXp(req, res) {
  return res.status(200).json(await service.updateMemberXp(req.player.id, req.params.guildId, req.params.playerId, req.body || {}));
}

async function updateMyAvatar(req, res) {
  return res.status(200).json(await service.updateMyAvatar(req.player.id, req.params.guildId, req.body || {}));
}

module.exports = {
  listGuilds,
  createGuild,
  leaveGuild,
  removeMember,
  invitePlayer,
  listInvites,
  acceptInvite,
  declineInvite,
  removeInvite,
  createHabit,
  updateHabit,
  deleteHabit,
  completeHabit,
  updateMemberXp,
  updateMyAvatar,
};
