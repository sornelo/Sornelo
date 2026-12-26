const db = require("../../config/database");
const { nextLoginStreak, loginRewardForStreak } = require("./streak-rewards");

async function recordDailyActivity(connection, userId) {
  const [result] = await connection.execute(
    `INSERT IGNORE INTO user_activity_days (user_id, activity_date, first_seen_at)
     VALUES (?, UTC_DATE(), UTC_TIMESTAMP())`,
    [userId],
  );
  return result.affectedRows === 1;
}

async function recordUserActivity(connection, userId) {
  await connection.execute(
    `UPDATE users
     SET first_login_at = COALESCE(first_login_at, UTC_TIMESTAMP()),
         last_active_at = UTC_TIMESTAMP()
     WHERE id = ?`,
    [userId],
  );
  const isNewDailyVisit = await recordDailyActivity(connection, userId);
  const [userRows] = await connection.execute(
    `SELECT current_login_streak, longest_login_streak, streak_last_date, experience_points,
            DATEDIFF(UTC_DATE(), streak_last_date) AS days_since_last_streak_visit
     FROM users WHERE id = ? LIMIT 1 FOR UPDATE`,
    [userId],
  );
  const user = userRows[0];
  if (!user) throw new Error("Player disappeared while recording daily activity");

  let currentLoginStreak = Number(user.current_login_streak || 0);
  let longestLoginStreak = Number(user.longest_login_streak || 0);
  if (isNewDailyVisit) {
    const nextStreak = nextLoginStreak({
      currentStreak: currentLoginStreak,
      daysSinceLastVisit: user.days_since_last_streak_visit === null
        ? null
        : Number(user.days_since_last_streak_visit),
    });
    const reward = loginRewardForStreak(nextStreak.streak);
    currentLoginStreak = reward.currentStreak;
    longestLoginStreak = Math.max(longestLoginStreak, currentLoginStreak);
    await connection.execute(
      `UPDATE users
       SET current_login_streak = ?, longest_login_streak = ?, streak_last_date = UTC_DATE()
       WHERE id = ?`,
      [currentLoginStreak, longestLoginStreak, userId],
    );
    await connection.execute(
      `UPDATE user_activity_days
       SET login_reward_xp = ?, login_reward_streak = ?
       WHERE user_id = ? AND activity_date = UTC_DATE() AND login_reward_xp = 0`,
      [reward.totalXp, currentLoginStreak, userId],
    );
  }

  const [pendingRows] = await connection.execute(
    `SELECT COUNT(*) AS pending_days, COALESCE(SUM(login_reward_xp), 0) AS pending_xp
     FROM user_activity_days
     WHERE user_id = ? AND activity_date <= UTC_DATE()
       AND login_reward_claimed = 0 AND login_reward_xp > 0`,
    [userId],
  );

  return {
    currentLoginStreak,
    longestLoginStreak,
    streakLastDate: isNewDailyVisit ? new Date().toISOString().slice(0, 10) : user.streak_last_date,
    experiencePoints: Number(user.experience_points || 0),
    pendingLoginReward: {
      pendingDays: Number(pendingRows[0]?.pending_days || 0),
      pendingXp: Number(pendingRows[0]?.pending_xp || 0),
    },
  };
}

async function recordAuthenticatedActivity(userId, database = db) {
  const connection = await database.getConnection();
  let transactionOpen = false;
  let activity;
  try {
    await connection.beginTransaction();
    transactionOpen = true;
    activity = await recordUserActivity(connection, userId);
    await connection.commit();
    transactionOpen = false;
  } catch (error) {
    if (transactionOpen) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Could not roll back user activity transaction:", rollbackError);
      }
    }
    throw error;
  } finally {
    connection.release();
  }
  return activity;
}

module.exports = {
  recordDailyActivity,
  recordUserActivity,
  recordAuthenticatedActivity,
};
