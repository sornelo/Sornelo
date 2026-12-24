const crypto = require("node:crypto");
const db = require("../../config/database");
const AppError = require("../../shared/app-error");
const { requiredString, uuid, integer, enumValue, isoDate } = require("../../shared/validation");

const MAX_GUILD_MEMBERS = 5;
const MAX_GUILDS_PER_PLAYER = 2;
const AVATARS = ["ember", "leaf", "orbit", "spark"];

async function transaction(work) {
  const connection = await db.getConnection();
  let open = false;
  try {
    await connection.beginTransaction();
    open = true;
    const result = await work(connection);
    await connection.commit();
    open = false;
    return result;
  } catch (error) {
    if (open) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Could not roll back guild transaction:", rollbackError);
      }
    }
    throw error;
  } finally {
    connection.release();
  }
}

function mapGuilds(guildRows, memberRows, habitRows, completionRows, inviteRows) {
  const membersByGuild = new Map();
  const habitsByGuild = new Map();
  const invitesByGuild = new Map();
  const completionByHabit = new Map();

  for (const row of memberRows) {
    if (!membersByGuild.has(row.guild_id)) membersByGuild.set(row.guild_id, []);
    membersByGuild.get(row.guild_id).push({
      id: row.user_id,
      name: row.username,
      xp: Number(row.guild_xp),
      avatar: row.avatar,
      profilePhoto: row.profile_photo || null,
    });
  }
  for (const row of habitRows) {
    if (!habitsByGuild.has(row.guild_id)) habitsByGuild.set(row.guild_id, []);
    habitsByGuild.get(row.guild_id).push({
      id: row.id,
      name: row.name,
      detail: row.detail,
      xp: Number(row.xp_reward),
      completedBy: {},
    });
  }
  const habitIndex = new Map();
  for (const habits of habitsByGuild.values()) {
    for (const habit of habits) habitIndex.set(habit.id, habit);
  }
  for (const row of completionRows) {
    const habit = habitIndex.get(row.habit_id);
    if (habit) habit.completedBy[row.user_id] = true;
  }
  for (const row of inviteRows) {
    if (!invitesByGuild.has(row.guild_id)) invitesByGuild.set(row.guild_id, []);
    invitesByGuild.get(row.guild_id).push({
      id: row.id,
      playerId: row.invited_user_id,
      name: row.invited_username,
      invitedBy: row.invited_by_username,
    });
  }

  return guildRows.map((row) => ({
    id: row.id,
    name: row.name,
    leaderId: row.leader_user_id,
    memberCount: Number(row.member_count || 0),
    members: membersByGuild.get(row.id) || [],
    habits: habitsByGuild.get(row.id) || [],
    invites: invitesByGuild.get(row.id) || [],
  }));
}

