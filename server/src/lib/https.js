// HTTPS for the demo and production (CC-96, CC-9 SEC-DATA-01, CC-30 section 6).
// The API answers over TLS 1.2 or later, and a plain HTTP port only redirects.
const fs = require('fs');

function tlsOptions({ certFile, keyFile }) {
  return {
    cert: fs.readFileSync(certFile),
    key: fs.readFileSync(keyFile),
    minVersion: 'TLSv1.2',
  };
}

// The redirect goes to CLIENT_ORIGIN, never to the request's own Host header, so
// nobody can use it to send users to another website (open redirect).
function redirectToHttps(clientOrigin) {
  const origin = new URL(clientOrigin).origin;
  return (req, res) => {
    const target = req.url && req.url.startsWith('/') ? req.url : '/';
    // 308 keeps the method, so a form sent over HTTP is not silently turned into a GET.
    res.writeHead(308, { Location: `${origin}${target}`, 'Content-Length': '0' });
    res.end();
  };
}

module.exports = { tlsOptions, redirectToHttps };
