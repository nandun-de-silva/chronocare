// Runs before every integration test file (CC-88). Points the API's Prisma client
// at the test database, and uses test-only secrets, never the ones in server/.env.
const { testDatabaseUrl } = require('./test-db-url');

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = testDatabaseUrl();
process.env.PASSWORD_PEPPER = 'test-pepper-only-for-automated-tests-0123456789abcdef';
process.env.JWT_SECRET = 'test-jwt-secret-only-for-automated-tests-0123456789abcdef';
process.env.MFA_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
