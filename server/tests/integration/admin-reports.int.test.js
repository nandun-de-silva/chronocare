// Administrator reports against real MySQL (CC-56, UC-45; FR-RPT-04 to 07).
// Checks that the aggregated SQL runs on MySQL 8 and counts the right rows: booked means
// confirmed (a Pending hold is not counted), the period is the Sri Lanka appointment date,
// and the clinic filter works. Uses its own clinic and a week in 2098, so other tests'
// data does not change the figures.
const { prisma, createPatient, tag } = require('./helpers');

const { generate } = require('../../src/services/admin-reports.service');
const { parseColomboDateTime } = require('../../src/utils/colombo-time');

afterAll(() => prisma.$disconnect());

test('TC-RPT-04 TC-RPT-05 TC-RPT-06 TC-RPT-07 appointment, cancellation, clinic and service reports count the right appointments', async () => {
  const t = tag();
  const service = await prisma.service.findFirstOrThrow({ where: { isActive: true } });
  const type = await prisma.consultationType.findFirstOrThrow({ where: { isActive: true } });
  const clinic = await prisma.clinic.create({
    data: {
      name: `CC56 Clinic ${t}`,
      address: '1 Test Street',
      city: 'Matara',
      phoneNumber: '0412345678',
      email: `clinic.${t}@cc56.test`,
    },
  });
  const doctorUser = await prisma.user.create({
    data: {
      roleId: (await prisma.role.findUniqueOrThrow({ where: { code: 'DOCTOR' } })).id,
      fullName: `CC56 Doctor ${t}`,
      email: `doctor.${t}@cc56.test`,
      emailVerifiedAt: new Date(),
      doctor: {
        create: {
          specialisationId: service.specialisationId,
          slmcNumber: `CC56-${t}`,
          mobileNumber: '0711234567',
        },
      },
    },
    include: { doctor: true },
  });
  const doctorId = doctorUser.doctor.id;
  const patient = await createPatient();

  // 2098-06-01 and 2098-06-02, Sri Lanka time. 00:15 on the 2nd is 18:45 UTC on the 1st,
  // so it only lands on the 2nd if the report uses the Sri Lanka date.
  let n = 0;
  async function appointment(date, time, status, extra = {}) {
    n += 1;
    const startsAt = parseColomboDateTime(date, time);
    const endsAt = new Date(startsAt.getTime() + 15 * 60000);
    const session = await prisma.session.create({
      data: { doctorId, clinicId: clinic.id, startsAt, endsAt, slotLength: 15 },
    });
    const slot = await prisma.timeSlot.create({
      data: { sessionId: session.id, startsAt, endsAt },
    });
    return prisma.appointment.create({
      data: {
        reference: `CC56-${t}-${n}`,
        patientId: patient.patient.id,
        timeSlotId: slot.id,
        serviceId: service.id,
        consultationTypeId: type.id,
        status,
        serviceNameSnapshot: service.name,
        feeSnapshot: '2500.00',
        ...extra,
      },
    });
  }
  const confirmed = { confirmedAt: new Date() };
  await appointment('2098-06-01', '09:00', 'Confirmed', confirmed);
  await appointment('2098-06-01', '09:30', 'Completed', confirmed);
  await appointment('2098-06-02', '00:15', 'Cancelled', {
    ...confirmed,
    cancellationSource: 'PATIENT',
    cancelledAt: new Date(),
  });
  await appointment('2098-06-02', '10:00', 'Cancelled', {
    ...confirmed,
    cancellationSource: 'ADMIN',
    cancelledAt: new Date(),
  });
  // Never confirmed (an expired hold): not booked, not counted.
  await appointment('2098-06-02', '11:00', 'Cancelled', {
    cancellationSource: 'SYSTEM',
    cancelledAt: new Date(),
  });

  const filters = { from: '2098-06-01', to: '2098-06-02', clinicId: clinic.id };

  const activity = await generate('appointments', filters);
  expect(activity.totals).toEqual({
    booked: 4,
    Confirmed: 1,
    Rescheduled: 0,
    Cancelled: 2,
    Completed: 1,
  });
  expect(activity.trend).toEqual([
    { label: '2098-06-01', value: 2 },
    { label: '2098-06-02', value: 2 },
  ]);
  expect(activity.byDoctor).toEqual([
    expect.objectContaining({ id: doctorId, name: `Dr CC56 Doctor ${t}`, booked: 4 }),
  ]);

  const cancelled = await generate('cancellations', filters);
  expect(cancelled.totals).toEqual({
    booked: 4,
    cancelled: 2,
    rate: 50,
    byPatient: { count: 1, rate: 25 },
    byClinic: { count: 1, rate: 25 },
  });

  const clinics = await generate('clinics', filters);
  expect(clinics.clinics).toEqual([
    { id: clinic.id, name: clinic.name, booked: 4, cancelled: 2, completed: 1 },
  ]);

  const services = await generate('services', filters);
  expect(services.services).toEqual([
    expect.objectContaining({ id: service.id, booked: 4, completed: 1 }),
  ]);

  // 2098-06-01 is a Sunday (the end of the week starting Monday 26 May) and the 2nd is a
  // Monday, so grouping by week gives two weeks.
  const weekly = await generate('appointments', { ...filters, groupBy: 'week' });
  expect(weekly.trend.map((x) => x.value)).toEqual([2, 2]);
});

