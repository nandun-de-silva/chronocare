
'use strict';

// Starts the API. Building the app lives in app.js, so tests can use the app
// without starting a real server.
const env = require('./config/env');
const app = require('./app');
const prisma = require('./lib/prisma');
const bookingService = require('./services/booking.service');
const { cleanUpOldRows } = require('./services/retention.service');
const supportStaff = require('./services/support-staff.service');

const HOLD_EXPIRY_INTERVAL_MS = 60 * 1000;
const CLEAN_UP_INTERVAL_MS = 24 * 60 * 60 * 1000;
const SUPPORT_CLOSE_INTERVAL_MS = 60 * 60 * 1000;

function startHoldExpiryJob() {
  const interval = setInterval(() => {
    bookingService.expireHolds().catch((error) => {
      console.error('Failed to expire booking holds:', error);
    });
  }, HOLD_EXPIRY_INTERVAL_MS);

  // The interval should not prevent Node.js from shutting down.
  interval.unref();

  return interval;
}

// CC-30 4.9: removes ended sessions and tokens, and old consent IPs, once a day.
function startCleanUpJob() {
  const run = () =>
    cleanUpOldRows(prisma).catch((error) => {
      console.error('Daily clean-up failed:', error.message);
    });

  run();
  setInterval(run, CLEAN_UP_INTERVAL_MS).unref();
}

// CC-52: automatically closes support requests resolved more than seven days ago.
function startSupportCloseJob() {
  const run = () =>
    supportStaff.closeOldResolved().catch((error) => {
      console.error('Support close job failed:', error.code || error.name);
    });

  run();
  setInterval(run, SUPPORT_CLOSE_INTERVAL_MS).unref();
}

if (env.NODE_ENV !== 'test') {
  startHoldExpiryJob();
  startCleanUpJob();
  startSupportCloseJob();
}

app.listen(env.PORT, () => {
  console.log(`ChronoCare API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
