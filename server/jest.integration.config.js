// Jest settings for the real-MySQL integration tests (CC-88).
// Run with: npm run test:integration (from the project folder).
// The fast mocked tests keep their own settings in package.json and skip this folder.
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests/integration'],
  testMatch: ['**/*.int.test.js'],
  globalSetup: '<rootDir>/tests/integration/global-setup.js',
  setupFiles: ['<rootDir>/tests/integration/setup.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/integration/background-emails.js'],
  testTimeout: 30000,
};