test('TC-RPT-08 user activity runs on MySQL and returns totals only', async () => {
  const report = await generate('users', {
    from: '2026-01-01',
    to: '2026-12-31',
    groupBy: 'month',
  });
  expect(report.trend).toHaveLength(12);
  expect(Object.keys(report.totals)).toEqual(['newPatients', 'logins', 'failedLogins']);
  expect(typeof report.activeUsersByRole.PATIENT).toBe('number');
});

// CC-63: a patient with a name, email, NIC and reason that appear nowhere else. None of the
// five reports, on real MySQL, may show any of them (FR-RPT-09, PRV-05).
test('TC-RPT-09 TC-PRV-05 none of the five reports shows who the patient is', async () => {
  const t = tag();
  const service = await prisma.service.findFirstOrThrow({ where: { isActive: true } });
  const type = await prisma.consultationType.findFirstOrThrow({ where: { isActive: true } });
  const clinic = await prisma.clinic.create({
    data: {
      name: `CC63 Clinic ${t}`,
      address: '1 Test Street',
      city: 'Matara',
      phoneNumber: '0412345678',
      email: `clinic.${t}@cc63.test`,
    },
  });
  const doctorUser = await prisma.user.create({
    data: {
      roleId: (await prisma.role.findUniqueOrThrow({ where: { code: 'DOCTOR' } })).id,
      fullName: `CC63 Doctor ${t}`,
      email: `doctor.${t}@cc63.test`,
      emailVerifiedAt: new Date(),
      doctor: {
        create: {
          specialisationId: service.specialisationId,
          slmcNumber: `CC63-${t}`,
          mobileNumber: '0711234567',
        },
      },
    },
    include: { doctor: true },
  });
  const patient = await createPatient({ email: `privacy.${t}@cc63.test` });
  await prisma.user.update({
    where: { id: patient.id },
    data: { fullName: `Privacy Patient ${t}` },
  });
  const reason = `Private reason ${t}`;

  const statuses = ['Confirmed', 'Completed', 'Cancelled'];
  for (const [i, status] of statuses.entries()) {
    const startsAt = parseColomboDateTime('2097-03-03', `0${9 + i}:00`.slice(-5));
    const endsAt = new Date(startsAt.getTime() + 15 * 60000);
    const session = await prisma.session.create({
      data: {
        doctorId: doctorUser.doctor.id,
        clinicId: clinic.id,
        startsAt,
        endsAt,
        slotLength: 15,
      },
    });
    const slot = await prisma.timeSlot.create({
      data: { sessionId: session.id, startsAt, endsAt },
    });
    await prisma.appointment.create({
      data: {
        reference: `CC63-${t}-${i}`,
        patientId: patient.patient.id,
        timeSlotId: slot.id,
        serviceId: service.id,
        consultationTypeId: type.id,
        status,
        serviceNameSnapshot: service.name,
        feeSnapshot: '2500.00',
        reason,
        confirmedAt: new Date(),
        ...(status === 'Cancelled'
          ? { cancellationSource: 'PATIENT', cancelledAt: new Date() }
          : {}),
      },
    });
  }

  const filters = { from: '2097-03-01', to: '2097-03-31', clinicId: clinic.id };
  const identity = [
    `Privacy Patient ${t}`,
    `privacy.${t}@cc63.test`,
    patient.patient.nicNumber,
    reason,
  ];

  const activity = await generate('appointments', filters);
  expect(activity.totals.booked).toBe(3); // the planted appointments are really counted

  for (const reportType of ['appointments', 'cancellations', 'clinics', 'services', 'users']) {
    const text = JSON.stringify(await generate(reportType, filters));
    for (const value of identity) expect(text).not.toContain(value);
  }
});
