// Rate limits on authentication routes (CC-9 SEC-PW-06, CC-30 section 7).
const express = require('express');
const request = require('supertest');
const { LIMITS, createLimiter } = require('../src/middleware/rateLimit');
const errorHandler = require('../src/middleware/errorHandler');

// A tiny app with a limit of 2, so the test does not need 6 requests.
function appWithLimit(limit) {
  const app = express();
  app.post('/try', createLimiter({ windowMs: 60 * 1000, limit, skipInTests: false }), (req, res) =>
    res.status(202).json({ ok: true }),
  );
  app.use(errorHandler);
  return app;
}

describe('rate limiter', () => {
  it('refuses requests over the limit with 429 and the usual error shape', async () => {
    const app = appWithLimit(2);

    expect((await request(app).post('/try')).status).toBe(202);
    expect((await request(app).post('/try')).status).toBe(202);

    const res = await request(app).post('/try');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
    expect(res.headers).toHaveProperty('retry-after');
  });

  it('allows 5 registrations per hour per IP (CC-30 table)', () => {
    expect(LIMITS.register).toEqual({ windowMs: 60 * 60 * 1000, limit: 5 });
  });

  it('allows 3 verification resends per hour per IP, then refuses the 4th (CC-38)', async () => {
    expect(LIMITS.resendVerification).toEqual({ windowMs: 60 * 60 * 1000, limit: 3 });
    const app = express();
    app.post(
      '/resend',
      createLimiter({ ...LIMITS.resendVerification, skipInTests: false }),
      (req, res) => res.status(202).json({ ok: true }),
    );
    app.use(errorHandler);

    for (let i = 0; i < 3; i += 1) {
      expect((await request(app).post('/resend')).status).toBe(202);
    }
    const res = await request(app).post('/resend');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
  });
});
