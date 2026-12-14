// One place that writes the audit log (CC-30 section 8, CC-9 SEC-LOG-01 to 03).
// Never pass passwords, hashes, cookies, session IDs or tokens: records are referred to by ID.
const prisma = require('./prisma');

let failures = 0; // best-effort write failures since start-up (shown to admins in Sprint 4)

// Ordinary events (login, logout, failed login, access denied) are best-effort:
// if the write fails the user is not blocked (fail open), but the failure is logged.
// Security-critical changes must instead write their audit row inside their own
// transaction (fail closed), as registration does.
async function record(action, { userId = null, recordType = 'User', recordId = null, ip } = {}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        recordType,
        recordId: recordId === null ? null : String(recordId),
        ipAddress: ip || null,
      },
    });
  } catch {
    failures += 1;
    console.error(`AUDIT_WRITE_FAILED ${action} at ${new Date().toISOString()}`);
  }
}

module.exports = { record, failureCount: () => failures };
