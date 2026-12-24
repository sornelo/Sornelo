const authService = require("./auth.service");
const {
  COOKIE_NAME,
  sessionCookieOptions,
  expiredSessionCookieOptions,
} = require("../../middleware/require-authentication");
const { isProduction } = require("../../config/environment");

function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, sessionCookieOptions(isProduction));
}

async function checkUsername(req, res) {
  const result = await authService.checkUsername(req.body || {});
  return res.status(200).json(result);
}

async function signUp(req, res) {
  const result = await authService.signUp(req.body || {});
  return res.status(201).json({
    message: result.emailDeliveryPending
      ? "Signup saved. Email delivery may be delayed; you can request another verification code"
      : "Signup request received. Check your email for the verification code",
  });
}

async function verifyEmail(req, res) {
  const result = await authService.verifyEmail(req.body || {});
  setSessionCookie(res, result.sessionToken);
  return res.status(200).json({
    message: "Email verified successfully",
    player: result.player,
    isFirstLogin: result.isFirstLogin,
  });
}

async function resendVerificationCode(req, res) {
  return res.status(200).json(await authService.resendVerificationCode(req.body || {}));
}

async function logIn(req, res) {
  const result = await authService.logIn(req.body || {});
  setSessionCookie(res, result.sessionToken);
  return res.status(200).json({
    message: "Login successful",
    player: result.player,
    isFirstLogin: result.isFirstLogin,
  });
}

async function requestPasswordReset(req, res) {
  return res.status(200).json(await authService.requestPasswordReset(req.body || {}));
}

async function resetPassword(req, res) {
  return res.status(200).json(await authService.resetPassword(req.body || {}));
}

async function logOut(req, res) {
  await authService.logOut(req.sessionTokenHash);
  res.clearCookie(COOKIE_NAME, expiredSessionCookieOptions(isProduction));
  return res.status(200).json({ message: "Logged out successfully" });
}

async function getCurrentPlayer(req, res) {
  return res.status(200).json({ player: req.player });
}

async function updateAvatarStyle(req, res) {
  const result = await authService.updateAvatarStyle(req.player.id, req.body?.avatarStyle);
  req.player.avatarStyle = result.avatarStyle;
  return res.status(200).json({ player: req.player });
}

async function updateUsername(req, res) {
  const result = await authService.updateUsername(req.player.id, req.body?.username);
  req.player.username = result.username;
  return res.status(200).json({ player: { ...req.player, username: result.username } });
}

async function updateProfilePhoto(req, res) {
  const result = await authService.updateProfilePhoto(req.player.id, req.body?.profilePhoto);
  return res.status(200).json({ player: { ...req.player, profilePhoto: result.profilePhoto } });
}

async function deleteAccount(req, res) {
  await authService.deleteAccount(req.player.id, req.body?.password);
  res.clearCookie(COOKIE_NAME, expiredSessionCookieOptions(isProduction));
  return res.status(200).json({ message: "Your account and associated data have been deleted" });
}

module.exports = {
  checkUsername,
  signUp,
  verifyEmail,
  resendVerificationCode,
  logIn,
  requestPasswordReset,
  resetPassword,
  logOut,
  getCurrentPlayer,
  updateAvatarStyle,
  updateUsername,
  updateProfilePhoto,
  deleteAccount,
};
