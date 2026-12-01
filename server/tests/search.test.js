// Public search (CC-42, UC-08; CC-5 FR-SRCH-01 to 13). The database is a fake, so these
// tests check what the API asks the database for and what it sends back. The rules
// "only active", "not booked" and "not in the past" live in the where objects, so those
// are checked exactly.
const request = require('supertest');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn() },
  auditLog: { create: jest.fn() },
  doctor: { findMany: jest.fn(), count: jest.fn() },
  timeSlot: { findFirst: jest.fn() },
  service: { findMany: jest.fn(), count: jest.fn() },
  specialisation: { findMany: jest.fn() },
  clinic: { findMany: jest.fn() },
  consultationType: { findMany: jest.fn() },
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { buildDoctorWhere, buildNextSlotWhere } = require('../src/services/search.service');

const NOW = new Date('2026-11-16T10:00:00.000Z');
const NO_FILTERS = { page: 1, limit: 20 };

// The condition that must hold for every doctor in every search.
const andOf = (where) => where.AND;
const hasCondition = (where, condition) =>
  andOf(where).some((c) => JSON.stringify(c) === JSON.stringify(condition));

function doctorRow(overrides = {}) {
  return {
    id: 5,
    consultationFee: '2500',
    user: { fullName: 'Nimal Perera' },
    specialisation: { id: 1, name: 'Cardiology' },
    clinics: [{ clinic: { id: 1, name: 'ChronoCare Colombo Central' } }],
    consultationTypes: [{ consultationType: { id: 1, name: 'In-person' } }],
    ...overrides,
  };
}

const SLOT = {
  id: 101,
  startsAt: new Date('2026-11-17T04:00:00.000Z'),
  endsAt: new Date('2026-11-17T04:30:00.000Z'),
  session: { clinic: { id: 1, name: 'ChronoCare Colombo Central' } },
};

beforeEach(() => {
  jest.resetAllMocks();
});

describe('which doctors are searched for (where object)', () => {
  it('TC-SRCH-12 always limits the search to active doctors, accounts and clinics (FR-SRCH-12)', () => {
    const where = buildDoctorWhere(NO_FILTERS, NOW);
    expect(where.isActive).toBe(true);
    expect(where.user).toEqual({ isActive: true });
    expect(hasCondition(where, { clinics: { some: { clinic: { isActive: true } } } })).toBe(true);
  });

  it('TC-SRCH-08 name: part of the name (FR-SRCH-08)', () => {
    const where = buildDoctorWhere({ ...NO_FILTERS, name: 'peRe' }, NOW);
    expect(hasCondition(where, { user: { fullName: { contains: 'peRe' } } })).toBe(true);
  });

  it('TC-SRCH-02 specialisation', () => {
    const where = buildDoctorWhere({ ...NO_FILTERS, specialisationId: 2 }, NOW);
    expect(hasCondition(where, { specialisationId: 2 })).toBe(true);
  });

  it('service: only an active service counts', () => {
    const where = buildDoctorWhere({ ...NO_FILTERS, serviceId: 3 }, NOW);
    expect(
      hasCondition(where, { services: { some: { serviceId: 3, service: { isActive: true } } } }),
    ).toBe(true);
  });

  it('TC-SRCH-04 clinic: the doctor works at that active clinic', () => {
    const where = buildDoctorWhere({ ...NO_FILTERS, clinicId: 2 }, NOW);
    expect(hasCondition(where, { clinics: { some: { clinic: { isActive: true, id: 2 } } } })).toBe(
      true,
    );
  });

  it('TC-SRCH-06 consultation type: only an active type counts', () => {
    const where = buildDoctorWhere({ ...NO_FILTERS, consultationTypeId: 1 }, NOW);
    expect(
      hasCondition(where, {
        consultationTypes: {
          some: { consultationTypeId: 1, consultationType: { isActive: true } },
        },
      }),
    ).toBe(true);
  });

  it('no date filter: doctors without free slots are still listed', () => {
    const where = buildDoctorWhere(NO_FILTERS, NOW);
    expect(andOf(where).some((c) => c.sessions)).toBe(false);
  });

  it('TC-SRCH-05 dates: only doctors with a free slot in them (FR-SRCH-05)', () => {
    const where = buildDoctorWhere(
      { ...NO_FILTERS, availableFrom: '2026-11-20', availableTo: '2026-11-20' },
      NOW,
    );
    const sessions = andOf(where).find((c) => c.sessions).sessions.some;
    expect(sessions.isActive).toBe(true);
    expect(sessions.clinic).toEqual({ isActive: true });
    expect(sessions.timeSlots.some).toEqual({
      isActive: true,
      activeAllocation: null,
      // Colombo 20/11 00:00 to Colombo 21/11 00:00
      startsAt: {
        gte: new Date('2026-11-19T18:30:00.000Z'),
        lt: new Date('2026-11-20T18:30:00.000Z'),
      },
    });
  });

  it('TC-SRCH-07 combined filters: every one is required (FR-SRCH-07)', () => {
    const where = buildDoctorWhere(
      {
        ...NO_FILTERS,
        name: 'kum',
        specialisationId: 2,
        serviceId: 5,
        clinicId: 1,
        consultationTypeId: 2,
        availableFrom: '2026-11-20',
      },
      NOW,
    );
    // clinic + name + specialisation + service + consultation type + dates
    expect(andOf(where)).toHaveLength(6);
  });
});