async function loadGuilds(userId, { limit = 50, offset = 0, date } = {}) {
  const params = [userId];

  const [guildRows] = await db.execute(
    `SELECT g.id, g.name, g.leader_user_id,
            COUNT(DISTINCT own_membership.user_id) AS is_member,
            COUNT(DISTINCT roster.user_id) AS member_count
     FROM guilds AS g
     LEFT JOIN guild_memberships AS own_membership
       ON own_membership.guild_id = g.id AND own_membership.user_id = ?
     LEFT JOIN guild_memberships AS roster ON roster.guild_id = g.id
     GROUP BY g.id, g.name, g.leader_user_id
     HAVING is_member = 1
     ORDER BY g.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  if (guildRows.length === 0) return [];

  const guildIds = guildRows.map((row) => row.id);
  const marks = guildIds.map(() => "?").join(", ");
  const [memberRows] = await db.execute(
    `SELECT m.guild_id, m.user_id, u.username, u.profile_photo_data AS profile_photo, m.guild_xp, m.avatar
     FROM guild_memberships AS m
     INNER JOIN users AS u ON u.id = m.user_id
     WHERE m.guild_id IN (${marks})
     ORDER BY m.joined_at ASC`,
    guildIds,
  );
  const [habitRows] = await db.execute(
    `SELECT id, guild_id, name, detail, xp_reward
     FROM guild_habits WHERE guild_id IN (${marks}) AND deleted_at IS NULL
     ORDER BY created_at ASC`,
    guildIds,
  );
  const habitIds = habitRows.map((row) => row.id);
  let completionRows = [];
  if (habitIds.length > 0) {
    const habitMarks = habitIds.map(() => "?").join(", ");
    const [rows] = await db.execute(
      `SELECT habit_id, user_id FROM guild_habit_completions
       WHERE habit_id IN (${habitMarks}) AND completed_on = ?`,
      [...habitIds, date],
    );
    completionRows = rows;
  }
  const [inviteRows] = await db.execute(
    `SELECT i.id, i.guild_id, i.invited_user_id, invited.username AS invited_username,
            sender.username AS invited_by_username
     FROM guild_invites AS i
     INNER JOIN users AS invited ON invited.id = i.invited_user_id
     INNER JOIN users AS sender ON sender.id = i.invited_by_user_id
     WHERE i.guild_id IN (${marks}) AND i.status = 'pending'
       AND EXISTS (
         SELECT 1 FROM guild_memberships AS membership
         WHERE membership.guild_id = i.guild_id AND membership.user_id = ?
       )
     ORDER BY i.created_at ASC`,
    [...guildIds, userId],
  );

  return mapGuilds(guildRows, memberRows, habitRows, completionRows, inviteRows);
}

async function listGuilds(userId, query) {
  const rawLimit = query.limit === undefined ? 50 : Number(query.limit);
  const rawOffset = query.offset === undefined ? 0 : Number(query.offset);
  const limit = integer(rawLimit, "Limit", { min: 1, max: 100 });
  const offset = integer(rawOffset, "Offset", { min: 0, max: 1000000 });
  const date = isoDate(query.date || new Date().toISOString().slice(0, 10));

  const joined = await loadGuilds(userId, { limit, offset, date });
  return {
    joined,
    limits: { maxGuildsPerPlayer: MAX_GUILDS_PER_PLAYER, maxMembersPerGuild: MAX_GUILD_MEMBERS },
  };
}

async function createGuild(userId, input) {
  const name = requiredString(input.name, "Guild name", { min: 2, max: 60 });
  return transaction(async (connection) => {
    await connection.execute("SELECT id FROM users WHERE id = ? FOR UPDATE", [userId]);
    const [membershipRows] = await connection.execute(
      "SELECT COUNT(*) AS guild_count FROM guild_memberships WHERE user_id = ?",
      [userId],
    );
    if (Number(membershipRows[0].guild_count) >= MAX_GUILDS_PER_PLAYER) {
      throw new AppError(409, `You can join up to ${MAX_GUILDS_PER_PLAYER} guilds`, "GUILD_LIMIT_REACHED");
    }

    const guildId = crypto.randomUUID();
    await connection.execute("INSERT INTO guilds (id, name, leader_user_id) VALUES (?, ?, ?)", [guildId, name, userId]);
    await connection.execute(
      `INSERT INTO guild_memberships (guild_id, user_id, guild_xp, avatar)
       VALUES (?, ?, 0, 'ember')`,
      [guildId, userId],
    );
    return { id: guildId, name, leaderId: userId, members: [{ id: userId, xp: 0, avatar: "ember" }], habits: [], invites: [] };
  });
}

async function leaveGuild(userId, guildIdValue) {
  const guildId = uuid(guildIdValue, "Guild ID");
  return transaction(async (connection) => {
    await connection.execute("SELECT id FROM users WHERE id = ? FOR UPDATE", [userId]);
    const [guildRows] = await connection.execute(
      "SELECT id, name, leader_user_id FROM guilds WHERE id = ? FOR UPDATE",
      [guildId],
    );
    const guild = guildRows[0];
    if (!guild) throw new AppError(404, "Guild not found", "GUILD_NOT_FOUND");

    const [memberRows] = await connection.execute(
      `SELECT m.user_id, u.username
       FROM guild_memberships AS m INNER JOIN users AS u ON u.id = m.user_id
       WHERE m.guild_id = ? ORDER BY m.joined_at ASC FOR UPDATE`,
      [guildId],
    );
    if (!memberRows.some((member) => member.user_id === userId)) {
      throw new AppError(404, "You are not a member of this guild", "MEMBERSHIP_NOT_FOUND");
    }

    await connection.execute("DELETE FROM guild_memberships WHERE guild_id = ? AND user_id = ?", [guildId, userId]);
    const remainingMembers = memberRows.filter((member) => member.user_id !== userId);
    if (remainingMembers.length === 0) {
      await connection.execute("DELETE FROM guilds WHERE id = ?", [guildId]);
      return { closed: true, guildName: guild.name, newLeader: null };
    }

    let newLeader = null;
    if (guild.leader_user_id === userId) {
      newLeader = remainingMembers[0];
      await connection.execute("UPDATE guilds SET leader_user_id = ? WHERE id = ?", [newLeader.user_id, guildId]);
    }
    return {
      closed: false,
      guildName: guild.name,
      newLeader: newLeader ? { id: newLeader.user_id, name: newLeader.username } : null,
    };
  });
}

async function removeMember(userId, guildIdValue, memberIdValue) {
  const guildId = uuid(guildIdValue, "Guild ID");
  const memberId = uuid(memberIdValue, "Player ID");
  return transaction(async (connection) => {
    const [guildRows] = await connection.execute(
      "SELECT id, name, leader_user_id FROM guilds WHERE id = ? FOR UPDATE",
      [guildId],
    );
    const guild = guildRows[0];
    if (!guild) throw new AppError(404, "Guild not found", "GUILD_NOT_FOUND");
    if (guild.leader_user_id !== userId) {
      throw new AppError(403, "Only the guild leader can remove a player", "LEADER_PERMISSION_REQUIRED");
    }
    if (userId === memberId) {
      throw new AppError(400, "Guild leaders cannot kick themselves. Leave the guild to transfer leadership.", "INVALID_KICKOUT");
    }
    const [result] = await connection.execute(
      "DELETE FROM guild_memberships WHERE guild_id = ? AND user_id = ?",
      [guildId, memberId],
    );
    if (result.affectedRows === 0) throw new AppError(404, "Guild member not found", "GUILD_MEMBER_NOT_FOUND");
    return { guildId, guildName: guild.name, playerId: memberId };
  });
}

async function invitePlayer(userId, guildIdValue, input) {
  const guildId = uuid(guildIdValue, "Guild ID");
  const username = requiredString(input.username, "Player name", { min: 2, max: 64 });
  return transaction(async (connection) => {
    await connection.execute("SELECT id FROM users WHERE id = ? FOR UPDATE", [userId]);
    const [guildRows] = await connection.execute(
      "SELECT id, leader_user_id FROM guilds WHERE id = ? FOR UPDATE",
      [guildId],
    );
    const guild = guildRows[0];
    if (!guild) throw new AppError(404, "Guild not found", "GUILD_NOT_FOUND");
    if (guild.leader_user_id !== userId) {
      throw new AppError(403, "Only the guild leader can send invites", "LEADER_PERMISSION_REQUIRED");
    }

    const [playerRows] = await connection.execute(
      "SELECT id, username FROM users WHERE username = ? AND email_verified_at IS NOT NULL LIMIT 1",
      [username],
    );
    const invitedPlayer = playerRows[0];
    if (!invitedPlayer) throw new AppError(404, "No verified player was found with that name", "PLAYER_NOT_FOUND");
    if (invitedPlayer.id === userId) throw new AppError(400, "You are already the guild leader", "INVALID_INVITE");

    const [invitedMembershipRows] = await connection.execute(
      "SELECT COUNT(*) AS guild_count FROM guild_memberships WHERE user_id = ?",
      [invitedPlayer.id],
    );
    if (Number(invitedMembershipRows[0].guild_count) >= MAX_GUILDS_PER_PLAYER) {
      throw new AppError(409, "That player has already joined two guilds", "GUILD_LIMIT_REACHED");
    }

    const [memberRows] = await connection.execute(
      "SELECT user_id FROM guild_memberships WHERE guild_id = ? AND user_id = ? LIMIT 1",
      [guildId, invitedPlayer.id],
    );
    if (memberRows[0]) throw new AppError(409, "That player already belongs to this guild", "ALREADY_A_MEMBER");
    const [pendingRows] = await connection.execute(
      "SELECT id FROM guild_invites WHERE guild_id = ? AND invited_user_id = ? AND status = 'pending' LIMIT 1",
      [guildId, invitedPlayer.id],
    );
    if (pendingRows[0]) throw new AppError(409, "That player already has a pending invite", "INVITE_ALREADY_EXISTS");

    const [capacityRows] = await connection.execute(
      `SELECT
         (SELECT COUNT(*) FROM guild_memberships WHERE guild_id = ?) AS member_count,
         (SELECT COUNT(*) FROM guild_invites WHERE guild_id = ? AND status = 'pending') AS pending_count`,
      [guildId, guildId],
    );
    if (Number(capacityRows[0].member_count) + Number(capacityRows[0].pending_count) >= MAX_GUILD_MEMBERS) {
      throw new AppError(409, "This guild has no open player slots", "GUILD_FULL");
    }

    const inviteId = crypto.randomUUID();
    await connection.execute(
      `INSERT INTO guild_invites (id, guild_id, invited_user_id, invited_by_user_id, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [inviteId, guildId, invitedPlayer.id, userId],
    );
    return { id: inviteId, playerId: invitedPlayer.id, name: invitedPlayer.username };
  });
}

