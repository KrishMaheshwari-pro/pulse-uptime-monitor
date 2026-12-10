/**
 * 404 handler — reached when no route matched the request.
 */
function notFound(req, res, next) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler. Any error thrown in an async handler (forwarded by
 * asyncHandler) or passed to next(err) lands here, so every error response has
 * the same shape and the server stays up.
 */
// eslint-disable-next-line no-unused-vars -- Express needs the 4-arg signature
function errorHandler(err, req, res, next) {
  console.error('[error]', err.message);

  // Mongoose bad ObjectId / validation errors map to 400; everything else 500.
  let status = err.status || 500;
  if (err.name === 'ValidationError' || err.name === 'CastError') status = 400;

  res.status(status).json({ error: err.message || 'Internal server error' });
}

module.exports = { notFound, errorHandler };
