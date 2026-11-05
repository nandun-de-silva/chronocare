// Builds the Express app: security, body parsing, routes, then error handling.
// The order matters: middleware runs top to bottom for every request.
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.disable('x-powered-by'); // do not tell attackers we use Express
app.use(helmet()); // security headers (CC-9 SEC-IN-04)
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true })); // only our React app may call the API
app.use(express.json({ limit: '100kb' })); // read JSON request bodies, refuse huge ones

app.use('/api', routes); // every API route starts with /api

app.use(notFound); // no route matched: 404
app.use(errorHandler); // something threw an error: safe 500

module.exports = app;
