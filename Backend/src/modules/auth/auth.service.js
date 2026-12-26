const crypto = require("node:crypto");
const db = require("../../config/database");
const AppError = require("../../shared/app-error");
const { emailAddress, playerName, requiredString, enumValue } = require("../../shared/validation");
const { hashPassword, passwordMatches, hashOneTimeCode, codesMatch } = require("./password");
const { sendAccountCode } = require("./email-service");
const { recordUserActivity } = require("./activity-tracking");

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72;
const SESSION_LIFETIME_DAYS = 7;
const VERIFICATION_RESEND_COOLDOWN_SECONDS = 30;
const MAX_CODE_ATTEMPTS = 5;
const TERMS_VERSION = "draft-1";
const PRIVACY_NOTICE_VERSION = "draft-2";
const GENERIC_RESET_RESPONSE = {
  message: "If an account exists for that email, a recovery code has been sent.",
};

function normalizePlayer(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    primaryFocus: row.primary_focus,
    experiencePoints: Number(row.experience_points || 0),
  };
}

function validatedPassword(value) {
  if (typeof value !== "string" || value.length < PASSWORD_MIN_LENGTH || value.length > PASSWORD_MAX_LENGTH) {
    throw new AppError(
      400,
      `Password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters`,
      "INVALID_PASSWORD",
    );
  }
  return value;
}

async function insertSession(connection, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_DAYS * 24 * 60 * 60 * 1000);
  await connection.execute(
    "INSERT INTO auth_sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)",
    [crypto.randomUUID(), userId, tokenHash, expiresAt],
  );
  return token;
}

async function withTransaction(work) {
  const connection = await db.getConnection();
  let open = false;
  try {
    await connection.beginTransaction();
    open = true;
    const value = await work(connection);
    await connection.commit();
    open = false;
    return value;
  } catch (error) {
    if (open) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Could not roll back authentication transaction:", rollbackError);
      }
    }
    throw error;
  } finally {
    connection.release();
  }
}

async function usernameExists(username) {
  const [playerRows] = await db.execute("SELECT 1 AS used FROM users WHERE username = ? LIMIT 1", [username]);
  if (playerRows[0]) return true;
  const [legacyRows] = await db.execute("SELECT 1 AS used FROM signup WHERE username = ? LIMIT 1", [username]);
  return Boolean(legacyRows[0]);
}

async function suggestUsernames(username) {
  const base = username.replace(/[^a-zA-Z0-9_.]/g, "").slice(0, 48) || "player";
  const suggestions = [];
  for (let attempt = 0; attempt < 18 && suggestions.length < 3; attempt += 1) {
    const suffix = crypto.randomInt(10, 9999).toString();
    const candidate = attempt % 2 === 0
      ? `${base}${suffix}`.slice(0, 64)
      : `${base}_${suffix}`.slice(0, 64);
    if (!(await usernameExists(candidate)) && !suggestions.includes(candidate)) suggestions.push(candidate);
  }
  return suggestions;
}

async function checkUsername(input) {
  const username = playerName(input.username);
  if (!(await usernameExists(username))) return { available: true, suggestions: [] };
  return { available: false, suggestions: await suggestUsernames(username) };
}

async function usernameTaken(username) {
  const suggestions = await suggestUsernames(username);
  throw new AppError(409, "This username is already in use. Choose one of the available suggestions.", "USERNAME_TAKEN", { suggestions });
}

