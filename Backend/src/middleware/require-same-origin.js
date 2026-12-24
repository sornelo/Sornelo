const SESSION_COOKIE_NAME = "sornelo_session";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const { isProduction } = require("../config/environment");

function hasSessionCookie(req) {
  const cookieHeader = req.headers.cookie || "";
  return cookieHeader.split(";").some((item) => {
    const separator = item.indexOf("=");
    return separator >= 0 && item.slice(0, separator).trim() === SESSION_COOKIE_NAME;
  });
}

function requireSameOrigin(req, res, next) {
  if (!isProduction || SAFE_METHODS.has(req.method)) return next();
  if (req.get("authorization")?.startsWith("Bearer ")) return next();

  const origin = req.get("origin");
  const host = req.get("host");
  if (!origin) {
    const isJsonRequest = /^application\/json(?:\s*;|$)/i.test(req.get("content-type") || "");
    if (!hasSessionCookie(req) && isJsonRequest) return next();
    return res.status(403).json({ message: "This request could not be verified", code: "ORIGIN_REQUIRED" });
  }
  if (!host) {
    return res.status(403).json({ message: "This request could not be verified", code: "HOST_REQUIRED" });
  }

  let expectedOrigin;
  try {
    expectedOrigin = new URL(`${req.protocol}://${host}`).origin;
    if (new URL(origin).origin !== expectedOrigin) {
      return res.status(403).json({ message: "Cross-origin account changes are not allowed", code: "CROSS_ORIGIN_REQUEST" });
    }
  } catch {
    return res.status(403).json({ message: "This request could not be verified", code: "INVALID_ORIGIN" });
  }

  return next();
}

module.exports = requireSameOrigin;
