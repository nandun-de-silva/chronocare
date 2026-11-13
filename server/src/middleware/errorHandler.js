// Catches every error passed to next(err). Users never see stack traces, SQL or
// file paths (CC-9 SEC-DATA-05); the details are logged on the server only.
// Express knows this is an error handler because it has four parameters.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;

  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    error: {
      code: err.code || (status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST'),
      message: status >= 500 ? 'Something went wrong. Please try again later.' : err.message,
      ...(status < 500 && err.fields ? { fields: err.fields } : {}),
    },
  });
}

module.exports = errorHandler;
