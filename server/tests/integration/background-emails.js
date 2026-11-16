// Runs in every integration test file (CC-88). These tests check the database, not email.
// The API sends emails after it has answered (sendLater), so without this a send could
// still be running, or fail to reach a mail server, after the test file has finished.
// Jest then reports "Cannot log after tests are done" and the run fails even though every
// test passed. Here the mail server is a fake, and each test waits for its emails to finish.
jest.mock('../../src/lib/mailer', () => ({ sendMail: jest.fn(async () => {}) }));

const accountEmail = require('../../src/services/account-email.service');

const pending = new Set();

jest.spyOn(accountEmail, 'sendLater').mockImplementation((task) => {
  const running = Promise.resolve()
    .then(task)
    .catch(() => {}) // a failed email never fails a database test
    .finally(() => pending.delete(running));
  pending.add(running);
});

afterEach(async () => {
  await Promise.all([...pending]);
});
