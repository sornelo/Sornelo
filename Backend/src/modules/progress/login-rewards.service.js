const db = require("../../config/database");

async function claimLoginRewards(userId, database = db, activityDate = null) {
  const connection = await database.getConnection();
  let transactionOpen = false;
  try {
    await connection.beginTransaction();
    transactionOpen = true;
    const dateCondition = activityDate ? " AND activity_date = ?" : "";
    const rewardParams = activityDate ? [userId, activityDate] : [userId];
    const [rewardRows] = await connection.execute(
      `SELECT activity_date, login_reward_xp, login_reward_streak
       FROM user_activity_days
       WHERE user_id = ? AND activity_date <= UTC_DATE()
         AND login_reward_claimed = 0 AND login_reward_xp > 0${dateCondition}
       ORDER BY activity_date ASC
       FOR UPDATE`,
      rewardParams,
    );

    const [playerRows] = await connection.execute(
      "SELECT experience_points FROM users WHERE id = ? LIMIT 1 FOR UPDATE",
      [userId],
    );
    const player = playerRows[0];
    if (!player) throw new Error("Player disappeared while claiming login XP");

    if (rewardRows.length === 0) {
      await connection.commit();
      transactionOpen = false;
      return { claimedXp: 0, claimedDays: 0, experiencePoints: Number(player.experience_points || 0), rewards: [] };
    }

    const totalRewardXp = rewardRows.reduce((total, row) => total + Number(row.login_reward_xp), 0);
    const currentExperience = Number(player.experience_points || 0);
    const claimedXp = Math.min(totalRewardXp, Math.max(0, 4294967295 - currentExperience));
    const dates = rewardRows.map((row) => row.activity_date);
    const placeholders = dates.map(() => "?").join(", ");
    await connection.execute(
      `UPDATE user_activity_days SET login_reward_claimed = 1
       WHERE user_id = ? AND activity_date IN (${placeholders})
         AND login_reward_claimed = 0 AND login_reward_xp > 0`,
      [userId, ...dates],
    );
    if (claimedXp > 0) {
      await connection.execute(
        `UPDATE users SET experience_points = experience_points + ? WHERE id = ?`,
        [claimedXp, userId],
      );
    }
    await connection.commit();
    transactionOpen = false;
    return {
      claimedXp,
      claimedDays: rewardRows.length,
      experiencePoints: currentExperience + claimedXp,
      rewards: rewardRows.map((row) => ({
        date: row.activity_date,
        streak: Number(row.login_reward_streak),
        dailyXp: 10,
        streakBonusXp: Math.max(0, Number(row.login_reward_xp) - 10),
        totalXp: Number(row.login_reward_xp),
      })),
    };
  } catch (error) {
    if (transactionOpen) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Could not roll back login reward claim:", rollbackError);
      }
    }
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { claimLoginRewards };
