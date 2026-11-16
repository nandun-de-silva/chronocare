// Works out which MySQL database the integration tests use (CC-88).
// They must never touch the development database, so the name has to end in "_test".
//
// Order:
//   1. TEST_DATABASE_URL, if set (GitHub Actions sets it, or add it to server/.env).
//   2. Otherwise DATABASE_URL from server/.env with the database name changed to
//      "chronocare_test", so your own MySQL password is reused and nothing else is needed.
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const TEST_DB_NAME = 'chronocare_test';

function testDatabaseUrl() {
  let raw = process.env.TEST_DATABASE_URL;

  if (!raw) {
    if (!process.env.DATABASE_URL) {
      throw new Error(
        'Integration tests need a MySQL database. Set DATABASE_URL in server/.env ' +
          '(see docs/setup-guide.md section 7.1) or set TEST_DATABASE_URL.',
      );
    }
    const url = new URL(process.env.DATABASE_URL);
    url.pathname = `/${TEST_DB_NAME}`;
    raw = url.toString();
  }

  const dbName = new URL(raw).pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    throw new Error(
      `Refusing to run integration tests on database "${dbName}". ` +
        'The name must end in "_test" so the development database is never changed.',
    );
  }
  return raw;
}

module.exports = { testDatabaseUrl };
