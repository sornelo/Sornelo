const service = require("./progress.service");
const { isoDate } = require("../../shared/validation");

async function getDashboard(req, res) {
  return res.status(200).json(await service.dashboard(req.player.id));
}

async function listSkills(req, res) {
  return res.status(200).json({ skills: await service.listSkills(req.player.id) });
}

async function createSkill(req, res) {
  const skill = await service.createSkill(req.player.id, req.body || {});
  return res.status(201).json({ skill });
}

async function deleteSkill(req, res) {
  await service.deleteSkill(req.player.id, req.params.skillId);
  return res.status(204).end();
}

async function logPractice(req, res) {
  return res.status(200).json(await service.logPractice(req.player.id, req.params.skillId));
}

async function listAchievements(req, res) {
  return res.status(200).json({ achievements: await service.listPersonalAchievements(req.player.id) });
}

async function createAchievement(req, res) {
  const achievement = await service.createPersonalAchievement(req.player.id, req.body || {});
  return res.status(201).json({ achievement });
}

async function deleteAchievement(req, res) {
  await service.deletePersonalAchievement(req.player.id, req.params.achievementId);
  return res.status(204).end();
}

async function markAchievementEarned(req, res) {
  return res.status(200).json(await service.markAchievementEarned(req.player.id, req.params.achievementId));
}

async function listBadges(req, res) {
  return res.status(200).json({ badges: await service.listBadges(req.player.id) });
}

async function claimLoginXp(req, res) {
  const activityDate = req.body?.date === undefined ? null : isoDate(req.body.date, "Reward date");
  return res.status(200).json(await service.claimLoginXp(req.player.id, activityDate));
}

module.exports = {
  getDashboard,
  listSkills,
  createSkill,
  deleteSkill,
  logPractice,
  listAchievements,
  createAchievement,
  deleteAchievement,
  markAchievementEarned,
  listBadges,
  claimLoginXp,
};
