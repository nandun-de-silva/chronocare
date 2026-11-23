const crypto = require('crypto');
const prisma = require('../../src/lib/prisma');

function tag() {
  return crypto.randomBytes(5).toString('hex');
}

function randomNic() {
  return String(crypto.randomInt(100000000000, 999999999999));
}

async function roleId(code) {
  const role = await prisma.role.findUniqueOrThrow({ where: { code } });
  return role.id;
}

async function createPatient(overrides = {}) {
  const t = tag();

  return prisma.user.create({
    data: {
      roleId: await roleId('PATIENT'),
      fullName: `Test Patient ${t}`,
      email: overrides.email ?? `patient.${t}@cc88.test`,
      emailVerifiedAt: new Date(),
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
      emailVerifiedAt: new Date(),
      doctor: {
        create: {
          specialisationId: service.specialisationId,
          slmcNumber: `SLMC-${t}`,
          mobileNumber: '0711234567',
          consultationFee: '2500.00',
        },
      },
    },
    include: { doctor: true },
  });

  const doctorId = doctorUser.doctor.id;

  await Promise.all([
    prisma.doctorClinic.create({
      data: { doctorId, clinicId: clinic.id },
    }),
    prisma.doctorService.create({
      data: { doctorId, serviceId: service.id },
    }),
    prisma.doctorConsultationType.create({
      data: { doctorId, consultationTypeId: consultationType.id },
    }),
  ]);

  const startsAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  startsAt.setUTCSeconds(0, 0);

  const endsAt = new Date(startsAt.getTime() + 15 * 60 * 1000);

  const session = await prisma.session.create({
    data: {
      doctorId,
      clinicId: clinic.id,
      startsAt,
      endsAt,
      slotLength: 15,
      timeSlots: {
        create: { startsAt, endsAt },
      },
    },
    include: { timeSlots: true },
  });

  return {
    clinic,
    service,
    consultationType,
    session,
    slot: session.timeSlots[0],
  };
}

module.exports = {
  prisma,
  tag,
  randomNic,
  createPatient,
  createBookingFixture,
};
