ALTER TABLE users
  ADD COLUMN current_login_streak INT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN longest_login_streak INT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN streak_last_date DATE NULL;

ALTER TABLE user_activity_days
  ADD COLUMN login_reward_claimed TINYINT(1) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS web_push_subscriptions (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  endpoint VARCHAR(2048) NOT NULL,
  endpoint_hash CHAR(64) NOT NULL,
  p256dh VARCHAR(255) NOT NULL,
  auth VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_web_push_endpoint_hash (endpoint_hash),
  KEY ix_web_push_subscriptions_user (user_id),
  CONSTRAINT fk_web_push_subscriptions_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS streak_reminder_notifications (
  user_id CHAR(36) NOT NULL,
  reminder_date DATE NOT NULL,
  status ENUM('pending', 'sent') NOT NULL DEFAULT 'pending',
  sent_at DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, reminder_date),
  KEY ix_streak_reminder_status_date (status, reminder_date),
  CONSTRAINT fk_streak_reminder_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
