// Administrator second factor: authenticator app (CC-91, CC-87, CC-30 4.8, SEC-AC-05).
const crypto = require('crypto');
const QRCode = require('qrcode');

const audit = require('../lib/audit');
const { httpError } = require('../lib/http-error');
const { decryptSecret, encryptSecret } = require('../lib/mfa-crypto');
const { verifyPassword } = require('../lib/password');
const prisma = require('../lib/prisma');
const { createSession, hashToken } = require('../lib/session');
const { generateSecret, matchStep, otpauthUrl } = require('../lib/totp');

const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;
const RECOVERY_CODE_COUNT = 10;
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0, O, 1 or I

// The same answer for a wrong, replayed or raced code, so it reveals nothing.
const badCode = () => httpError(401, 'MFA_INVALID', 'That code is not correct.');

function newRecoveryCode() {
  let raw = '';
  for (let i = 0; i < 16; i += 1) raw += RECOVERY_ALPHABET[crypto.randomInt(32)];
  return raw.match(/.{4}/g).join('-');
}

const normaliseRecoveryCode = (code) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');
const hashRecoveryCode = (code) => hashToken(normaliseRecoveryCode(code));

const auditRow = (tx, action, userId, ip) =>
  tx.auditLog.create({
    data: { userId, action, recordType: 'User', recordId: String(userId), ipAddress: ip || null },
  });

// ---------- Set-up (logged-in administrator) ----------

async function status(actor) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: actor.userId },
    select: { mfaEnabledAt: true },
  });
  const recoveryCodesLeft = user.mfaEnabledAt
    ? await prisma.mfaRecoveryCode.count({ where: { userId: actor.userId, usedAt: null } })
    : 0;
  return { enabled: Boolean(user.mfaEnabledAt), recoveryCodesLeft };
}

async function startSetup(actor, { ip }) {
  const secret = generateSecret();
  const stored = encryptSecret(secret, actor.userId);
  const { count } = await prisma.user.updateMany({
    where: { id: actor.userId, mfaEnabledAt: null },
    data: { mfaSecretEncrypted: stored, mfaLastUsedStep: null },
  });
  if (count !== 1) throw httpError(409, 'MFA_ALREADY_ENABLED', 'Two-step sign-in is already on.');
  await audit.record('MFA_SETUP_STARTED', { userId: actor.userId, recordId: actor.userId, ip });
  const url = otpauthUrl(secret, actor.email);
  return { secret, qrCode: await QRCode.toDataURL(url, { margin: 1, width: 240 }) };
}

async function confirmSetup(actor, code, { ip, now = new Date() }) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: actor.userId },
    select: { mfaSecretEncrypted: true, mfaEnabledAt: true },
  });
  if (user.mfaEnabledAt) {
    throw httpError(409, 'MFA_ALREADY_ENABLED', 'Two-step sign-in is already on.');
  }
  if (!user.mfaSecretEncrypted) {
    throw httpError(409, 'MFA_SETUP_NOT_STARTED', 'Start the set-up first.');
  }
  const step = matchStep(decryptSecret(user.mfaSecretEncrypted, actor.userId), code, { now });
  if (step === null) {
    throw httpError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', {
      code: ['That code is not correct. Try the newest code in your app.'],
    });
  }

  const codes = Array.from({ length: RECOVERY_CODE_COUNT }, newRecoveryCode);
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.user.updateMany({
      where: { id: actor.userId, mfaEnabledAt: null },
      data: { mfaEnabledAt: now, mfaLastUsedStep: step, mfaFailedCount: 0 },
    });
    if (count !== 1) throw httpError(409, 'MFA_ALREADY_ENABLED', 'Two-step sign-in is already on.');
    await tx.mfaRecoveryCode.deleteMany({ where: { userId: actor.userId } });
    await tx.mfaRecoveryCode.createMany({
      data: codes.map((c) => ({ userId: actor.userId, codeHash: hashRecoveryCode(c) })),
    });
    await auditRow(tx, 'MFA_ENABLED', actor.userId, ip);
  });
  return { recoveryCodes: codes }; // shown once, only the hashes are stored
}

// Lost phone: after signing in with a recovery code, confirm the password and set up again.
async function resetSetup(actor, password, { ip }) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: actor.userId },
    select: { passwordHash: true },
  });
  if (!(await verifyPassword(password, user.passwordHash))) {
    await audit.record('MFA_FAILED', { userId: actor.userId, recordId: actor.userId, ip });
    throw httpError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', {
      password: ['That password is not correct.'],
    });
  }
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: actor.userId },
      data: {
        mfaSecretEncrypted: null,
        mfaEnabledAt: null,
        mfaLastUsedStep: null,
        mfaFailedCount: 0,
      },
    });
    await tx.mfaRecoveryCode.deleteMany({ where: { userId: actor.userId } });
    await auditRow(tx, 'MFA_RESET', actor.userId, ip);
  });
}

// ---------- Login, step 2 ----------

