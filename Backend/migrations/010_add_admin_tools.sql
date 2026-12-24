ALTER TABLE users
  ADD COLUMN account_status ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  ADD COLUMN last_active_at DATETIME NULL,
  ADD COLUMN spam_reviewed_at DATETIME NULL,
  ADD KEY ix_users_account_status (account_status),
  ADD KEY ix_users_last_active_at (last_active_at);
