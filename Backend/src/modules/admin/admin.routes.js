const express = require("express");
const asyncHandler = require("../../shared/async-handler");
const { requireAuthentication } = require("../../middleware/require-authentication");
const requireAdmin = require("../../middleware/require-admin");
const controller = require("./admin.controller");

const router = express.Router();
router.use(requireAuthentication, requireAdmin);
router.get("/overview", asyncHandler(controller.getOverview));
router.get("/users", asyncHandler(controller.listUsers));
router.put("/users/:userId/status", asyncHandler(controller.updateAccountStatus));
router.put("/users/:userId/test-status", asyncHandler(controller.updateTestStatus));
router.post("/users/:userId/review", asyncHandler(controller.markSpamReviewed));
router.get("/spam", asyncHandler(controller.listSpamCandidates));

module.exports = router;
