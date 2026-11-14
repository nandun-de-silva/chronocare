// GET /api/privacy-notice/current (CC-32, CC-9 PRV-01). The database is a fake.
const request = require('supertest');

jest.mock('../src/lib/prisma', () => ({ privacyNotice: { findFirst: jest.fn() } }));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');

describe('GET /api/privacy-notice/current', () => {
  it('returns the version and text of the current notice', async () => {
    prisma.privacyNotice.findFirst.mockResolvedValue({
      id: 1,
      version: 'TEST-1.0',
      content: 'Fictional notice for tests.',
      effectiveAt: new Date('2026-01-01'),
    });

    const res = await request(app).get('/api/privacy-notice/current');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      version: 'TEST-1.0',
      content: 'Fictional notice for tests.',
      effectiveAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('gives a safe 500 when no notice exists, without details', async () => {
    prisma.privacyNotice.findFirst.mockResolvedValue(null);
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app).get('/api/privacy-notice/current');

    expect(res.status).toBe(500);
    expect(res.body.error.message).not.toMatch(/seed|database/i);
  });
});
