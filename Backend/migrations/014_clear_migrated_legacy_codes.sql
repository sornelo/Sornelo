UPDATE signup AS legacy
INNER JOIN users AS player
  ON player.username COLLATE utf8mb4_unicode_ci = legacy.username COLLATE utf8mb4_unicode_ci
 AND player.email COLLATE utf8mb4_unicode_ci = legacy.email COLLATE utf8mb4_unicode_ci
SET legacy.otp = NULL,
    legacy.password_reset_otp = NULL,
    legacy.password_reset_expires_at = NULL;
