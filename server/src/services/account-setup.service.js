// Account setup links (CC-40, UC-48). Design: CC-30 4.7; CC-9 SEC-ID-05.
// Staff accounts (and later walk-in patients, CC-4 FR-REC-06) are created WITHOUT a
// password. The new user gets a one-time link, valid 72 hours, to choose their own.
// Nobody else ever sees or sets that password.
//
// For other features that create accounts (CC-45 doctors, reception walk-ins), use:
//   1. inside your transaction:  const token = await createSetupToken(tx, user.id);
//   2. after the commit:         sendSetupLinkLater({ userId, email, fullName, role, token });
const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');
const { hashPassword } = require('../lib/password');
const { passwordProblem } = require('../lib/password-rules');
const { hashToken } = require('../lib/session');
const { issueToken, useToken } = require('../lib/account-token');
const accountEmail = require('./account-email.service');

const LINK_INVALID = () => httpError(400, 'LINK_INVALID', 'This link is no longer valid.');

// Makes a new ACCOUNT_SETUP token (older unused setup links stop working).
// tx must be the transaction that creates or changes the account.
function createSetupToken(tx, userId) {
  return issueToken(tx, { userId, purpose: 'ACCOUNT_SETUP' });
}

// Sends the setup email after the HTTP answer. Never throws (FR-NOT-10): if it fails,
// the administrator uses "Resend setup link".
function sendSetupLinkLater({ userId, email, fullName, role, token }) {
  accountEmail.sendLater(() =>
    accountEmail.sendSetupEmail({ userId, email, fullName, role, token }),
  );
}

// The link is usable only while the account is active and has no password yet.
async function findUsableLink(token) {
  const row = await prisma.accountToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      purpose: true,
      usedAt: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          isActive: true,
          passwordHash: true,
          role: { select: { code: true } },
        },
      },
    },
  });
  const ok =
    row &&
    row.purpose === 'ACCOUNT_SETUP' &&
    !row.usedAt &&
    row.expiresAt > new Date() &&
    row.user.isActive &&
    !row.user.passwordHash;
  return ok ? row.user : null;
}

// POST /api/auth/setup-account/details: the page shows name, role and email read-only
// (UC-48 step 2). Only the holder of the 32-byte link can ask, so this reveals nothing
// to anyone else.
async function getSetupDetails(token) {
  const user = await findUsableLink(token);
  if (!user) throw LINK_INVALID();
  return { fullName: user.fullName, email: user.email, role: user.role.code };
}

// POST /api/auth/setup-account (UC-48 steps 3 and 4).
async function completeSetup({ token, password }, { ip } = {}) {
  const user = await findUsableLink(token);
  if (!user) throw LINK_INVALID();

  const problem = passwordProblem(password, user);
  if (problem) {
    throw httpError(400, 'VALIDATION_ERROR', problem, { password: [problem] });
  }
  const passwordHash = await hashPassword(password);

  const done = await prisma.$transaction(async (tx) => {
    const id = await useToken(tx, { token, purpose: 'ACCOUNT_SETUP' });
    if (!id) return false;
    // Only an account that still has no password: a second, racing request changes 0 rows.
    const { count } = await tx.user.updateMany({
      where: { id, passwordHash: null, isActive: true },
      // The link arrived by email, so the address is proven (no separate verification).
      data: { passwordHash, emailVerifiedAt: new Date() },
    });
    if (count !== 1) throw LINK_INVALID(); // rolls back the token use as well
    await tx.auditLog.create({
      data: {
        userId: id,
        action: 'ACCOUNT_SETUP_COMPLETED',
        recordType: 'User',
        recordId: String(id),
        ipAddress: ip || null,
      },
    });
    return true;
  });
  if (!done) throw LINK_INVALID();
  return { message: 'Your account is ready. You can now log in.' };
}

module.exports = { createSetupToken, sendSetupLinkLater, getSetupDetails, completeSetup };