async function listInvites(userId) {
  const [rows] = await db.execute(
    `SELECT i.id, i.guild_id, g.name AS guild_name, i.invited_by_user_id,
            sender.username AS invited_by_username, i.created_at
     FROM guild_invites AS i
     INNER JOIN guilds AS g ON g.id = i.guild_id
     INNER JOIN users AS sender ON sender.id = i.invited_by_user_id
     WHERE i.invited_user_id = ? AND i.status = 'pending'
     ORDER BY i.created_at DESC`,
    [userId],
  );
  return rows.map((row) => ({
    id: row.id,
    guildId: row.guild_id,
    guildName: row.guild_name,
    invitedById: row.invited_by_user_id,
    invitedBy: row.invited_by_username,
    createdAt: row.created_at,
  }));
}

async function respondToInvite(userId, inviteIdValue, accept) {
  const inviteId = uuid(inviteIdValue, "Invite ID");
  return transaction(async (connection) => {
    await connection.execute("SELECT id FROM users WHERE id = ? FOR UPDATE", [userId]);
    const [inviteRows] = await connection.execute(
      `SELECT i.id, i.guild_id, g.name
       FROM guild_invites AS i INNER JOIN guilds AS g ON g.id = i.guild_id
       WHERE i.id = ? AND i.invited_user_id = ? AND i.status = 'pending'
       LIMIT 1 FOR UPDATE`,
      [inviteId, userId],
    );
    const invite = inviteRows[0];
    if (!invite) throw new AppError(404, "Pending guild invite not found", "INVITE_NOT_FOUND");

    await connection.execute("SELECT id FROM guilds WHERE id = ? FOR UPDATE", [invite.guild_id]);

    if (!accept) {
      await connection.execute(
        "UPDATE guild_invites SET status = 'declined', updated_at = UTC_TIMESTAMP() WHERE id = ?",
        [inviteId],
      );
      return { accepted: false, guildId: invite.guild_id, guildName: invite.name };
    }

    const [membershipRows] = await connection.execute(
      "SELECT COUNT(*) AS guild_count FROM guild_memberships WHERE user_id = ?",
      [userId],
    );
    if (Number(membershipRows[0].guild_count) >= MAX_GUILDS_PER_PLAYER) {
      throw new AppError(409, `You can join up to ${MAX_GUILDS_PER_PLAYER} guilds`, "GUILD_LIMIT_REACHED");
    }
    const [capacityRows] = await connection.execute(
      `SELECT
         (SELECT COUNT(*) FROM guild_memberships WHERE guild_id = ?) AS member_count,
         (SELECT COUNT(*) FROM guild_invites WHERE guild_id = ? AND status = 'pending') AS pending_count`,
      [invite.guild_id, invite.guild_id],
    );
    if (Number(capacityRows[0].member_count) >= MAX_GUILD_MEMBERS) {
      throw new AppError(409, "This guild is full", "GUILD_FULL");
    }

    await connection.execute(
      "INSERT INTO guild_memberships (guild_id, user_id, guild_xp, avatar) VALUES (?, ?, 0, 'spark')",
      [invite.guild_id, userId],
    );
    await connection.execute(
      "UPDATE guild_invites SET status = 'accepted', updated_at = UTC_TIMESTAMP() WHERE id = ?",
      [inviteId],
    );
    return { accepted: true, guildId: invite.guild_id, guildName: invite.name, guildXp: 0 };
  });
}

