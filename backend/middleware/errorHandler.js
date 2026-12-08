function errorHandler(err, req, res, next) {
  // Mongoose validation error -> 400 with a list of messages
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res
      .status(400)
      .json({ success: false, message: "Validation failed", errors: messages });
  }

  // Duplicate key (for example, email already registered) -> 409
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "value";
    return res.status(409).json({
      success: false,
      message: `This ${field} already exists`,
    });
  }

  // Invalid ObjectId -> 400
  if (err.name === "CastError") {
    return res
      .status(400)
      .json({ success: false, message: `Invalid value for ${err.path}` });
  }

  // Broken JSON in the request body -> 400
  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ success: false, message: "Invalid JSON in request body" });
  }

  console.error(err.message);
  res
    .status(500)
    .json({ success: false, message: "Something went wrong on the server" });
}

module.exports = errorHandler;