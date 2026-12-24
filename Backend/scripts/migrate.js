const fs = require("node:fs/promises");
const path = require("node:path");
require("../src/config/environment");
const db = require("../src/config/database");
const { hashOneTimeCode } = require("../src/modules/auth/password");

const migrationsDirectory = path.join(__dirname, "../migrations");

async function hashLegacyOneTimeCodes() {
  const [rows] = await db.execute(
    `SELECT id, email, verification_code, password_reset_code
     FROM users
     WHERE verification_code REGEXP '^[0-9]{6}$'
        OR password_reset_code REGEXP '^[0-9]{6}$'`,
  );

  for (const row of rows) {
    const verificationCode = /^\d{6}$/.test(row.verification_code || "")
      ? hashOneTimeCode(row.email, "verification", row.verification_code)
      : row.verification_code;
    const passwordResetCode = /^\d{6}$/.test(row.password_reset_code || "")
      ? hashOneTimeCode(row.email, "password-reset", row.password_reset_code)
      : row.password_reset_code;
    await db.execute(
      "UPDATE users SET verification_code = ?, password_reset_code = ? WHERE id = ?",
      [verificationCode, passwordResetCode, row.id],
    );
  }
}

async function runMigrations() {
  await db.execute(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       version VARCHAR(100) NOT NULL,
       applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
       PRIMARY KEY (version)
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  );

  const filenames = (await fs.readdir(migrationsDirectory))
    .filter((filename) => /^\d{3}_.+\.sql$/.test(filename))
    .sort();

  for (const filename of filenames) {
    const [existingRows] = await db.execute(
      "SELECT version FROM schema_migrations WHERE version = ? LIMIT 1",
      [filename],
    );
    if (existingRows.length > 0) {
      console.info(`Already applied: ${filename}`);
      continue;
    }

    const migrationSql = await fs.readFile(path.join(migrationsDirectory, filename), "utf8");
    const statements = migrationSql
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);

    console.info(`Applying ${filename}`);
    for (const statement of statements) {
      try {
        await db.query(statement);
      } catch (error) {
        if (error.code === "ER_DUP_FIELDNAME") {
          console.info("Column already exists; continuing migration");
          continue;
        }
        throw error;
      }
    }

    if (filename === "015_hash_legacy_one_time_codes.sql") {
      await hashLegacyOneTimeCodes();
    }

    await db.execute("INSERT INTO schema_migrations (version) VALUES (?)", [filename]);
  }

  const [legacyRows] = await db.execute(
    "SELECT COUNT(*) AS account_count FROM signup WHERE password_hash IS NOT NULL",
  );
  const [matchedRows] = await db.execute(
    `SELECT COUNT(*) AS account_count
     FROM signup AS legacy
     WHERE legacy.password_hash IS NOT NULL
       AND EXISTS (
         SELECT 1 FROM users AS player
         WHERE player.username COLLATE utf8mb4_unicode_ci = legacy.username COLLATE utf8mb4_unicode_ci
           AND player.email COLLATE utf8mb4_unicode_ci = legacy.email COLLATE utf8mb4_unicode_ci
       )`,
  );
  const unresolvedCount = Number(legacyRows[0].account_count) - Number(matchedRows[0].account_count);
  if (unresolvedCount > 0) {
    console.warn(
      `${unresolvedCount} legacy signup row(s) could not become separate player accounts because an email or player name conflicts. Original rows remain in signup for review.`,
    );
  }
}

runMigrations()
  .then(() => console.info("Database migrations are up to date"))
  .catch((error) => {
    console.error("Database migration failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
