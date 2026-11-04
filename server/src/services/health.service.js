// Services hold the business logic and talk to the database through Prisma.
// The API counts as "ok" even when the database is down; the database state is
// reported separately, so the setup guide can tell the two problems apart.
const prisma = require('../lib/prisma');

async function checkDatabase() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return 'up';
  } catch {
    return 'down';
  }
}

async function getStatus() {
  return {
    status: 'ok',
    service: 'chronocare-api',
    database: await checkDatabase(),
    time: new Date().toISOString(),
  };
}

module.exports = { getStatus, checkDatabase };
