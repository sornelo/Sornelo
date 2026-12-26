const crypto = require("node:crypto");
const db = require("../../config/database");
const AppError = require("../../shared/app-error");
const { requiredString, uuid, isoDate, integer, enumValue } = require("../../shared/validation");

const MAX_HABITS_PER_DAY = 8;
const HABIT_KINDS = ["good", "bad"];
const HABIT_STATUSES = ["done", "partial", "missed", "avoided", "slipped", "relapsed"];

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function xpForHabitStatus(kind, weight, status) {
  if ((kind === "good" && status === "done") || (kind === "bad" && status === "avoided")) {
    return Number(weight);
  }
  if ((kind === "good" && status === "partial") || (kind === "bad" && status === "slipped")) {
    return Math.round(Number(weight) / 2);
  }
  return 0;
}

function mapHabit(row) {
  return {
    id: row.id,
    title: row.title,
    kind: row.kind,
    weight: Number(row.weight),
    streak: Number(row.current_streak || 0),
    targetTime: row.target_time ? String(row.target_time).slice(0, 5) : "",
    plannedFor: row.planned_for,
  };
}

async function getHabits(userId, query) {
  if (query.from || query.to) {
    if (!query.from || !query.to) {
      throw new AppError(400, "Both from and to dates are required for a date range", "INVALID_INPUT");
    }
    const from = isoDate(query.from, "From date");
    const to = isoDate(query.to, "To date");
    if (from > to) throw new AppError(400, "From date must be on or before to date", "INVALID_INPUT");
    const [habitRows] = await db.execute(
      `SELECT id, title, kind, weight, target_time, planned_for
       FROM personal_habits
       WHERE user_id = ? AND planned_for BETWEEN ? AND ? AND archived_at IS NULL
       ORDER BY planned_for ASC, created_at ASC`,
      [userId, from, to],
    );
    const [logRows] = await db.execute(
      `SELECT l.id, l.habit_id, l.log_date, l.status, l.updated_at, h.title, h.kind
       FROM personal_habit_logs AS l
       INNER JOIN personal_habits AS h ON h.id = l.habit_id
       WHERE l.user_id = ? AND l.log_date BETWEEN ? AND ?
       ORDER BY l.log_date DESC, l.updated_at DESC`,
      [userId, from, to],
    );
    return {
      habits: habitRows.map(mapHabit),
      logs: logRows.map((row) => ({
        id: row.id,
        habitId: row.habit_id,
        date: row.log_date,
        status: row.status,
        title: row.title,
        kind: row.kind,
        updatedAt: row.updated_at,
      })),
    };
  }

  const plannedFor = isoDate(query.date || todayUtc());
  const [habitRows] = await db.execute(
    `SELECT h.id, h.title, h.kind, h.weight, h.target_time, h.planned_for,
            0 AS current_streak
     FROM personal_habits AS h
     WHERE h.user_id = ? AND h.planned_for = ? AND h.archived_at IS NULL
     ORDER BY h.created_at ASC`,
    [userId, plannedFor],
  );
  const [logRows] = await db.execute(
    `SELECT l.id, l.habit_id, l.log_date, l.status, l.updated_at, h.title, h.kind
     FROM personal_habit_logs AS l
     INNER JOIN personal_habits AS h ON h.id = l.habit_id
     WHERE l.user_id = ? AND l.log_date = ?
     ORDER BY l.updated_at DESC`,
    [userId, plannedFor],
  );

  return {
    date: plannedFor,
    habits: habitRows.map(mapHabit),
    logs: logRows.map((row) => ({
      id: row.id,
      habitId: row.habit_id,
      date: row.log_date,
      status: row.status,
      title: row.title,
      kind: row.kind,
      updatedAt: row.updated_at,
    })),
  };
}

