// Builds the Express app: security, body parsing, routes, then error handling.
// The order matters: middleware runs top to bottom for every request.
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const { publicRouter, protectedRouter } = require('./routes');
const { requireAuth } = require('./middleware/auth');
const checkOrigin = require('./middleware/checkOrigin');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const serveClient = require('./middleware/serveClient');

const app = express();

app.disable('x-powered-by'); // do not tell attackers we use Express
// Behind an HTTPS proxy, read the real client IP from it (CC-30 section 6, CC-96).
// 0 (the default) trusts no proxy, so a client cannot fake its IP with a header.
app.set('trust proxy', env.TRUST_PROXY);
app.use(helmet()); // security headers (CC-9 SEC-IN-04)
// Only our React app may call the API; it may send our CSRF header (CC-30 section 7).
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-ChronoCare-Request'],
  }),
);
app.use(express.json({ limit: '100kb' })); // read JSON request bodies, refuse huge ones
app.use(cookieParser()); // read the cc_session login cookie (CC-30 3.2)

app.use('/api', checkOrigin); // CSRF check on every request that changes data (SEC-IN-05)
app.use('/api', publicRouter); // the few routes anyone may call (CC-30 5.2)
// Everything else needs a valid session (SEC-AC-01). An unknown /api address also
// answers 401 without a login, so the API does not reveal which routes exist.
app.use('/api', requireAuth, protectedRouter);

// Demo and production: the built React site on the same address as the API (CC-96).
if (env.SERVE_CLIENT) app.use(serveClient());

app.use(notFound); // no route matched: 404
app.use(errorHandler); // something threw an error: safe 500

module.exports = app;
