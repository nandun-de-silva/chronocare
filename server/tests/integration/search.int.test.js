// Search, doctor profile, patient profile and dashboard against real MySQL (CC-97; CC-36
// A.4, level A). The mocked tests in search.test.js only show that the code asks Prisma the
// right question; these show that MySQL gives the right answer.
// Each test makes its own clinic, specialisation, service, consultation type and doctor with
// a unique tag, so the seeded data and other test files never change the results.
// Dates: every slot is on a Sri Lanka date counted from today, and the date tests run once
// for each of the next 7 days, so every weekday is covered whatever day the tests run on.
// Search does not check clinic opening hours, so a closed day (Sunday) cannot break them.
const { prisma, tag, createPatient } = require('./helpers');

const { searchDoctors, searchServices } = require('../../src/services/search.service');
const { doctorSearchQuery, serviceSearchQuery } = require('../../src/schemas/search.schema');
const { doctorCatalogService } = require('../../src/services/doctor-catalog.service');
const { createPendingBooking } = require('../../src/services/booking.service');
const { getDashboard } = require('../../src/services/patient-dashboard.service');
const {
  formatColomboDate,
  getColomboWeekday,
  parseColomboDateTime,
} = require('../../src/utils/colombo-time');

afterAll(() => prisma.$disconnect());

const DAY = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// The Sri Lanka date `days` from today, as YYYY-MM-DD.
const colomboDate = (days) => formatColomboDate(new Date(Date.now() + days * DAY));

// The search the API would run for these query-string values.
const findDoctors = (query) => searchDoctors(doctorSearchQuery.parse({ limit: '100', ...query }));
const findServices = (query) =>
  searchServices(serviceSearchQuery.parse({ limit: '100', ...query }));
const ids = (result) => result.data.map((item) => item.id);

async function roleId(code) {
  return (await prisma.role.findUniqueOrThrow({ where: { code } })).id;
}

// A clinic, specialisation, service and consultation type of the test's own.
async function createCatalog(t = tag()) {
  const specialisation = await prisma.specialisation.create({
    data: { name: `CC97 Speciality ${t}` },
  });
  const [clinic, service, type] = await Promise.all([
    prisma.clinic.create({
      data: {
        name: `CC97 Clinic ${t}`,
        address: '1 Test Road',
        city: 'Colombo',
        phoneNumber: '0112345678',
        email: `clinic.${t}@cc97.test`,
      },
    }),
    prisma.service.create({
      data: {
        specialisationId: specialisation.id,
        name: `CC97 Heart Check ${t}`,
        description: 'Test service',
        usualDuration: 15,
      },
    }),
    prisma.consultationType.create({ data: { name: `CC97 Type ${t}` } }),
  ]);
  return { t, specialisation, clinic, service, type };
}

// A doctor at the clinic, offering the service and the consultation type.
async function createDoctor(catalog, name = `CC97 Doctor ${tag()}`) {
  const t = tag();
  const user = await prisma.user.create({
    data: {
      roleId: await roleId('DOCTOR'),
      fullName: name,
      email: `doctor.${t}@cc97.test`,
      emailVerifiedAt: new Date(),
      doctor: {
        create: {
          specialisationId: catalog.specialisation.id,
          slmcNumber: `CC97-${t}`,
          mobileNumber: '0711234567',
          consultationFee: '2500.00',
          clinics: { create: { clinicId: catalog.clinic.id } },
          services: { create: { serviceId: catalog.service.id } },
          consultationTypes: { create: { consultationTypeId: catalog.type.id } },
        },
      },
    },
    include: { doctor: true },
  });
  return { ...user.doctor, user };
}

// One session with one 15-minute slot at a Sri Lanka date and time.
async function createSlot(doctor, clinic, date, hhmm = '09:00') {
  const startsAt = parseColomboDateTime(date, hhmm);
  const endsAt = new Date(startsAt.getTime() + 15 * 60 * 1000);
  const session = await prisma.session.create({
    data: {
      doctorId: doctor.id,
      clinicId: clinic.id,
      startsAt,
      endsAt,
      slotLength: 15,
      timeSlots: { create: { startsAt, endsAt } },
    },
    include: { timeSlots: true },
  });
  return session.timeSlots[0];
}

function book(user, slot, catalog) {
  return createPendingBooking({
    patientId: user.patient.id,
    userId: user.id,
    timeSlotId: slot.id,
    serviceId: catalog.service.id,
    consultationTypeId: catalog.type.id,
    reason: 'CC-97 real-MySQL search test.',
  });
}

