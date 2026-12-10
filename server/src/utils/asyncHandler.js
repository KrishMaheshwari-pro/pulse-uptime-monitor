/**
 * Wraps an async Express route handler so that any rejected promise is
 * forwarded to Express's error-handling middleware via next(err), instead of
 * becoming an unhandled rejection that could crash the process.
 *
 * Usage:  router.get('/', asyncHandler(async (req, res) => { ... }))
 */
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
