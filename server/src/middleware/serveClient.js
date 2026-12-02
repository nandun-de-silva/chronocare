// Serves the built React site (client/dist) from the API in the demo and production
// (CC-96, CC-25 deployment view). The site and /api then share one address, so the
// allowed origin, the cookie and the CSRF check work exactly as in development.
// The helmet headers set in app.js apply to these files too (SEC-IN-04).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const express = require('express');

const DEFAULT_DIST = path.join(__dirname, '..', '..', '..', 'client', 'dist');

// NFR-PERF-03 (CC-119): the build files are sent gzip-compressed, about a quarter of their size
// (the main JavaScript file goes from about 515 KB to 136 KB). They are compressed once, when the
// API starts, because they never change while it runs. Only text files are compressed; images
// are already compressed. No extra package is needed: zlib is part of Node.js.
const COMPRESSIBLE = new Set(['.js', '.css', '.html', '.svg', '.json', '.txt', '.map']);

function gzipAssets(assetsDir) {
  const files = new Map();
  if (!fs.existsSync(assetsDir)) return files;
  for (const name of fs.readdirSync(assetsDir)) {
    const full = path.join(assetsDir, name);
    if (!COMPRESSIBLE.has(path.extname(name)) || !fs.statSync(full).isFile()) continue;
    files.set(`/assets/${name}`, zlib.gzipSync(fs.readFileSync(full), { level: 9 }));
  }
  return files;
}

function serveClient(distDir = DEFAULT_DIST) {
  const indexFile = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexFile)) {
    throw new Error(`SERVE_CLIENT is true but ${indexFile} is missing. Run: npm run build`);
  }

  const router = express.Router();
  const gzipped = gzipAssets(path.join(distDir, 'assets'));

  // A browser that accepts gzip (all current ones do) gets the compressed copy; any other
  // client falls through to express.static below and gets the normal file.
  router.use((req, res, next) => {
    const body = gzipped.get(req.path);
    if (!body || (req.method !== 'GET' && req.method !== 'HEAD') || !req.acceptsEncodings('gzip')) {
      return next();
    }
    res.type(path.extname(req.path));
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Content-Length', body.length);
    return req.method === 'HEAD' ? res.end() : res.end(body);
  });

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
