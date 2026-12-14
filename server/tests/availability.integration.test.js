'use strict';

const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => ({
  userSession: {
    findUnique: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
}));

jest.mock('../src/services/availability.service', () => {
  class AvailabilityServiceError extends Error {
    constructor(message, status, code, details) {
      super(message);
      this.status = status;
      this.code = code;
      this.details = details;
    }
  }

  return {
    AvailabilityServiceError,

    listDoctorSessions: jest.fn().mockResolvedValue([{ id: 10, doctorId: 5 }]),

    createSession: jest.fn().mockResolvedValue({
      id: 11,
      doctorId: 5,
    }),

    listScheduleTemplates: jest.fn().mockResolvedValue([]),
    createScheduleTemplate: jest.fn().mockResolvedValue({}),
    listAvailabilityBlocks: jest.fn().mockResolvedValue([]),
    createAvailabilityBlock: jest.fn().mockResolvedValue({}),
  };
});

jest.mock('../src/services/admin-schedules.service', () => ({
  ...jest.requireActual('../src/services/admin-schedules.service'),
  createSession: jest.fn().mockResolvedValue({ id: 11, doctorId: 5 }),
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const availabilityService = require('../src/services/availability.service');
const schedulesService = require('../src/services/admin-schedules.service');

const SID = 'availability-integration-session';

const cookie = `cc_session=${jwt.sign({ sid: SID, sub: '7' }, process.env.JWT_SECRET, {
  algorithm: 'HS256',
  issuer: 'chronocare-api',
  audience: 'chronocare-web',
  expiresIn: 3600,
})}`;

function sessionFor(role) {
  return {
    id: 99,
    userId: 7,
    lastActivityAt: new Date(),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    revokedAt: null,

    user: {
      id: 7,
      fullName: 'Test User',
      email: 'test@example.com',
      isActive: true,
      emailVerifiedAt: null,
      role: { code: role },
      patient: role === 'PATIENT' ? { id: 3 } : null,
      doctor: role === 'DOCTOR' ? { id: 5 } : null,
      receptionistClinics: role === 'RECEPTIONIST' ? [{ clinicId: 1 }, { clinicId: 2 }] : [],
    },
  };
}

beforeEach(() => {
  jest.clearAllMocks();

  prisma.userSession.update.mockResolvedValue({});
  prisma.userSession.updateMany.mockResolvedValue({ count: 0 });
  prisma.auditLog.create.mockResolvedValue({});
});

describe('CC-35 production authentication integration', () => {
  test('requires a valid CC-34 session', async () => {
    const response = await request(app).get(
      '/api/doctors/me/sessions?from=2026-11-01&to=2026-11-30',
    );

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('NOT_AUTHENTICATED');

    expect(availabilityService.listDoctorSessions).not.toHaveBeenCalled();
  });

  test('allows an authenticated doctor to view their own sessions', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('DOCTOR'));

    const response = await request(app)
      .get('/api/doctors/me/sessions?from=2026-11-01&to=2026-11-30')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toEqual([{ id: 10, doctorId: 5 }]);

    expect(availabilityService.listDoctorSessions).toHaveBeenCalledWith({
      doctorId: 5,
      from: '2026-11-01',
      to: '2026-11-30',
      clinicId: undefined,
    });

    expect(response.headers['x-session-active']).toBe('1');
  });

  test.each(['PATIENT', 'RECEPTIONIST', 'ADMIN'])(
    'rejects an authenticated %s from doctor self-service endpoints',
    async (role) => {
      prisma.userSession.findUnique.mockResolvedValue(sessionFor(role));

      const response = await request(app)
        .get('/api/doctors/me/sessions?from=2026-11-01&to=2026-11-30')
        .set('Cookie', cookie);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('ACCESS_DENIED');

      expect(availabilityService.listDoctorSessions).not.toHaveBeenCalled();

      expect(prisma.auditLog.create).toHaveBeenCalled();
    },
  );

  test('allows a doctor to create a session through the protected API', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('DOCTOR'));

    const response = await request(app)
      .post('/api/doctors/me/sessions')
      .set('Cookie', cookie)
      .set('X-ChronoCare-Request', '1')
      .send({
        clinicId: 1,
        date: '2026-11-16',
        startsAt: '09:00',
        endsAt: '12:00',
        slotLength: 30,
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(schedulesService.createSession).toHaveBeenCalledWith(
      {
        doctorId: 5,
        clinicId: 1,
        date: '2026-11-16',
        startTime: '09:00',
        endTime: '12:00',
        slotLength: 30,
      },
      expect.objectContaining({ actor: expect.objectContaining({ userId: 7 }) }),
    );
  });
});
