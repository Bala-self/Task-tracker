const notFound = (req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found` });
};

const errorHandler = (err, req, res, next) => {
  // Give common request and database errors a useful response.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body must contain valid JSON' });
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: 'An account with that email already exists' });
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message
    }));
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid identifier' });
  }

  // Keep internal server details out of the response.
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    message: status < 500 ? err.message : 'An unexpected server error occurred'
  });
};

module.exports = { notFound, errorHandler };