// Used by requireMfaChallenge. The challenge opens nothing except this one step.
async function loadChallenge(token, now = new Date()) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) return null;
  const row = await prisma.accountToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      userId: true,
      purpose: true,
      usedAt: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          isActive: true,
          lockedUntil: true,
          mfaEnabledAt: true,
          mfaSecretEncrypted: true,
          mfaLastUsedStep: true,
          role: { select: { code: true } },
        },
      },
    },
  });
  if (!row || row.purpose !== 'MFA_CHALLENGE' || row.usedAt || row.expiresAt <= now) return null;
  const { user } = row;
  const locked = user.lockedUntil && user.lockedUntil > now;
  if (!user.isActive || locked || user.role.code !== 'ADMIN' || !user.mfaEnabledAt) return null;
  return { challengeId: row.id, user };
}

// One statement, so parallel wrong codes are all counted. MySQL applies SET left to right,
// so the lockedUntil line sees the new count. A password never resets this counter.
async function countFailure(challenge, { ip, now }) {
  const userId = challenge.user.id;
  const lockUntil = new Date(now.getTime() + LOCK_MS);
  await prisma.$executeRaw`
    UPDATE \`User\`
    SET mfaFailedCount = CASE
          WHEN lockedUntil IS NOT NULL AND lockedUntil <= ${now} THEN 1
          ELSE mfaFailedCount + 1
        END,
        lockedUntil = CASE
          WHEN mfaFailedCount >= ${MAX_FAILURES} THEN ${lockUntil}
          ELSE NULL
        END
    WHERE id = ${userId} AND (lockedUntil IS NULL OR lockedUntil <= ${now})`;
  await audit.record('MFA_FAILED', { userId, recordId: userId, ip });

  const after = await prisma.user.findUnique({
    where: { id: userId },
    select: { lockedUntil: true },
  });
  if (after?.lockedUntil && after.lockedUntil > now) {
    await prisma.accountToken.updateMany({
      where: { userId, purpose: 'MFA_CHALLENGE', usedAt: null },
      data: { usedAt: now },
    });
    await audit.record('ACCOUNT_LOCKED', { userId, recordId: userId, ip });
  }
}

async function finishLogin(tx, challenge, { now, ip, userAgent, stepUpdate, extraAudit }) {
  const userId = challenge.user.id;
  const consumed = await tx.accountToken.updateMany({
    where: { id: challenge.challengeId, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  if (consumed.count !== 1) throw badCode();

  const where = { id: userId };
  const data = { failedLoginCount: 0, mfaFailedCount: 0, lockedUntil: null, lastLoginAt: now };
  if (stepUpdate !== undefined) {
    where.OR = [{ mfaLastUsedStep: null }, { mfaLastUsedStep: { lt: stepUpdate } }];
    data.mfaLastUsedStep = stepUpdate;
  }
  const updated = await tx.user.updateMany({ where, data });
  if (updated.count !== 1) throw badCode();

  const cookie = await createSession(tx, { userId, ip, userAgent });
  for (const action of [...extraAudit, 'MFA_SUCCESS', 'LOGIN_SUCCESS']) {
    await auditRow(tx, action, userId, ip);
  }
  return cookie;
}

async function inTransaction(work) {
  try {
    return await prisma.$transaction(work);
  } catch (error) {
    if (error.code === 'P2034') throw badCode(); // lost a race with a parallel request
    throw error;
  }
}

async function verify(challenge, { code, recoveryCode }, { ip, userAgent, now = new Date() }) {
  const { user } = challenge;
  if (recoveryCode) {
    const row = await prisma.mfaRecoveryCode.findFirst({
      where: { userId: user.id, codeHash: hashRecoveryCode(recoveryCode), usedAt: null },
      select: { id: true },
    });
    if (!row) {
      await countFailure(challenge, { ip, now });
      throw badCode();
    }
    const cookie = await inTransaction(async (tx) => {
      const used = await tx.mfaRecoveryCode.updateMany({
        where: { id: row.id, usedAt: null },
        data: { usedAt: now },
      });
      if (used.count !== 1) throw badCode();
      return finishLogin(tx, challenge, {
        now,
        ip,
        userAgent,
        extraAudit: ['MFA_RECOVERY_CODE_USED'],
      });
    });
    return { cookie, role: user.role.code };
  }

  const secret = decryptSecret(user.mfaSecretEncrypted, user.id);
  const step = matchStep(secret, code, { now, lastUsedStep: user.mfaLastUsedStep });
  if (step === null) {
    await countFailure(challenge, { ip, now });
    throw badCode();
  }
  const cookie = await inTransaction((tx) =>
    finishLogin(tx, challenge, { now, ip, userAgent, stepUpdate: step, extraAudit: [] }),
  );
  return { cookie, role: user.role.code };
}

module.exports = {
  MAX_FAILURES,
  RECOVERY_CODE_COUNT,
  confirmSetup,
  hashRecoveryCode,
  loadChallenge,
  resetSetup,
  startSetup,
  status,
  verify,
};
