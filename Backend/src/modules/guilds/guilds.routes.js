const express = require("express");
const asyncHandler = require("../../shared/async-handler");
const controller = require("./guilds.controller");
const { requireAuthentication } = require("../../middleware/require-authentication");

const router = express.Router();

router.use(requireAuthentication);
router.get("/", asyncHandler(controller.listGuilds));
router.post("/", asyncHandler(controller.createGuild));
router.get("/invites", asyncHandler(controller.listInvites));
router.post("/invites/:inviteId/accept", asyncHandler(controller.acceptInvite));
router.post("/invites/:inviteId/decline", asyncHandler(controller.declineInvite));
router.delete("/:guildId/membership", asyncHandler(controller.leaveGuild));
router.delete("/:guildId/members/:playerId", asyncHandler(controller.removeMember));
router.post("/:guildId/invites", asyncHandler(controller.invitePlayer));
router.delete("/:guildId/invites/:inviteId", asyncHandler(controller.removeInvite));
router.post("/:guildId/habits", asyncHandler(controller.createHabit));
router.put("/:guildId/habits/:habitId", asyncHandler(controller.updateHabit));
router.delete("/:guildId/habits/:habitId", asyncHandler(controller.deleteHabit));
router.post("/:guildId/habits/:habitId/completions", asyncHandler(controller.completeHabit));
router.put("/:guildId/members/:playerId/xp", asyncHandler(controller.updateMemberXp));
router.put("/:guildId/my-avatar", asyncHandler(controller.updateMyAvatar));

module.exports = router;
