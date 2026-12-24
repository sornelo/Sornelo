CREATE TABLE IF NOT EXISTS personal_habits (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(120) NOT NULL,
  kind ENUM('good', 'bad') NOT NULL,
  weight TINYINT UNSIGNED NOT NULL,
  target_time TIME NULL,
  planned_for DATE NOT NULL,
  archived_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_personal_habits_owner_day (user_id, planned_for, archived_at),
  CONSTRAINT fk_personal_habits_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS personal_habit_logs (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  habit_id CHAR(36) NOT NULL,
  log_date DATE NOT NULL,
  status ENUM('done', 'partial', 'missed', 'avoided', 'slipped', 'relapsed') NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_personal_habit_log_day (habit_id, log_date),
  KEY ix_personal_habit_logs_owner_day (user_id, log_date),
  CONSTRAINT fk_personal_habit_logs_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_personal_habit_logs_habit
    FOREIGN KEY (habit_id) REFERENCES personal_habits (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
