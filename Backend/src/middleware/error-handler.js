const AppError = require("../shared/app-error");

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      message: error.message,
      code: error.code,
      ...(error.details ? { details: error.details } : {}),
    });
  }

  if (error?.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ message: "That value is already in use", code: "ALREADY_EXISTS" });
  }

  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body must contain valid JSON", code: "INVALID_JSON" });
  }

  if (error?.type === "entity.too.large") {
    return res.status(413).json({ message: "The uploaded photo is too large", code: "PAYLOAD_TOO_LARGE" });
  }

  console.error("Unhandled API error:", error);
  return res.status(500).json({ message: "Something went wrong. Please try again", code: "INTERNAL_ERROR" });
}

module.exports = errorHandler;
