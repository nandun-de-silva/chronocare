// CC-96: HTTPS redirect, serving the built React site, and the production settings check.
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');
const express = require('express');
const request = require('supertest');

const { redirectToHttps } = require('../src/lib/https');
const serveClient = require('../src/middleware/serveClient');

describe('redirectToHttps (SEC-DATA-01)', () => {
  const handler = redirectToHttps('https://chronocare.localhost:4443');

  it('sends plain HTTP visitors to the same page on the HTTPS address, keeping the method', async () => {
    const res = await request(http.createServer(handler)).post('/doctors?page=2');

    expect(res.status).toBe(308);
    expect(res.headers.location).toBe('https://chronocare.localhost:4443/doctors?page=2');
  });

  it('ignores the Host header, so it cannot redirect to another website', async () => {
    const res = await request(http.createServer(handler)).get('/').set('Host', 'evil.example');

    expect(res.headers.location).toBe('https://chronocare.localhost:4443/');
  });
});

describe('serveClient', () => {
  let dist;
  let app;

  beforeAll(() => {
    dist = fs.mkdtempSync(path.join(os.tmpdir(), 'cc96-dist-'));
    fs.mkdirSync(path.join(dist, 'assets'));
    fs.writeFileSync(path.join(dist, 'index.html'), '<div id="root"></div>');
    fs.writeFileSync(path.join(dist, 'assets', 'index-abc123.js'), 'console.log(1)');
    app = express();
    app.use('/api', (req, res) => res.status(401).json({ error: 'api' }));
    app.use(serveClient(dist));
    app.use((req, res) => res.status(404).end());
  });

  afterAll(() => fs.rmSync(dist, { recursive: true, force: true }));

  it('serves index.html for the home page and for React Router pages', async () => {
    for (const page of ['/', '/doctors/12', '/account']) {
      const res = await request(app).get(page);
      expect(res.status).toBe(200);
      expect(res.text).toContain('id="root"');
      expect(res.headers['cache-control']).toBe('no-cache');
    }
  });

  it('serves hashed build files with a long cache', async () => {
    const res = await request(app).get('/assets/index-abc123.js');

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toContain('immutable');
  });

  it('sends build files gzip-compressed to browsers that accept it (NFR-PERF-03, CC-119)', async () => {
    const res = await request(app).get('/assets/index-abc123.js').set('Accept-Encoding', 'gzip');

    expect(res.status).toBe(200);
    expect(res.headers['content-encoding']).toBe('gzip');
    expect(res.headers.vary).toContain('Accept-Encoding');
    expect(res.headers['content-type']).toContain('javascript');
    expect(res.headers['cache-control']).toContain('immutable');
    expect(res.text).toBe('console.log(1)'); // supertest unzips it: the content is unchanged
  });

  it('sends the normal file to a client that does not accept gzip', async () => {
    const res = await request(app)
      .get('/assets/index-abc123.js')
      .set('Accept-Encoding', 'identity');

    expect(res.status).toBe(200);
    expect(res.headers['content-encoding']).toBeUndefined();
    expect(res.text).toBe('console.log(1)');
  });

  it('leaves /api and non-GET requests alone', async () => {
    expect((await request(app).get('/api/anything')).status).toBe(401);
    expect((await request(app).post('/doctors')).status).toBe(404);
  });

  it('refuses to start when the site has not been built', () => {
    expect(() => serveClient(path.join(dist, 'missing'))).toThrow(/npm run build/);
  });
});

describe('production settings (config/env.js)', () => {
  // Runs env.js in a separate Node process from an empty folder, so no server/.env is read.
  const envFile = path.join(__dirname, '..', 'src', 'config', 'env.js');
  const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc96-env-'));
  const base = {
    PATH: process.env.PATH,
    SYSTEMROOT: process.env.SYSTEMROOT,
    NODE_ENV: 'production',
    DATABASE_URL: 'mysql://u:p@localhost:3306/chronocare',
    PASSWORD_PEPPER: 'p'.repeat(40),
    JWT_SECRET: 'j'.repeat(40),
    MFA_ENCRYPTION_KEY: 'a'.repeat(64),
    CLIENT_ORIGIN: 'https://chronocare.localhost:4443',
  };
  const load = (extra) =>
    spawnSync(process.execPath, ['-e', `require(${JSON.stringify(envFile)})`], {
      cwd: emptyDir,
      env: { ...base, ...extra },
      encoding: 'utf8',
    });

  afterAll(() => fs.rmSync(emptyDir, { recursive: true, force: true }));

  it('refuses plain HTTP in production (no certificate and no HTTPS proxy)', () => {
    const run = load({});
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/TLS_CERT_FILE is required in production/);
  });

  it('refuses an http:// site address in production', () => {
    const run = load({ TRUST_PROXY: '1', CLIENT_ORIGIN: 'http://chronocare.localhost' });
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/CLIENT_ORIGIN must start with https/);
  });

  it('needs the certificate and key together', () => {
    const run = load({ TLS_CERT_FILE: 'cert.crt' });
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/TLS_KEY_FILE and TLS_CERT_FILE must be set together/);
  });

  it('accepts HTTPS with a certificate, or behind a proxy', () => {
    expect(
      load({ TLS_CERT_FILE: 'cert.crt', TLS_KEY_FILE: 'cert.key', HTTP_REDIRECT_PORT: '8080' })
        .status,
    ).toBe(0);
    expect(load({ TRUST_PROXY: '1' }).status).toBe(0);
  });
});
