// The short-lived cookie between the password step and the code step (CC-30 4.8).
const env = require('../config/env');

const MFA_COOKIE = 'cc_mfa';
const MFA_TTL_MS = 5 * 60 * 1000;

const options = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/auth/mfa',
});

const setMfaCookie = (res, value) =>
  res.cookie(MFA_COOKIE, value, { ...options(), maxAge: MFA_TTL_MS });
const clearMfaCookie = (res) => res.clearCookie(MFA_COOKIE, options());

module.exports = { MFA_COOKIE, MFA_TTL_MS, setMfaCookie, clearMfaCookie };