async function signUp(input) {
  if (input.acceptedPolicies !== true) {
    throw new AppError(400, "Please accept the Terms and Privacy Notice to create an account", "POLICY_ACCEPTANCE_REQUIRED");
  }
  const username = playerName(input.username);
  const email = emailAddress(input.email);
  const primaryFocus = requiredString(input.primaryFocus, "Starting focus", { min: 1, max: 100 });
  const password = validatedPassword(input.password);
  if (await usernameExists(username)) await usernameTaken(username);
  const [emailRows] = await db.execute("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
  if (emailRows[0]) throw new AppError(409, "An account already uses this email address. Log in or use another email.", "EMAIL_TAKEN");
  const code = crypto.randomInt(100000, 1000000).toString();
  const passwordHash = await hashPassword(password);
  const id = crypto.randomUUID();

  try {
    await db.execute(
      `INSERT INTO users
         (id, username, email, primary_focus, password_hash, verification_code, verification_expires_at,
          verification_sent_at, terms_accepted_at, terms_version, privacy_notice_version, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR),
               UTC_TIMESTAMP(), UTC_TIMESTAMP(), ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
      [id, username, email, primaryFocus, passwordHash, hashOneTimeCode(email, "verification", code), TERMS_VERSION, PRIVACY_NOTICE_VERSION],
    );
  } catch (error) {
    if (error.code !== "ER_DUP_ENTRY") throw error;
    if (await usernameExists(username)) await usernameTaken(username);
    const [emailConflicts] = await db.execute("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
    if (emailConflicts[0]) {
      throw new AppError(409, "An account already uses this email address. Log in or use another email.", "EMAIL_TAKEN");
    }
    throw error;
  }

  try {
    await sendAccountCode(email, code);
    return { emailDeliveryPending: false };
  } catch (error) {
    console.error("Could not send account verification email:", error.message);
    try {
      await db.execute(
        "UPDATE users SET verification_sent_at = NULL WHERE id = ? AND email_verified_at IS NULL",
        [id],
      );
    } catch (resetError) {
      console.error("Could not reset verification send cooldown:", resetError.message);
    }
    return { emailDeliveryPending: true };
  }
}

async function verifyEmail(input) {
  const email = emailAddress(input.email);
  const code = requiredString(input.otp, "Verification code", { min: 6, max: 6 });
  if (!/^\d{6}$/.test(code)) {
    throw new AppError(400, "Enter a valid 6-digit verification code", "INVALID_CODE");
  }

  const outcome = await withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT id, username, email, primary_focus, experience_points,
              verification_code, verification_expires_at, verification_attempts
       FROM users
       WHERE email = ? AND verification_expires_at > UTC_TIMESTAMP()
         AND email_verified_at IS NULL
       LIMIT 1 FOR UPDATE`,
      [email],
    );
    const user = rows[0];
    if (!user || Number(user.verification_attempts) >= MAX_CODE_ATTEMPTS) {
      return { valid: false };
    }
    if (!codesMatch(code, user.verification_code, email, "verification")) {
      const nextAttempt = Number(user.verification_attempts) + 1;
      await connection.execute(
        `UPDATE users
         SET verification_attempts = ?,
             verification_code = ?, verification_expires_at = ?
         WHERE id = ?`,
        [nextAttempt, nextAttempt >= MAX_CODE_ATTEMPTS ? null : user.verification_code,
          nextAttempt >= MAX_CODE_ATTEMPTS ? null : rows[0].verification_expires_at, user.id],
      );
      return { valid: false };
    }

    await connection.execute(
      `UPDATE users
       SET email_verified_at = UTC_TIMESTAMP(), verification_code = NULL,
           verification_expires_at = NULL, verification_attempts = 0,
           first_login_at = COALESCE(first_login_at, UTC_TIMESTAMP()),
           last_active_at = UTC_TIMESTAMP(),
           updated_at = UTC_TIMESTAMP()
       WHERE id = ?`,
      [user.id],
    );
    const activity = await recordUserActivity(connection, user.id);
    const sessionToken = await insertSession(connection, user.id);
    return {
      valid: true,
      player: { ...normalizePlayer(user), experiencePoints: activity.experiencePoints },
      sessionToken,
      isFirstLogin: true,
    };
  });
  if (!outcome.valid) {
    throw new AppError(400, "Invalid or expired verification code", "INVALID_CODE");
  }
  return {
    player: outcome.player,
    sessionToken: outcome.sessionToken,
    isFirstLogin: outcome.isFirstLogin,
  };
}

