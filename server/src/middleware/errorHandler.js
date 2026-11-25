// Catches every error passed to next(err). Users never see stack traces, SQL or
// file paths (CC-9 SEC-DATA-05); the details are logged on the server only.
// Express knows this is an error handler because it has four parameters.

// Errors from express.json() (body-parser) carry a "type". Their messages are technical
// and can repeat part of the request, so each gets a fixed message instead (CC-58 F-01).
const BODY_ERRORS = {
  'entity.parse.failed': ['INVALID_JSON', 'The request body is not valid JSON.'],
  'entity.too.large': ['PAYLOAD_TOO_LARGE', 'The request is too large.'],
};

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;

  if (status >= 500) {
    console.error(err);
  }

  // Our own errors (httpError and the service errors) always have a status and a code,
  // and only their messages are written for users. A library error gets a generic
  // message, and a database error's code (for example Prisma "P2002") is never shown.
  const [bodyCode, bodyMessage] = BODY_ERRORS[err.type] || [];
  const own = Boolean(err.code && (err.status || err.statusCode)) && !err.type;
  const error = {
    code: bodyCode || (own ? err.code : status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST'),
    message:
      status >= 500
        ? 'Something went wrong. Please try again later.'
        : bodyMessage || (own ? err.message : 'The request could not be processed.'),
  };

  // Preserve validation field details from develop.
  if (status < 500 && err.fields) {
    error.fields = err.fields;
  }

  // Only expose affected appointment details for this recognised conflict.
  if (status < 500 && err.code === 'BOOKED_SLOTS_AFFECTED' && err.details !== undefined) {
    error.details = err.details;
  }

  res.status(status).json({ error });
}

module.exports = errorHandler;
