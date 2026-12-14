// Forgotten password (CC-39). Design: CC-30 4.6; CC-9 SEC-ID-03, SEC-ID-04, SEC-PW-04, SEC-PW-06.
const prisma = require('../lib/prisma');
const audit = require('../lib/audit');
const { httpError } = require('../lib/http-error');
const { hashPassword } = require('../lib/password');
const { passwordProblem } = require('../lib/password-rules');
const { hashToken } = require('../lib/session');
const { issueToken, useToken } = require('../lib/account-token');
const accountEmail = require('./account-email.service');

// The same answer whether or not the email has an account (SEC-PW-04).
const FORGOT_ANSWER = {
  message: 'If an account exists for this email, we have sent a link. It works for 30 minutes.',
};

// At most 3 reset emails per hour for one address (CC-30 section 7), so nobody can use
// ChronoCare to flood someone's inbox. Extra requests get the normal answer and no email.
const PER_EMAIL_LIMIT = 3;
const PER_EMAIL_WINDOW_MS = 60 * 60 * 1000;

const LINK_INVALID = () => httpError(400, 'LINK_INVALID', 'This link is no longer valid.');

// POST /api/auth/forgot-password. The answer goes back at once and the work runs after it,
// so the answer takes the same time for a known and an unknown email (no timing hint).
function requestPasswordReset(email, { ip } = {}) {
  accountEmail.sendLater(() => sendResetLink(email, { ip }));
  return FORGOT_ANSWER;
}

// Returns true when a link was sent. Works for a locked account too (CC-30 4.4):
// resetting is how a locked-out user gets back in.
async function sendResetLink(email, { ip } = {}) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, fullName: true, email: true, isActive: true },
  });
  if (!user || !user.isActive) return false; // deactivated accounts can't reset (FR-USR)

  const since = new Date(Date.now() - PER_EMAIL_WINDOW_MS);
  const recent = await prisma.accountToken.count({
    where: { userId: user.id, purpose: 'PASSWORD_RESET', createdAt: { gt: since } },
  });
  if (recent >= PER_EMAIL_LIMIT) {
    await audit.record('PASSWORD_RESET_LIMITED', { userId: user.id, recordId: user.id, ip });
    return false;
  }

  // issueToken also cancels any older unused reset link, so only the newest email works.
  const token = await prisma.$transaction((tx) =>
    issueToken(tx, { userId: user.id, purpose: 'PASSWORD_RESET' }),
  );
  await audit.record('PASSWORD_RESET_REQUESTED', { userId: user.id, recordId: user.id, ip });
  await accountEmail.sendPasswordResetEmail({
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    token,
  });
  return true;
}

// POST /api/auth/reset-password (CC-30 4.6 steps 3 to 5).
async function resetPassword({ token, password }, { ip } = {}) {
  // 1. Find the link's owner WITHOUT using the link yet: the password rules need the
  //    owner's name and email, and a refused password must leave the link usable.
  const row = await prisma.accountToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      purpose: true,
      usedAt: true,
      expiresAt: true,
      user: { select: { id: true, email: true, fullName: true, isActive: true } },
    },
  });
  const now = new Date();
  if (
    !row ||
    row.purpose !== 'PASSWORD_RESET' ||
    row.usedAt ||
    row.expiresAt <= now ||
    !row.user.isActive
  ) {
    throw LINK_INVALID();
  }

  const problem = passwordProblem(password, row.user);
  if (problem) {
    throw httpError(400, 'VALIDATION_ERROR', problem, { password: [problem] });
  }
  // Hash before the transaction, so no row stays locked during the slow bcrypt step.
  const passwordHash = await hashPassword(password);

  // 2. One transaction (CC-30 4.6 step 4). useToken is ONE conditional update: when two
  //    requests use the same link at once, the second updates 0 rows and gets LINK_INVALID.
  //    If any later step fails, everything is rolled back and the link still works.
  const userId = await prisma.$transaction(async (tx) => {
    const id = await useToken(tx, { token, purpose: 'PASSWORD_RESET' });
    if (!id) return null;
    await tx.user.update({
      where: { id },
      data: { passwordHash, failedLoginCount: 0, lockedUntil: null }, // lock-out cleared
    });
    // SEC-ID-04: every session ends, so a thief who had the old password is logged out.
    await tx.userSession.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: now },
    });
    // Any other unused reset link stops working too.
    await tx.accountToken.updateMany({
      where: { userId: id, purpose: 'PASSWORD_RESET', usedAt: null },
      data: { usedAt: now },
    });
    // Security-critical change: the audit row is in the same transaction (fail closed).
    await tx.auditLog.create({
      data: {
        userId: id,
        action: 'PASSWORD_RESET',
        recordType: 'User',
        recordId: String(id),
        ipAddress: ip || null,
      },
    });
    return id;
  });
  if (!userId) throw LINK_INVALID();

  // 3. After the commit: tell the owner (CC-30 4.6 step 5). A failed email never undoes it.
  accountEmail.sendLater(() =>
    accountEmail.sendPasswordChangedEmail({
      userId,
      email: row.user.email,
      fullName: row.user.fullName,
    }),
  );
  return { message: 'Your password has been changed. You can now log in with it.' };
}

module.exports = {
  FORGOT_ANSWER,
  PER_EMAIL_LIMIT,
  requestPasswordReset,
  sendResetLink,
  resetPassword,
};
