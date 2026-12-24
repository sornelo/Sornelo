const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");

process.env.NODE_ENV = "production";
process.env.DATABASE_HOST ||= "127.0.0.1";
process.env.DATABASE_USER ||= "sornelo_test";
process.env.DATABASE_PASSWORD ||= "unit-test-password";
process.env.DATABASE_NAME ||= "sornelo_test";
process.env.DATABASE_SSL = "true";
process.env.SMTP_HOST ||= "smtp.example.test";
process.env.SMTP_USER ||= "test@example.test";
process.env.SMTP_PASS ||= "unit-test-password";
process.env.OTP_HASH_SECRET ||= "unit-test-secret-that-is-not-used-in-production";

const { hashPassword, passwordMatches, hashOneTimeCode, codesMatch } = require("../src/modules/auth/password");
const requireSameOrigin = require("../src/middleware/require-same-origin");
const { sessionCookieOptions, expiredSessionCookieOptions } = require("../src/middleware/require-authentication");
const app = require("../src/app");

test("password hashes verify only the exact password", async () => {
  const savedHash = await hashPassword("A strong passphrase 123!");
  assert.equal(await passwordMatches("A strong passphrase 123!", savedHash), true);
  assert.equal(await passwordMatches("A different passphrase 123!", savedHash), false);
});

test("one-time code hashes are scoped to email and purpose", () => {
  const code = "012345";
  const email = "player@example.com";
  const savedHash = hashOneTimeCode(email, "verification", code);

  assert.equal(codesMatch(code, savedHash, email, "verification"), true);
  assert.equal(codesMatch("111111", savedHash, email, "verification"), false);
  assert.equal(codesMatch(code, savedHash, "other@example.com", "verification"), false);
  assert.equal(codesMatch(code, savedHash, email, "password-reset"), false);
  assert.equal(codesMatch("bad-code", savedHash, email, "verification"), false);
});

test("raw legacy codes are rejected after the one-time migration hashes them", () => {
  assert.equal(codesMatch("012345", "012345", "player@example.com", "verification"), false);
});

function runOriginCheck({ method = "POST", origin, host = "sornelo.example", protocol = "https", cookie = "", authorization, contentType = "application/json" }) {
  const req = {
    method,
    protocol,
    headers: { cookie, "content-type": contentType },
    get(name) {
      if (name === "origin") return origin;
      if (name === "host") return host;
      if (name === "authorization") return authorization;
      if (name === "content-type") return contentType;
      return undefined;
    },
  };
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let passed = false;
  requireSameOrigin(req, res, () => { passed = true; });
  return { passed, statusCode: res.statusCode, body: res.body };
}

test("production cookie writes accept same-origin and reject foreign or unverifiable origins", () => {
  assert.equal(runOriginCheck({ origin: "https://sornelo.example", cookie: "sornelo_session=secret" }).passed, true);
  assert.equal(runOriginCheck({ origin: "https://attacker.example", cookie: "sornelo_session=secret" }).statusCode, 403);
  assert.equal(runOriginCheck({ cookie: "sornelo_session=secret" }).statusCode, 403);
});

test("non-cookie API clients can submit requests without a browser origin", () => {
  assert.equal(runOriginCheck({}).passed, true);
  assert.equal(runOriginCheck({ authorization: "Bearer api-token" }).passed, true);
  assert.equal(runOriginCheck({ contentType: "application/x-www-form-urlencoded" }).statusCode, 403);
  assert.equal(runOriginCheck({ cookie: "sornelo_session=secret" }).statusCode, 403);
});

test("safe requests do not need an origin check", () => {
  assert.equal(runOriginCheck({ method: "GET", cookie: "sornelo_session=secret" }).passed, true);
});

test("session cookie is HttpOnly, Secure in production, and cleared at the same path", () => {
  const options = sessionCookieOptions(true);
  const expiredOptions = expiredSessionCookieOptions(true);
  assert.equal(options.httpOnly, true);
  assert.equal(options.secure, true);
  assert.equal(options.sameSite, "lax");
  assert.equal(options.path, "/");
  assert.equal(options.maxAge, 7 * 24 * 60 * 60 * 1000);
  assert.equal(expiredOptions.httpOnly, true);
  assert.equal(expiredOptions.secure, true);
  assert.equal(expiredOptions.sameSite, "lax");
  assert.equal(expiredOptions.path, "/");
});

test("production API rejects a cross-origin login request before it reaches auth handlers", async () => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://attacker.example" },
      body: JSON.stringify({}),
    });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).code, "CROSS_ORIGIN_REQUEST");
  } finally {
    server.close();
    await once(server, "close");
  }
});