describe('TC-SRCH-01 the directory', () => {
  test('TC-SRCH-01 lists active doctors and services, and not inactive ones', async () => {
    const catalog = await createCatalog();
    const active = await createDoctor(catalog, `CC97 Directory ${catalog.t} Active`);
    const inactive = await createDoctor(catalog, `CC97 Directory ${catalog.t} Inactive`);
    await prisma.doctor.update({ where: { id: inactive.id }, data: { isActive: false } });

    const doctors = await findDoctors({ name: `CC97 Directory ${catalog.t}` });
    expect(ids(doctors)).toEqual([active.id]);

    // With no filters at all, the active doctor is in the directory (on some page).
    const all = await findDoctors({});
    const pages = all.pagination.totalPages;
    const everyone = [...ids(all)];
    for (let p = 2; p <= pages; p += 1)
      everyone.push(...ids(await findDoctors({ page: String(p) })));
    expect(everyone).toContain(active.id);
    expect(everyone).not.toContain(inactive.id);

    const services = await findServices({ specialisationId: String(catalog.specialisation.id) });
    expect(ids(services)).toEqual([catalog.service.id]);
  });
});

describe('TC-SRCH-02 TC-SRCH-04 TC-SRCH-06 filters', () => {
  test('TC-SRCH-02 TC-SRCH-04 TC-SRCH-06 specialisation, clinic and consultation type each find only matching doctors', async () => {
    const a = await createCatalog();
    const b = await createCatalog();
    const doctorA = await createDoctor(a);
    const doctorB = await createDoctor(b);

    expect(ids(await findDoctors({ specialisationId: String(a.specialisation.id) }))).toEqual([
      doctorA.id,
    ]);
    expect(ids(await findDoctors({ clinicId: String(b.clinic.id) }))).toEqual([doctorB.id]);
    expect(ids(await findDoctors({ consultationTypeId: String(a.type.id) }))).toEqual([doctorA.id]);

    // Filters combine (FR-SRCH-07): A's specialisation with B's clinic matches nobody.
    const none = await findDoctors({
      specialisationId: String(a.specialisation.id),
      clinicId: String(b.clinic.id),
    });
    expect(none.data).toEqual([]);
    expect(none.pagination.totalItems).toBe(0);
  });
});

describe('TC-SRCH-03 service names', () => {
  test('TC-SRCH-03 finds a service by part of its name in any letter case', async () => {
    const catalog = await createCatalog();
    const part = `heart CHECK ${catalog.t.toUpperCase()}`;
    expect(ids(await findServices({ name: part }))).toEqual([catalog.service.id]);
    expect(ids(await findServices({ name: `art check ${catalog.t}` }))).toEqual([
      catalog.service.id,
    ]);
    // "%" and "_" are plain characters, not wildcards.
    expect((await findServices({ name: `Heart%${catalog.t}` })).data).toEqual([]);
    expect((await findServices({ name: `Heart_Check ${catalog.t}` })).data).toEqual([]);
  });
});

describe('TC-SRCH-05 available dates (Sri Lanka dates)', () => {
  // Day 1 to day 7 from today: one run per weekday.
  test.each([1, 2, 3, 4, 5, 6, 7])(
    'TC-SRCH-05 a slot %i day(s) from today is found on its own date only',
    async (days) => {
      const date = colomboDate(days);
      const weekday = WEEKDAYS[getColomboWeekday(parseColomboDateTime(date, '12:00'))];
      const catalog = await createCatalog();
      const doctor = await createDoctor(catalog);
      await createSlot(doctor, catalog.clinic, date);
      const mine = { clinicId: String(catalog.clinic.id) };

      const onDate = await findDoctors({ ...mine, availableFrom: date, availableTo: date });
      expect({ weekday, found: ids(onDate) }).toEqual({ weekday, found: [doctor.id] });
      expect(onDate.data[0].nextAvailableSlot.startsAt).toEqual(
        parseColomboDateTime(date, '09:00'),
      );

      const dayBefore = colomboDate(days - 1);
      const dayAfter = colomboDate(days + 1);
      expect((await findDoctors({ ...mine, availableFrom: dayAfter })).data).toEqual([]);
      expect(
        (await findDoctors({ ...mine, availableFrom: dayBefore, availableTo: dayBefore })).data,
      ).toEqual([]);
    },
  );

  test('TC-SRCH-05 a slot just after midnight in Sri Lanka belongs to that Sri Lanka date', async () => {
    // 00:10 in Colombo is 18:40 UTC on the day before, so a UTC date would put it on the
    // wrong day.
    const date = colomboDate(3);
    const catalog = await createCatalog();
    const doctor = await createDoctor(catalog);
    await createSlot(doctor, catalog.clinic, date, '00:10');
    const mine = { clinicId: String(catalog.clinic.id) };

    expect(ids(await findDoctors({ ...mine, availableFrom: date, availableTo: date }))).toEqual([
      doctor.id,
    ]);
    const before = colomboDate(2);
    expect(
      (await findDoctors({ ...mine, availableFrom: before, availableTo: before })).data,
    ).toEqual([]);
  });
});

