'use strict';

const path = require('node:path');
const crypto = require('node:crypto');

require('dotenv').config({
  path: path.join(__dirname, '../../.env'),
  quiet: true,
});

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not configured.');
}

const databaseUrl = new URL(process.env.DATABASE_URL);
databaseUrl.pathname = '/chronocare_load_test_test';
process.env.DATABASE_URL = databaseUrl.toString();

if (!databaseUrl.pathname.endsWith('_test')) {
  throw new Error('Refusing to use a database without the _test suffix.');
}

const {
  prisma,
  createPatient,
  createBookingFixture,
} = require('../integration/helpers');

const { createSession } = require('../../src/lib/session');

const BATCH_SIZE = 10;
const USER_COUNT = 300;
const SLOT_COUNT = 400;
const MINUTES_PER_SLOT = 15;

async function inBatches(items, callback) {
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    await Promise.all(items.slice(i, i + BATCH_SIZE).map(callback));
    process.stdout.write(
      `\rPrepared ${Math.min(i + BATCH_SIZE, items.length)} / ${items.length}`,
    );
  }
  process.stdout.write('\n');
}

async function main() {
  console.log('ChronoCare CC-98 fixture preparation');
  console.log('Database:', databaseUrl.pathname.slice(1));

  const fixture = await createBookingFixture();

  const firstStart = new Date(Date.now() + 24 * 60 * 60 * 1000);
  firstStart.setUTCSeconds(0, 0);

  const finalEnd = new Date(
    firstStart.getTime() + SLOT_COUNT * MINUTES_PER_SLOT * 60 * 1000,
  );

  await prisma.timeSlot.deleteMany({
    where: { sessionId: fixture.session.id },
  });

  await prisma.session.update({
    where: { id: fixture.session.id },
    data: { startsAt: firstStart, endsAt: finalEnd },
  });

  const slotData = Array.from({ length: SLOT_COUNT }, (_, i) => {
    const startsAt = new Date(
      firstStart.getTime() + i * MINUTES_PER_SLOT * 60 * 1000,
    );

    return {
      sessionId: fixture.session.id,
      startsAt,
      endsAt: new Date(
        startsAt.getTime() + MINUTES_PER_SLOT * 60 * 1000,
      ),
    };
  });

  await prisma.timeSlot.createMany({ data: slotData });

  const slots = await prisma.timeSlot.findMany({
    where: { sessionId: fixture.session.id },
    orderBy: { startsAt: 'asc' },
    select: { id: true },
  });

  if (slots.length !== SLOT_COUNT) {
    throw new Error(`Expected ${SLOT_COUNT} slots, found ${slots.length}.`);
  }

  console.log('Created', slots.length, 'appointment slots.');

  const patients = new Array(USER_COUNT);

  await inBatches(
    Array.from({ length: USER_COUNT }, (_, i) => i),
    async (i) => {
      patients[i] = await createPatient();
    },
  );

  console.log('Created', patients.length, 'test patients.');

  const cookies = new Array(USER_COUNT);

  await inBatches(
    Array.from({ length: USER_COUNT }, (_, i) => i),
    async (i) => {
      cookies[i] = await createSession(prisma, {
        userId: patients[i].id,
        ip: '127.0.0.1',
        userAgent: 'ChronoCare CC-98 k6 performance test',
      });
    },
  );

  console.log('Created', cookies.length, 'authenticated sessions.');

  const rescheduleFixtures = [];
  const cancellationFixtures = [];

  for (let i = 0; i < 100; i += 1) {
    const patient = patients[100 + i];
    const slot = slots[100 + i];

    const appointment = await prisma.appointment.create({
      data: {
        reference: `CC98-R-${crypto.randomBytes(8).toString('hex')}`,
        patientId: patient.patient.id,
        timeSlotId: slot.id,
        serviceId: fixture.service.id,
        consultationTypeId: fixture.consultationType.id,
        status: 'Confirmed',
        confirmedAt: new Date(),
        serviceNameSnapshot: fixture.service.name,
        feeSnapshot: '2500.00',
      },
    });

    await prisma.slotAllocation.create({
      data: {
        appointmentId: appointment.id,
        timeSlotId: slot.id,
      },
    });

    rescheduleFixtures.push({
      cookie: cookies[100 + i],
      appointmentId: appointment.id,
      newTimeSlotId: slots[200 + i].id,
    });
  }

  console.log('Prepared 100 rescheduling appointments.');

  for (let i = 0; i < 100; i += 1) {
    const patient = patients[200 + i];
    const slot = slots[300 + i];

    const appointment = await prisma.appointment.create({
      data: {
        reference: `CC98-C-${crypto.randomBytes(8).toString('hex')}`,
        patientId: patient.patient.id,
        timeSlotId: slot.id,
        serviceId: fixture.service.id,
        consultationTypeId: fixture.consultationType.id,
        status: 'Confirmed',
        confirmedAt: new Date(),
        serviceNameSnapshot: fixture.service.name,
        feeSnapshot: '2500.00',
      },
    });

    await prisma.slotAllocation.create({
      data: {
        appointmentId: appointment.id,
        timeSlotId: slot.id,
      },
    });

    cancellationFixtures.push({
      cookie: cookies[200 + i],
      appointmentId: appointment.id,
    });
  }

  console.log('Prepared 100 cancellation appointments.');

  const output = {
    generatedAt: new Date().toISOString(),
    baseUrl: 'http://localhost:4000',
    search: {
      endpoint: '/api/doctors?limit=20',
    },
    booking: Array.from({ length: 100 }, (_, i) => ({
      cookie: cookies[i],
      timeSlotId: slots[i].id,
      serviceId: fixture.service.id,
      consultationTypeId: fixture.consultationType.id,
    })),
    reschedule: rescheduleFixtures,
    cancel: cancellationFixtures,
  };

  const fs = require('node:fs');
  const outputDirectory = path.join(__dirname, '../../../performance-test-data');

  fs.mkdirSync(outputDirectory, { recursive: true });

  const outputPath = path.join(outputDirectory, 'fixtures.json');

  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), {
    mode: 0o600,
  });

  console.log('\nFixture preparation completed successfully.');
  console.log('Patients:', patients.length);
  console.log('Sessions:', cookies.length);
  console.log('Slots:', slots.length);
  console.log('Booking fixtures:', output.booking.length);
  console.log('Rescheduling fixtures:', output.reschedule.length);
  console.log('Cancellation fixtures:', output.cancel.length);
  console.log('Private fixture file:', outputPath);
}

main()
  .catch((error) => {
    console.error('\nFixture preparation failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
