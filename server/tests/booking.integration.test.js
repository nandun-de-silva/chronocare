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

jest.mock('../src/services/booking.service', () => {
  class BookingServiceError extends Error {
    constructor(message, status, code, details) {
      super(message);
      this.status = status;
      this.code = code;
      this.details = details;
    }
  }

  return {
    BookingServiceError,
    createPendingBooking: jest.fn(),
    confirmBooking: jest.fn(),
    expireHolds: jest.fn(),
  };
});

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const bookingService = require('../src/services/booking.service');

const SID = 'booking-integration-session';

const cookie = `cc_session=${jwt.sign({ sid: SID, sub: '7' }, process.env.JWT_SECRET, {
  algorithm: 'HS256',
  issuer: 'chronocare-api',
  audience: 'chronocare-web',
  expiresIn: 3600,
})}`;

const bookingResult = {
  id: 101,
  reference: 'CC-APT-TEST123',
  patientId: 3,
  timeSlotId: 20,
  serviceId: 4,
  consultationTypeId: 2,
  status: 'Pending',
};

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

  bookingService.createPendingBooking.mockResolvedValue(bookingResult);
  bookingService.confirmBooking.mockResolvedValue({
    ...bookingResult,
    status: 'Confirmed',
  });
});

describe('CC-41 patient booking API integration', () => {
  test('requires an authenticated session to create a booking', async () => {
    const response = await request(app)
      .post('/api/appointments')
      .set('X-ChronoCare-Request', '1')
      .send({
        timeSlotId: 20,
        serviceId: 4,
        consultationTypeId: 2,
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('NOT_AUTHENTICATED');

    expect(bookingService.createPendingBooking).not.toHaveBeenCalled();
  });

  test.each(['DOCTOR', 'RECEPTIONIST', 'ADMIN'])(
    'rejects an authenticated %s from patient booking endpoints',
    async (role) => {
      prisma.userSession.findUnique.mockResolvedValue(sessionFor(role));

      const response = await request(app)
        .post('/api/appointments')
        .set('Cookie', cookie)
        .set('X-ChronoCare-Request', '1')
        .send({
          timeSlotId: 20,
          serviceId: 4,
          consultationTypeId: 2,
        });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('ACCESS_DENIED');

      expect(bookingService.createPendingBooking).not.toHaveBeenCalled();
      expect(prisma.auditLog.create).toHaveBeenCalled();
    },
  );

  test('allows an authenticated patient to create a booking', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('PATIENT'));

    const response = await request(app)
      .post('/api/appointments')
      .set('Cookie', cookie)
      .set('X-ChronoCare-Request', '1')
      .send({
        timeSlotId: 20,
        serviceId: 4,
        consultationTypeId: 2,
        reason: 'Routine consultation',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(bookingService.createPendingBooking).toHaveBeenCalledWith({
      patientId: 3,
      userId: 7,
      timeSlotId: 20,
      serviceId: 4,
      consultationTypeId: 2,
      reason: 'Routine consultation',
    });
  });

  test('does not trust a patient ID supplied in the request body', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('PATIENT'));

    const response = await request(app)
      .post('/api/appointments')
      .set('Cookie', cookie)
      .set('X-ChronoCare-Request', '1')
      .send({
        patientId: 999,
        timeSlotId: 20,
        serviceId: 4,
        consultationTypeId: 2,
      });

    expect(response.status).toBe(201);

    expect(bookingService.createPendingBooking).toHaveBeenCalledWith({
      patientId: 3,
      userId: 7,
      timeSlotId: 20,
      serviceId: 4,
      consultationTypeId: 2,
      reason: undefined,
    });

    expect(bookingService.createPendingBooking).not.toHaveBeenCalledWith(
      expect.objectContaining({ patientId: 999 }),
    );
  });

  test('rejects an invalid time slot ID before calling the service', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('PATIENT'));

    const response = await request(app)
      .post('/api/appointments')
      .set('Cookie', cookie)
      .set('X-ChronoCare-Request', '1')
      .send({
        timeSlotId: 0,
        serviceId: 4,
        consultationTypeId: 2,
      });

    expect(response.status).toBe(400);
    expect(bookingService.createPendingBooking).not.toHaveBeenCalled();
  });

  test('allows a patient to confirm their booking', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('PATIENT'));

    const response = await request(app)
      .post('/api/appointments/101/confirm')
      .set('Cookie', cookie)
      .set('X-ChronoCare-Request', '1')
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(bookingService.confirmBooking).toHaveBeenCalledWith({
      appointmentId: 101,
      patientId: 3,
      userId: 7,
      reason: undefined,
    });
  });

  test('rejects an invalid appointment ID before calling the confirmation service', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('PATIENT'));

    const response = await request(app)
      .post('/api/appointments/invalid/confirm')
      .set('Cookie', cookie)
      .set('X-ChronoCare-Request', '1')
      .send({});

    expect(response.status).toBe(400);
    expect(bookingService.confirmBooking).not.toHaveBeenCalled();
  });

  test('rejects unauthenticated booking confirmation requests', async () => {
    const response = await request(app)
      .post('/api/appointments/101/confirm')
      .set('X-ChronoCare-Request', '1')
      .send({});

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('NOT_AUTHENTICATED');

    expect(bookingService.confirmBooking).not.toHaveBeenCalled();
  });
});
