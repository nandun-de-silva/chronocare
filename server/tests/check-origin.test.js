// CSRF check on requests that change data (CC-9 SEC-IN-05, CC-30 section 7 and 14).
// Runs on the real app, so Helmet and CORS are included. An empty body is sent:
// a 400 validation error means the request got PAST the CSRF check.
const request = require('supertest');

jest.mock('../src/lib/prisma', () => ({ privacyNotice: { findFirst: jest.fn() } }));

const app = require('../src/app');

const ORIGIN = 'http://localhost:5173'; // CLIENT_ORIGIN default in tests
const post = () => request(app).post('/api/auth/register').send({});

beforeEach(() => jest.spyOn(console, 'warn').mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

describe('checkOrigin (CSRF)', () => {
  it('allows the header with the correct Origin', async () => {
    const res = await post().set('X-ChronoCare-Request', '1').set('Origin', ORIGIN);
    expect(res.status).toBe(400);
  });

  it('allows the header when the browser sends no Origin', async () => {
    const res = await post().set('X-ChronoCare-Request', '1');
    expect(res.status).toBe(400);
  });

  it.each([
    ['the header is missing', {}],
    ['the header has another value', { 'X-ChronoCare-Request': 'yes' }],
    [
      'the Origin is another website',
      { 'X-ChronoCare-Request': '1', Origin: 'https://evil.example' },
    ],
    ['the Origin is null', { 'X-ChronoCare-Request': '1', Origin: 'null' }],
    [
      'the Origin has another port',
      { 'X-ChronoCare-Request': '1', Origin: 'http://localhost:5174' },
    ],
  ])('refuses with 403 when %s', async (_name, headers) => {
    const res = await post().set(headers);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('REQUEST_REFUSED');
    expect(console.warn).toHaveBeenCalled();
  });

  it('does not check GET requests, which never change data', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(res.status).not.toBe(403);
  });

  it('lets the CORS preflight allow our header for our site only', async () => {
    const res = await request(app)
      .options('/api/auth/register')
      .set('Origin', ORIGIN)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,x-chronocare-request');
    expect(res.headers['access-control-allow-origin']).toBe(ORIGIN);
    expect(res.headers['access-control-allow-headers']).toMatch(/X-ChronoCare-Request/i);
  });
});
