// Fictional test data for the end-to-end tests (CC-59). Every name and email carries a tag
// and the domain cc59.test, so it is never mistaken for a real person.
//
// E2E_DATABASE_URL must point at the SAME database as the running API, and its name must
// end in "_test" (like the integration tests, CC-88), so this can never write to a
// development or demo database. Clean up after a run by resetting that database:
//   TEST_DATABASE_URL=<the same URL> npm run test:integration:reset -w server
//
// Passwords are never written here: the API mixes a secret pepper into every hash. Instead
// a one-time link is made (the database keeps only its SHA-256 hash, as the API does) and
// the test sets the password on the real page, as a user would.
const crypto = require('node:crypto');
const { PrismaClient } = require('@prisma/client');

const url = process.env.E2E_DATABASE_URL;
if (!url) throw new Error('Set E2E_DATABASE_URL to the test database the running API uses.');
const dbName = new URL(url).pathname.slice(1);
if (!dbName.endsWith('_test')) {
  throw new Error(`E2E_DATABASE_URL must name a database ending in _test (got "${dbName}").`);
}

const prisma = new PrismaClient({ datasourceUrl: url });

const PASSWORD = 'quiet amber lanterns by the harbour';
const tag = () => `${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`;
const roleId = async (code) => (await prisma.role.findUniqueOrThrow({ where: { code } })).id;
const nic = () => `${String(195000000000 + crypto.randomInt(1, 9999999999)).slice(0, 12)}`;

// A one-time link, stored the way server/src/lib/account-token.js stores it.
async function oneTimeLink(userId, purpose, minutes) {
  const token = crypto.randomBytes(32).toString('base64url');
  await prisma.accountToken.create({
    data: {
      userId,
      purpose,
      tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
      expiresAt: new Date(Date.now() + minutes * 60000),
    },
  });
  const page = purpose === 'ACCOUNT_SETUP' ? 'setup-account' : 'reset-password';
  return `/${page}#token=${token}`;
}

// A Sri Lanka time (UTC+5:30, no daylight saving) `days` from today at hh:mm.
function colombo(days, hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const today = new Date(Date.now() + 5.5 * 3600000); // Colombo date, read in UTC
  const day = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + days);
  return new Date(day + (h * 60 + m - 330) * 60000);
}

// A clinic, a doctor at it with one service and one consultation type, and a session in
// 3 days' time (09:00 to 10:00, four 15-minute slots), so the 2-hour change limit never bites.
async function createDoctorWithSlots() {
  const t = tag();
  const [service, type] = await Promise.all([
    prisma.service.findFirstOrThrow({
      where: { isActive: true },
      include: { specialisation: true },
    }),
    prisma.consultationType.findFirstOrThrow({ where: { isActive: true } }),
  ]);
  const clinic = await prisma.clinic.create({
    data: {
      name: `CC59 Clinic ${t}`,
      address: '1 Test Street',
      city: 'Galle',
      phoneNumber: '0912345678',
      email: `clinic.${t}@cc59.test`,
    },
  });
  const user = await prisma.user.create({
    data: {
      roleId: await roleId('DOCTOR'),
      fullName: `Ezra Testwood ${t}`,
      email: `doctor.${t}@cc59.test`,
      emailVerifiedAt: new Date(),
      doctor: {
        create: {
          specialisationId: service.specialisationId,
          slmcNumber: `CC59-${t}`.toUpperCase(),
          mobileNumber: '0711234567',
          consultationFee: '2500.00',
          clinics: { create: { clinicId: clinic.id } },
          services: { create: { serviceId: service.id } },
          consultationTypes: { create: { consultationTypeId: type.id } },
        },
      },
    },
    include: { doctor: true },
  });
  const startsAt = colombo(3, '09:00');
  const endsAt = colombo(3, '10:00');
  await prisma.session.create({
    data: {
      doctorId: user.doctor.id,
      clinicId: clinic.id,
      startsAt,
      endsAt,
      slotLength: 15,
      timeSlots: {
        create: [0, 1, 2, 3].map((i) => ({
          startsAt: new Date(startsAt.getTime() + i * 15 * 60000),
          endsAt: new Date(startsAt.getTime() + (i + 1) * 15 * 60000),
        })),
      },
    },
  });
  return {
    tag: t,
    clinic,
    service,
    type,
    doctor: { id: user.doctor.id, userId: user.id, name: user.fullName, email: user.email },
  };
}

