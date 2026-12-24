const express = require("express");
const asyncHandler = require("../../shared/async-handler");
const controller = require("./auth.controller");
const { requireAuthentication } = require("../../middleware/require-authentication");
const {
  usernameAvailabilityLimit,
  signupLimit,
  verificationLimit,
  resendVerificationLimit,
  loginLimit,
  passwordResetRequestLimit,
  passwordResetLimit,
  accountDeletionLimit,
} = require("../../middleware/rate-limits");

const router = express.Router();

router.post("/username-availability", usernameAvailabilityLimit, asyncHandler(controller.checkUsername));
router.post("/signup", signupLimit, asyncHandler(controller.signUp));
router.post("/verify", verificationLimit, asyncHandler(controller.verifyEmail));
router.post("/resend-otp", resendVerificationLimit, asyncHandler(controller.resendVerificationCode));
router.post("/login", loginLimit, asyncHandler(controller.logIn));
router.post("/forgot-password", passwordResetRequestLimit, asyncHandler(controller.requestPasswordReset));
router.post("/reset-password", passwordResetLimit, asyncHandler(controller.resetPassword));
router.post("/logout", requireAuthentication, asyncHandler(controller.logOut));
router.get("/me", requireAuthentication, asyncHandler(controller.getCurrentPlayer));
router.put("/me/avatar", requireAuthentication, asyncHandler(controller.updateAvatarStyle));
router.put("/me/username", requireAuthentication, asyncHandler(controller.updateUsername));
router.put("/me/profile-photo", requireAuthentication, asyncHandler(controller.updateProfilePhoto));
router.delete("/me", requireAuthentication, accountDeletionLimit, asyncHandler(controller.deleteAccount));

module.exports = router;
