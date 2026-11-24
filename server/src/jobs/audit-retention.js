// npm run job:audit-retention -w server (CC-57, CC-30 4.9, decision 12).
// Clears IP addresses after 12 months and deletes audit rows after 2 years.
// In production AUDIT_RETENTION_DATABASE_URL is the limited chronocare_retention account.
// That account cannot insert, so the run's own audit row uses the normal connection.
const { PrismaClient } = require('@prisma/client');

const env = require('../config/env');
const audit = require('../lib/audit');
const prisma = require('../lib/prisma');
const { applyAuditRetention } = require('../services/retention.service');

async function main() {
  const url = process.env.AUDIT_RETENTION_DATABASE_URL || env.DATABASE_URL;
  const retentionDb = new PrismaClient({ datasources: { db: { url } } });
  try {
    const { cleared, deleted } = await applyAuditRetention(retentionDb);
    await audit.record('AUDIT_RETENTION_RUN', {
      recordType: 'AuditLog',
      recordId: `cleared=${cleared};deleted=${deleted}`,
    });
    console.log(`Audit retention finished: ${cleared} IPs cleared, ${deleted} rows deleted.`);
  } finally {
    await retentionDb.$disconnect();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Audit retention failed:', error.message);
  process.exitCode = 1;
});
