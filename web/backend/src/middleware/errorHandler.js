/**
 * Centralized Express error handler returning structured JSON.
 */
export function errorHandler(err, req, res, _next) {
  const status = err.statusCode || (err.name === 'ValidationError' ? 400 : 500);
  if (status >= 500) {
    console.error('[API Error]', err);
  }
  res.status(status).json({
    message: err.message || 'Internal server error',
  });
}
