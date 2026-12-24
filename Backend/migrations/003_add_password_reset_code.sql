ALTER TABLE signup
ADD COLUMN password_reset_otp VARCHAR(6) NULL;

ALTER TABLE signup
ADD COLUMN password_reset_expires_at DATETIME NULL;
