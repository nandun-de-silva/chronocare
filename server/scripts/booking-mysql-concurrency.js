'use strict';

const path = require('node:path');
const dotenv = require('dotenv');

// Load the server environment without exposing database credentials.
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Force this script to use the isolated booking test database.
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing from server/.env.');
}

const databaseUrl = new URL(process.env.DATABASE_URL);

if (databaseUrl.pathname !== '/chronocare' && databaseUrl.pathname !== '/chronocare_booking_test') {
  throw new Error('Unexpected database configured. Refusing to run the booking test.');
}

databaseUrl.pathname = '/chronocare_booking_test';
process.env.DATABASE_URL = databaseUrl.toString();

const prisma = require('../src/lib/prisma');
const bookingService = require('../src/services/booking.service');

const TEST_DATA = {
  patients: [
    { patientId: 1, userId: 57 },
    { patientId: 2, userId: 58 },
  ],
  timeSlotId: 30002,
  serviceId: 3,
  consultationTypeId: 1,
};

async function validateTestData() {
  const patients = await prisma.patient.findMany({
    where: {
      id: { in: TEST_DATA.patients.map((patient) => patient.patientId) },
    },
    include: {
      user: true,
    },
    orderBy: { id: 'asc' },
  });

  if (patients.length !== 2) {
    throw new Error('The two expected test patients could not be found.');
  }

  for (const expected of TEST_DATA.patients) {
    const patient = patients.find((item) => item.id === expected.patientId);

    if (
      !patient ||
      patient.userId !== expected.userId ||
      !patient.user.isActive ||
      !patient.user.emailVerifiedAt
    ) {
      throw new Error(`Patient ${expected.patientId} is not eligible for this test.`);
    }
  }

  const slot = await prisma.timeSlot.findUnique({
    where: { id: TEST_DATA.timeSlotId },
    include: {
      activeAllocation: true,
      session: {
        include: {
          doctor: true,
          clinic: true,
        },
      },
    },
  });

  if (!slot || !slot.isActive || !slot.session.isActive) {
    throw new Error('The selected time slot or session is inactive.');
  }

  if (slot.startsAt <= new Date()) {
    throw new Error('The selected time slot is no longer in the future.');
  }

  if (slot.activeAllocation) {
    throw new Error('The selected time slot is already allocated. Do not remove that allocation.');
  }

  const [doctorService, doctorConsultationType, service, consultationType] = await Promise.all([
    prisma.doctorService.findUnique({
      where: {
        doctorId_serviceId: {
          doctorId: slot.session.doctorId,
          serviceId: TEST_DATA.serviceId,
        },
      },
    }),
    prisma.doctorConsultationType.findUnique({
      where: {
        doctorId_consultationTypeId: {
          doctorId: slot.session.doctorId,
          consultationTypeId: TEST_DATA.consultationTypeId,
        },
      },
    }),
    prisma.service.findUnique({
      where: { id: TEST_DATA.serviceId },
    }),
    prisma.consultationType.findUnique({
      where: { id: TEST_DATA.consultationTypeId },
    }),
  ]);

  if (
    !doctorService ||
    !doctorConsultationType ||
    !service?.isActive ||
    !consultationType?.isActive
  ) {
    throw new Error('The selected service or consultation type is not available for this doctor.');
  }

  for (const patient of TEST_DATA.patients) {
    const overlap = await prisma.appointment.findFirst({
      where: {
        patientId: patient.patientId,
        status: { in: ['Pending', 'Confirmed', 'Rescheduled'] },
        lastTimeSlot: {
          is: {
            startsAt: { lt: slot.endsAt },
            endsAt: { gt: slot.startsAt },
          },
        },
      },
      select: { id: true, reference: true },
    });

    if (overlap) {
      throw new Error(
        `Patient ${patient.patientId} already has an overlapping appointment (${overlap.reference}). Choose another test slot.`,
      );
    }
  }

  const availabilityBlock = await prisma.availabilityBlock.findFirst({
    where: {
      doctorId: slot.session.doctorId,
      AND: [
        {
          OR: [{ clinicId: null }, { clinicId: slot.session.clinicId }],
        },
        {
          startsAt: { lt: slot.endsAt },
          endsAt: { gt: slot.startsAt },
        },
      ],
    },
    select: { id: true },
  });

  if (availabilityBlock) {
    throw new Error('The selected slot falls within a blocked period.');
  }

  return { slot, service, consultationType };
}

