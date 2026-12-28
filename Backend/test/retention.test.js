const test = require("node:test");
const assert = require("node:assert/strict");
process.env.NODE_ENV ||= "test";
process.env.DATABASE_HOST ||= "127.0.0.1";
process.env.DATABASE_USER ||= "davrilo_test";
process.env.DATABASE_NAME ||= "davrilo_test";
const {
  RETENTION_DAYS,
  buildRetentionCohorts,
  buildRetentionSummary,
  retentionActivityJoins,
  retentionCountExpressions,
  retentionMetric,
} = require("../src/modules/admin/retention-calculations");
const { recordDailyActivity, recordUserActivity, recordAuthenticatedActivity } = require("../src/modules/auth/activity-tracking");

test("retention percentages use only users eligible for the exact cohort day", () => {
  assert.deepEqual(retentionMetric(8, 3), {
    eligibleUsers: 8,
    returningUsers: 3,
    percentage: 37.5,
  });
  assert.deepEqual(retentionMetric(0, 0), {
    eligibleUsers: 0,
    returningUsers: 0,
    percentage: null,
  });

  const summary = buildRetentionSummary({
    returningUsers: 5,
    day1Eligible: 10,
    day1Returning: 4,
    day2Eligible: 8,
    day2Returning: 2,
    day7Eligible: 3,
    day7Returning: 1,
    day30Eligible: 0,
    day30Returning: 0,
  });

  assert.equal(summary.returningUsers, 5);
  assert.equal(summary.days.day1.percentage, 40);
  assert.equal(summary.days.day2.percentage, 25);
  assert.equal(summary.days.day7.percentage, 33.3);
  assert.equal(summary.days.day30.percentage, null);
});

test("retention cohorts preserve UTC dates and eligible return counts", () => {
  const cohorts = buildRetentionCohorts([{
    cohortDate: "2026-12-01",
    cohortUsers: 12,
    day1Eligible: 12,
    day1Returning: 6,
    day2Eligible: 12,
    day2Returning: 4,
    day7Eligible: 12,
    day7Returning: 3,
    day30Eligible: 0,
    day30Returning: 0,
  }]);

  assert.equal(cohorts[0].date, "2026-12-01");
  assert.equal(cohorts[0].cohortUsers, 12);
  assert.equal(cohorts[0].day1.percentage, 50);
  assert.equal(cohorts[0].day30.percentage, null);
});

test("cohort SQL uses exact UTC calendar return dates and waits for day eligibility", () => {
  const joins = retentionActivityJoins();
  const counts = retentionCountExpressions();
  assert.deepEqual(RETENTION_DAYS, [1, 2, 7, 30]);
  for (const day of RETENTION_DAYS) {
    assert.match(joins, new RegExp(`activity_date = DATE_ADD\\(DATE\\(u\\.first_login_at\\), INTERVAL ${day} DAY\\)`));
    assert.match(counts, new RegExp(`DATE\\(u\\.first_login_at\\) <= DATE_SUB\\(UTC_DATE\\(\\), INTERVAL ${day} DAY\\)`));
    assert.match(counts, new RegExp(`day${day}Activity\\.user_id IS NOT NULL`));
  }
});

test("daily activity writes are idempotent and preserve the first visit timestamp", async () => {
  const rows = new Map();
  const userId = "8e7f9a70-ef1c-4dd3-861a-22aa9220c701";
  const user = { current_login_streak: 0, longest_login_streak: 0, streak_last_date: null, experience_points: 20 };
  const connection = {
    async execute(sql, params) {
      if (sql.includes("UPDATE users") && sql.includes("first_login_at")) {
        assert.match(sql, /first_login_at = COALESCE\(first_login_at, UTC_TIMESTAMP\(\)\)/);
        assert.match(sql, /last_active_at = UTC_TIMESTAMP\(\)/);
        assert.deepEqual(params, [userId]);
        return [{ affectedRows: 1 }, []];
      }
      if (sql.includes("INSERT IGNORE INTO user_activity_days")) {
        assert.deepEqual(params, [userId]);
        const key = `${params[0]}:2026-12-26`;
        const isNew = !rows.has(key);
        if (isNew) rows.set(key, { userId: params[0], activityDate: "2026-12-26", firstSeenAt: "2026-12-26 01:00:00", claimed: false, xp: 0, streak: 0 });
        return [{ affectedRows: isNew ? 1 : 0 }, []];
      }
      if (sql.includes("UPDATE user_activity_days") && sql.includes("login_reward_xp = ?")) {
        const row = rows.get(`${params[2]}:2026-12-26`);
        row.xp = params[0];
        row.streak = params[1];
        return [{ affectedRows: 1 }, []];
      }
      if (sql.includes("SELECT COUNT(*) AS pending_days")) {
        const row = rows.get(`${params[0]}:2026-12-26`);
        return [[{ pending_days: row && !row.claimed && row.xp > 0 ? 1 : 0, pending_xp: row && !row.claimed ? row.xp : 0 }], []];
      }
      if (sql.includes("UPDATE user_activity_days")) {
        assert.match(sql, /activity_date = UTC_DATE\(\)/);
        assert.fail("Daily activity must leave login rewards unclaimed");
      }
      if (sql.includes("SELECT current_login_streak")) {
        assert.match(sql, /DATEDIFF\(UTC_DATE\(\), streak_last_date\)/);
        const daysSince = user.streak_last_date ? 0 : null;
        return [[{ ...user, days_since_last_streak_visit: daysSince }], []];
      }
      assert.match(sql, /streak_last_date = UTC_DATE\(\)/);
      user.current_login_streak = params[0];
      user.longest_login_streak = params[1];
      user.streak_last_date = "2026-12-26";
      return [{ affectedRows: 1 }, []];
    },
  };

  const firstActivity = await recordUserActivity(connection, userId);
  const repeatedActivity = await recordUserActivity(connection, userId);
  assert.equal(rows.size, 1);
  assert.equal(rows.get(`${userId}:2026-12-26`).firstSeenAt, "2026-12-26 01:00:00");
  assert.equal(user.experience_points, 20);
  assert.equal(user.current_login_streak, 1);
  assert.equal(firstActivity.experiencePoints, 20);
  assert.equal(firstActivity.pendingLoginReward.pendingXp, 10);
  assert.equal(repeatedActivity.pendingLoginReward.pendingXp, 10);
  assert.equal(rows.get(`${userId}:2026-12-26`).claimed, false);

  await recordDailyActivity(connection, userId);
  assert.equal(rows.size, 1);
});

