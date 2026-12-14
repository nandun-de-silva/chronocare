// Public doctor profile over HTTP (CC-43, UC-09; CC-5 FR-DPROF-01 to 08).
// The database is a fake, so these tests check the HTTP answers and what the API asks
// the database for. The service rules themselves are in doctor-catalog.service.test.js.
const request = require('supertest');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn() },
  auditLog: { create: jest.fn() },
  doctor: { findFirst: jest.fn() },
  doctorClinic: { findFirst: jest.fn() },
  timeSlot: { findMany: jest.fn() },
  availabilityBlock: { findMany: jest.fn() },
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');

const ACTIVE_DOCTOR = {
  id: 5,
  biography: 'Fictional test profile.',
  consultationFee: '2500',
  user: { fullName: 'Dr. Kavindu Perera' },
  specialisation: { id: 1, name: 'Cardiology' },
  clinics: [
    {
      clinic: { id: 1, name: 'Colombo Central', address: '100 Fictional Avenue', city: 'Colombo' },
    },
    { clinic: { id: 2, name: 'Kandy Medical Centre', address: '25 Sample Road', city: 'Kandy' } },
  ],
  services: [],
  consultationTypes: [
    { consultationType: { id: 1, name: 'In-person', description: null } },
    { consultationType: { id: 2, name: 'Video', description: null } },
  ],
};

const COLOMBO = { id: 1, name: 'Colombo Central', city: 'Colombo' };
const slot = (id, startsAt, endsAt, extra = {}) => ({
  id,
  startsAt: new Date(startsAt),
  endsAt: new Date(endsAt),
  activeAllocation: null,
  session: { id: 1, clinic: COLOMBO },
  ...extra,
});

const FUTURE_FROM = '2099-01-05';
const FUTURE_TO = '2099-01-06';

beforeEach(() => {
  jest.resetAllMocks();
});

describe('GET /api/doctors/:doctorId', () => {
  it('TC-DPROF-01 TC-DPROF-02 TC-DPROF-03 TC-DPROF-04 is public and returns the profile of an active doctor (FR-DPROF-01 to 04)', async () => {
    prisma.doctor.findFirst.mockResolvedValue(ACTIVE_DOCTOR);

    const res = await request(app).get('/api/doctors/5');

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: 5,
      name: 'Dr. Kavindu Perera',
      biography: 'Fictional test profile.',
      specialisation: { id: 1, name: 'Cardiology' },
      fee: 2500,
    });
    expect(res.body.data.clinics.map((c) => c.name)).toEqual([
      'Colombo Central',
      'Kandy Medical Centre',
    ]);
    expect(res.body.data.consultationTypes.map((t) => t.name)).toEqual(['In-person', 'Video']);
  });

  it('only asks for an active doctor with an active account and specialisation', async () => {
    prisma.doctor.findFirst.mockResolvedValue(ACTIVE_DOCTOR);

    await request(app).get('/api/doctors/5');

    const { where } = prisma.doctor.findFirst.mock.calls[0][0];
    expect(where).toMatchObject({
      id: 5,
      isActive: true,
      user: { is: { isActive: true } },
      specialisation: { is: { isActive: true } },
    });
  });

  it('TC-DPROF-08 answers 404 "no longer available" for a deactivated doctor (FR-DPROF-08)', async () => {
    // The where object asks for isActive: true, so a deactivated doctor is not found.
    prisma.doctor.findFirst.mockResolvedValue(null);

    const res = await request(app).get('/api/doctors/7');

    expect(res.status).toBe(404);
    expect(res.body.error).toEqual({
      code: 'DOCTOR_NOT_AVAILABLE',
      message: 'This doctor is no longer available.',
    });
  });

  it('answers the same 404 for a doctor ID that does not exist', async () => {
    prisma.doctor.findFirst.mockResolvedValue(null);

    const res = await request(app).get('/api/doctors/999999');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('DOCTOR_NOT_AVAILABLE');
  });

  it('answers 400 for an ID that is not a positive whole number', async () => {
    const res = await request(app).get('/api/doctors/abc');

    expect(res.status).toBe(400);
    expect(prisma.doctor.findFirst).not.toHaveBeenCalled();
  });
});

describe('GET /api/doctors/:doctorId/availability', () => {
  it('TC-DPROF-06 TC-SRCH-13 returns the free slots with their clinic, and leaves out booked and blocked ones', async () => {
    prisma.doctor.findFirst.mockResolvedValue({ id: 5 });
    prisma.timeSlot.findMany.mockResolvedValue([
      slot(1, '2099-01-05T03:30:00.000Z', '2099-01-05T04:00:00.000Z'),
      slot(2, '2099-01-05T04:00:00.000Z', '2099-01-05T04:30:00.000Z', {
        activeAllocation: { id: 9 }, // booked
      }),
      slot(3, '2099-01-05T05:00:00.000Z', '2099-01-05T05:30:00.000Z'), // blocked below
    ]);
    prisma.availabilityBlock.findMany.mockResolvedValue([
      {
        clinicId: null,
        startsAt: new Date('2099-01-05T05:00:00.000Z'),
        endsAt: new Date('2099-01-05T06:00:00.000Z'),
      },
    ]);

    const res = await request(app).get(
      `/api/doctors/5/availability?from=${FUTURE_FROM}&to=${FUTURE_TO}`,
    );

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([
      {
        id: 1,
        sessionId: 1,
        startsAt: '2099-01-05T03:30:00.000Z',
        endsAt: '2099-01-05T04:00:00.000Z',
        clinic: COLOMBO,
      },
    ]);
  });

  it('TC-DPROF-06 never asks for past slots (FR-DPROF-06)', async () => {
    prisma.doctor.findFirst.mockResolvedValue({ id: 5 });
    prisma.timeSlot.findMany.mockResolvedValue([]);
    prisma.availabilityBlock.findMany.mockResolvedValue([]);

    await request(app).get(`/api/doctors/5/availability?from=${FUTURE_FROM}&to=${FUTURE_TO}`);

    const { where } = prisma.timeSlot.findMany.mock.calls[0][0];
    expect(where.startsAt.gt).toBeInstanceOf(Date);
    expect(where.isActive).toBe(true);
  });

  it('TC-DPROF-08 answers 404 "no longer available" for a deactivated doctor (FR-DPROF-08)', async () => {
    prisma.doctor.findFirst.mockResolvedValue(null);

    const res = await request(app).get(
      `/api/doctors/7/availability?from=${FUTURE_FROM}&to=${FUTURE_TO}`,
    );

    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('This doctor is no longer available.');
    expect(prisma.timeSlot.findMany).not.toHaveBeenCalled();
  });

  it('answers 400 when the date range is missing', async () => {
    const res = await request(app).get('/api/doctors/5/availability');

    expect(res.status).toBe(400);
  });
});
