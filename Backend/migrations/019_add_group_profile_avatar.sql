ALTER TABLE guilds
  ADD COLUMN profile_avatar_key VARCHAR(20) NOT NULL DEFAULT 'orbit' AFTER name;
