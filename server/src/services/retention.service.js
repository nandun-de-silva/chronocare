// Removes old personal data on the schedule in CC-30 4.9 and decisions 11 and 12.
const SESSION_TOKEN_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

function monthsBefore(now, months) {
  const date = new Date(now);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date;
}

// Runs once a day inside the API. Only rows that can no longer be used are removed.
async function cleanUpOldRows(db, now = new Date()) {
  const cutoff = new Date(now.getTime() - SESSION_TOKEN_DAYS * DAY_MS);
  const [sessions, tokens, consents] = await db.$transaction([
    db.userSession.deleteMany({
      where: { OR: [{ revokedAt: { lt: cutoff } }, { expiresAt: { lt: cutoff } }] },
    }),
    db.accountToken.deleteMany({
      where: { OR: [{ usedAt: { lt: cutoff } }, { expiresAt: { lt: cutoff } }] },
    }),
    db.privacyConsent.updateMany({
      where: { acceptedAt: { lt: monthsBefore(now, 12) }, ipAddress: { not: null } },
      data: { ipAddress: null },
    }),
  ]);
  return { sessions: sessions.count, tokens: tokens.count, consents: consents.count };
}

// Runs outside the API with its own limited database account. It runs exactly two
// statements and can only change ipAddress, so it cannot rewrite who did what.
async function applyAuditRetention(db, now = new Date()) {
  const [cleared, deleted] = await db.$transaction([
    db.auditLog.updateMany({
      where: { createdAt: { lt: monthsBefore(now, 12) }, ipAddress: { not: null } },
      data: { ipAddress: null },
    }),
    db.auditLog.deleteMany({ where: { createdAt: { lt: monthsBefore(now, 24) } } }),
  ]);
  return { cleared: cleared.count, deleted: deleted.count };
}

module.exports = { cleanUpOldRows, applyAuditRetention, monthsBefore };