async function getHabitHistory(userId, query) {
  const limit = integer(query.limit === undefined ? 250 : query.limit, "History limit", { min: 1, max: 500 });
  const before = query.before ? isoDate(query.before, "History cursor") : null;
  const [rows] = await db.execute(
    `SELECT l.id, h.id AS habit_id, h.planned_for AS log_date, l.status,
            COALESCE(l.updated_at, h.created_at) AS updated_at, h.title, h.kind
     FROM personal_habits AS h
     LEFT JOIN personal_habit_logs AS l
       ON l.habit_id = h.id AND l.user_id = h.user_id AND l.log_date = h.planned_for
     WHERE h.user_id = ? AND h.planned_for <= UTC_DATE() AND (? IS NULL OR h.planned_for < ?)
     ORDER BY h.planned_for DESC, COALESCE(l.updated_at, h.created_at) DESC
     LIMIT ?`,
    [userId, before, before, limit],
  );
  return {
    logs: rows.map((row) => ({
      id: row.id,
      habitId: row.habit_id,
      date: row.log_date,
      status: row.status,
      title: row.title,
      kind: row.kind,
      updatedAt: row.updated_at,
    })),
    hasMore: rows.length === limit,
    nextBefore: rows.length === limit ? rows[rows.length - 1].log_date : null,
  };
}

