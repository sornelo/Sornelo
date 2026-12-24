CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL,
  username VARCHAR(64) NOT NULL,
  email VARCHAR(254) NOT NULL,
  primary_focus VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email_verified_at DATETIME NULL,
  verification_code VARCHAR(6) NULL,
  verification_expires_at DATETIME NULL,
  password_reset_code VARCHAR(6) NULL,
  password_reset_expires_at DATETIME NULL,
  avatar_style ENUM('girl', 'boy') NOT NULL DEFAULT 'girl',
  experience_points INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email),
  KEY ix_users_email_verified (email, email_verified_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO users (
  id,
  username,
  email,
  primary_focus,
  password_hash,
  email_verified_at,
  verification_code,
  verification_expires_at,
  password_reset_code,
  password_reset_expires_at
)
SELECT
  UUID(),
  TRIM(username),
  LOWER(TRIM(email)),
  TRIM(primaryFocus),
  password_hash,
  CASE WHEN otp IS NULL THEN UTC_TIMESTAMP() ELSE NULL END,
  CASE WHEN otp IS NULL THEN NULL ELSE CAST(otp AS CHAR) END,
  CASE WHEN otp IS NULL THEN NULL ELSE DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR) END,
  password_reset_otp,
  password_reset_expires_at
FROM signup
WHERE username IS NOT NULL
  AND email IS NOT NULL
  AND primaryFocus IS NOT NULL
  AND password_hash IS NOT NULL;
