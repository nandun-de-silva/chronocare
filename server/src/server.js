// Starts the API. Building the app lives in app.js, so tests can use the app
// without starting a real server.
const env = require('./config/env');
const app = require('./app');

app.listen(env.PORT, () => {
  console.log(`ChronoCare API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
