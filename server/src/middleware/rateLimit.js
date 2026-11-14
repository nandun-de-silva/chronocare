// Per-IP rate limits for the authentication routes (CC-9 SEC-PW-06, CC-30 section 7).
// CC-32 adds the registration limit; CC-33 adds login and the other auth routes here.
// Store: in memory, which is enough while the API runs as one process (CC-30 decision 10).
const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const { httpError } = require('../lib/http-error');

// Values from the CC-30 rate-limit table (a design choice, decision 10).
const LIMITS = {
  register: { windowMs: 60 * 60 * 1000, limit: 5 }, // 5 per hour per IP
};

// Builds a limiter. Too many requests -> 429 with our usual JSON error shape.
// The automated tests send many requests from one address, so the limiters are
// switched off in tests unless a test turns them on (skipInTests: false).
function createLimiter({ windowMs, limit, skipInTests = true }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7', // tells the browser when it may try again
    legacyHeaders: false,
    skip: () => skipInTests && env.NODE_ENV === 'test',
    handler: (req, res, next) =>
      next(
        httpError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please wait and try again later.'),
      ),
  });
}

const registerLimiter = createLimiter(LIMITS.register);

module.exports = { LIMITS, createLimiter, registerLimiter };
