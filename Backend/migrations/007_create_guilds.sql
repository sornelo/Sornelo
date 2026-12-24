CREATE TABLE IF NOT EXISTS guilds (
  id CHAR(36) NOT NULL,
  name VARCHAR(60) NOT NULL,
  leader_user_id CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_guilds_leader (leader_user_id),
  KEY ix_guilds_created (created_at),
  CONSTRAINT fk_guilds_leader
    FOREIGN KEY (leader_user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS guild_memberships (
  guild_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  guild_xp INT UNSIGNED NOT NULL DEFAULT 0,
  avatar ENUM('ember', 'leaf', 'orbit', 'spark') NOT NULL DEFAULT 'ember',
  joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (guild_id, user_id),
  KEY ix_guild_memberships_user (user_id, joined_at),
  CONSTRAINT fk_guild_memberships_guild
    FOREIGN KEY (guild_id) REFERENCES guilds (id) ON DELETE CASCADE,
  CONSTRAINT fk_guild_memberships_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS guild_invites (
  id CHAR(36) NOT NULL,
  guild_id CHAR(36) NOT NULL,
  invited_user_id CHAR(36) NOT NULL,
  invited_by_user_id CHAR(36) NOT NULL,
  status ENUM('pending', 'accepted', 'declined', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_guild_invites_recipient_status (invited_user_id, status, created_at),
  KEY ix_guild_invites_guild_status (guild_id, status),
  CONSTRAINT fk_guild_invites_guild
    FOREIGN KEY (guild_id) REFERENCES guilds (id) ON DELETE CASCADE,
  CONSTRAINT fk_guild_invites_recipient
    FOREIGN KEY (invited_user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_guild_invites_sender
    FOREIGN KEY (invited_by_user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS guild_habits (
  id CHAR(36) NOT NULL,
  guild_id CHAR(36) NOT NULL,
  name VARCHAR(100) NOT NULL,
  detail VARCHAR(300) NOT NULL DEFAULT '',
  xp_reward TINYINT UNSIGNED NOT NULL,
  created_by_user_id CHAR(36) NOT NULL,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_guild_habits_guild (guild_id, deleted_at, created_at),
  CONSTRAINT fk_guild_habits_guild
    FOREIGN KEY (guild_id) REFERENCES guilds (id) ON DELETE CASCADE,
  CONSTRAINT fk_guild_habits_creator
    FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS guild_habit_completions (
  id CHAR(36) NOT NULL,
  habit_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  completed_on DATE NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_guild_habit_completion_day (habit_id, user_id, completed_on),
  KEY ix_guild_habit_completions_user_day (user_id, completed_on),
  CONSTRAINT fk_guild_habit_completions_habit
    FOREIGN KEY (habit_id) REFERENCES guild_habits (id) ON DELETE CASCADE,
  CONSTRAINT fk_guild_habit_completions_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