describe('which slots count as free (FR-SRCH-13)', () => {
  it('TC-SRCH-13 a booked or held slot (has an allocation) or an inactive slot is never free', () => {
    const where = buildNextSlotWhere(NO_FILTERS, 5, NOW);
    expect(where.activeAllocation).toBeNull();
    expect(where.isActive).toBe(true);
  });

  it('TC-SRCH-05 past slots are never free, even when the chosen start date is in the past', () => {
    expect(buildNextSlotWhere(NO_FILTERS, 5, NOW).startsAt).toEqual({ gt: NOW });
    expect(
      buildNextSlotWhere({ ...NO_FILTERS, availableFrom: '2026-11-01' }, 5, NOW).startsAt,
    ).toEqual({ gt: NOW });
  });

  it('TC-SRCH-05 a future start date moves the window forward', () => {
    const { startsAt } = buildNextSlotWhere({ ...NO_FILTERS, availableFrom: '2026-11-20' }, 5, NOW);
    expect(startsAt).toEqual({ gte: new Date('2026-11-19T18:30:00.000Z') });
  });

  it('only the doctor, in an active session and active clinic (and the chosen clinic)', () => {
    const where = buildNextSlotWhere({ ...NO_FILTERS, clinicId: 2 }, 5, NOW);
    expect(where.session).toEqual({
      isActive: true,
      clinic: { isActive: true, id: 2 },
      doctorId: 5,
    });
  });
});

