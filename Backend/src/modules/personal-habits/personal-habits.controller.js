const service = require("./personal-habits.service");

async function listHabits(req, res) {
  return res.status(200).json(await service.getHabits(req.player.id, req.query));
}

async function createHabit(req, res) {
  const habit = await service.createHabit(req.player.id, req.body || {});
  return res.status(201).json({ habit });
}

async function getHabitHistory(req, res) {
  return res.status(200).json(await service.getHabitHistory(req.player.id, req.query));
}

async function copyHabits(req, res) {
  return res.status(200).json(await service.copyHabits(req.player.id, req.body || {}));
}

async function removeHabit(req, res) {
  await service.removeHabit(req.player.id, req.params.habitId);
  return res.status(200).json({ message: "Habit removed" });
}

async function setHabitStatus(req, res) {
  const result = await service.setHabitStatus(req.player.id, req.params.habitId, req.body || {});
  return res.status(200).json(result);
}

module.exports = { listHabits, getHabitHistory, createHabit, copyHabits, removeHabit, setHabitStatus };
