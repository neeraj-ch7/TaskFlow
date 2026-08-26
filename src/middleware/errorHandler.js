module.exports = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.statusCode ? err.message : 'Internal server error';

  // Always log the full error server-side, regardless of what's sent to the client
  console.error(err);

  res.status(statusCode).json({ error: message });
};
