'use strict';

const express = require('express');
const request = require('supertest');

const errorHandler = require('../src/middleware/errorHandler');
const { AvailabilityServiceError } = require('../src/services/availability.service');
const { createAvailabilityRouter } = require('../src/routes/availability.routes');

function createMockService() {
  return {
    AvailabilityServiceError,

    listDoctorSessions: jest.fn().mockResolvedValue([{ id: 10, doctorId: 3 }]),

    createSession: jest.fn().mockResolvedValue({
      id: 11,
      doctorId: 3,
    }),

    listScheduleTemplates: jest.fn().mockResolvedValue([{ id: 20, doctorId: 3 }]),

    createScheduleTemplate: jest.fn().mockResolvedValue({
      template: { id: 21, doctorId: 3 },
      generatedSessionCount: 4,
      sessions: [],
    }),

    listAvailabilityBlocks: jest.fn().mockResolvedValue([{ id: 30, doctorId: 3 }]),

    createAvailabilityBlock: jest.fn().mockResolvedValue({
      id: 31,
      doctorId: 3,
    }),
  };
}

function createMockScheduleService() {
  return {
    createSession: jest.fn().mockResolvedValue({
      id: 11,
      doctorId: 3,
    }),

    ownSchedule: jest.fn().mockResolvedValue({ sessions: [], blocks: [] }),

    updateSession: jest.fn().mockResolvedValue({
      id: 12,
      doctorId: 3,
    }),
  };
}

function createTestApp({
  service = createMockService(),
  scheduleService = createMockScheduleService(),
  authenticated = true,
  canView = true,
  canManage = true,
  doctorId = 3,
} = {}) {
  const app = express();

  app.use(express.json());

  // Test-only authentication middleware.
  // This does not represent the unfinished CC-34 implementation.
  function authenticate(req, res, next) {
    if (!authenticated || req.get('Authorization') !== 'Bearer test-token') {
      return res.status(401).json({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication is required.',
        },
      });
    }

    next();
  }

  // Test-only view permission middleware.
  function authorizeAvailabilityViewer(req, res, next) {
    if (!canView) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You cannot view availability.',
        },
      });
    }

    next();
  }

  // Test-only management permission middleware.
  function authorizeAvailabilityManager(req, res, next) {
    if (!canManage) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You cannot manage availability.',
        },
      });
    }

    next();
  }

  const availabilityRouter = createAvailabilityRouter({
    authenticate,
    authorizeAvailabilityViewer,
    authorizeAvailabilityManager,
    resolveDoctorId: async () => doctorId,
    service,
    scheduleService,
  });

  app.use('/api', availabilityRouter);
  app.use(errorHandler);

  return { app, service, scheduleService };
}

