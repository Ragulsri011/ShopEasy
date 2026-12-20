const { validationResult } = require("express-validator");

function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const error = new Error("Please check the submitted fields.");
  error.statusCode = 400;
  error.errors = result.array().map(({ path, msg }) => ({ field: path, message: msg }));
  next(error);
}

module.exports = validateRequest;
