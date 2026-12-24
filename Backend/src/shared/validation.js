const AppError = require("./app-error");

function requiredString(value, field, { min = 1, max = 255 } = {}) {
  if (typeof value !== "string") {
    throw new AppError(400, `${field} is required`, "INVALID_INPUT");
  }

  const result = value.trim();
  if (result.length < min || result.length > max) {
    throw new AppError(
      400,
      `${field} must be between ${min} and ${max} characters`,
      "INVALID_INPUT",
    );
  }

  return result;
}

function emailAddress(value) {
  const email = requiredString(value, "Email", { min: 3, max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(400, "Enter a valid email address", "INVALID_EMAIL");
  }
  return email;
}

function playerName(value) {
  const name = requiredString(value, "Player name", { min: 2, max: 64 });
  if (!/^[A-Za-z0-9._]+$/.test(name)) {
    throw new AppError(400, "Player names can contain only letters, numbers, periods, and underscores", "INVALID_USERNAME");
  }
  return name;
}

function uuid(value, field = "ID") {
  const result = requiredString(value, field, { min: 36, max: 36 });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(result)) {
    throw new AppError(400, `${field} is invalid`, "INVALID_INPUT");
  }
  return result;
}

function isoDate(value, field = "Date") {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError(400, `${field} must use YYYY-MM-DD format`, "INVALID_INPUT");
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new AppError(400, `${field} is invalid`, "INVALID_INPUT");
  }
  return value;
}

function integer(value, field, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (
    value === null ||
    value === undefined ||
    typeof value === "boolean" ||
    (typeof value === "string" && value.trim() === "")
  ) {
    throw new AppError(400, `${field} must be a whole number`, "INVALID_INPUT");
  }
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new AppError(
      400,
      `${field} must be a whole number from ${min} to ${max}`,
      "INVALID_INPUT",
    );
  }
  return number;
}

function enumValue(value, field, allowedValues) {
  if (!allowedValues.includes(value)) {
    throw new AppError(400, `${field} is invalid`, "INVALID_INPUT");
  }
  return value;
}

module.exports = { requiredString, emailAddress, playerName, uuid, isoDate, integer, enumValue };