// A verified patient. Returns a password-reset link: open it and set PASSWORD.
async function createPatient(fullName) {
  const t = tag();
  const user = await prisma.user.create({
    data: {
      roleId: await roleId('PATIENT'),
      fullName: fullName || `Nimali Testpatient ${t}`,
      email: `patient.${t}@cc59.test`,
      emailVerifiedAt: new Date(),
      patient: { create: { mobileNumber: '0771234567', nicNumber: nic() } },
    },
    include: { patient: true },
  });
  return {
    id: user.id,
    patientId: user.patient.id,
    name: user.fullName,
    email: user.email,
    passwordLink: await oneTimeLink(user.id, 'PASSWORD_RESET', 30),
  };
}

// A receptionist (at the given clinic) or an administrator. Returns an account-setup link.
async function createStaff(role, clinicId) {
  const t = tag();
  const user = await prisma.user.create({
    data: {
      roleId: await roleId(role),
      fullName: `${role === 'ADMIN' ? 'Admin' : 'Desk'} Testuser ${t}`,
      email: `${role.toLowerCase()}.${t}@cc59.test`,
      emailVerifiedAt: new Date(),
      ...(role === 'RECEPTIONIST' ? { receptionistClinics: { create: { clinicId } } } : {}),
    },
  });
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    passwordLink: await oneTimeLink(user.id, 'ACCOUNT_SETUP', 60),
  };
}

// For the doctor journey (CC-106): an account-setup link for the fixture's doctor.
const doctorSetupLink = (f) => oneTimeLink(f.doctor.userId, 'ACCOUNT_SETUP', 60);

// Two of today's appointments with the fixture's doctor, made straight in the database
// because the website only books times in the future:
//  - started: Confirmed, began a few minutes ago (so it can be marked Completed);
//  - cancelled: Cancelled, later today (must be labelled and have no Open link, FR-DOC-08).
async function createTodaysAppointments(f, patient, reason) {
  const now = Date.now();
  const midnight = colombo(0, '00:00').getTime();
  const startedAt = new Date(now - Math.min(20 * 60000, Math.max(now - midnight - 60000, 60000)));
  const laterAt = new Date(Math.min(now + 60 * 60000, colombo(1, '00:00').getTime() - 20 * 60000));
  const make = async (startsAt, status) => {
    const endsAt = new Date(startsAt.getTime() + 15 * 60000);
    const session = await prisma.session.create({
      data: {
        doctorId: f.doctor.id,
        clinicId: f.clinic.id,
        startsAt,
        endsAt,
        slotLength: 15,
        timeSlots: { create: [{ startsAt, endsAt }] },
      },
      include: { timeSlots: true },
    });
    const slot = session.timeSlots[0];
    return prisma.appointment.create({
      data: {
        reference: `CC59-${tag()}`.toUpperCase(),
        patientId: patient.patientId,
        timeSlotId: slot.id,
        serviceId: f.service.id,
        consultationTypeId: f.type.id,
        status,
        serviceNameSnapshot: f.service.name,
        feeSnapshot: '2500.00',
        reason,
        confirmedAt: new Date(),
        ...(status === 'Cancelled'
          ? { cancelledAt: new Date(), cancellationSource: 'PATIENT', cancellationReason: 'Test' }
          : { activeAllocation: { create: { timeSlotId: slot.id } } }),
      },
    });
  };
  return {
    started: await make(startedAt, 'Confirmed'),
    cancelled: await make(laterAt, 'Cancelled'),
  };
}

module.exports = {
  prisma,
  PASSWORD,
  tag,
  createDoctorWithSlots,
  createPatient,
  createStaff,
  doctorSetupLink,
  createTodaysAppointments,
};
