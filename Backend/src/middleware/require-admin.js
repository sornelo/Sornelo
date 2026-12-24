const { adminEmail } = require("../config/environment");

function requireAdmin(req, res, next) {
  if (req.player?.email?.toLowerCase() !== adminEmail) {
    return res.status(403).json({ message: "Admin access is required", code: "ADMIN_REQUIRED" });
  }
  return next();
}

module.exports = requireAdmin;
