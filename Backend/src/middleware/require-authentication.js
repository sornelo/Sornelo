const crypto = require("node:crypto");
const db = require("../config/database");
const { recordAuthenticatedActivity } = require("../modules/auth/activity-tracking");

const COOKIE_NAME = "sornelo_session";

function readCookie(req, cookieName) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return "";

  for (const item of cookieHeader.split(";")) {
    const separator = item.indexOf("=");
    if (separator < 0) continue;
    if (item.slice(0, separator).trim() === cookieName) {
      try {
        return decodeURIComponent(item.slice(separator + 1).trim());
      } catch {
        return "";
      }
    }
  }

  return "";
}

function readSessionToken(req) {
  const authorization = req.headers.authorization;
  if (typeof authorization === "string" && authorization.startsWith("Bearer ")) {
    return authorization.slice(7).trim();
  }
  return readCookie(req, COOKIE_NAME);
}

function sessionCookieOptions(isProduction) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function expiredSessionCookieOptions(isProduction) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
  };
}

async function requireAuthentication(req, res, next) {
  const token = readSessionToken(req);
  if (!token || token.length > 256) {
    return res.status(401).json({ message: "Please log in to continue" });
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  try {
    const [rows] = await db.execute(
      `SELECT u.id, u.username, u.email, u.primary_focus, u.experience_points,
              u.avatar_style, u.account_status, u.created_at
       FROM auth_sessions AS s
       INNER JOIN users AS u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()
         AND u.email_verified_at IS NOT NULL
       LIMIT 1`,
      [tokenHash],
    );

    if (!rows[0]) {
      return res.status(401).json({ message: "Your session has expired. Please log in again" });
    }

    if (rows[0].account_status === "suspended") {
      return res.status(403).json({ message: "This account is suspended. Contact support if you need help." });
    }

    const activity = await recordAuthenticatedActivity(rows[0].id);

    req.sessionTokenHash = tokenHash;
    req.player = {
      id: rows[0].id,
      username: rows[0].username,
      email: rows[0].email,
      primaryFocus: rows[0].primary_focus,
      avatarStyle: rows[0].avatar_style,
      experiencePoints: activity.experiencePoints,
      currentLoginStreak: activity.currentLoginStreak,
      longestLoginStreak: activity.longestLoginStreak,
      streakLastDate: activity.streakLastDate,
      pendingLoginReward: activity.pendingLoginReward,
      createdAt: rows[0].created_at,
      isAdmin: rows[0].email.toLowerCase() === require("../config/environment").adminEmail,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  requireAuthentication,
  COOKIE_NAME,
  readSessionToken,
  sessionCookieOptions,
  expiredSessionCookieOptions,
};
