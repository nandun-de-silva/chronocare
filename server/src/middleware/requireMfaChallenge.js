// Guards POST /api/auth/mfa/verify (CC-91, CC-30 4.8 and 5.2). The cc_mfa cookie proves only
// that the password step passed. requireAuth ignores it, so it opens nothing else.
const { httpError } = require('../lib/http-error');
const { MFA_COOKIE, clearMfaCookie } = require('../lib/mfa-cookie');
const mfa = require('../services/mfa.service');

async function requireMfaChallenge(req, res, next) {
  try {
    const challenge = await mfa.loadChallenge(req.cookies?.[MFA_COOKIE]);
    if (!challenge) {
      clearMfaCookie(res);
      return next(
        httpError(401, 'MFA_CHALLENGE_INVALID', 'Your sign-in has expired. Please log in again.'),
      );
    }
    req.mfaChallenge = challenge;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = requireMfaChallenge;
