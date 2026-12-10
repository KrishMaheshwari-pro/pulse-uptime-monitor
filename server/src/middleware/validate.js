const { validationResult } = require('express-validator');

/**
 * Collects the results of the express-validator checks declared on a route.
 * If anything failed, respond with 400 and a clean, structured list of errors
 * so the frontend can show helpful messages next to each field.
 */
module.exports = function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};