async function resendVerificationCode(input) {
  const email = emailAddress(input.email);
  const code = crypto.randomInt(100000, 1000000).toString();
  const [result] = await db.execute(
    `UPDATE users
     SET verification_code = ?, verification_expires_at = DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR),
         verification_sent_at = UTC_TIMESTAMP(), verification_attempts = 0,
         updated_at = UTC_TIMESTAMP()
     WHERE email = ? AND email_verified_at IS NULL
       AND (verification_sent_at IS NULL
         OR verification_sent_at <= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 SECOND))`,
    [hashOneTimeCode(email, "verification", code), email],
  );
  if (result.affectedRows === 0) {
    const [rows] = await db.execute(
      `SELECT email_verified_at, verification_sent_at,
              GREATEST(1, 30 - TIMESTAMPDIFF(SECOND, verification_sent_at, UTC_TIMESTAMP())) AS retry_after
       FROM users WHERE email = ? LIMIT 1`,
      [email],
    );
    if (!rows[0] || rows[0].email_verified_at) {
      throw new AppError(404, "No pending signup was found for this email", "SIGNUP_NOT_FOUND");
    }
    const retryAfterSeconds = rows[0].verification_sent_at
      ? Math.max(1, Number(rows[0].retry_after) || VERIFICATION_RESEND_COOLDOWN_SECONDS)
      : 0;
    throw new AppError(
      429,
      "A verification code was sent recently. Check your inbox or wait before requesting another.",
      "RESEND_COOLDOWN",
      { retryAfterSeconds },
    );
  }

  try {
    await sendAccountCode(email, code);
  } catch (error) {
    console.error("Could not resend account verification email:", error.message);
    throw new AppError(
      502,
      "Email delivery is temporarily unavailable. Please try again in a few seconds.",
      "EMAIL_DELIVERY_FAILED",
      { retryAfterSeconds: VERIFICATION_RESEND_COOLDOWN_SECONDS },
    );
  }

  return {
    message: "A fresh verification code was sent. Check your inbox and spam/junk folder.",
    retryAfterSeconds: VERIFICATION_RESEND_COOLDOWN_SECONDS,
  };
}

async function logIn(input) {
  const identifier = requiredString(input.identifier ?? input.email, "Email or player name", { min: 1, max: 254 }).toLowerCase();
  const password = typeof input.password === "string" ? input.password : "";
  if (!password) throw new AppError(400, "Password is required", "INVALID_INPUT");

  const [rows] = await db.execute(
    `SELECT id, username, email, primary_focus, experience_points, password_hash,
            email_verified_at, account_status
     FROM users
     WHERE email = ? OR username = ?
     LIMIT 1`,
    [identifier, identifier],
  );
  const user = rows[0];
  if (!user || !(await passwordMatches(password, user.password_hash))) {
    throw new AppError(401, "Invalid email or player name and password", "INVALID_CREDENTIALS");
  }
  if (user.account_status === "suspended") {
    throw new AppError(403, "This account is suspended. Contact support if you need help.", "ACCOUNT_SUSPENDED");
  }
  if (!user.email_verified_at) {
    throw new AppError(
      403,
      "This account needs email verification. Click the button below to send a fresh code.",
      "EMAIL_NOT_VERIFIED",
      { email: user.email },
    );
  }

  const session = await withTransaction(async (connection) => {
    await connection.execute("DELETE FROM auth_sessions WHERE expires_at <= UTC_TIMESTAMP()");
    const [firstLoginUpdate] = await connection.execute(
      "UPDATE users SET first_login_at = UTC_TIMESTAMP() WHERE id = ? AND first_login_at IS NULL",
      [user.id],
    );
    const activity = await recordUserActivity(connection, user.id);
    return {
      sessionToken: await insertSession(connection, user.id),
      isFirstLogin: firstLoginUpdate.affectedRows === 1,
      experiencePoints: activity.experiencePoints,
    };
  });

  return {
    player: { ...normalizePlayer(user), experiencePoints: session.experiencePoints },
    ...session,
  };
}

