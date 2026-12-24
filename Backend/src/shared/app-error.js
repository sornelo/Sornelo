class AppError extends Error {
  constructor(statusCode, message, code = "REQUEST_FAILED", details = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

module.exports = AppError;
