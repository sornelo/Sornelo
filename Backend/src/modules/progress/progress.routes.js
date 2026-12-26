const express = require("express");
const asyncHandler = require("../../shared/async-handler");
const controller = require("./progress.controller");
const { requireAuthentication } = require("../../middleware/require-authentication");

const router = express.Router();

router.use(requireAuthentication);
router.get("/dashboard", asyncHandler(controller.getDashboard));
router.get("/skills", asyncHandler(controller.listSkills));
router.post("/skills", asyncHandler(controller.createSkill));
router.delete("/skills/:skillId", asyncHandler(controller.deleteSkill));
router.post("/skills/:skillId/practice", asyncHandler(controller.logPractice));
router.get("/badges", asyncHandler(controller.listBadges));
router.post("/login-rewards/claim", asyncHandler(controller.claimLoginXp));
router.get("/personal-achievements", asyncHandler(controller.listAchievements));
router.post("/personal-achievements", asyncHandler(controller.createAchievement));
router.delete("/personal-achievements/:achievementId", asyncHandler(controller.deleteAchievement));
router.post("/personal-achievements/:achievementId/earn", asyncHandler(controller.markAchievementEarned));

module.exports = router;
