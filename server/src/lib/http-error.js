// Creates an error that errorHandler.js turns into a safe JSON response.
// status: HTTP code, code: short name for the React app, fields: errors per form field.
function httpError(status, code, message, fields) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (fields) err.fields = fields;
  return err;
}

module.exports = { httpError };
