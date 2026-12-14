// One-time link tokens: email verification (CC-38), password reset (CC-39) and staff
// account setup (CC-40). Design: CC-30 4.3, 4.6, 4.7 and section 6 "Link and code tokens".
// - The link holds 32 random bytes; the database stores only the SHA-256 hash, so a copy
//   of the database contains no working links (CC-9 SEC-ID-02).
// - A token is used with ONE conditional update, so two clicks at the same moment
//   cannot both succeed.
const crypto = require('crypto');
const { hashToken } = require('./session');

const TOKEN_TTL_MS = {
  EMAIL_VERIFICATION: 24 * 60 * 60 * 1000, // 24 hours (CC-30 4.3)
  PASSWORD_RESET: 30 * 60 * 1000, // 30 minutes (CC-30 4.6)
  ACCOUNT_SETUP: 72 * 60 * 60 * 1000, // 72 hours (CC-30 4.7)
  MFA_CHALLENGE: 5 * 60 * 1000, // 5 minutes (CC-30 4.8)
};

// Creates a new token and returns the plain value, which goes ONLY into the emailed link.
// Older unused links for the same purpose stop working, so only the newest email counts.
// db can be a transaction, so the token is saved together with the change that needs it.
async function issueToken(db, { userId, purpose }) {
  const now = new Date();
  await db.accountToken.updateMany({
    where: { userId, purpose, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now }, // cancelled: counts as used, so it can no longer be used
  });
  const token = crypto.randomBytes(32).toString('base64url');
  await db.accountToken.create({
    data: {
      userId,
      purpose,
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + TOKEN_TTL_MS[purpose]),
    },
  });
  return token;
}

// Uses a token. Returns the userId, or null for an unknown, wrong-purpose, used or expired
// token. The caller shows the same message for every null ("This link is no longer valid").
async function useToken(db, { token, purpose }) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) return null;
  const row = await db.accountToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, userId: true, purpose: true },
  });
  if (!row || row.purpose !== purpose) return null;
  const now = new Date();
  const { count } = await db.accountToken.updateMany({
    where: { id: row.id, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  return count === 1 ? row.userId : null;
}

module.exports = { TOKEN_TTL_MS, issueToken, useToken };
