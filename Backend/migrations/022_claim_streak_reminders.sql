ALTER TABLE streak_reminder_notifications
  MODIFY COLUMN status ENUM('pending', 'sending', 'sent') NOT NULL DEFAULT 'pending';
