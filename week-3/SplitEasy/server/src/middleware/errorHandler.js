export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  if (err?.name === 'ValidationError') {
    const firstMessage =
      Object.values(err.errors || {})[0]?.message || 'Validation failed.';
    return res.status(400).json({ error: firstMessage });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid ID format.' });
  }

  const status = err?.statusCode || 500;
  return res.status(status).json({
    error: status === 500 ? 'Internal server error.' : err.message,
  });
}
