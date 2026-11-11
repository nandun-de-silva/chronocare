// API tests for GET /api/health and for unknown routes.
// Supertest sends real HTTP requests to the app without starting a server.
const request = require('supertest');

// Replace the database with a fake one, so this test runs without MySQL.
jest.mock('../src/lib/prisma', () => ({
  $queryRaw: jest.fn().mockResolvedValue([{ 1: 1 }]),
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');

describe('GET /api/health', () => {
  it('returns 200 with status ok and the database up', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', service: 'chronocare-api', database: 'up' });
  });

  it('still returns 200 when the database is down, and says so', async () => {
    prisma.$queryRaw.mockRejectedValueOnce(new Error('connection refused'));

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.database).toBe('down');
  });

  it('sends security headers and hides that we use Express', async () => {
    const res = await request(app).get('/api/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('Unknown routes', () => {
  it('return 404 in the standard error format outside the API', async () => {
    const res = await request(app).get('/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
  });

  it('answer 401 inside the API without a login, so routes cannot be discovered (CC-34)', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NOT_AUTHENTICATED');
  });
});
