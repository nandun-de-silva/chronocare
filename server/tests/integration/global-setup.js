// Runs once before the integration tests (CC-88).
// 1. Applies the migrations to the test database (creates it if it does not exist).
// 2. Runs the seed when the database is empty, so roles, clinics, services and the
//    privacy notice exist. The seed is skipped on later runs to keep them fast.
const path = require('path');
const { execFileSync } = require('child_process');
const { testDatabaseUrl } = require('./test-db-url');

const SERVER_DIR = path.join(__dirname, '..', '..');

module.exports = async function globalSetup() {
  const databaseUrl = testDatabaseUrl();
  const env = { ...process.env, DATABASE_URL: databaseUrl, NODE_ENV: 'test' };
  const run = (args) =>
    execFileSync(process.execPath, args, { cwd: SERVER_DIR, env, stdio: 'inherit' });

  run([require.resolve('prisma/build/index.js'), 'migrate', 'deploy']);

  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient({ datasourceUrl: databaseUrl });
  try {
    const roles = await prisma.role.count();
    if (roles === 0) {
      console.log('\nTest database is empty: running the seed (about 15 seconds)...');
      run(['prisma/seed.js']);
    }
  } finally {
    await prisma.$disconnect();
  }
};
