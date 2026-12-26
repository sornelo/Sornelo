ALTER TABLE users
  ADD COLUMN first_login_at DATETIME NULL,
  ADD COLUMN is_test TINYINT(1) NOT NULL DEFAULT 0,
  ADD KEY ix_users_retention_cohort (is_test, email_verified_at, first_login_at);

CREATE TABLE IF NOT EXISTS user_activity_days (
  user_id CHAR(36) NOT NULL,
  activity_date DATE NOT NULL,
  first_seen_at DATETIME NOT NULL,
  PRIMARY KEY (user_id, activity_date),
  KEY ix_user_activity_days_date_user (activity_date, user_id),
  CONSTRAINT fk_user_activity_days_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
