CREATE TABLE IF NOT EXISTS player_skills (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(60) NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'Personal',
  level INT UNSIGNED NOT NULL DEFAULT 1,
  progress TINYINT UNSIGNED NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_player_skills_user (user_id, deleted_at, created_at),
  CONSTRAINT fk_player_skills_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS skill_practice_logs (
  id CHAR(36) NOT NULL,
  skill_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  progress_awarded TINYINT UNSIGNED NOT NULL DEFAULT 10,
  practiced_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_skill_practice_logs_user_date (user_id, practiced_at),
  CONSTRAINT fk_skill_practice_logs_skill
    FOREIGN KEY (skill_id) REFERENCES player_skills (id) ON DELETE CASCADE,
  CONSTRAINT fk_skill_practice_logs_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS personal_achievements (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(60) NOT NULL,
  condition_text VARCHAR(120) NOT NULL,
  earned_at DATETIME NULL,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_personal_achievements_user (user_id, deleted_at, created_at),
  CONSTRAINT fk_personal_achievements_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
