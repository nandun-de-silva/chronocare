// Runs when no route matched. Returns our standard error format instead of
// Express's default "Cannot GET ..." page.
function notFound(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
}

module.exports = notFound;