async function removeInvite(userId, guildIdValue, inviteIdValue) {
  const guildId = uuid(guildIdValue, "Guild ID");
  const inviteId = uuid(inviteIdValue, "Invite ID");
  const [result] = await db.execute(
    `DELETE i FROM guild_invites AS i
     INNER JOIN guilds AS g ON g.id = i.guild_id
     WHERE i.id = ? AND i.guild_id = ? AND i.status = 'pending' AND g.leader_user_id = ?`,
    [inviteId, guildId, userId],
  );
  if (result.affectedRows === 0) throw new AppError(404, "Pending invite not found", "INVITE_NOT_FOUND");
}

async function saveGuildHabit(userId, guildIdValue, habitIdValue, input) {
  const guildId = uuid(guildIdValue, "Guild ID");
  const name = requiredString(input.name, "Guild habit name", { min: 1, max: 100 });
  const detail = typeof input.detail === "string" ? input.detail.trim().slice(0, 300) : "";
  const xp = integer(input.xp, "Guild EXP reward", { min: 1, max: 100 });
  const habitId = habitIdValue ? uuid(habitIdValue, "Guild habit ID") : crypto.randomUUID();

  return transaction(async (connection) => {
    const [guildRows] = await connection.execute("SELECT leader_user_id FROM guilds WHERE id = ? FOR UPDATE", [guildId]);
    if (!guildRows[0]) throw new AppError(404, "Guild not found", "GUILD_NOT_FOUND");
    if (guildRows[0].leader_user_id !== userId) {
      throw new AppError(403, "Only the guild leader can manage guild habits", "LEADER_PERMISSION_REQUIRED");
    }

    if (habitIdValue) {
      const [existingRows] = await connection.execute(
        "SELECT id FROM guild_habits WHERE id = ? AND guild_id = ? AND deleted_at IS NULL LIMIT 1",
        [habitId, guildId],
      );
      if (!existingRows[0]) throw new AppError(404, "Guild habit not found", "GUILD_HABIT_NOT_FOUND");
      await connection.execute(
        `UPDATE guild_habits SET name = ?, detail = ?, xp_reward = ?, updated_at = UTC_TIMESTAMP()
         WHERE id = ? AND guild_id = ? AND deleted_at IS NULL`,
        [name, detail, xp, habitId, guildId],
      );
    } else {
      await connection.execute(
        "INSERT INTO guild_habits (id, guild_id, name, detail, xp_reward, created_by_user_id) VALUES (?, ?, ?, ?, ?, ?)",
        [habitId, guildId, name, detail, xp, userId],
      );
    }
    return { id: habitId, name, detail, xp, completedBy: {} };
  });
}

