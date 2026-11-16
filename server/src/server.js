'use strict';

// Starts the API. Building the app lives in app.js, so tests can use the app
// without starting a real server.
const env = require('./config/env');
const app = require('./app');
const bookingService = require('./services/booking.service');

const HOLD_EXPIRY_INTERVAL_MS = 60 * 1000;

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

if (env.NODE_ENV !== 'test') {
  startHoldExpiryJob();
}

app.listen(env.PORT, () => {
  console.log(`ChronoCare API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
