const crypto = require("node:crypto");
const { promisify } = require("node:util");
const { otpHashSecret } = require("../../config/environment");

const scrypt = promisify(crypto.scrypt);

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

async function passwordMatches(password, savedHash) {
  const [salt, savedKeyHex, extraPart] = String(savedHash || "").split(":");
  if (!salt || !savedKeyHex || extraPart !== undefined || !/^[a-f0-9]{128}$/i.test(savedKeyHex)) {
    return false;
  }

  const suppliedKey = Buffer.from(await scrypt(password, salt, 64));
  const savedKey = Buffer.from(savedKeyHex, "hex");
  return savedKey.length === suppliedKey.length && crypto.timingSafeEqual(savedKey, suppliedKey);
}

function hashOneTimeCode(email, purpose, code) {
  return crypto.createHmac("sha256", otpHashSecret)
    .update(`${purpose}\0${email}\0${code}`)
    .digest("hex");
}

function codesMatch(suppliedCode, savedHash, email, purpose) {
  if (typeof suppliedCode !== "string" || !/^\d{6}$/.test(suppliedCode)) return false;
  if (typeof savedHash !== "string" || !/^[a-f0-9]{64}$/i.test(savedHash)) return false;
  const supplied = Buffer.from(hashOneTimeCode(email, purpose, suppliedCode), "hex");
  const saved = Buffer.from(savedHash, "hex");
  return supplied.length === saved.length && crypto.timingSafeEqual(supplied, saved);
}

module.exports = { hashPassword, passwordMatches, hashOneTimeCode, codesMatch };