async function deleteGuildHabit(userId, guildIdValue, habitIdValue) {
  const guildId = uuid(guildIdValue, "Guild ID");
  const habitId = uuid(habitIdValue, "Guild habit ID");
  const [result] = await db.execute(
    `UPDATE guild_habits AS h
     INNER JOIN guilds AS g ON g.id = h.guild_id
     SET h.deleted_at = UTC_TIMESTAMP(), h.updated_at = UTC_TIMESTAMP()
     WHERE h.id = ? AND h.guild_id = ? AND h.deleted_at IS NULL AND g.leader_user_id = ?`,
    [habitId, guildId, userId],
  );
  if (result.affectedRows === 0) throw new AppError(404, "Guild habit not found or you are not the leader", "GUILD_HABIT_NOT_FOUND");
}

async function completeGuildHabit(userId, guildIdValue, habitIdValue) {
  const guildId = uuid(guildIdValue, "Guild ID");
  const habitId = uuid(habitIdValue, "Guild habit ID");
  const today = isoDate(new Date().toISOString().slice(0, 10));

  return transaction(async (connection) => {
    const [membershipRows] = await connection.execute(
      "SELECT user_id FROM guild_memberships WHERE guild_id = ? AND user_id = ? FOR UPDATE",
      [guildId, userId],
    );
    if (!membershipRows[0]) throw new AppError(403, "Join this guild before completing its habits", "MEMBERSHIP_REQUIRED");
    const [habitRows] = await connection.execute(
      "SELECT id, xp_reward FROM guild_habits WHERE id = ? AND guild_id = ? AND deleted_at IS NULL LIMIT 1",
      [habitId, guildId],
    );
    if (!habitRows[0]) throw new AppError(404, "Guild habit not found", "GUILD_HABIT_NOT_FOUND");

    const [insertResult] = await connection.execute(
      "INSERT IGNORE INTO guild_habit_completions (id, habit_id, user_id, completed_on) VALUES (?, ?, ?, ?)",
      [crypto.randomUUID(), habitId, userId, today],
    );
    if (insertResult.affectedRows === 0) {
      throw new AppError(409, "You already completed this guild habit today", "ALREADY_COMPLETED");
    }

    const xp = Number(habitRows[0].xp_reward);
    await connection.execute(
      "UPDATE guild_memberships SET guild_xp = guild_xp + ? WHERE guild_id = ? AND user_id = ?",
      [xp, guildId, userId],
    );
    return { guildId, habitId, xpEarned: xp, completedOn: today };
  });
}

