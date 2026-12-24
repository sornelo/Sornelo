ALTER TABLE users
  MODIFY COLUMN verification_code CHAR(64) NULL,
  MODIFY COLUMN password_reset_code CHAR(64) NULL;