test("admin overview filters test accounts from every metric and returns eligible retention values", async () => {
  const db = require("../src/config/database");
  const adminService = require("../src/modules/admin/admin.service");
  const originalExecute = db.execute;
  const queries = [];
  db.execute = async (sql) => {
    queries.push(sql);
    if (sql.includes("AS signup_date")) return [[], []];
    if (sql.includes("AS cohortDate")) return [[], []];
    if (sql.includes("AS returningUsers")) {
      return [[{
        returningUsers: 2,
        day1Eligible: 4,
        day1Returning: 2,
        day2Eligible: 3,
        day2Returning: 1,
        day7Eligible: 0,
        day7Returning: 0,
        day30Eligible: 0,
        day30Returning: 0,
      }], []];
    }
    if (sql.includes("AS accountsCreatedHabits")) {
      return [[{
        accountsCreatedHabits: 13,
        accountsCompletedHabits: 9,
        accountsJoinedGroups: 6,
        accountsSentInvites: 4,
        personalCheckins7d: 31,
        groupCheckins7d: 12,
      }], []];
    }
    return [[{ value: 0 }], []];
  };

  try {
    const overview = await adminService.getOverview();
    assert.equal(overview.retention.returningUsers, 2);
    assert.equal(overview.retention.days.day1.percentage, 50);
    assert.equal(overview.retention.days.day2.percentage, 33.3);
    assert.equal(overview.retention.days.day7.percentage, null);
    assert.deepEqual(overview.productUsage, {
      accountsCreatedHabits: 13,
      accountsCompletedHabits: 9,
      accountsJoinedGroups: 6,
      accountsSentInvites: 4,
      personalCheckins7d: 31,
      groupCheckins7d: 12,
    });
    assert.equal(queries.length, 12);
    for (const sql of queries) assert.match(sql, /is_test\s*=\s*0/);
  } finally {
    db.execute = originalExecute;
  }
});

test("admin test-account control requires a boolean and stores it as a database flag", async () => {
  const db = require("../src/config/database");
  const adminService = require("../src/modules/admin/admin.service");
  const originalExecute = db.execute;
  let savedParams;
  db.execute = async (sql, params) => {
    assert.match(sql, /UPDATE users SET is_test = \?/);
    savedParams = params;
    return [{ affectedRows: 1 }, []];
  };

  try {
    const result = await adminService.updateTestStatus("8e7f9a70-ef1c-4dd3-861a-22aa9220c701", true);
    assert.equal(result.isTest, true);
    assert.deepEqual(savedParams, [1, "8e7f9a70-ef1c-4dd3-861a-22aa9220c701"]);
    await assert.rejects(
      adminService.updateTestStatus("8e7f9a70-ef1c-4dd3-861a-22aa9220c701", "true"),
      { code: "INVALID_TEST_STATUS" },
    );
  } finally {
    db.execute = originalExecute;
  }
});

test("activity database errors roll back the write and release the connection", async () => {
  let rolledBack = false;
  let released = false;
  const connection = {
    async beginTransaction() {},
    async execute(sql) {
      if (sql.includes("INSERT IGNORE INTO user_activity_days")) throw new Error("activity table unavailable");
      return [{ affectedRows: 1 }, []];
    },
    async commit() { throw new Error("Unexpected commit"); },
    async rollback() { rolledBack = true; },
    release() { released = true; },
  };

  await assert.rejects(
    recordAuthenticatedActivity("8e7f9a70-ef1c-4dd3-861a-22aa9220c701", { getConnection: async () => connection }),
    /activity table unavailable/,
  );
  assert.equal(rolledBack, true);
  assert.equal(released, true);
});
