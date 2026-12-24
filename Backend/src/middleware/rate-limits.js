const { rateLimit } = require("express-rate-limit");

function createRateLimit({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message, code: "RATE_LIMITED" },
  });
}

const usernameAvailabilityLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: "Too many username checks. Please wait and try again.",
});
const signupLimit = createRateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: "Too many signup attempts. Please try again later.",
});
const verificationLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: "Too many verification attempts. Please wait before trying again.",
});
const resendVerificationLimit = createRateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: "Too many verification emails requested. Please try again later.",
});
const loginLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: "Too many login attempts. Please wait and try again.",
});
const passwordResetRequestLimit = createRateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: "Too many recovery requests. Please try again later.",
});
const passwordResetLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: "Too many recovery attempts. Please wait and try again.",
});
const accountDeletionLimit = createRateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  message: "Too many account deletion attempts. Please wait and try again.",
});

module.exports = {
  usernameAvailabilityLimit,
  signupLimit,
  verificationLimit,
  resendVerificationLimit,
  loginLimit,
  passwordResetRequestLimit,
  passwordResetLimit,
  accountDeletionLimit,
};
