const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "../../.env") });

const requiredDatabaseSettings = [
  "DATABASE_HOST",
  "DATABASE_USER",
  "DATABASE_NAME",
];

const missingDatabaseSettings = requiredDatabaseSettings.filter(
  (name) => !process.env[name],
);

if (missingDatabaseSettings.length > 0) {
  throw new Error(
    `Missing required database settings: ${missingDatabaseSettings.join(", ")}`,
  );
}

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port number");
}

const databasePort = Number(process.env.DATABASE_PORT || 3306);
if (!Number.isInteger(databasePort) || databasePort < 1 || databasePort > 65535) {
  throw new Error("DATABASE_PORT must be a valid TCP port number");
}

const connectionLimit = Number(process.env.DATABASE_CONNECTION_LIMIT || 10);
if (!Number.isInteger(connectionLimit) || connectionLimit < 1 || connectionLimit > 100) {
  throw new Error("DATABASE_CONNECTION_LIMIT must be a whole number from 1 to 100");
}

const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0 || trustProxyHops > 5) {
  throw new Error("TRUST_PROXY_HOPS must be a whole number from 0 to 5");
}

const isProduction = process.env.NODE_ENV === "production";
const smtpPort = Number(process.env.SMTP_PORT || 587);
if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
  throw new Error("SMTP_PORT must be a valid TCP port number");
}
const adminEmail = (process.env.ADMIN_EMAIL || "hello.sornelo@gmail.com").trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
  throw new Error("ADMIN_EMAIL must be a valid email address");
}
if (isProduction && !process.env.DATABASE_PASSWORD) {
  throw new Error("DATABASE_PASSWORD must be set in production");
}
const databaseSslEnabled = process.env.DATABASE_SSL === "true";
const databaseSslCa = process.env.DATABASE_SSL_CA_FILE
  ? fs.readFileSync(process.env.DATABASE_SSL_CA_FILE, "utf8")
  : process.env.DATABASE_SSL_CA;
if (isProduction && !databaseSslEnabled) {
  throw new Error("DATABASE_SSL=true is required in production");
}
if (isProduction && (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS)) {
  throw new Error("SMTP_HOST, SMTP_USER, and SMTP_PASS must be set in production");
}
const otpHashSecret = process.env.OTP_HASH_SECRET || (isProduction ? "" : crypto.randomBytes(32).toString("hex"));
if (isProduction && (otpHashSecret.length < 32 || /^(replace-with-|your-|changeme)/i.test(otpHashSecret))) {
  throw new Error("OTP_HASH_SECRET must be set to at least 32 characters in production");
}

module.exports = {
  port,
  nodeEnvironment: process.env.NODE_ENV || "development",
  isProduction,
  trustProxyHops,
  otpHashSecret,
  adminEmail,
  smtpPort,
  database: {
    host: process.env.DATABASE_HOST,
    port: databasePort,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD || "",
    database: process.env.DATABASE_NAME,
    connectionLimit,
    ssl: databaseSslEnabled
      ? {
          rejectUnauthorized: true,
          ...(databaseSslCa
            ? { ca: databaseSslCa.replace(/\\n/g, "\n") }
            : {}),
        }
      : undefined,
  },
};
