ALTER TABLE users
  ADD COLUMN verification_sent_at DATETIME NULL AFTER verification_expires_at;
