function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.name === "ZodError") {
    return res.status(400).json({
      message: "Validation failed",
      errors: err.issues
    });
  }

  if (err.code === "P2002") {
    return res.status(409).json({
      message: "A record with this value already exists"
    });
  }

  if (err.code === "P2025") {
    return res.status(404).json({
      message: "Record not found"
    });
  }

  if (err instanceof require("multer").MulterError) {
    return res.status(400).json({
      message: err.message
    });
  }

  if (err.message === "Only CSV files are allowed" ||
      err.message === "Only JPG, PNG, or WEBP images are allowed") {
    return res.status(400).json({
      message: err.message
    });
  }

  res.status(err.status || 500).json({
    message: err.status ? err.message : "Internal server error"
  });
}

module.exports = errorHandler;
