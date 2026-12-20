function notFound(req, res, next) {
  res.status(404);
  next(new Error(`Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(error, req, res, _next) {
  const statusCode = error.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  if (statusCode >= 500) console.error(error);
  const message = statusCode === 500 && process.env.NODE_ENV === "production"
    ? "An unexpected server error occurred."
    : error.message || "Request failed.";
  const response = { success: false, message };
  if (error.errors && Array.isArray(error.errors)) response.errors = error.errors;
  if (error.code === 11000) {
    response.message = "An account or record with that value already exists.";
    return res.status(409).json(response);
  }
  if (error.name === "ValidationError") {
    response.message = "Please check the submitted fields.";
    response.errors = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
    return res.status(400).json(response);
  }
  if (error.name === "CastError") {
    response.message = "The requested record was not found.";
    return res.status(404).json(response);
  }
  res.status(statusCode).json(response);
}

module.exports = { notFound, errorHandler };
