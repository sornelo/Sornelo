const RETENTION_DAYS = [1, 2, 7, 30];

function retentionMetric(eligibleValue, returningValue) {
  const eligibleUsers = Math.max(0, Number(eligibleValue) || 0);
  const returningUsers = Math.max(0, Number(returningValue) || 0);
  return {
    eligibleUsers,
    returningUsers,
    percentage: eligibleUsers === 0 ? null : Math.round((returningUsers / eligibleUsers) * 1000) / 10,
  };
}

function buildRetentionSummary(row = {}) {
  const days = {};
  for (const day of RETENTION_DAYS) {
    days[`day${day}`] = retentionMetric(row[`day${day}Eligible`], row[`day${day}Returning`]);
  }
  return {
    returningUsers: Math.max(0, Number(row.returningUsers) || 0),
    days,
  };
}

function buildRetentionCohorts(rows = []) {
  return rows.map((row) => {
    const cohort = {
      date: String(row.cohortDate).slice(0, 10),
      cohortUsers: Number(row.cohortUsers) || 0,
    };
    for (const day of RETENTION_DAYS) {
      cohort[`day${day}`] = retentionMetric(row[`day${day}Eligible`], row[`day${day}Returning`]);
    }
    return cohort;
  });
}

function retentionActivityJoins() {
  return RETENTION_DAYS.map((day) =>
    `LEFT JOIN user_activity_days AS day${day}Activity
       ON day${day}Activity.user_id = u.id
      AND day${day}Activity.activity_date = DATE_ADD(DATE(u.first_login_at), INTERVAL ${day} DAY)`,
  ).join("\n");
}

function retentionCountExpressions() {
  return RETENTION_DAYS.flatMap((day) => [
    `SUM(CASE WHEN DATE(u.first_login_at) <= DATE_SUB(UTC_DATE(), INTERVAL ${day} DAY)
         THEN 1 ELSE 0 END) AS day${day}Eligible`,
    `SUM(CASE WHEN DATE(u.first_login_at) <= DATE_SUB(UTC_DATE(), INTERVAL ${day} DAY)
                   AND day${day}Activity.user_id IS NOT NULL
         THEN 1 ELSE 0 END) AS day${day}Returning`,
  ]).join(",\n       ");
}

module.exports = {
  RETENTION_DAYS,
  retentionMetric,
  buildRetentionSummary,
  buildRetentionCohorts,
  retentionActivityJoins,
  retentionCountExpressions,
};