describe('Availability API routes', () => {
  const authorization = {
    Authorization: 'Bearer test-token',
  };

  describe('GET /doctors/me/sessions', () => {
    test('returns the doctor sessions for the requested date range', async () => {
      const { app, service } = createTestApp();

      const response = await request(app)
        .get('/api/doctors/me/sessions?from=2026-11-01&to=2026-11-30')
        .set(authorization);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([{ id: 10, doctorId: 3 }]);

      expect(service.listDoctorSessions).toHaveBeenCalledWith({
        doctorId: 3,
        from: '2026-11-01',
        to: '2026-11-30',
        clinicId: undefined,
      });
    });

    test('rejects a request with a missing date range', async () => {
      const { app, service } = createTestApp();

      const response = await request(app)
        .get('/api/doctors/me/sessions?from=2026-11-01')
        .set(authorization);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('BAD_REQUEST');
      expect(service.listDoctorSessions).not.toHaveBeenCalled();
    });
  });

  describe('GET /doctors/me/schedule', () => {
    test("returns only the authenticated doctor's schedule", async () => {
      const { app, scheduleService } = createTestApp();

      const response = await request(app)
        .get('/api/doctors/me/schedule?from=2026-12-07&to=2026-12-13&doctorId=99')
        .set(authorization);

      expect(response.status).toBe(200);
      expect(scheduleService.ownSchedule).toHaveBeenCalledWith(
        3,
        expect.objectContaining({ from: '2026-12-07', to: '2026-12-13' }),
      );
    });

    test('refuses a wrong date', async () => {
      const { app, scheduleService } = createTestApp();

      const response = await request(app)
        .get('/api/doctors/me/schedule?from=tomorrow')
        .set(authorization);

      expect(response.status).toBe(400);
      expect(scheduleService.ownSchedule).not.toHaveBeenCalled();
    });
  });

  describe('POST /doctors/me/sessions', () => {
    test('creates a session using the resolved doctor ID', async () => {
      const { app, scheduleService } = createTestApp();

      const body = {
        clinicId: 5,
        date: '2026-11-16',
        startsAt: '09:00',
        endsAt: '12:00',
        slotLength: 30,
      };

      const response = await request(app)
        .post('/api/doctors/me/sessions')
        .set(authorization)
        .send(body);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual({
        id: 11,
        doctorId: 3,
      });

      expect(scheduleService.createSession).toHaveBeenCalledWith(
        {
          doctorId: 3,
          clinicId: 5,
          date: '2026-11-16',
          startTime: '09:00',
          endTime: '12:00',
          slotLength: 30,
        },
        expect.any(Object),
      );
    });

    test('does not allow a view-only user to create a session', async () => {
      const { app, scheduleService } = createTestApp({
        canManage: false,
      });

      const response = await request(app).post('/api/doctors/me/sessions').set(authorization).send({
        clinicId: 5,
        date: '2026-11-16',
        startsAt: '09:00',
        endsAt: '12:00',
        slotLength: 30,
      });

      expect(response.status).toBe(403);
      expect(scheduleService.createSession).not.toHaveBeenCalled();
    });
  });

  describe('PATCH /doctors/me/sessions/:id', () => {
    const body = {
      clinicId: 5,
      date: '2026-12-15',
      startTime: '09:00',
      endTime: '12:00',
      slotLength: 30,
    };

    test('updates a session using the authenticated doctor ID', async () => {
      const { app, scheduleService } = createTestApp();

      const response = await request(app)
        .patch('/api/doctors/me/sessions/12')
        .set(authorization)
        .send(body);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual({
        id: 12,
        doctorId: 3,
      });

      expect(scheduleService.updateSession).toHaveBeenCalledWith(
        12,
        body,
        expect.objectContaining({
          expectedDoctorId: 3,
        }),
      );
    });

    test('does not allow a view-only user to update a session', async () => {
      const { app, scheduleService } = createTestApp({
        canManage: false,
      });

      const response = await request(app)
        .patch('/api/doctors/me/sessions/12')
        .set(authorization)
        .send(body);

      expect(response.status).toBe(403);
      expect(scheduleService.updateSession).not.toHaveBeenCalled();
    });

    test('rejects an invalid session ID', async () => {
      const { app, scheduleService } = createTestApp();

      const response = await request(app)
        .patch('/api/doctors/me/sessions/invalid')
        .set(authorization)
        .send(body);

      expect(response.status).toBe(400);
      expect(scheduleService.updateSession).not.toHaveBeenCalled();
    });

    test('rejects invalid session details', async () => {
      const { app, scheduleService } = createTestApp();

      const response = await request(app)
        .patch('/api/doctors/me/sessions/12')
        .set(authorization)
        .send({
          ...body,
          slotLength: 0,
        });

      expect(response.status).toBe(400);
      expect(scheduleService.updateSession).not.toHaveBeenCalled();
    });
  });

  describe('GET /doctors/me/schedule-templates', () => {
    test('lists schedule templates and parses includeInactive', async () => {
      const { app, service } = createTestApp();

      const response = await request(app)
        .get('/api/doctors/me/schedule-templates?clinicId=5&includeInactive=true')
        .set(authorization);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([{ id: 20, doctorId: 3 }]);

      expect(service.listScheduleTemplates).toHaveBeenCalledWith({
        doctorId: 3,
        clinicId: 5,
        includeInactive: true,
      });
    });

    test('rejects an invalid includeInactive value', async () => {
      const { app, service } = createTestApp();

      const response = await request(app)
        .get('/api/doctors/me/schedule-templates?includeInactive=yes')
        .set(authorization);

      expect(response.status).toBe(400);
      expect(service.listScheduleTemplates).not.toHaveBeenCalled();
    });
  });

  describe('POST /doctors/me/schedule-templates', () => {
    test('creates a recurring template and accepts Sunday as weekday zero', async () => {
      const { app, service } = createTestApp();

      const body = {
        clinicId: 5,
        weekday: 0,
        startsAt: '09:00',
        endsAt: '12:00',
        slotLength: 30,
        validFrom: '2026-11-15',
        validUntil: '2026-12-31',
      };

      const response = await request(app)
        .post('/api/doctors/me/schedule-templates')
        .set(authorization)
        .send(body);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.generatedSessionCount).toBe(4);

      expect(service.createScheduleTemplate).toHaveBeenCalledWith({
        doctorId: 3,
        ...body,
      });
    });
  });

  describe('GET /doctors/me/availability-blocks', () => {
    test('lists availability blocks for the requested date range', async () => {
      const { app, service } = createTestApp();

      const response = await request(app)
        .get('/api/doctors/me/availability-blocks?from=2026-11-01&to=2026-11-30&clinicId=5')
        .set(authorization);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([{ id: 30, doctorId: 3 }]);

      expect(service.listAvailabilityBlocks).toHaveBeenCalledWith({
        doctorId: 3,
        from: '2026-11-01',
        to: '2026-11-30',
        clinicId: 5,
      });
    });
  });

  describe('POST /doctors/me/availability-blocks', () => {
    test('creates a clinic-specific availability block', async () => {
      const { app, service } = createTestApp();

      const body = {
        clinicId: 5,
        date: '2026-11-16',
        startsAt: '10:00',
        endsAt: '11:00',
        reason: 'Personal leave',
      };

      const response = await request(app)
        .post('/api/doctors/me/availability-blocks')
        .set(authorization)
        .send(body);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);

      expect(service.createAvailabilityBlock).toHaveBeenCalledWith({
        doctorId: 3,
        ...body,
      });
    });

    test('supports a doctor-wide block when clinicId is null', async () => {
      const { app, service } = createTestApp();

      const response = await request(app)
        .post('/api/doctors/me/availability-blocks')
        .set(authorization)
        .send({
          clinicId: null,
          date: '2026-11-16',
          startsAt: '10:00',
          endsAt: '11:00',
          reason: 'Personal leave',
        });

      expect(response.status).toBe(201);

      expect(service.createAvailabilityBlock).toHaveBeenCalledWith({
        doctorId: 3,
        clinicId: null,
        date: '2026-11-16',
        startsAt: '10:00',
        endsAt: '11:00',
        reason: 'Personal leave',
      });
    });

    test('returns safe details for a booked-slot conflict', async () => {
      const service = createMockService();

      service.createAvailabilityBlock.mockRejectedValue(
        new AvailabilityServiceError(
          'The block would affect booked appointments.',
          409,
          'BOOKED_SLOTS_AFFECTED',
          {
            affectedAppointments: [{ reference: 'CC-APT-100' }],
            affectedAppointmentCount: 1,
          },
        ),
      );

      const { app } = createTestApp({ service });

      const response = await request(app)
        .post('/api/doctors/me/availability-blocks')
        .set(authorization)
        .send({
          clinicId: 5,
          date: '2026-11-16',
          startsAt: '10:00',
          endsAt: '11:00',
          reason: 'Personal leave',
        });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('BOOKED_SLOTS_AFFECTED');
      expect(response.body.error.details).toEqual({
        affectedAppointments: [{ reference: 'CC-APT-100' }],
        affectedAppointmentCount: 1,
      });
    });
  });

  describe('Authentication and doctor profile resolution', () => {
    test('rejects requests without valid test authentication', async () => {
      const { app, service } = createTestApp();

      const response = await request(app).get(
        '/api/doctors/me/sessions?from=2026-11-01&to=2026-11-30',
      );

      expect(response.status).toBe(401);
      expect(service.listDoctorSessions).not.toHaveBeenCalled();
    });

    test('rejects an authenticated account without a valid doctor profile', async () => {
      const { app, service } = createTestApp({
        doctorId: null,
      });

      const response = await request(app)
        .get('/api/doctors/me/sessions?from=2026-11-01&to=2026-11-30')
        .set(authorization);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('DOCTOR_PROFILE_REQUIRED');
      expect(service.listDoctorSessions).not.toHaveBeenCalled();
    });

    test('does not allow a user without view permission to list sessions', async () => {
      const { app, service } = createTestApp({
        canView: false,
      });

      const response = await request(app)
        .get('/api/doctors/me/sessions?from=2026-11-01&to=2026-11-30')
        .set(authorization);

      expect(response.status).toBe(403);
      expect(service.listDoctorSessions).not.toHaveBeenCalled();
    });
  });
});
