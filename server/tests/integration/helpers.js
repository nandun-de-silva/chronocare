// Shared helpers for the real-MySQL integration tests (CC-88). CC-41 reuses
// createBookingFixture() and bookSlot() for its own double-booking tests.
//
// Every value that must be unique gets a random tag, so tests never collide with
// the seed data or with an earlier run. Rows are left in the test database;
// running the seed again (npm run test:integration:reset -w server) clears them.
const crypto = require('crypto');
const prisma = require('../../src/lib/prisma');

function tag() {
  return crypto.randomBytes(5).toString('hex');
}

// A new-format NIC number (12 digits) that is almost certainly unused.
function randomNic() {
  return String(crypto.randomInt(100000000000, 999999999999));
}

// Unique-index violation (MySQL error 1062) as Prisma reports it.
function isUniqueViolation(err) {
  return err?.code === 'P2002';
}

async function roleId(code) {
  const role = await prisma.role.findUniqueOrThrow({ where: { code } });
  return role.id;
}

// A patient user, with NIC and passport numbers that nobody else has (unless given).
async function createPatient(overrides = {}) {
  const t = tag();
  return prisma.user.create({
    data: {
      roleId: await roleId('PATIENT'),
      fullName: `Test Patient ${t}`,
      email: overrides.email ?? `patient.${t}@cc88.test`,
      patient: {
        create: {
          mobileNumber: '0771234567',
          nicNumber: overrides.nicNumber ?? randomNic(),
          passportNumber: overrides.passportNumber ?? null,
        },
      },
    },
    include: { patient: true },
  });
}

// One doctor with one session tomorrow and one free 15-minute slot, plus the
// seeded clinic, service and consultation type a booking needs.
async function createBookingFixture() {
  const t = tag();
  const [clinic, service, consultationType] = await Promise.all([
    prisma.clinic.findFirstOrThrow({ where: { isActive: true } }),
    prisma.service.findFirstOrThrow({ where: { isActive: true } }),
    prisma.consultationType.findFirstOrThrow({ where: { isActive: true } }),
  ]);

  const doctorUser = await prisma.user.create({
    data: {
      roleId: await roleId('DOCTOR'),
      fullName: `Dr Test ${t}`,
      email: `doctor.${t}@cc88.test`,
      doctor: {
        create: {
          specialisationId: service.specialisationId,
          slmcNumber: `SLMC-${t}`,
          mobileNumber: '0711234567',
        },
      },
    },
    include: { doctor: true },
  });

  const startsAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  startsAt.setUTCSeconds(0, 0);
  const endsAt = new Date(startsAt.getTime() + 15 * 60 * 1000);

  const session = await prisma.session.create({
    data: {
      doctorId: doctorUser.doctor.id,
      clinicId: clinic.id,
      startsAt,
      endsAt,
      slotLength: 15,
      timeSlots: { create: { startsAt, endsAt } },
    },
    include: { timeSlots: true },
  });

  return { clinic, service, consultationType, session, slot: session.timeSlots[0] };
}

// The smallest version of a booking (CC-76 design): in one transaction, create the
// appointment and claim the slot. SlotAllocation.timeSlotId is unique, so MySQL lets
// only one transaction claim a slot. CC-41 replaces this with the real service.
function bookSlot({ patientId, slot, service, consultationType }) {
  return prisma.$transaction(async (tx) => {
    const appointment = await tx.appointment.create({
      data: {
        reference: `CC88-${tag()}`,
        patientId,
        timeSlotId: slot.id,
        serviceId: service.id,
        consultationTypeId: consultationType.id,
        serviceNameSnapshot: service.name,
        feeSnapshot: '2500.00',
      },
    });
    await tx.slotAllocation.create({
      data: { appointmentId: appointment.id, timeSlotId: slot.id },
    });
    return appointment;
  });
}

module.exports = {
  prisma,
  tag,
  randomNic,
  isUniqueViolation,
  createPatient,
  createBookingFixture,
  bookSlot,
};
