'use strict';

// Starts the API. Building the app lives in app.js, so tests can use the app
// without starting a real server.
const http = require('http');
const https = require('https');

const env = require('./config/env');
const { tlsOptions, redirectToHttps } = require('./lib/https');
const app = require('./app');
const prisma = require('./lib/prisma');
const bookingService = require('./services/booking.service');
const { cleanUpOldRows } = require('./services/retention.service');
const supportStaff = require('./services/support-staff.service');
const notifications = require('./services/notification.service');

const HOLD_EXPIRY_INTERVAL_MS = 60 * 1000;
const CLEAN_UP_INTERVAL_MS = 24 * 60 * 60 * 1000;
const SUPPORT_CLOSE_INTERVAL_MS = 60 * 60 * 1000;
const EMAIL_INTERVAL_MS = 60 * 1000;
const REMINDER_INTERVAL_MS = 5 * 60 * 1000;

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

// CC-53: sends queued notification emails every minute (rows whose deliverSoon() did not
// run, for example after a restart) and adds 24-hour reminders every 5 minutes (FR-NOT-05).
function startNotificationJobs() {
  setInterval(() => notifications.deliverSoon(), EMAIL_INTERVAL_MS).unref();
  const remind = () =>
    notifications.queueReminders().catch((error) => {
      console.error('Reminder job failed:', error.code || error.name);
    });
  remind();
  setInterval(remind, REMINDER_INTERVAL_MS).unref();
}

if (env.NODE_ENV !== 'test') {
  startHoldExpiryJob();
  startCleanUpJob();
  startSupportCloseJob();
  startNotificationJobs();
}

// With a certificate (demo and production, CC-96) the API answers over HTTPS only,
// and HTTP_REDIRECT_PORT sends plain HTTP visitors on to the HTTPS address.
if (env.TLS_CERT_FILE) {
  const options = tlsOptions({ certFile: env.TLS_CERT_FILE, keyFile: env.TLS_KEY_FILE });
  https.createServer(options, app).listen(env.PORT, () => {
    console.log(
      `ChronoCare running on ${env.CLIENT_ORIGIN} (HTTPS port ${env.PORT}, ${env.NODE_ENV})`,
    );
  });
  if (env.HTTP_REDIRECT_PORT) {
    http.createServer(redirectToHttps(env.CLIENT_ORIGIN)).listen(env.HTTP_REDIRECT_PORT, () => {
      console.log(`HTTP port ${env.HTTP_REDIRECT_PORT} redirects to HTTPS`);
    });
  }
} else {
  app.listen(env.PORT, () => {
    console.log(`ChronoCare API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
}