async function updateMemberXp(userId, guildIdValue, memberIdValue, input) {
  const guildId = uuid(guildIdValue, "Guild ID");
  const memberId = uuid(memberIdValue, "Player ID");
  const xp = integer(input.xp, "Guild EXP", { min: 0, max: 2147483647 });
  const [memberRows] = await db.execute(
    `SELECT target.user_id FROM guild_memberships AS target
     INNER JOIN guilds AS g ON g.id = target.guild_id
     WHERE target.guild_id = ? AND target.user_id = ? AND g.leader_user_id = ?
     LIMIT 1`,
    [guildId, memberId, userId],
  );
  if (!memberRows[0]) {
    throw new AppError(404, "Guild member was not found, or you are not the guild leader", "GUILD_MEMBER_NOT_FOUND");
  }
  await db.execute(
    `UPDATE guild_memberships AS target
     INNER JOIN guilds AS g ON g.id = target.guild_id
     SET target.guild_xp = ?
     WHERE target.guild_id = ? AND target.user_id = ? AND g.leader_user_id = ?`,
    [xp, guildId, memberId, userId],
  );
  return { guildId, playerId: memberId, xp };
}

async function updateMyAvatar(userId, guildIdValue, input) {
  const guildId = uuid(guildIdValue, "Guild ID");
  const avatar = enumValue(input.avatar, "Avatar", AVATARS);
  const [memberRows] = await db.execute(
    "SELECT user_id FROM guild_memberships WHERE guild_id = ? AND user_id = ? LIMIT 1",
    [guildId, userId],
  );
  if (!memberRows[0]) throw new AppError(404, "You are not a member of this guild", "MEMBERSHIP_NOT_FOUND");
  await db.execute(
    "UPDATE guild_memberships SET avatar = ? WHERE guild_id = ? AND user_id = ?",
    [avatar, guildId, userId],
  );
  return { guildId, avatar };
}

module.exports = {
  listGuilds,
  createGuild,
  leaveGuild,
  removeMember,
  invitePlayer,
  listInvites,
  respondToInvite,
  removeInvite,
  saveGuildHabit,
  deleteGuildHabit,
  completeGuildHabit,
  updateMemberXp,
  updateMyAvatar,
  MAX_GUILD_MEMBERS,
  MAX_GUILDS_PER_PLAYER,
};
