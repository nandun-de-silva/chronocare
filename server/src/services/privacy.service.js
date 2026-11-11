// Privacy notice (CC-9 PRV-01, CC-30 4.2). The current notice is the newest one
// whose effectiveAt date has been reached. The text itself lives in the database
// (PrivacyNotice), so a new version needs no code change.
const prisma = require('../lib/prisma');

async function getCurrentNotice(db = prisma) {
  return db.privacyNotice.findFirst({
    where: { effectiveAt: { lte: new Date() } },
    orderBy: { effectiveAt: 'desc' },
    select: { id: true, version: true, content: true, effectiveAt: true },
  });
}

module.exports = { getCurrentNotice };
