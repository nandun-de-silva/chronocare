// Empties the test database and seeds it again (CC-88). Never touches the
// development database: test-db-url.js refuses any name that does not end in "_test".
// Run with: npm run test:integration:reset -w server
const path = require('path');
const { execFileSync } = require('child_process');
const { testDatabaseUrl } = require('./test-db-url');

const env = { ...process.env, DATABASE_URL: testDatabaseUrl(), NODE_ENV: 'test' };
const cwd = path.join(__dirname, '..', '..');
const prisma = require.resolve('prisma/build/index.js');

execFileSync(process.execPath, [prisma, 'migrate', 'deploy'], { cwd, env, stdio: 'inherit' });
execFileSync(process.execPath, ['prisma/seed.js'], { cwd, env, stdio: 'inherit' });
console.log(`Test database ${new URL(env.DATABASE_URL).pathname.slice(1)} is reset and seeded.`);