async function createHabit(userId, input) {
  const title = requiredString(input.title, "Habit name", { min: 1, max: 120 });
  const kind = enumValue(input.kind, "Habit type", HABIT_KINDS);
  const weight = integer(input.weight, "Points", { min: 1, max: 5 });
  const plannedFor = isoDate(input.plannedFor || todayUtc(), "Planned date");
  const targetTime = input.targetTime === "" || input.targetTime == null
    ? null
    : requiredString(input.targetTime, "Target time", { min: 5, max: 5 });
  if (targetTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(targetTime)) {
    throw new AppError(400, "Target time must use HH:mm format", "INVALID_INPUT");
  }

  const connection = await db.getConnection();
  let open = false;
  try {
    await connection.beginTransaction();
    open = true;
    await connection.execute("SELECT id FROM users WHERE id = ? FOR UPDATE", [userId]);
    const [countRows] = await connection.execute(
      "SELECT COUNT(*) AS habit_count FROM personal_habits WHERE user_id = ? AND planned_for = ? AND archived_at IS NULL",
      [userId, plannedFor],
    );
    if (Number(countRows[0].habit_count) >= MAX_HABITS_PER_DAY) {
      throw new AppError(409, `You can add up to ${MAX_HABITS_PER_DAY} habits per day`, "HABIT_LIMIT_REACHED");
    }

    const id = crypto.randomUUID();
    await connection.execute(
      `INSERT INTO personal_habits (id, user_id, title, kind, weight, target_time, planned_for)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, title, kind, weight, targetTime, plannedFor],
    );
    await connection.commit();
    open = false;
    return { id, title, kind, weight, streak: 0, targetTime: targetTime || "", plannedFor };
  } catch (error) {
    if (open) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function removeHabit(userId, habitIdValue) {
  const habitId = uuid(habitIdValue, "Habit ID");
  const [result] = await db.execute(
    `UPDATE personal_habits SET archived_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP()
     WHERE id = ? AND user_id = ? AND archived_at IS NULL`,
    [habitId, userId],
  );
  if (result.affectedRows === 0) throw new AppError(404, "Habit not found", "HABIT_NOT_FOUND");
}

async function setHabitStatus(userId, habitIdValue, input) {
  const habitId = uuid(habitIdValue, "Habit ID");
  const date = isoDate(input.date || todayUtc(), "Habit date");
  const status = input.status === "unset" ? "unset" : enumValue(input.status, "Habit status", HABIT_STATUSES);

  const connection = await db.getConnection();
  let open = false;
  try {
    await connection.beginTransaction();
    open = true;

    // Serialize check-in changes for this player so retries and concurrent clicks
    // cannot award the same habit points more than once.
    await connection.execute("SELECT id FROM users WHERE id = ? FOR UPDATE", [userId]);
    const [habitRows] = await connection.execute(
      `SELECT id, kind, weight FROM personal_habits
       WHERE id = ? AND user_id = ? AND planned_for = ? AND archived_at IS NULL
       LIMIT 1 FOR UPDATE`,
      [habitId, userId, date],
    );
    if (!habitRows[0]) throw new AppError(404, "Habit not found for this date", "HABIT_NOT_FOUND");

    const [logRows] = await connection.execute(
      `SELECT status FROM personal_habit_logs
       WHERE user_id = ? AND habit_id = ? AND log_date = ?
       LIMIT 1 FOR UPDATE`,
      [userId, habitId, date],
    );
    const habit = habitRows[0];
    const previousXp = xpForHabitStatus(habit.kind, habit.weight, logRows[0]?.status);
    const nextXp = status === "unset" ? 0 : xpForHabitStatus(habit.kind, habit.weight, status);

    if (status === "unset") {
      await connection.execute(
        "DELETE FROM personal_habit_logs WHERE user_id = ? AND habit_id = ? AND log_date = ?",
        [userId, habitId, date],
      );
    } else {
      await connection.execute(
        `INSERT INTO personal_habit_logs (id, user_id, habit_id, log_date, status)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), updated_at = UTC_TIMESTAMP()`,
        [crypto.randomUUID(), userId, habitId, date, status],
      );
    }

    const xpChange = nextXp - previousXp;
    if (xpChange !== 0) {
      await connection.execute(
        "UPDATE users SET experience_points = GREATEST(0, experience_points + ?) WHERE id = ?",
        [xpChange, userId],
      );
    }

    await connection.commit();
    open = false;
    return { habitId, date, status, xpEarned: nextXp, xpChange };
  } catch (error) {
    if (open) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function copyHabits(userId, input) {
  const fromDate = isoDate(input.fromDate, "Source date");
  const toDate = isoDate(input.toDate, "Destination date");
  if (fromDate === toDate) throw new AppError(400, "Choose two different dates", "INVALID_INPUT");
  const replace = input.replace === true;

  const connection = await db.getConnection();
  let open = false;
  try {
    await connection.beginTransaction();
    open = true;
    await connection.execute("SELECT id FROM users WHERE id = ? FOR UPDATE", [userId]);
    const [sourceRows] = await connection.execute(
      `SELECT title, kind, weight, target_time FROM personal_habits
       WHERE user_id = ? AND planned_for = ? AND archived_at IS NULL
       ORDER BY created_at ASC`,
      [userId, fromDate],
    );
    const [destinationRows] = await connection.execute(
      `SELECT id FROM personal_habits
       WHERE user_id = ? AND planned_for = ? AND archived_at IS NULL
       ORDER BY created_at ASC FOR UPDATE`,
      [userId, toDate],
    );
    const remainingCount = replace ? 0 : destinationRows.length;
    if (remainingCount + sourceRows.length > MAX_HABITS_PER_DAY) {
      throw new AppError(409, `You can have up to ${MAX_HABITS_PER_DAY} habits per day`, "HABIT_LIMIT_REACHED");
    }
    if (replace && destinationRows.length > 0) {
      await connection.execute(
        `UPDATE personal_habits SET archived_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP()
         WHERE user_id = ? AND planned_for = ? AND archived_at IS NULL`,
        [userId, toDate],
      );
    }

    const copied = [];
    for (const source of sourceRows) {
      const id = crypto.randomUUID();
      await connection.execute(
        `INSERT INTO personal_habits (id, user_id, title, kind, weight, target_time, planned_for)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, source.title, source.kind, source.weight, source.target_time, toDate],
      );
      copied.push({
        id,
        title: source.title,
        kind: source.kind,
        weight: Number(source.weight),
        streak: 0,
        targetTime: source.target_time ? String(source.target_time).slice(0, 5) : "",
        plannedFor: toDate,
      });
    }
    await connection.commit();
    open = false;
    return { habits: copied, fromDate, toDate };
  } catch (error) {
    if (open) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Could not roll back habit copy:", rollbackError);
      }
    }
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  getHabits,
  getHabitHistory,
  createHabit,
  removeHabit,
  setHabitStatus,
  copyHabits,
  MAX_HABITS_PER_DAY,
};
