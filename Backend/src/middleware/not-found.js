function notFound(req, res) {
  res.status(404).json({ message: "API route not found", code: "NOT_FOUND" });
}

module.exports = notFound;
