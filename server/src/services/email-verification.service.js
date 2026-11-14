// Email verification (CC-38). Design: CC-30 4.3, CC-9 SEC-ID-01 and SEC-ID-02.
const prisma = require('../lib/prisma');
const audit = require('../lib/audit');
const { httpError } = require('../lib/http-error');
const { issueToken, useToken } = require('../lib/account-token');
const accountEmail = require('./account-email.service');

// Used, expired, unknown and wrong tokens all get this one answer, so the page reveals
// nothing about which it was (CC-30 4.3).
const LINK_INVALID = () => httpError(400, 'LINK_INVALID', 'This link is no longer valid.');

// POST /api/auth/verify-email. Using the token and setting emailVerifiedAt happen in ONE
// transaction: either both are saved or neither (CC-30 section 6, "Link and code tokens").
async function verifyEmail(token, { ip } = {}) {
  const userId = await prisma.$transaction(async (tx) => {
    const id = await useToken(tx, { token, purpose: 'EMAIL_VERIFICATION' });
    if (!id) return null;
    // Only the first verification sets the date; a repeat changes nothing.
    await tx.user.updateMany({
      where: { id, emailVerifiedAt: null },
      data: { emailVerifiedAt: new Date() },
    });
    await tx.auditLog.create({
      data: {
        userId: id,
        action: 'EMAIL_VERIFIED',
        recordType: 'User',
        recordId: String(id),
        ipAddress: ip || null,
      },
    });
    return id;
  });
  if (!userId) throw LINK_INVALID();
  return { message: 'Thank you. Your email address is verified. You can now book appointments.' };
}

// POST /api/auth/resend-verification (logged in). A new link replaces the old one:
// issueToken cancels any older unused link, so only the newest email works.
async function resendVerification(user, { ip } = {}) {
  if (user.emailVerified) {
    return { status: 200, body: { message: 'Your email address is already verified.' } };
  }
  const token = await prisma.$transaction((tx) =>
    issueToken(tx, { userId: user.userId, purpose: 'EMAIL_VERIFICATION' }),
  );
  accountEmail.sendLater(() =>
    accountEmail.sendVerificationEmail({
      userId: user.userId,
      email: user.email,
      fullName: user.fullName,
      token,
    }),
  );
  await audit.record('VERIFICATION_RESENT', { userId: user.userId, recordId: user.userId, ip });
  return {
    status: 202,
    body: { message: 'We have sent a new link to your email address. It works for 24 hours.' },
  };
}

module.exports = { verifyEmail, resendVerification };
