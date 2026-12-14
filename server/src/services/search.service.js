// Public search of doctors and services (CC-42, UC-08; CC-5 FR-SRCH-01 to 13).
// Nothing here changes data. Rules used everywhere in this file:
// - Only active doctors, services and clinics are returned (FR-SRCH-12).
// - A slot is "free" when it is active, has no slot allocation (a booking or a 10-minute
//   hold) and starts in the future (FR-SRCH-13). A leave block deactivates the slots it
//   covers (CC-35), so blocked times are never free either.
// - Dates in the filters are Sri Lanka dates (Asia/Colombo); the database holds UTC.
const prisma = require('../lib/prisma');
const { parseColomboDateTime } = require('../utils/colombo-time');
const { literal } = require('../utils/like');

const DAY_MS = 24 * 60 * 60 * 1000;
const NAMED = { select: { id: true, name: true } };

// The time window a free slot must fall in. It never starts before "now".
function slotWindow({ availableFrom, availableTo }, now) {
  let startsAt = { gt: now };
  if (availableFrom) {
    const start = parseColomboDateTime(availableFrom, '00:00');
    if (start > now) startsAt = { gte: start };
  }
  if (availableTo) {
    // "to" is inclusive: the window ends at the start of the next Colombo day.
    startsAt.lt = new Date(parseColomboDateTime(availableTo, '00:00').getTime() + DAY_MS);
  }
  return startsAt;
}

// What makes a time slot free, and where it may be (active clinic, and the chosen one).
function freeSlotParts({ clinicId, availableFrom, availableTo }, now) {
  const clinic = { isActive: true, ...(clinicId ? { id: clinicId } : {}) };
  return {
    slot: {
      isActive: true,
      activeAllocation: null,
      startsAt: slotWindow({ availableFrom, availableTo }, now),
    },
    session: { isActive: true, clinic },
    clinic,
  };
}

// The "where" for GET /api/doctors. Every chosen filter must match (FR-SRCH-07).
function buildDoctorWhere(filters, now = new Date()) {
  const { name, specialisationId, serviceId, consultationTypeId } = filters;
  const { slot, session, clinic } = freeSlotParts(filters, now);
  const and = [{ clinics: { some: { clinic } } }];

  // Part of the name, any letter case (FR-SRCH-08; MySQL compares case-insensitively).
  if (name) and.push({ user: { fullName: { contains: literal(name) } } });
  if (specialisationId) and.push({ specialisationId });
  if (serviceId) and.push({ services: { some: { serviceId, service: { isActive: true } } } });
  if (consultationTypeId) {
    and.push({
      consultationTypes: { some: { consultationTypeId, consultationType: { isActive: true } } },
    });
  }
  // With dates, only doctors with at least one free slot in them (FR-SRCH-05).
  if (filters.availableFrom || filters.availableTo) {
    and.push({ sessions: { some: { ...session, timeSlots: { some: slot } } } });
  }

  return { isActive: true, user: { isActive: true }, AND: and };
}

// The "where" for one doctor's next free slot.
function buildNextSlotWhere(filters, doctorId, now = new Date()) {
  const { slot, session } = freeSlotParts(filters, now);
  return { ...slot, session: { ...session, doctorId } };
}

const money = (value) => (value === null || value === undefined ? null : Number(value).toFixed(2));

function pageOf({ page, limit }) {
  return { skip: (page - 1) * limit, take: limit };
}

function paginationOf({ page, limit }, totalItems) {
  return { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) };
}

const DOCTOR_SELECT = {
  id: true,
  consultationFee: true,
  user: { select: { fullName: true } },
  specialisation: NAMED,
  clinics: {
    where: { clinic: { isActive: true } },
    select: { clinic: NAMED },
    orderBy: { clinic: { name: 'asc' } },
  },
  consultationTypes: {
    where: { consultationType: { isActive: true } },
    select: { consultationType: NAMED },
    orderBy: { consultationType: { name: 'asc' } },
  },
};

// GET /api/doctors
async function searchDoctors(filters, now = new Date()) {
  const where = buildDoctorWhere(filters, now);

  const [totalItems, doctors] = await Promise.all([
    prisma.doctor.count({ where }),
    prisma.doctor.findMany({
      where,
      select: DOCTOR_SELECT,
      orderBy: [{ user: { fullName: 'asc' } }, { id: 'asc' }],
      ...pageOf(filters),
    }),
  ]);

  // Each result shows its next free slot (FR-SRCH-09); null when there is none.
  const nextSlots = await Promise.all(
    doctors.map((doctor) =>
      prisma.timeSlot.findFirst({
        where: buildNextSlotWhere(filters, doctor.id, now),
        orderBy: { startsAt: 'asc' },
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          session: { select: { clinic: NAMED } },
        },
      }),
    ),
  );

  const data = doctors.map((doctor, index) => {
    const slot = nextSlots[index];
    return {
      id: doctor.id,
      name: doctor.user.fullName,
      specialisation: doctor.specialisation,
      clinics: doctor.clinics.map((c) => c.clinic),
      consultationTypes: doctor.consultationTypes.map((t) => t.consultationType),
      fee: money(doctor.consultationFee),
      nextAvailableSlot: slot
        ? { id: slot.id, startsAt: slot.startsAt, endsAt: slot.endsAt, clinic: slot.session.clinic }
        : null,
    };
  });

  return { data, pagination: paginationOf(filters, totalItems) };
}

// GET /api/services (FR-SRCH-03)
async function searchServices({ name, specialisationId, page, limit }) {
  const where = {
    isActive: true,
    ...(name ? { name: { contains: literal(name) } } : {}),
    ...(specialisationId ? { specialisationId } : {}),
  };

  const [totalItems, services] = await Promise.all([
    prisma.service.count({ where }),
    prisma.service.findMany({
      where,
      select: {
        id: true,
        name: true,
        description: true,
        usualDuration: true,
        specialisation: NAMED,
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      ...pageOf({ page, limit }),
    }),
  ]);

  return { data: services, pagination: paginationOf({ page, limit }, totalItems) };
}

// The drop-down lists (also used by the registration page). Active items only.
const active = { where: { isActive: true }, orderBy: { name: 'asc' } };

const listSpecialisations = () =>
  prisma.specialisation.findMany({ ...active, select: { id: true, name: true } });

const listClinics = () =>
  prisma.clinic.findMany({
    ...active,
    select: { id: true, name: true, address: true, city: true },
  });

const listConsultationTypes = () =>
  prisma.consultationType.findMany({ ...active, select: { id: true, name: true } });

module.exports = {
  buildDoctorWhere,
  buildNextSlotWhere,
  searchDoctors,
  searchServices,
  listSpecialisations,
  listClinics,
  listConsultationTypes,
};
