const db = require("../../config/database");
const AppError = require("../../shared/app-error");

const DISPOSABLE_DOMAINS = [
  "10minutemail.com",
  "guerrillamail.com",
  "mailinator.com",
  "tempmail.com",
  "trashmail.com",
  "yopmail.com",
];
const SPAM_FILTER_SQL = `(
  (email_verified_at IS NULL AND created_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 24 HOUR))
  OR LOWER(SUBSTRING_INDEX(email, '@', -1)) IN (${DISPOSABLE_DOMAINS.map(() => "?").join(", ")})
  OR LOWER(username) REGEXP '(^|[._-])(spam|fake|promo|test|bot)([0-9]*|[._-]|$)'
  OR username REGEXP '^[0-9]{5,}$'
)`;

function spamReasons(user) {
  const reasons = [];
  const domain = user.email.split("@").at(-1)?.toLowerCase();
  if (DISPOSABLE_DOMAINS.includes(domain)) reasons.push("Temporary email domain");
  const createdAt = new Date(String(user.createdAt).replace(" ", "T") + "Z").getTime();
  if (!user.emailVerifiedAt && createdAt < Date.now() - 24 * 60 * 60 * 1000) {
    reasons.push("Email has not been verified after 24 hours");
  }
  if (/(^|[._-])(spam|bot|fake|promo|test)(\d*|[._-]|$)/i.test(user.username) || /^\d{5,}$/.test(user.username)) {
    reasons.push("Username matches a common spam pattern");
  }
  return reasons;
}

function mapUser(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    primaryFocus: row.primary_focus,
    createdAt: row.created_at,
    lastActiveAt: row.last_active_at,
    emailVerifiedAt: row.email_verified_at,
    accountStatus: row.account_status,
  };
}

async function getOverview() {
  const statements = [
    ["SELECT COUNT(*) AS value FROM users", []],
    ["SELECT COUNT(*) AS value FROM users WHERE created_at >= UTC_DATE()", []],
    ["SELECT COUNT(*) AS value FROM users WHERE created_at >= DATE_SUB(UTC_DATE(), INTERVAL 6 DAY)", []],
    ["SELECT COUNT(*) AS value FROM users WHERE last_active_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 24 HOUR)", []],
    ["SELECT COUNT(*) AS value FROM users WHERE last_active_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 7 DAY)", []],
    ["SELECT COUNT(*) AS value FROM users WHERE email_verified_at IS NULL", []],
    ["SELECT COUNT(*) AS value FROM users WHERE account_status = 'suspended'", []],
    [`SELECT DATE(created_at) AS signup_date, COUNT(*) AS count
      FROM users WHERE created_at >= DATE_SUB(UTC_DATE(), INTERVAL 13 DAY)
      GROUP BY DATE(created_at) ORDER BY signup_date ASC`, []],
    [`SELECT id, username, email, created_at, email_verified_at, account_status
      FROM users ORDER BY created_at DESC LIMIT 6`, []],
  ];
  const results = await Promise.all(statements.map(([sql, params]) => db.execute(sql, params)));
  const scalar = (index) => Number(results[index][0][0]?.value || 0);
  const signupCounts = new Map(results[7][0].map((row) => [String(row.signup_date).slice(0, 10), Number(row.count)]));
  const signupsByDay = Array.from({ length: 14 }, (_, offset) => {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - 13 + offset);
    const key = date.toISOString().slice(0, 10);
    return { date: key, count: signupCounts.get(key) || 0 };
  });

  return {
    metrics: {
      totalUsers: scalar(0),
      newSignupsToday: scalar(1),
      newSignups7d: scalar(2),
      dailyActiveUsers: scalar(3),
      weeklyActiveUsers: scalar(4),
      pendingVerifications: scalar(5),
      suspendedUsers: scalar(6),
    },
    signupsByDay,
    recentSignups: results[8][0].map(mapUser),
  };
}

async function listUsers({ query = "", status = "all", page = 1 }) {
  const conditions = [];
  const params = [];
  const cleanQuery = query.trim().slice(0, 120);
  if (cleanQuery) {
    conditions.push("(username LIKE ? OR email LIKE ?)");
    params.push(`%${cleanQuery}%`, `%${cleanQuery}%`);
  }
  if (status === "active") conditions.push("account_status = 'active' AND email_verified_at IS NOT NULL");
  if (status === "suspended") conditions.push("account_status = 'suspended'");
  if (status === "unverified") conditions.push("email_verified_at IS NULL");

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const pageSize = 12;
  const safePage = Math.max(1, Math.min(100000, Number.parseInt(page, 10) || 1));
  const offset = (safePage - 1) * pageSize;
  const [[countRows], [rows]] = await Promise.all([
    db.execute(`SELECT COUNT(*) AS total FROM users ${where}`, params),
    db.execute(
      `SELECT id, username, email, primary_focus, created_at, last_active_at,
              email_verified_at, account_status
       FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset],
    ),
  ]);
  const total = Number(countRows[0]?.total || 0);
  return { users: rows.map(mapUser), total, page: safePage, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

async function listSpamCandidates() {
  const params = [...DISPOSABLE_DOMAINS];
  const [[countRows], [rows]] = await Promise.all([
    db.execute(`SELECT COUNT(*) AS total FROM users WHERE spam_reviewed_at IS NULL AND ${SPAM_FILTER_SQL}`, params),
    db.execute(
      `SELECT id, username, email, primary_focus, created_at, last_active_at,
              email_verified_at, account_status
       FROM users WHERE spam_reviewed_at IS NULL AND ${SPAM_FILTER_SQL}
       ORDER BY created_at DESC LIMIT 100`,
      params,
    ),
  ]);
  const candidates = rows.map((row) => {
    const user = mapUser(row);
    return { ...user, reasons: spamReasons(user) };
  });
  return { candidates, total: Number(countRows[0]?.total || 0), truncated: Number(countRows[0]?.total || 0) > candidates.length };
}

async function updateAccountStatus(actorId, userId, status) {
  if (actorId === userId) throw new AppError(400, "You cannot change your own account status", "SELF_STATUS_CHANGE");
  if (!["active", "suspended"].includes(status)) throw new AppError(400, "Choose a valid account status", "INVALID_ACCOUNT_STATUS");
  const [result] = await db.execute("UPDATE users SET account_status = ? WHERE id = ?", [status, userId]);
  if (result.affectedRows === 0) {
    const [rows] = await db.execute("SELECT id FROM users WHERE id = ? LIMIT 1", [userId]);
    if (!rows[0]) throw new AppError(404, "That account could not be found", "USER_NOT_FOUND");
  }
  if (status === "suspended") {
    await db.execute("DELETE FROM auth_sessions WHERE user_id = ?", [userId]);
  }
  return { id: userId, accountStatus: status };
}

async function markSpamReviewed(userId) {
  const [result] = await db.execute(
    "UPDATE users SET spam_reviewed_at = UTC_TIMESTAMP() WHERE id = ? AND spam_reviewed_at IS NULL",
    [userId],
  );
  if (result.affectedRows === 0) throw new AppError(404, "That spam check is no longer in the review queue", "SPAM_REVIEW_NOT_FOUND");
  return { id: userId, reviewed: true };
}

module.exports = { getOverview, listUsers, listSpamCandidates, updateAccountStatus, markSpamReviewed };