async function requestPasswordReset(input) {
  const email = emailAddress(input.email);
  const code = crypto.randomInt(100000, 1000000).toString();
  const [result] = await db.execute(
    `UPDATE users
     SET password_reset_code = ?, password_reset_expires_at = DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE),
         password_reset_attempts = 0, password_reset_sent_at = UTC_TIMESTAMP(),
         updated_at = UTC_TIMESTAMP()
     WHERE email = ? AND email_verified_at IS NOT NULL
       AND (password_reset_sent_at IS NULL
         OR password_reset_sent_at <= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 60 SECOND))`,
    [hashOneTimeCode(email, "password-reset", code), email],
  );
  if (result.affectedRows === 0) return GENERIC_RESET_RESPONSE;

  try {
    await sendAccountCode(email, code, "password-reset");
  } catch (error) {
    console.error("Could not send password recovery email:", error.message);
    await db.execute(
      `UPDATE users
       SET password_reset_code = NULL, password_reset_expires_at = NULL,
           password_reset_sent_at = NULL, updated_at = UTC_TIMESTAMP()
       WHERE email = ? AND email_verified_at IS NOT NULL`,
      [email],
    );
  }

  return GENERIC_RESET_RESPONSE;
}

async function resetPassword(input) {
  const email = emailAddress(input.email);
  const code = requiredString(input.code, "Recovery code", { min: 6, max: 6 });
  if (!/^\d{6}$/.test(code)) {
    throw new AppError(400, "Enter a valid 6-digit recovery code", "INVALID_CODE");
  }
  const passwordHash = await hashPassword(validatedPassword(input.newPassword));

  const outcome = await withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT id, password_reset_code, password_reset_expires_at, password_reset_attempts
       FROM users
       WHERE email = ? AND email_verified_at IS NOT NULL
         AND password_reset_expires_at > UTC_TIMESTAMP()
       LIMIT 1 FOR UPDATE`,
      [email],
    );
    const user = rows[0];
    if (!user || Number(user.password_reset_attempts) >= MAX_CODE_ATTEMPTS) {
      return { valid: false };
    }
    if (!codesMatch(code, user.password_reset_code, email, "password-reset")) {
      const nextAttempt = Number(user.password_reset_attempts) + 1;
      await connection.execute(
        `UPDATE users
         SET password_reset_attempts = ?, password_reset_code = ?,
             password_reset_expires_at = ?
         WHERE id = ?`,
        [nextAttempt, nextAttempt >= MAX_CODE_ATTEMPTS ? null : user.password_reset_code,
          nextAttempt >= MAX_CODE_ATTEMPTS ? null : rows[0].password_reset_expires_at, user.id],
      );
      return { valid: false };
    }

    await connection.execute(
      `UPDATE users
       SET password_hash = ?, password_reset_code = NULL,
           password_reset_expires_at = NULL, password_reset_attempts = 0,
           password_reset_sent_at = NULL, updated_at = UTC_TIMESTAMP()
       WHERE id = ?`,
      [passwordHash, user.id],
    );
    await connection.execute("DELETE FROM auth_sessions WHERE user_id = ?", [user.id]);
    return { valid: true };
  });
  if (!outcome.valid) {
    throw new AppError(400, "Invalid or expired recovery code", "INVALID_CODE");
  }
  return { message: "Password updated successfully" };
}

async function logOut(tokenHash) {
  if (tokenHash) await db.execute("DELETE FROM auth_sessions WHERE token_hash = ?", [tokenHash]);
}

async function deleteAccount(userId, suppliedPassword) {
  const password = validatedPassword(suppliedPassword);
  const [accountRows] = await db.execute(
    "SELECT id, email, password_hash FROM users WHERE id = ? LIMIT 1",
    [userId],
  );
  const account = accountRows[0];
  if (!account) throw new AppError(404, "That account could not be found", "USER_NOT_FOUND");
  if (!(await passwordMatches(password, account.password_hash))) {
    throw new AppError(401, "Password is incorrect", "INVALID_CREDENTIALS");
  }

  await withTransaction(async (connection) => {
    const [lockedRows] = await connection.execute(
      "SELECT id, email, password_hash FROM users WHERE id = ? LIMIT 1 FOR UPDATE",
      [userId],
    );
    const lockedAccount = lockedRows[0];
    if (!lockedAccount || lockedAccount.password_hash !== account.password_hash) {
      throw new AppError(409, "Account details changed. Please sign in again and retry.", "ACCOUNT_CHANGED");
    }

    const [guildRows] = await connection.execute(
      "SELECT id FROM guilds WHERE leader_user_id = ? ORDER BY id FOR UPDATE",
      [userId],
    );
    for (const guild of guildRows) {
      const [successorRows] = await connection.execute(
        `SELECT user_id FROM guild_memberships
         WHERE guild_id = ? AND user_id <> ?
         ORDER BY joined_at ASC, user_id ASC LIMIT 1 FOR UPDATE`,
        [guild.id, userId],
      );
      if (successorRows[0]) {
        await connection.execute(
          "UPDATE guilds SET leader_user_id = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?",
          [successorRows[0].user_id, guild.id],
        );
      } else {
        await connection.execute("DELETE FROM guilds WHERE id = ?", [guild.id]);
      }
    }

    await connection.execute("DELETE FROM signup WHERE email = ?", [lockedAccount.email]);
    await connection.execute("DELETE FROM users WHERE id = ?", [userId]);
  });

  return { deleted: true };
}

async function updateAvatarStyle(userId, value) {
  const avatarStyle = enumValue(value, "Avatar style", ["girl", "boy"]);
  await db.execute(
    "UPDATE users SET avatar_style = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?",
    [avatarStyle, userId],
  );
  return { avatarStyle };
}

async function updateUsername(userId, value) {
  const username = playerName(value);
  const [currentRows] = await db.execute("SELECT username FROM users WHERE id = ? LIMIT 1", [userId]);
  if (!currentRows[0]) throw new AppError(404, "That account could not be found", "USER_NOT_FOUND");
  if (currentRows[0].username === username) return { username };

  if (currentRows[0].username.toLowerCase() !== username.toLowerCase() && await usernameExists(username)) {
    await usernameTaken(username);
  }
  try {
    await db.execute("UPDATE users SET username = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [username, userId]);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") await usernameTaken(username);
    throw error;
  }
  return { username };
}

async function updateProfilePhoto(userId, value) {
  if (value === null || value === "") {
    await db.execute("UPDATE users SET profile_photo_data = NULL, updated_at = UTC_TIMESTAMP() WHERE id = ?", [userId]);
    return { profilePhoto: null };
  }
  if (typeof value !== "string" || value.length > 2_850_000) {
    throw new AppError(400, "Choose a JPEG, PNG or WebP photo under 2 MB", "INVALID_PROFILE_PHOTO");
  }
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw new AppError(400, "Choose a JPEG, PNG or WebP photo under 2 MB", "INVALID_PROFILE_PHOTO");
  const [, mimeType, encoded] = match;
  const imageBytes = Buffer.from(encoded, "base64");
  const isPng = mimeType === "image/png" && imageBytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = mimeType === "image/jpeg" && imageBytes[0] === 0xff && imageBytes[1] === 0xd8 && imageBytes[2] === 0xff;
  const isWebp = mimeType === "image/webp" && imageBytes.toString("ascii", 0, 4) === "RIFF" && imageBytes.toString("ascii", 8, 12) === "WEBP";
  if (imageBytes.length > 2 * 1024 * 1024 || !(isPng || isJpeg || isWebp)) {
    throw new AppError(400, "Choose a JPEG, PNG or WebP photo under 2 MB", "INVALID_PROFILE_PHOTO");
  }
  await db.execute("UPDATE users SET profile_photo_data = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [value, userId]);
  return { profilePhoto: value };
}

module.exports = {
  checkUsername,
  signUp,
  verifyEmail,
  resendVerificationCode,
  logIn,
  requestPasswordReset,
  resetPassword,
  logOut,
  deleteAccount,
  updateAvatarStyle,
  updateUsername,
  updateProfilePhoto,
};
