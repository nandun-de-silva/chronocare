// Runs before every test file. Tests use their own settings and never need
// your real server/.env (so they also run on GitHub, where there is no .env).
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'mysql://test:test@localhost:3306/chronocare_test';