describe('GET /api/doctors', () => {
  it('TC-SRCH-01 works without a login (public, AS-04)', async () => {
    prisma.doctor.count.mockResolvedValue(0);
    prisma.doctor.findMany.mockResolvedValue([]);
    const res = await request(app).get('/api/doctors');
    expect(res.status).toBe(200);
  });

  it('TC-SRCH-01 returns name, specialisation, clinics, types, fee and the next free slot', async () => {
    prisma.doctor.count.mockResolvedValue(1);
    prisma.doctor.findMany.mockResolvedValue([doctorRow()]);
    prisma.timeSlot.findFirst.mockResolvedValue(SLOT);

    const res = await request(app).get('/api/doctors');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: [
        {
          id: 5,
          name: 'Nimal Perera',
          specialisation: { id: 1, name: 'Cardiology' },
          clinics: [{ id: 1, name: 'ChronoCare Colombo Central' }],
          consultationTypes: [{ id: 1, name: 'In-person' }],
          fee: '2500.00',
          nextAvailableSlot: {
            id: 101,
            startsAt: '2026-11-17T04:00:00.000Z',
            endsAt: '2026-11-17T04:30:00.000Z',
            clinic: { id: 1, name: 'ChronoCare Colombo Central' },
          },
        },
      ],
      pagination: { page: 1, limit: 20, totalItems: 1, totalPages: 1 },
    });
  });

  it('a doctor with no free slot has nextAvailableSlot null, and no fee gives null', async () => {
    prisma.doctor.count.mockResolvedValue(1);
    prisma.doctor.findMany.mockResolvedValue([doctorRow({ consultationFee: null })]);
    prisma.timeSlot.findFirst.mockResolvedValue(null);

    const res = await request(app).get('/api/doctors');

    expect(res.body.data[0].nextAvailableSlot).toBeNull();
    expect(res.body.data[0].fee).toBeNull();
  });

  it('TC-SRCH-02 TC-SRCH-04 TC-SRCH-05 TC-SRCH-06 TC-SRCH-07 turns the query string into the filters (each filter and several at once)', async () => {
    prisma.doctor.count.mockResolvedValue(0);
    prisma.doctor.findMany.mockResolvedValue([]);

    await request(app).get(
      '/api/doctors?name=perera&specialisationId=1&serviceId=3&clinicId=2&consultationTypeId=1&availableFrom=2026-12-01&availableTo=2026-12-05',
    );

    const { where } = prisma.doctor.findMany.mock.calls[0][0];
    expect(hasCondition(where, { user: { fullName: { contains: 'perera' } } })).toBe(true);
    expect(hasCondition(where, { specialisationId: 1 })).toBe(true);
    expect(JSON.stringify(where)).toContain('"serviceId":3');
    expect(JSON.stringify(where)).toContain('"consultationTypeId":1');
    expect(JSON.stringify(where)).toContain('"id":2');
    expect(andOf(where).some((c) => c.sessions)).toBe(true);
  });

  it.each([
    ['Dr Perera', 'Perera'],
    ['dr. perera', 'perera'],
    ['Drew', 'Drew'],
  ])('name: drops the "Dr." title the cards show (%s searches for %s)', async (typed, searched) => {
    prisma.doctor.count.mockResolvedValue(0);
    prisma.doctor.findMany.mockResolvedValue([]);

    await request(app).get(`/api/doctors?name=${encodeURIComponent(typed)}`);

    const { where } = prisma.doctor.findMany.mock.calls[0][0];
    expect(hasCondition(where, { user: { fullName: { contains: searched } } })).toBe(true);
  });

  it('name: just "Dr." means no name filter', async () => {
    prisma.doctor.count.mockResolvedValue(0);
    prisma.doctor.findMany.mockResolvedValue([]);

    const res = await request(app).get('/api/doctors?name=Dr.');

    expect(res.status).toBe(200);
    const { where } = prisma.doctor.findMany.mock.calls[0][0];
    expect(andOf(where)).toHaveLength(1);
  });

  it('empty boxes from the form mean "no filter"', async () => {
    prisma.doctor.count.mockResolvedValue(0);
    prisma.doctor.findMany.mockResolvedValue([]);

    const res = await request(app).get('/api/doctors?name=&specialisationId=&availableFrom=');

    expect(res.status).toBe(200);
    const { where } = prisma.doctor.findMany.mock.calls[0][0];
    expect(andOf(where)).toHaveLength(1); // only the "active clinic" condition
  });

  it('TC-SRCH-10 no results: an empty list, not an error (FR-SRCH-10)', async () => {
    prisma.doctor.count.mockResolvedValue(0);
    prisma.doctor.findMany.mockResolvedValue([]);

    const res = await request(app).get('/api/doctors?specialisationId=9');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination).toEqual({ page: 1, limit: 20, totalItems: 0, totalPages: 0 });
    expect(prisma.timeSlot.findFirst).not.toHaveBeenCalled();
  });

  it('paginates (CC-75): page 2 of 5 per page skips 5', async () => {
    prisma.doctor.count.mockResolvedValue(12);
    prisma.doctor.findMany.mockResolvedValue([]);

    const res = await request(app).get('/api/doctors?page=2&limit=5');

    const query = prisma.doctor.findMany.mock.calls[0][0];
    expect(query.skip).toBe(5);
    expect(query.take).toBe(5);
    expect(res.body.pagination).toEqual({ page: 2, limit: 5, totalItems: 12, totalPages: 3 });
  });

  it.each([
    ['a clinic that is not a number', 'clinicId=abc', 'clinicId'],
    ['a zero id', 'specialisationId=0', 'specialisationId'],
    ['a date that does not exist', 'availableFrom=2026-02-30', 'availableFrom'],
    ['a date in the wrong format', 'availableFrom=20/11/2026', 'availableFrom'],
    [
      'an end date before the start date',
      'availableFrom=2026-11-20&availableTo=2026-11-19',
      'availableTo',
    ],
    ['more than 100 per page', 'limit=101', 'limit'],
    ['page 0', 'page=0', 'page'],
  ])('%s answers 400 and does not search', async (label, query, field) => {
    const res = await request(app).get(`/api/doctors?${query}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields[field]).toBeTruthy();
    expect(prisma.doctor.findMany).not.toHaveBeenCalled();
  });
});

describe('GET /api/services', () => {
  it('TC-SRCH-01 TC-SRCH-03 TC-SRCH-12 lists active services by name, without a login', async () => {
    prisma.service.count.mockResolvedValue(1);
    prisma.service.findMany.mockResolvedValue([
      {
        id: 3,
        name: 'Heart Assessment',
        description: 'A check of the heart.',
        usualDuration: 30,
        specialisation: { id: 1, name: 'Cardiology' },
      },
    ]);

    const res = await request(app).get('/api/services?name=heart');

    expect(res.status).toBe(200);
    expect(res.body.data[0].name).toBe('Heart Assessment');
    expect(res.body.pagination.totalItems).toBe(1);
    expect(prisma.service.findMany.mock.calls[0][0].where).toEqual({
      isActive: true,
      name: { contains: 'heart' },
    });
  });

  it('a wrong filter answers 400', async () => {
    const res = await request(app).get('/api/services?specialisationId=x');
    expect(res.status).toBe(400);
  });
});

describe('drop-down lists', () => {
  it.each([
    ['/api/specialisations', 'specialisation'],
    ['/api/clinics', 'clinic'],
    ['/api/consultation-types', 'consultationType'],
  ])('TC-SRCH-12 %s lists active items only, without a login', async (url, model) => {
    prisma[model].findMany.mockResolvedValue([{ id: 1, name: 'Item' }]);

    const res = await request(app).get(url);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: [{ id: 1, name: 'Item' }] });
    expect(prisma[model].findMany.mock.calls[0][0].where).toEqual({ isActive: true });
  });
});
