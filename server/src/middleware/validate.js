// Checks req.body against a Zod schema before the controller runs (CC-9 SEC-IN-01).
// On success, req.body is replaced with the cleaned data (trimmed, lower-case email ...).
const { httpError } = require('../lib/http-error');

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fields = result.error.flatten().fieldErrors;
      return next(
        httpError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', fields),
      );
    }
    req.body = result.data;
    next();
  };
}

module.exports = validate;
