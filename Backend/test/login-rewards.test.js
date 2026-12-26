const test = require("node:test");
const assert = require("node:assert/strict");
process.env.NODE_ENV ||= "test";
process.env.DATABASE_HOST ||= "127.0.0.1";
process.env.DATABASE_USER ||= "sornelo_test";
process.env.DATABASE_NAME ||= "sornelo_test";
const { claimLoginRewards } = require("../src/modules/progress/login-rewards.service");

test("login XP claims are one-time and include streak bonus details", async () => {
  const rewards = [
    { activity_date: "2026-12-25", login_reward_xp: 10, login_reward_streak: 6 },
    { activity_date: "2026-12-26", login_reward_xp: 60, login_reward_streak: 7 },
  ];
  const player = { experience_points: 240 };
  let claimed = false;
  const connection = {
    async beginTransaction() {},
    async execute(sql, params) {
      if (sql.includes("SELECT activity_date")) return [claimed ? [] : rewards, []];
      if (sql.includes("SELECT experience_points")) return [[player], []];
      if (sql.includes("UPDATE user_activity_days SET login_reward_claimed = 1")) {
        assert.equal(params[0], "player-1");
        claimed = true;
        return [{ affectedRows: 2 }, []];
      }
      if (sql.includes("UPDATE users SET experience_points = experience_points + ?")) {
        assert.deepEqual(params, [70, "player-1"]);
        player.experience_points += params[0];
        return [{ affectedRows: 1 }, []];
      }
      assert.fail(`Unexpected SQL: ${sql}`);
    },
    async commit() {},
    async rollback() { assert.fail("Unexpected rollback"); },
    release() {},
  };
  const database = { getConnection: async () => connection };

  const result = await claimLoginRewards("player-1", database);
  assert.equal(result.claimedXp, 70);
  assert.equal(result.claimedDays, 2);
  assert.equal(result.experiencePoints, 310);
  assert.deepEqual(result.rewards[1], {
    date: "2026-12-26",
    streak: 7,
    dailyXp: 10,
    streakBonusXp: 50,
    totalXp: 60,
  });

  const repeated = await claimLoginRewards("player-1", database);
  assert.equal(repeated.claimedXp, 0);
  assert.equal(repeated.claimedDays, 0);
  assert.equal(player.experience_points, 310);
});

test("a login reward can be claimed by UTC date without claiming other days", async () => {
  const rewards = [
    { activity_date: "2026-12-25", login_reward_xp: 10, login_reward_streak: 6 },
    { activity_date: "2026-12-26", login_reward_xp: 60, login_reward_streak: 7 },
  ];
  const claimedDates = new Set();
  const player = { experience_points: 100 };
  const connection = {
    async beginTransaction() {},
    async execute(sql, params) {
      if (sql.includes("SELECT activity_date")) {
        assert.match(sql, /AND activity_date = \?/);
        assert.equal(params.length, 2);
        return [rewards.filter((reward) => reward.activity_date === params[1] && !claimedDates.has(reward.activity_date)), []];
      }
      if (sql.includes("SELECT experience_points")) return [[player], []];
      if (sql.includes("UPDATE user_activity_days SET login_reward_claimed = 1")) {
        assert.equal(params[0], "player-1");
        assert.equal(params.length, 2);
        claimedDates.add(params[1]);
        return [{ affectedRows: 1 }, []];
      }
      if (sql.includes("UPDATE users SET experience_points = experience_points + ?")) {
        player.experience_points += params[0];
        return [{ affectedRows: 1 }, []];
      }
      assert.fail(`Unexpected SQL: ${sql}`);
    },
    async commit() {},
    async rollback() { assert.fail("Unexpected rollback"); },
    release() {},
  };
  const database = { getConnection: async () => connection };

  const firstDay = await claimLoginRewards("player-1", database, "2026-12-25");
  assert.equal(firstDay.claimedXp, 10);
  assert.equal(firstDay.claimedDays, 1);
  assert.equal(player.experience_points, 110);
  assert.equal(claimedDates.has("2026-12-26"), false);

  const seventhDay = await claimLoginRewards("player-1", database, "2026-12-26");
  assert.equal(seventhDay.claimedXp, 60);
  assert.equal(seventhDay.claimedDays, 1);
  assert.equal(player.experience_points, 170);

  const repeated = await claimLoginRewards("player-1", database, "2026-12-25");
  assert.equal(repeated.claimedXp, 0);
  assert.equal(repeated.claimedDays, 0);
  assert.equal(player.experience_points, 170);
});

test("the app badge shows unclaimed login days and their milestone breakdown", async () => {
  const db = require("../src/config/database");
  const progressService = require("../src/modules/progress/progress.service");
  const originalExecute = db.execute;
  db.execute = async (sql) => {
    if (sql.includes("guild_count")) return [[{ guild_count: 0 }], []];
    if (sql.includes("friend_count")) return [[{ friend_count: 0 }], []];
    if (sql.includes("login_reward_streak")) {
      return [[
        { activity_date: "2026-12-25", login_reward_streak: 6, login_reward_xp: 10 },
        { activity_date: "2026-12-26", login_reward_streak: 7, login_reward_xp: 60 },
      ], []];
    }
    assert.fail(`Unexpected SQL: ${sql}`);
  };

  try {
    const badges = await progressService.listBadges("player-1");
    const loginXp = badges.find((badge) => badge.id === "loginXp");
    assert.equal(loginXp.claimAvailable, true);
    assert.equal(loginXp.pendingDays, 2);
    assert.equal(loginXp.pendingXp, 70);
    assert.equal(loginXp.rewards[1].streakBonusXp, 50);
  } finally {
    db.execute = originalExecute;
  }
});
