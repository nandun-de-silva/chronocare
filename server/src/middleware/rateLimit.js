// Per-IP rate limits for the authentication routes (CC-9 SEC-PW-06, CC-30 section 7).
// CC-32 added the registration limit and CC-33 the login limit. Sprint 3 adds the reset ones.
// Store: in memory, which is enough while the API runs as one process (CC-30 decision 10).
const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const { httpError } = require('../lib/http-error');

// Values from the CC-30 rate-limit table (a design choice, decision 10).
const LIMITS = {
  register: { windowMs: 60 * 60 * 1000, limit: 5 }, // 5 per hour per IP
  login: { windowMs: 15 * 60 * 1000, limit: 10 }, // 10 per 15 minutes per IP
  // CC-91: code guessing is also limited to 5 wrong codes per account (CC-30 section 7).
  mfaVerify: { windowMs: 15 * 60 * 1000, limit: 10 }, // 10 per 15 minutes per IP
  // CC-38: guessing a 32-byte token is hopeless, but this stops a script hammering the
  // endpoint; a person clicks the link once or twice.
  verifyEmail: { windowMs: 15 * 60 * 1000, limit: 20 }, // 20 per 15 minutes per IP
  // CC-38: stops anyone using ChronoCare to flood an inbox with verification emails.
  resendVerification: { windowMs: 60 * 60 * 1000, limit: 3 }, // 3 per hour per IP
  // CC-39, values from the CC-30 section 7 table. The 3-per-hour limit per email is in
  // password-reset.service.js, because it needs the database.
  forgotPassword: { windowMs: 60 * 60 * 1000, limit: 5 }, // 5 per hour per IP
  resetPassword: { windowMs: 15 * 60 * 1000, limit: 10 }, // 10 per 15 minutes per IP
  changePassword: { windowMs: 15 * 60 * 1000, limit: 10 }, // CC-95, 10 per 15 minutes per IP
  // CC-40: setup-account and its details call (CC-30 section 7 table).
  setupAccount: { windowMs: 15 * 60 * 1000, limit: 10 }, // 10 per 15 minutes per IP
  // CC-57: admin unlock and resend setup link (CC-30 section 7 table).
  adminAccountAction: { windowMs: 60 * 60 * 1000, limit: 10 }, // 10 per hour per IP
  adminAccountTarget: { windowMs: 60 * 60 * 1000, limit: 3 }, // 3 per hour per target user
};

// Builds a limiter. Too many requests -> 429 with our usual JSON error shape.
// The automated tests send many requests from one address, so the limiters are
// switched off in tests unless a test turns them on (skipInTests: false).
function createLimiter({ windowMs, limit, skipInTests = true, keyGenerator }) {
  return rateLimit({
    ...(keyGenerator ? { keyGenerator } : {}),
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
const loginLimiter = createLimiter(LIMITS.login);
const mfaLimiter = createLimiter(LIMITS.mfaVerify);
const verifyEmailLimiter = createLimiter(LIMITS.verifyEmail);
const resendVerificationLimiter = createLimiter(LIMITS.resendVerification);
const forgotPasswordLimiter = createLimiter(LIMITS.forgotPassword);
const resetPasswordLimiter = createLimiter(LIMITS.resetPassword);
const changePasswordLimiter = createLimiter(LIMITS.changePassword);
const setupAccountLimiter = createLimiter(LIMITS.setupAccount);
const adminAccountLimiter = createLimiter(LIMITS.adminAccountAction);
const adminTargetLimiter = createLimiter({
  ...LIMITS.adminAccountTarget,
  keyGenerator: (req) => `target:${req.params.id}`,
});

module.exports = {
  adminAccountLimiter,
  adminTargetLimiter,
  setupAccountLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
  changePasswordLimiter,
  LIMITS,
  createLimiter,
  registerLimiter,
  loginLimiter,
  mfaLimiter,
  verifyEmailLimiter,
  resendVerificationLimiter,
};
