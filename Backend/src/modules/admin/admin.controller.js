const service = require("./admin.service");

async function getOverview(req, res) {
  return res.status(200).json(await service.getOverview());
}

async function listUsers(req, res) {
  return res.status(200).json(await service.listUsers({ query: req.query.q || "", status: req.query.status || "all", page: req.query.page || 1 }));
}

async function listSpamCandidates(req, res) {
  return res.status(200).json(await service.listSpamCandidates());
}

async function updateAccountStatus(req, res) {
  return res.status(200).json({ user: await service.updateAccountStatus(req.player.id, req.params.userId, req.body?.status) });
}

async function updateTestStatus(req, res) {
  return res.status(200).json({ user: await service.updateTestStatus(req.params.userId, req.body?.isTest) });
}

async function markSpamReviewed(req, res) {
  return res.status(200).json(await service.markSpamReviewed(req.params.userId));
}

module.exports = { getOverview, listUsers, listSpamCandidates, updateAccountStatus, updateTestStatus, markSpamReviewed };
