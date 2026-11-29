// Serves the built React site (client/dist) from the API in the demo and production
// (CC-96, CC-25 deployment view). The site and /api then share one address, so the
// allowed origin, the cookie and the CSRF check work exactly as in development.
// The helmet headers set in app.js apply to these files too (SEC-IN-04).
const fs = require('fs');
const path = require('path');
const express = require('express');

const DEFAULT_DIST = path.join(__dirname, '..', '..', '..', 'client', 'dist');

function serveClient(distDir = DEFAULT_DIST) {
  const indexFile = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexFile)) {
    throw new Error(`SERVE_CLIENT is true but ${indexFile} is missing. Run: npm run build`);
  }

  const router = express.Router();

  router.use(
    express.static(distDir, {
      index: false,
      setHeaders(res, filePath) {
        // Vite puts a hash in every file name under assets/, so those never change.
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }),
  );

  // Every other page address (/doctors, /account ...) gets index.html, and React
  // Router shows the right page. /api never reaches here: app.js answers it first.
  router.use((req, res, next) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api')) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(indexFile);
  });

  return router;
}

module.exports = serveClient;