async function cleanUpCreatedBookings(appointmentIds) {
  if (appointmentIds.length === 0) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.appointmentStatusHistory.deleteMany({
      where: { appointmentId: { in: appointmentIds } },
    });

    await tx.slotAllocation.deleteMany({
      where: { appointmentId: { in: appointmentIds } },
    });

    await tx.appointment.deleteMany({
      where: { id: { in: appointmentIds } },
    });
  });

  console.log(`Cleaned up ${appointmentIds.length} test appointment(s).`);
}

async function main() {
  console.log('ChronoCare MySQL booking concurrency test');
  console.log('Database: chronocare_booking_test');
  console.log('');

  const { slot, service, consultationType } = await validateTestData();

  console.log('Test data validated.');
  console.log(`Patients: ${TEST_DATA.patients.map((p) => p.patientId).join(', ')}`);
  console.log(`Time slot: ${slot.id}`);
  console.log(`Starts at: ${slot.startsAt.toISOString()}`);
  console.log(`Service: ${service.name} (${service.id})`);
  console.log(`Consultation type: ${consultationType.name} (${consultationType.id})`);
  console.log('');

  console.log('Starting both booking attempts simultaneously...');

  const results = await Promise.allSettled(
    TEST_DATA.patients.map((patient) =>
      bookingService.createPendingBooking({
        ...patient,
        timeSlotId: TEST_DATA.timeSlotId,
        serviceId: TEST_DATA.serviceId,
        consultationTypeId: TEST_DATA.consultationTypeId,
        reason: 'Automated MySQL concurrency test.',
      }),
    ),
  );

  const successfulBookings = results
    .map((result, index) => ({ result, index }))
    .filter(({ result }) => result.status === 'fulfilled');

  const failedBookings = results
    .map((result, index) => ({ result, index }))
    .filter(({ result }) => result.status === 'rejected');

  const createdAppointmentIds = successfulBookings.map(({ result }) => result.value.id);

  console.log('\nBooking results:');

  results.forEach((result, index) => {
    const patientId = TEST_DATA.patients[index].patientId;

    if (result.status === 'fulfilled') {
      console.log(`Patient ${patientId}: SUCCESS - ${result.value.reference}`);
    } else {
      console.log(`Patient ${patientId}: FAILED - ${result.reason.code || result.reason.message}`);
    }
  });

  try {
    const exactlyOneSucceeded = successfulBookings.length === 1;
    const exactlyOneFailed = failedBookings.length === 1;
    const correctFailure =
      exactlyOneFailed && failedBookings[0].result.reason.code === 'SLOT_TAKEN';

    if (exactlyOneSucceeded && correctFailure) {
      console.log('\nPASS: Exactly one patient booked the slot.');
      console.log('PASS: The other patient received SLOT_TAKEN.');
    } else {
      console.error('\nFAIL: The concurrency test did not produce the expected result.');
      console.error(`Successful bookings: ${successfulBookings.length}`);
      console.error(`Failed bookings: ${failedBookings.length}`);

      if (exactlyOneFailed) {
        console.error(`Failure code: ${failedBookings[0].result.reason.code || 'UNKNOWN'}`);
        console.error(`Failure message: ${failedBookings[0].result.reason.message}`);
      }

      process.exitCode = 1;
    }
  } finally {
    await cleanUpCreatedBookings(createdAppointmentIds);
  }
}

main()
  .catch((error) => {
    console.error('\nMySQL concurrency test could not complete:');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
