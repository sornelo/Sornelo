const express = require("express");
const asyncHandler = require("../../shared/async-handler");
const controller = require("./personal-habits.controller");
const { requireAuthentication } = require("../../middleware/require-authentication");

const router = express.Router();

router.use(requireAuthentication);
router.get("/", asyncHandler(controller.listHabits));
router.get("/history", asyncHandler(controller.getHabitHistory));
router.post("/", asyncHandler(controller.createHabit));
router.post("/copy", asyncHandler(controller.copyHabits));
router.put("/:habitId/log", asyncHandler(controller.setHabitStatus));
router.delete("/:habitId", asyncHandler(controller.removeHabit));

module.exports = router;