describe('TC-SRCH-12 deactivated doctors, services and clinics', () => {
  test('TC-SRCH-12 a deactivated doctor leaves search, and the profile says so', async () => {
    const catalog = await createCatalog();
    const doctor = await createDoctor(catalog);
    const mine = { clinicId: String(catalog.clinic.id) };
    expect(ids(await findDoctors(mine))).toEqual([doctor.id]);

    await prisma.doctor.update({ where: { id: doctor.id }, data: { isActive: false } });
    expect((await findDoctors(mine)).data).toEqual([]);
    await expect(doctorCatalogService.getDoctorById(doctor.id)).rejects.toMatchObject({
      code: 'DOCTOR_NOT_AVAILABLE',
    });
  });

  test('TC-SRCH-12 a deactivated service leaves service search and no longer finds its doctors', async () => {
    const catalog = await createCatalog();
    const doctor = await createDoctor(catalog);
    const byService = { serviceId: String(catalog.service.id) };
    expect(ids(await findDoctors(byService))).toEqual([doctor.id]);

    await prisma.service.update({ where: { id: catalog.service.id }, data: { isActive: false } });
    expect((await findServices({ name: catalog.service.name })).data).toEqual([]);
    expect((await findDoctors(byService)).data).toEqual([]);
  });

  test('TC-SRCH-12 a deactivated clinic, and its free times, leave search', async () => {
    const catalog = await createCatalog();
    const doctor = await createDoctor(catalog);
    const date = colomboDate(2);
    await createSlot(doctor, catalog.clinic, date);
    const name = { name: doctor.user.fullName };
    expect(ids(await findDoctors(name))).toEqual([doctor.id]);

    await prisma.clinic.update({ where: { id: catalog.clinic.id }, data: { isActive: false } });
    // The doctor's only clinic is inactive, so the doctor is not listed at all.
    expect((await findDoctors(name)).data).toEqual([]);
    expect((await findDoctors({ ...name, availableFrom: date, availableTo: date })).data).toEqual(
      [],
    );
  });
});

describe('TC-SRCH-13 booked slots', () => {
  test('TC-SRCH-13 a booked slot leaves search and the profile, and a free one stays', async () => {
    const catalog = await createCatalog();
    const doctor = await createDoctor(catalog);
    const date = colomboDate(2);
    const booked = await createSlot(doctor, catalog.clinic, date, '09:00');
    const free = await createSlot(doctor, catalog.clinic, date, '10:00');
    const patient = await createPatient();
    const mine = { clinicId: String(catalog.clinic.id), availableFrom: date, availableTo: date };

    expect((await findDoctors(mine)).data[0].nextAvailableSlot.id).toBe(booked.id);
    await book(patient, booked, catalog);

    expect((await findDoctors(mine)).data[0].nextAvailableSlot.id).toBe(free.id);
    const slots = await doctorCatalogService.listAvailableSlots({
      doctorId: doctor.id,
      from: date,
      to: date,
    });
    expect(slots.map((s) => s.id)).toEqual([free.id]);

    await book(await createPatient(), free, catalog);
    expect((await findDoctors(mine)).data).toEqual([]);
    expect(
      await doctorCatalogService.listAvailableSlots({ doctorId: doctor.id, from: date, to: date }),
    ).toEqual([]);
  });
});

describe('TC-PPROF-01 one profile per patient', () => {
  test('TC-PPROF-01 MySQL refuses a second patient profile for the same account', async () => {
    const user = await createPatient();
    await expect(
      prisma.patient.create({ data: { userId: user.id, mobileNumber: '0779999999' } }),
    ).rejects.toMatchObject({ code: 'P2002' });
    expect(await prisma.patient.count({ where: { userId: user.id } })).toBe(1);
  });
});

describe('TC-PDASH-02 upcoming appointments', () => {
  test('TC-PDASH-02 the dashboard lists upcoming appointments soonest first', async () => {
    const catalog = await createCatalog();
    const doctor = await createDoctor(catalog);
    const patient = await createPatient();
    // Booked out of order on purpose: day 4, day 2, then day 3.
    const later = await book(
      patient,
      await createSlot(doctor, catalog.clinic, colomboDate(4)),
      catalog,
    );
    const soonest = await book(
      patient,
      await createSlot(doctor, catalog.clinic, colomboDate(2)),
      catalog,
    );
    const middle = await book(
      patient,
      await createSlot(doctor, catalog.clinic, colomboDate(3)),
      catalog,
    );

    const dashboard = await getDashboard({ userId: patient.id, patientId: patient.patient.id });
    expect(dashboard.upcoming.map((a) => a.id)).toEqual([soonest.id, middle.id, later.id]);
  });
});
