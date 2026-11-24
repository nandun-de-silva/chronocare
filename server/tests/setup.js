// Runs before every test file. Tests use their own settings and never need
// your real server/.env (so they also run on GitHub, where there is no .env).
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'mysql://test:test@localhost:3306/chronocare_test';

process.env.PASSWORD_PEPPER = 'test-pepper-only-for-automated-tests-0123456789abcdef';
process.env.JWT_SECRET = 'test-jwt-secret-only-for-automated-tests-0123456789abcdef';
process.env.MFA_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
