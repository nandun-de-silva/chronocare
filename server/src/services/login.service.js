// Login and logout (CC-33). Design: CC-30 sections 3 and 4.4, CC-74 UC-03 and UC-04.
const prisma = require('../lib/prisma');
const audit = require('../lib/audit');
const { issueToken } = require('../lib/account-token');
const { verifyPassword } = require('../lib/password');
const { httpError } = require('../lib/http-error');
const { createSession, revokeSession } = require('../lib/session');

const MAX_FAILURES = 5; // agreed at CC-16 (SEC-PW-05)
const LOCK_MS = 15 * 60 * 1000; // 15 minutes, agreed at CC-16
const LOCK_EMAIL_GAP_MS = 60 * 60 * 1000; // lock-out email at most once per hour (CC-30 4.4)

// Wrong email, wrong password, deactivated and locked all get exactly this (SEC-PW-04).
const invalid = () => httpError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');

async function login({ email, password }, { ip, userAgent } = {}) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      passwordHash: true,
      isActive: true,
      lockedUntil: true,
      mfaEnabledAt: true,
      role: { select: { code: true } },
    },
  });

  const now = new Date();
  const locked = Boolean(user?.lockedUntil && user.lockedUntil > now);

  // Always run one bcrypt compare, so every answer takes about the same time.
  // With no user, or a locked one, it runs against a dummy hash and fails.
  const passwordOk = await verifyPassword(password, locked ? null : user?.passwordHash);

  if (!user) {
    await audit.record('LOGIN_FAILED', { ip }); // unknown email: no user ID to record
    throw invalid();
  }

  if (locked) {
    // Attempts during a lock are not counted and do not extend the lock (CC-30 4.4).
    await audit.record('LOGIN_FAILED', { userId: user.id, recordId: user.id, ip });
    throw invalid();
  }

  if (!passwordOk) {
    await countFailure(user.id, now, ip);
    throw invalid();
  }

  if (!user.isActive) {
    // Right password but deactivated: same answer, not counted as guessing.
    await audit.record('LOGIN_FAILED', { userId: user.id, recordId: user.id, ip });
    throw invalid();
  }

  // An administrator with the second factor set up gets a 5-minute challenge instead of a
  // session. The failure counters are reset only after the code step (CC-91, CC-30 4.8).
  if (user.role.code === 'ADMIN' && user.mfaEnabledAt) {
    const challenge = await issueToken(prisma, { userId: user.id, purpose: 'MFA_CHALLENGE' });
    await audit.record('MFA_CHALLENGE_CREATED', { userId: user.id, recordId: user.id, ip });
    return { mfaChallenge: challenge };
  }

  // The whole login succeeded: reset the counter and create a NEW session together.
  const cookie = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: now },
    });
    return createSession(tx, { userId: user.id, ip, userAgent });
  });

  await audit.record('LOGIN_SUCCESS', { userId: user.id, recordId: user.id, ip });
  return { cookie, role: user.role.code };
}

// Adds one failed attempt and locks at the fifth, in ONE SQL statement, so two wrong
// passwords sent at the same moment are both counted (CC-30 4.4, SEC-PW-05).
// MySQL runs the SET parts left to right, so failedLoginCount is updated first and the
// lockedUntil line then sees the new count. A lock that has already ended starts the
// count again at 1. Dates are passed in (not NOW()), so they are in UTC like Prisma's.
async function countFailure(userId, now, ip) {
  const lockUntil = new Date(now.getTime() + LOCK_MS);
  await prisma.$executeRaw`
    UPDATE \`User\`
    SET failedLoginCount = CASE
          WHEN lockedUntil IS NOT NULL AND lockedUntil <= ${now} THEN 1
          ELSE failedLoginCount + 1
        END,
        lockedUntil = CASE
          WHEN failedLoginCount >= ${MAX_FAILURES} THEN ${lockUntil}
          ELSE NULL
        END
    WHERE id = ${userId} AND (lockedUntil IS NULL OR lockedUntil <= ${now})`;

  await audit.record('LOGIN_FAILED', { userId, recordId: userId, ip });

  const after = await prisma.user.findUnique({
    where: { id: userId },
    select: { failedLoginCount: true, lockedUntil: true },
  });
  // Exactly at the limit means this request set the lock; later ones are refused by WHERE.
  if (after?.failedLoginCount === MAX_FAILURES && after.lockedUntil > now) {
    await audit.record('ACCOUNT_LOCKED', { userId, recordId: userId, ip });
    await queueLockEmail(userId, now);
  }
}

// The email itself is sent by the Sprint 3 email job, which sends PENDING EMAIL
// notifications (CC-30 decision 5). At most one per hour, so an attacker cannot
// flood the owner's inbox by locking the account again and again.
async function queueLockEmail(userId, now) {
  const title = 'Your ChronoCare account was locked';
  const recent = await prisma.notification.findFirst({
    where: {
      userId,
      title,
      channel: 'EMAIL',
      createdAt: { gt: new Date(now.getTime() - LOCK_EMAIL_GAP_MS) },
    },
    select: { id: true },
  });
  if (recent) return;
  await prisma.notification.create({
    data: {
      userId,
      type: 'SYSTEM',
      channel: 'EMAIL',
      status: 'PENDING',
      title,
      message:
        'After 5 failed login attempts, password login to your account is paused for 15 minutes. ' +
        'To get back in: wait 15 minutes, use "Forgot password", or contact the clinic. ' +
        'If these attempts were not you, use "Forgot password" to choose a new password.',
    },
  });
}

// session = { sessionId, user } from requireAuth, so it always exists here (CC-34).
async function logout(session, { ip } = {}) {
  await revokeSession(session.sessionId);
  await audit.record('LOGOUT', {
    userId: session.user.userId,
    recordId: session.user.userId,
    ip,
  });
}

module.exports = { login, logout, countFailure, MAX_FAILURES, LOCK_MS };
