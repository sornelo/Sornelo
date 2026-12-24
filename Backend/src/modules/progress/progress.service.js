const crypto = require("node:crypto");
const db = require("../../config/database");
const AppError = require("../../shared/app-error");
const { requiredString, uuid } = require("../../shared/validation");

async function listSkills(userId) {
  const [rows] = await db.execute(
    `SELECT id, name, category, level, progress, created_at, updated_at
     FROM player_skills WHERE user_id = ? AND deleted_at IS NULL
     ORDER BY created_at ASC`,
    [userId],
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    level: Number(row.level),
    progress: Number(row.progress),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

async function createSkill(userId, input) {
  const name = requiredString(input.name, "Skill name", { min: 1, max: 60 });
  const category = requiredString(input.category || "Personal", "Skill category", { min: 1, max: 40 });
  const id = crypto.randomUUID();
  await db.execute(
    "INSERT INTO player_skills (id, user_id, name, category, level, progress) VALUES (?, ?, ?, ?, 1, 0)",
    [id, userId, name, category],
  );
  return { id, name, category, level: 1, progress: 0 };
}

async function deleteSkill(userId, skillIdValue) {
  const skillId = uuid(skillIdValue, "Skill ID");
  const [result] = await db.execute(
    `UPDATE player_skills SET deleted_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP()
     WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
    [skillId, userId],
  );
  if (result.affectedRows === 0) throw new AppError(404, "Skill not found", "SKILL_NOT_FOUND");
}

async function logPractice(userId, skillIdValue) {
  const skillId = uuid(skillIdValue, "Skill ID");
  const connection = await db.getConnection();
  let open = false;
  try {
    await connection.beginTransaction();
    open = true;
    const [rows] = await connection.execute(
      `SELECT id, level, progress FROM player_skills
       WHERE id = ? AND user_id = ? AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
      [skillId, userId],
    );
    const skill = rows[0];
    if (!skill) throw new AppError(404, "Skill not found", "SKILL_NOT_FOUND");

    const totalProgress = Number(skill.progress) + 10;
    const levelGain = Math.floor(totalProgress / 100);
    const progress = totalProgress % 100;
    const level = Number(skill.level) + levelGain;
    await connection.execute(
      "UPDATE player_skills SET level = ?, progress = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?",
      [level, progress, skillId],
    );
    await connection.execute(
      "INSERT INTO skill_practice_logs (id, skill_id, user_id, progress_awarded) VALUES (?, ?, ?, 10)",
      [crypto.randomUUID(), skillId, userId],
    );
    await connection.commit();
    open = false;
    return { id: skillId, level, progress, progressAwarded: 10 };
  } catch (error) {
    if (open) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listPersonalAchievements(userId) {
  const [rows] = await db.execute(
    `SELECT id, title, condition_text, created_at, earned_at
     FROM personal_achievements WHERE user_id = ? AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [userId],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    condition: row.condition_text,
    createdAt: row.created_at,
    earnedAt: row.earned_at,
  }));
}

async function createPersonalAchievement(userId, input) {
  const title = requiredString(input.title, "Achievement name", { min: 1, max: 60 });
  const condition = typeof input.condition === "string"
    ? input.condition.trim().slice(0, 120) || "Add a milestone to describe this achievement."
    : "Add a milestone to describe this achievement.";
  const id = crypto.randomUUID();
  await db.execute(
    "INSERT INTO personal_achievements (id, user_id, title, condition_text) VALUES (?, ?, ?, ?)",
    [id, userId, title, condition],
  );
  return { id, title, condition, earnedAt: null };
}

async function deletePersonalAchievement(userId, achievementIdValue) {
  const achievementId = uuid(achievementIdValue, "Achievement ID");
  const [result] = await db.execute(
    `UPDATE personal_achievements SET deleted_at = UTC_TIMESTAMP()
     WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
    [achievementId, userId],
  );
  if (result.affectedRows === 0) {
    throw new AppError(404, "Achievement not found", "ACHIEVEMENT_NOT_FOUND");
  }
}

async function markAchievementEarned(userId, achievementIdValue) {
  const achievementId = uuid(achievementIdValue, "Achievement ID");
  const [rows] = await db.execute(
    "SELECT id FROM personal_achievements WHERE id = ? AND user_id = ? AND deleted_at IS NULL LIMIT 1",
    [achievementId, userId],
  );
  if (!rows[0]) throw new AppError(404, "Achievement not found", "ACHIEVEMENT_NOT_FOUND");
  await db.execute(
    `UPDATE personal_achievements SET earned_at = COALESCE(earned_at, UTC_TIMESTAMP())
     WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
    [achievementId, userId],
  );
  return { id: achievementId, earned: true };
}

async function listBadges(userId) {
  const [guildRows] = await db.execute(
    "SELECT COUNT(*) AS guild_count FROM guild_memberships WHERE user_id = ?",
    [userId],
  );
  const [friendRows] = await db.execute(
    "SELECT COUNT(*) AS friend_count FROM guild_invites WHERE invited_by_user_id = ? AND status = 'accepted'",
    [userId],
  );
  const [dayRows] = await db.execute(
    `SELECT DISTINCT log_date FROM personal_habit_logs
     WHERE user_id = ? AND log_date <= UTC_DATE()
     ORDER BY log_date DESC LIMIT 120`,
    [userId],
  );

  const today = new Date().toISOString().slice(0, 10);
  const yesterdayDate = new Date(`${today}T00:00:00.000Z`);
  yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);
  let streak = 0;
  let expectedDate = dayRows[0]?.log_date === today ? today : yesterday;
  for (const row of dayRows) {
    if (row.log_date !== expectedDate) break;
    streak += 1;
    const nextDate = new Date(`${expectedDate}T00:00:00.000Z`);
    nextDate.setUTCDate(nextDate.getUTCDate() - 1);
    expectedDate = nextDate.toISOString().slice(0, 10);
  }

  const guildCount = Number(guildRows[0].guild_count);
  const friendCount = Number(friendRows[0].friend_count);
  return [
    {
      id: "guild",
      title: "Join a Guild",
      unlocked: guildCount > 0,
      progressValue: guildCount > 0 ? 100 : 0,
      progress: guildCount > 0 ? "First guild joined" : "Join a guild to earn this badge",
      detail: guildCount > 0 ? "Awarded after joining your first guild." : "Awarded after joining your first guild.",
    },
    {
      id: "active",
      title: "Keep showing up",
      unlocked: streak >= 7,
      streak,
      progressValue: Math.min(100, Math.round((streak / 7) * 100)),
      progress: `${streak} day streak`,
      detail: `Current check-in streak: ${streak} ${streak === 1 ? "day" : "days"}`,
    },
    {
      id: "friend",
      title: "Invite a friend",
      unlocked: friendCount > 0,
      count: friendCount,
      progressValue: friendCount > 0 ? 100 : 0,
      progress: `${friendCount} / 1 friends`,
      detail: "Invite a verified Sornelo player to a guild you lead. When they accept, they earn the Guild badge and you earn Friendly.",
    },
  ];
}

async function dashboard(userId) {
  const date = new Date().toISOString().slice(0, 10);
  const [playerRows] = await db.execute(
    `SELECT id, username, email, primary_focus, experience_points, avatar_style, profile_photo_data, created_at
     FROM users WHERE id = ? LIMIT 1`,
    [userId],
  );
  const player = playerRows[0];
  if (!player) throw new AppError(404, "Player account not found", "PLAYER_NOT_FOUND");

  const [habitRows] = await db.execute(
    `SELECT h.id, h.title, h.kind, h.weight, l.status
     FROM personal_habits AS h
     LEFT JOIN personal_habit_logs AS l ON l.habit_id = h.id AND l.log_date = ?
     WHERE h.user_id = ? AND h.planned_for = ? AND h.archived_at IS NULL
     ORDER BY h.created_at ASC`,
    [date, userId, date],
  );
  const [habitCountRows] = await db.execute(
    `SELECT
       (SELECT COUNT(*) FROM personal_habits
        WHERE user_id = ? AND archived_at IS NULL)
       +
       (SELECT COUNT(*) FROM guild_habits AS gh
        INNER JOIN guild_memberships AS gm ON gm.guild_id = gh.guild_id
        WHERE gm.user_id = ? AND gh.deleted_at IS NULL) AS habit_count`,
    [userId, userId],
  );
  const [guildRows] = await db.execute(
    `SELECT g.id, g.name, m.guild_xp, m.avatar
     FROM guild_memberships AS m INNER JOIN guilds AS g ON g.id = m.guild_id
     WHERE m.user_id = ? ORDER BY m.joined_at ASC`,
    [userId],
  );
  const [skillRows] = await db.execute(
    "SELECT COUNT(*) AS skill_count FROM player_skills WHERE user_id = ? AND deleted_at IS NULL",
    [userId],
  );
  const xp = Number(player.experience_points || 0);

  return {
    player: {
      id: player.id,
      username: player.username,
      email: player.email,
      primaryFocus: player.primary_focus,
      avatar: player.avatar_style,
      profilePhoto: player.profile_photo_data,
      experiencePoints: xp,
      level: Math.floor(xp / 300) + 1,
      createdAt: player.created_at,
    },
    habits: habitRows.map((row) => ({
      id: row.id,
      title: row.title,
      kind: row.kind,
      weight: Number(row.weight),
      status: row.status || "Next up",
    })),
    hasAnyHabits: Number(habitCountRows[0].habit_count) > 0,
    guilds: guildRows.map((row) => ({
      id: row.id,
      name: row.name,
      xp: Number(row.guild_xp),
      avatar: row.avatar,
    })),
    skillCount: Number(skillRows[0].skill_count),
    date,
  };
}

module.exports = {
  listSkills,
  createSkill,
  deleteSkill,
  logPractice,
  listPersonalAchievements,
  createPersonalAchievement,
  deletePersonalAchievement,
  markAchievementEarned,
  listBadges,
  dashboard,
};
