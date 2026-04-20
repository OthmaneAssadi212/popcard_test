export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let code = err.code || "INTERNAL_SERVER_ERROR";
  let message = err.message || "Something went wrong";

  if (err.name === "CastError") {
    statusCode = 400;
    code = "INVALID_ID";
    message = `Invalid id format for field "${err.path}"`;
  }

  if (err.code === 11000) {
    statusCode = 400;
    code = "DUPLICATE_KEY";
    message = "Duplicate value error";
  }

  if (err.name === "ValidationError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }

  if (err.name === "MulterError") {
    statusCode = 400;
    code = "FILE_UPLOAD_ERROR";

    if (err.code === "LIMIT_FILE_SIZE") {
      message = "File is too large. Maximum allowed size is 5MB";
    } else {
      message = err.message;
    }
  }

  if (process.env.NODE_ENV !== "production") {
    console.error({
      code,
      message,
      statusCode,
      stack: err.stack,
      details: err.details || null,
    });
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      details: err.details || null,
    },
  });
};
