// HTTP only for administrator routes.
const audit = require('../lib/audit');

// Shown only to administrators; the public /api/health never shows it (CC-30 8).
// Any auditFailures above 0 should be investigated in the server log (AUDIT_WRITE_FAILED).
function systemStatus(req, res) {
  res.json({
    auditFailures: audit.failureCount(),
    uptimeSeconds: Math.round(process.uptime()),
  });
}

module.exports = { systemStatus };
