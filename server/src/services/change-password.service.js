// Change password while logged in (CC-95). Design: CC-30 4.6 and section 7; CC-9 SEC-ID-04.
const { httpError } = require('../lib/http-error');
const { hashPassword, verifyPassword } = require('../lib/password');
const { passwordProblem } = require('../lib/password-rules');
const prisma = require('../lib/prisma');
const accountEmail = require('./account-email.service');
const { countFailure } = require('./login.service');

// 400, not 401: a 401 would tell the website that the session has ended.
const fieldError = (field, message) =>
  httpError(400, 'VALIDATION_ERROR', message, { [field]: [message] });
const wrongCurrent = () => fieldError('currentPassword', 'Your current password is not correct.');

async function changePassword({ currentPassword, newPassword }, { actor, sessionId, ip }) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: actor.userId },
    select: { id: true, email: true, fullName: true, passwordHash: true, lockedUntil: true },
  });
  const now = new Date();
  const locked = Boolean(user.lockedUntil && user.lockedUntil > now);

  // During a lock-out this compares against a dummy hash, so every answer takes the same time.
  const currentOk = await verifyPassword(currentPassword, locked ? null : user.passwordHash);
  if (locked) throw wrongCurrent();
  if (!currentOk) {
    // Counts as a failed login, so a stolen session cannot guess the password (CC-30 section 7).
    await countFailure(user.id, now, ip);
    throw wrongCurrent();
  }

  const problem = passwordProblem(newPassword, user);
  if (problem) throw fieldError('newPassword', problem);
  if (await verifyPassword(newPassword, user.passwordHash)) {
    throw fieldError('newPassword', 'Choose a password that is different from your current one.');
  }

  // Hash before the transaction, so no row stays locked during the slow bcrypt step.
  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction(async (tx) => {
    // Only if the password has not changed since it was checked, so two requests cannot both win.
    const { count } = await tx.user.updateMany({
      where: { id: user.id, passwordHash: user.passwordHash },
      data: { passwordHash, failedLoginCount: 0 },
    });
    if (count !== 1) throw wrongCurrent();

    // SEC-ID-04: every OTHER session ends, and this device stays logged in.
    await tx.userSession.updateMany({
      where: { userId: user.id, revokedAt: null, id: { not: sessionId } },
      data: { revokedAt: now },
    });
    // A reset link sent earlier must not be able to replace the new password.
    await tx.accountToken.updateMany({
      where: { userId: user.id, purpose: 'PASSWORD_RESET', usedAt: null },
      data: { usedAt: now },
    });
    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: 'PASSWORD_CHANGED',
        recordType: 'User',
        recordId: String(user.id),
        ipAddress: ip || null,
      },
    });
  });

  accountEmail.sendLater(() =>
    accountEmail.sendPasswordChangedEmail({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
    }),
  );
  return { message: 'Your password has been changed.' };
}

module.exports = { changePassword };
