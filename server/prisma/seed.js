const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const BATCH_SIZE = 1000;

const firstNames = [
  'Amara',
  'Kavindu',
  'Nethmi',
  'Dilan',
  'Ishara',
  'Ravindu',
  'Tharushi',
  'Kasun',
  'Dinuka',
  'Sewmi',
  'Ashen',
  'Piumi',
  'Malith',
  'Sachini',
  'Chamod',
  'Hansini',
  'Pasindu',
  'Navodi',
  'Akila',
  'Imesha',
];

const lastNames = [
  'Perera',
  'Silva',
  'Fernando',
  'Jayasinghe',
  'De Silva',
  'Bandara',
  'Senanayake',
  'Wickramasinghe',
  'Gunawardena',
  'Herath',
  'Wijesinghe',
  'Karunaratne',
  'Abeysekara',
  'Dissanayake',
  'Rajapaksha',
  'Ekanayake',
  'Samarasinghe',
  'Peiris',
  'Amarasinghe',
  'Mendis',
];

const clinicDefinitions = [
  {
    name: 'ChronoCare Colombo Central',
    address: '100 Fictional Avenue',
    city: 'Colombo',
    phoneNumber: '+94110000001',
    email: 'colombo.central@chronocare.test',
  },
  {
    name: 'ChronoCare Kandy Medical Centre',
    address: '25 Sample Road',
    city: 'Kandy',
    phoneNumber: '+94810000002',
    email: 'kandy@chronocare.test',
  },
  {
    name: 'ChronoCare Galle Clinic',
    address: '50 Example Street',
    city: 'Galle',
    phoneNumber: '+94910000003',
    email: 'galle@chronocare.test',
  },
  {
    name: 'ChronoCare Kurunegala Clinic',
    address: '75 Test Lane',
    city: 'Kurunegala',
    phoneNumber: '+94370000004',
    email: 'kurunegala@chronocare.test',
  },
  {
    name: 'ChronoCare Jaffna Medical Centre',
    address: '15 Demo Road',
    city: 'Jaffna',
    phoneNumber: '+94210000005',
    email: 'jaffna@chronocare.test',
  },
];

const specialisationNames = [
  'Cardiology',
  'Dermatology',
  'General Medicine',
  'Paediatrics',
  'Orthopaedics',
];

const serviceDefinitions = [
  { name: 'General Consultation', specialisation: 2, duration: 30 },
  { name: 'Follow-up Consultation', specialisation: 2, duration: 30 },
  { name: 'Heart Assessment', specialisation: 0, duration: 30 },
  { name: 'ECG Consultation', specialisation: 0, duration: 30 },
  { name: 'Skin Assessment', specialisation: 1, duration: 30 },
  { name: 'Dermatology Follow-up', specialisation: 1, duration: 30 },
  { name: 'Child Health Assessment', specialisation: 3, duration: 30 },
  { name: 'Child Development Review', specialisation: 3, duration: 30 },
  { name: 'Joint Assessment', specialisation: 4, duration: 30 },
  { name: 'Orthopaedic Follow-up', specialisation: 4, duration: 30 },
];

function makeName(index) {
  return `${firstNames[index % firstNames.length]} ${
    lastNames[Math.floor(index / firstNames.length) % lastNames.length]
  }`;
}

function makeEmail(type, index) {
  return `${type}.${String(index + 1).padStart(4, '0')}@chronocare.test`;
}

function makeDate(year, month, day, hour = 9, minute = 0) {
  return new Date(Date.UTC(year, month - 1, day, hour, minute));
}

// Times are stored in UTC. Clinic hours are Sri Lanka time (UTC+5:30),
// so 09:00 in Colombo is stored as 03:30 UTC.
function makeColomboDate(year, month, day, hour, minute = 0) {
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - 330 * 60 * 1000);
}

function addDays(date, days) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function getWeekdays(startDate, count) {
  const dates = [];
  let current = new Date(startDate);

  while (dates.length < count) {
    const weekday = current.getUTCDay();

    if (weekday >= 1 && weekday <= 5) {
      dates.push(new Date(current));
    }

    current = addDays(current, 1);
  }

  return dates;
}

async function createInBatches(model, records) {
  for (let i = 0; i < records.length; i += BATCH_SIZE) {
    await model.createMany({
      data: records.slice(i, i + BATCH_SIZE),
    });
  }
}

async function clearExistingData() {
  console.log('Clearing existing development data...');

  const deletionOrder = [
    'privacyConsent',
    'privacyNotice',
    'auditLog',
    'supportReply',
    'supportRequest',
    'faqEntry',
    'feedback',
    'notification',
    'consultationNote',
    'patientArrival',
    'appointmentStatusHistory',
    'slotAllocation',
    'appointment',
    'timeSlot',
    'availabilityBlock',
    'session',
    'scheduleTemplate',
    'doctorConsultationType',
    'doctorService',
    'doctorClinic',
    'receptionistClinic',
    'clinicOpeningHour',
    'service',
    'consultationType',
    'patient',
    'doctor',
    'userSession',
    'accountToken',
    'mfaRecoveryCode',
    'user',
    'specialisation',
    'clinic',
    'role',
  ];

  for (const modelName of deletionOrder) {
    await prisma[modelName].deleteMany();
  }
}

async function main() {
  // The seed deletes every row first, so it must never run against production.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed: NODE_ENV is production.');
  }

  console.log('Starting ChronoCare seed...');
  await clearExistingData();

  // 1. Roles

  await prisma.role.createMany({
    data: [
      { code: 'PATIENT', name: 'Patient' },
      { code: 'DOCTOR', name: 'Doctor' },
      { code: 'RECEPTIONIST', name: 'Receptionist' },
      { code: 'ADMIN', name: 'Administrator' },
    ],
  });

  const roles = await prisma.role.findMany();
  const roleId = Object.fromEntries(roles.map((role) => [role.code, role.id]));

  // 2. Clinics and opening hours

  await prisma.clinic.createMany({
    data: clinicDefinitions,
  });

  const clinics = await prisma.clinic.findMany({
    orderBy: { id: 'asc' },
  });

  const openingHours = [];

  for (const clinic of clinics) {
    for (let weekday = 0; weekday <= 6; weekday++) {
      openingHours.push({
        clinicId: clinic.id,
        weekday,
        opensAt: weekday === 6 ? '09:00' : '08:00',
        closesAt: weekday === 6 ? '13:00' : '17:00',
        isClosed: weekday === 0,
      });
    }
  }

  await prisma.clinicOpeningHour.createMany({
    data: openingHours,
  });

  // 3. Specialisations and services

  await prisma.specialisation.createMany({
    data: specialisationNames.map((name) => ({
      name,
      description: `Fictional test specialisation: ${name}`,
    })),
  });

  const specialisations = await prisma.specialisation.findMany({
    orderBy: { id: 'asc' },
  });

  await prisma.service.createMany({
    data: serviceDefinitions.map((service) => ({
      name: service.name,
      description: `Fictional development test service: ${service.name}`,
      usualDuration: service.duration,
      specialisationId: specialisations[service.specialisation].id,
    })),
  });

  const services = await prisma.service.findMany({
    orderBy: { id: 'asc' },
  });

  // 4. Consultation types

  await prisma.consultationType.createMany({
    data: [
      {
        name: 'In-person',
        description: 'Consultation at a clinic.',
      },
      {
        name: 'Video',
        description: 'Remote video consultation.',
      },
    ],
  });

  const consultationTypes = await prisma.consultationType.findMany({
    orderBy: { id: 'asc' },
  });

  // 5. Users

  const userRecords = [
    {
      roleId: roleId.ADMIN,
      fullName: 'Test Administrator',
      email: 'admin@chronocare.test',
      passwordHash: null,
      emailVerifiedAt: makeDate(2026, 1, 1),
    },
  ];

  for (let i = 0; i < clinics.length; i++) {
    userRecords.push({
      roleId: roleId.RECEPTIONIST,
      fullName: makeName(i + 200),
      email: makeEmail('receptionist', i),
      passwordHash: null,
      emailVerifiedAt: makeDate(2026, 1, 1),
    });
  }

  for (let i = 0; i < 50; i++) {
    userRecords.push({
      roleId: roleId.DOCTOR,
      fullName: makeName(i + 100),
      email: makeEmail('doctor', i),
      passwordHash: null,
      emailVerifiedAt: makeDate(2026, 1, 1),
    });
  }

  for (let i = 0; i < 1000; i++) {
    userRecords.push({
      roleId: roleId.PATIENT,
      fullName: makeName(i),
      email: makeEmail('patient', i),
      passwordHash: null,
      emailVerifiedAt: makeDate(2026, 1, 1),
    });
  }

  await createInBatches(prisma.user, userRecords);

  const users = await prisma.user.findMany({
    select: { id: true, email: true },
  });

  const userByEmail = new Map(users.map((user) => [user.email, user.id]));

  // 6. Patients

  const patientRecords = [];

  for (let i = 0; i < 1000; i++) {
    patientRecords.push({
      userId: userByEmail.get(makeEmail('patient', i)),
      nicNumber: `TEST-NIC-${String(i + 1).padStart(6, '0')}`,
      mobileNumber: `070${String(i).padStart(7, '0')}`,
      dateOfBirth: makeDate(1970 + (i % 35), (i % 12) + 1, (i % 27) + 1),
      address: `Fictional test address ${i + 1}, Sri Lanka`,
      // Every third patient leaves the optional preferences empty.
      preferredClinicId: i % 3 === 0 ? null : clinics[i % clinics.length].id,
      preferredConsultationTypeId:
        i % 3 === 0 ? null : consultationTypes[i % consultationTypes.length].id,
      preferredContactMethod: i % 3 === 0 ? null : ['EMAIL', 'SMS', 'PHONE'][i % 3],
    });
  }

  await createInBatches(prisma.patient, patientRecords);

  const patients = await prisma.patient.findMany({
    orderBy: { id: 'asc' },
    select: { id: true, userId: true },
  });

  // 7. Doctors

  const doctorRecords = [];

  for (let i = 0; i < 50; i++) {
    doctorRecords.push({
      userId: userByEmail.get(makeEmail('doctor', i)),
      specialisationId: specialisations[i % 5].id,
      slmcNumber: `TEST-SLMC-${String(i + 1).padStart(5, '0')}`,
      mobileNumber: `071${String(i).padStart(7, '0')}`,
      biography: 'Fictional doctor profile for development testing.',
      consultationFee: '2500.00',
    });
  }

  await createInBatches(prisma.doctor, doctorRecords);

  const doctors = await prisma.doctor.findMany({
    orderBy: { id: 'asc' },
  });

  // 8. Doctor-clinic and receptionist-clinic relationships

  const doctorClinicRecords = [];
  const receptionistClinicRecords = [];

  for (let i = 0; i < doctors.length; i++) {
    doctorClinicRecords.push({
      doctorId: doctors[i].id,
      clinicId: clinics[Math.floor(i / 10)].id,
    });
  }

  for (let i = 0; i < clinics.length; i++) {
    receptionistClinicRecords.push({
      userId: userByEmail.get(makeEmail('receptionist', i)),
      clinicId: clinics[i].id,
    });
  }

  await prisma.doctorClinic.createMany({
    data: doctorClinicRecords,
  });

  await prisma.receptionistClinic.createMany({
    data: receptionistClinicRecords,
  });

  // 9. Doctor services and consultation types

  const doctorServiceRecords = [];
  const doctorConsultationRecords = [];

  for (const doctor of doctors) {
    const matchingServices = services.filter(
      (service) => service.specialisationId === doctor.specialisationId,
    );

    for (const service of matchingServices) {
      doctorServiceRecords.push({
        doctorId: doctor.id,
        serviceId: service.id,
      });
    }

    for (const consultationType of consultationTypes) {
      doctorConsultationRecords.push({
        doctorId: doctor.id,
        consultationTypeId: consultationType.id,
      });
    }
  }

  await prisma.doctorService.createMany({
    data: doctorServiceRecords,
  });

  await prisma.doctorConsultationType.createMany({
    data: doctorConsultationRecords,
  });

  // 10. Schedule templates

  const scheduleTemplateRecords = [];

  for (let i = 0; i < doctors.length; i++) {
    const doctor = doctors[i];
    const clinic = clinics[Math.floor(i / 10)];

    for (let weekday = 1; weekday <= 5; weekday++) {
      scheduleTemplateRecords.push({
        doctorId: doctor.id,
        clinicId: clinic.id,
        weekday,
        startsAt: '09:00',
        endsAt: '13:00',
        slotLength: 30,
        validFrom: makeDate(2026, 8, 1),
        validUntil: makeDate(2027, 1, 31),
      });
    }
  }

  await createInBatches(prisma.scheduleTemplate, scheduleTemplateRecords);

  const templates = await prisma.scheduleTemplate.findMany();

  const templateByDoctorWeekday = new Map(
    templates.map((template) => [`${template.doctorId}-${template.weekday}`, template.id]),
  );

  // 11. Sessions and time slots

  const workingDates = getWeekdays(makeDate(2026, 8, 3), 100);

  const sessionRecords = [];

  for (const date of workingDates) {
    const weekday = date.getUTCDay();

    for (let i = 0; i < doctors.length; i++) {
      const doctor = doctors[i];
      const clinic = clinics[Math.floor(i / 10)];

      sessionRecords.push({
        doctorId: doctor.id,
        clinicId: clinic.id,
        scheduleTemplateId: templateByDoctorWeekday.get(`${doctor.id}-${weekday}`),
        startsAt: makeColomboDate(
          date.getUTCFullYear(),
          date.getUTCMonth() + 1,
          date.getUTCDate(),
          9,
        ),
        endsAt: makeColomboDate(
          date.getUTCFullYear(),
          date.getUTCMonth() + 1,
          date.getUTCDate(),
          13,
        ),
        slotLength: 30,
      });
    }
  }

  await createInBatches(prisma.session, sessionRecords);

  const sessions = await prisma.session.findMany({
    orderBy: [{ startsAt: 'asc' }, { doctorId: 'asc' }],
  });

  const timeSlotRecords = [];

  for (const session of sessions) {
    for (let slot = 0; slot < 8; slot++) {
      const startsAt = new Date(session.startsAt.getTime() + slot * 30 * 60 * 1000);

      timeSlotRecords.push({
        sessionId: session.id,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 30 * 60 * 1000),
      });
    }
  }

  await createInBatches(prisma.timeSlot, timeSlotRecords);

  // 12. Appointments

  const now = new Date();

  const availableSlots = await prisma.timeSlot.findMany({
    where: { isActive: true },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    include: {
      session: {
        select: { doctorId: true, clinicId: true },
      },
    },
  });

  if (availableSlots.length < 40000) {
    throw new Error(`Expected at least 40,000 slots; found ${availableSlots.length}.`);
  }

  const appointmentRecords = [];
  const appointmentReferences = [];
  const historyContext = [];

  for (let i = 0; i < 10000; i++) {
    const slot = availableSlots[i * 4];

    const doctor = doctors.find((item) => item.id === slot.session.doctorId);

    const matchingServices = services.filter(
      (service) => service.specialisationId === doctor.specialisationId,
    );

    const service = matchingServices[i % matchingServices.length];

    const patient = patients[i % patients.length];
    const isPast = slot.startsAt < now;

    let status;

    if (isPast) {
      const distribution = i % 100;

      if (distribution < 70) {
        status = 'Completed';
      } else if (distribution < 85) {
        status = 'Cancelled';
      } else {
        status = 'Rescheduled';
      }
    } else {
      status = i % 10 === 0 ? 'Rescheduled' : 'Confirmed';
    }

    const createdAt = addDays(slot.startsAt, -14);
    const confirmedAt = addDays(slot.startsAt, -13);

    let cancelledAt = null;
    let cancellationSource = null;
    let cancelledByUserId = null;
    let cancellationReason = null;

    if (status === 'Cancelled') {
      cancelledAt = addDays(slot.startsAt, -2);

      if (i % 2 === 0) {
        cancellationSource = 'PATIENT';
        cancelledByUserId = patient.userId;
        cancellationReason = 'Fictional patient cancellation.';
      } else {
        cancellationSource = 'RECEPTIONIST';
        const clinicIndex = Math.floor((doctor.id - doctors[0].id) / 10);

        cancelledByUserId = userByEmail.get(makeEmail('receptionist', clinicIndex));

        cancellationReason = 'Fictional clinic cancellation.';
      }
    }

    const reference = `CC-2026-${String(i + 1).padStart(6, '0')}`;

    historyContext.push({
      patientUserId: patient.userId,
      doctorUserId: doctor.userId,
      slot,
      previousSlot: availableSlots[i * 4 + 1],
    });

    appointmentReferences.push(reference);

    appointmentRecords.push({
      reference,
      patientId: patient.id,
      timeSlotId: slot.id,
      serviceId: service.id,
      consultationTypeId: consultationTypes[i % 2].id,
      status,
      serviceNameSnapshot: service.name,
      feeSnapshot: '2500.00',
      reason: 'Fictional appointment reason for testing.',
      confirmedAt,
      cancelledAt,
      cancellationSource,
      cancelledByUserId,
      cancellationReason,
      createdAt,
      updatedAt: now,
    });
  }

  await createInBatches(prisma.appointment, appointmentRecords);

  // Retrieve actual database IDs. Do not assume auto-increment
  // IDs start at 1 after deleting previous seed data.

  const appointmentIdByReference = new Map();

  for (let i = 0; i < appointmentReferences.length; i += BATCH_SIZE) {
    const referenceBatch = appointmentReferences.slice(i, i + BATCH_SIZE);

    const insertedAppointments = await prisma.appointment.findMany({
      where: {
        reference: { in: referenceBatch },
      },
      select: {
        id: true,
        reference: true,
        status: true,
        timeSlotId: true,
        patientId: true,
      },
    });

    for (const appointment of insertedAppointments) {
      appointmentIdByReference.set(appointment.reference, appointment.id);
    }
  }

  if (appointmentIdByReference.size !== 10000) {
    throw new Error(
      `Expected 10,000 inserted appointments; found ${appointmentIdByReference.size}.`,
    );
  }

  // 13. Slot allocations and appointment history

  const allocationRecords = [];
  const historyRecords = [];

  for (let i = 0; i < appointmentRecords.length; i++) {
    const record = appointmentRecords[i];
    const appointmentId = appointmentIdByReference.get(record.reference);

    if (!appointmentId) {
      throw new Error(`Could not find appointment ID for ${record.reference}.`);
    }

    if (record.status === 'Confirmed' || record.status === 'Rescheduled') {
      allocationRecords.push({
        appointmentId,
        timeSlotId: record.timeSlotId,
      });
    }

    const context = historyContext[i];

    // Every booking starts as Confirmed (the Pending hold is not kept for seed data).
    historyRecords.push({
      appointmentId,
      previousStatus: null,
      newStatus: 'Confirmed',
      previousTimeSlotId: null,
      newTimeSlotId: record.status === 'Rescheduled' ? context.previousSlot.id : record.timeSlotId,
      changedByUserId: context.patientUserId,
      reason: 'Fictional booking.',
      changedAt: record.confirmedAt,
    });

    if (record.status === 'Rescheduled') {
      historyRecords.push({
        appointmentId,
        previousStatus: 'Confirmed',
        newStatus: 'Rescheduled',
        previousTimeSlotId: context.previousSlot.id,
        newTimeSlotId: record.timeSlotId,
        changedByUserId: context.patientUserId,
        reason: 'Fictional reschedule by the patient.',
        changedAt: addDays(record.confirmedAt, 3),
      });
    } else if (record.status === 'Cancelled') {
      historyRecords.push({
        appointmentId,
        previousStatus: 'Confirmed',
        newStatus: 'Cancelled',
        previousTimeSlotId: record.timeSlotId,
        newTimeSlotId: null,
        changedByUserId: record.cancelledByUserId,
        reason: record.cancellationReason,
        changedAt: record.cancelledAt,
      });
    } else if (record.status === 'Completed') {
      historyRecords.push({
        appointmentId,
        previousStatus: 'Confirmed',
        newStatus: 'Completed',
        previousTimeSlotId: record.timeSlotId,
        newTimeSlotId: record.timeSlotId,
        changedByUserId: context.doctorUserId,
        reason: 'Fictional consultation completed.',
        changedAt: context.slot.endsAt,
      });
    }
  }

  await createInBatches(prisma.slotAllocation, allocationRecords);

  await createInBatches(prisma.appointmentStatusHistory, historyRecords);

  // 14. Privacy notice and test consents

  const privacyNotice = await prisma.privacyNotice.create({
    data: {
      // CC-132: the short notice shown when registering. It matches the full privacy policy on
      // the /privacy page (client/src/pages/LegalPage.jsx); change both together, as a new version.
      version: '1.0',
      content: [
        'What we collect: your name, email address, mobile number, NIC or passport number, any details you add to your profile, your appointments and the notes your doctor writes after a visit, and a record of your sign-ins.',
        'Why: to book, change and remind you about appointments, to let your doctor prepare for and record your visit, and to keep your account secure. We never sell your data or use it for advertising.',
        'Who can see it: you; your doctor (only visits with them); reception staff (contact details and bookings, never consultation notes); administrators (a visit note only with a recorded reason).',
        'How long: ended sessions, used email links and backups are deleted after 30 days. Appointment records and notes are kept for 7 years after your account is closed.',
        'Your rights (Personal Data Protection Act No. 9 of 2022): see and correct your details on your Profile page, ask what we hold, and close your account.',
        'The full privacy policy is on the Privacy policy page (/privacy).',
      ].join('\n\n'),
      effectiveAt: makeDate(2026, 1, 1),
    },
  });

  await createInBatches(
    prisma.privacyConsent,
    users.map((user) => ({
      userId: user.id,
      privacyNoticeId: privacyNotice.id,
      acceptedAt: makeDate(2026, 1, 2),
      ipAddress: null,
    })),
  );

  // 15. Feedback, support requests and FAQ entries

  const feedbackRecords = [];
  const supportRecords = [];
  const supportTypes = ['INQUIRY', 'COMPLAINT', 'FEEDBACK', 'APPOINTMENT_REQUEST'];
  const supportStatuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

  for (let i = 0; i < appointmentRecords.length; i++) {
    const record = appointmentRecords[i];
    const appointmentId = appointmentIdByReference.get(record.reference);

    // Every 4th Completed appointment gets a rating from 1 to 5 (FR-SUP-11).
    if (record.status === 'Completed' && i % 4 === 0) {
      feedbackRecords.push({
        appointmentId,
        patientId: record.patientId,
        rating: (i % 5) + 1,
        comment: i % 8 === 0 ? 'Fictional feedback comment.' : null,
        createdAt: addDays(historyContext[i].slot.endsAt, 1),
      });
    }

    // 200 support requests spread over types and statuses (FR-SUP-01 to 06).
    if (i % 50 === 0) {
      const n = supportRecords.length;
      const status = supportStatuses[n % supportStatuses.length];
      const linked = supportTypes[n % supportTypes.length] === 'APPOINTMENT_REQUEST';

      supportRecords.push({
        reference: `SR-2026-${String(n + 1).padStart(6, '0')}`,
        userId: historyContext[i].patientUserId,
        type: supportTypes[n % supportTypes.length],
        clinicId: historyContext[i].slot.session.clinicId,
        appointmentId: linked ? appointmentId : null,
        subject: 'Fictional support request',
        description: 'Fictional support request text for development testing.',
        status,
        resolvedAt: status === 'RESOLVED' || status === 'CLOSED' ? record.confirmedAt : null,
        createdAt: record.confirmedAt,
      });
    }
  }

  await createInBatches(prisma.feedback, feedbackRecords);
  await createInBatches(prisma.supportRequest, supportRecords);

  await prisma.faqEntry.createMany({
    data: [
      {
        question: 'How do I book an appointment?',
        answer: 'Search for a doctor, choose a free time and confirm the booking.',
        sortOrder: 1,
      },
      {
        question: 'Can I change or cancel my appointment?',
        answer: 'Yes, up to 2 hours before it starts. After that, please call the clinic.',
        sortOrder: 2,
      },
      {
        question: 'How do I pay?',
        answer: 'The consultation fee is paid at the clinic.',
        sortOrder: 3,
      },
    ],
  });

  // 16. Verify final counts

  const counts = {
    clinics: await prisma.clinic.count(),
    doctors: await prisma.doctor.count(),
    patients: await prisma.patient.count(),
    appointments: await prisma.appointment.count(),
    sessions: await prisma.session.count(),
    timeSlots: await prisma.timeSlot.count(),
    slotAllocations: await prisma.slotAllocation.count(),
    appointmentHistory: await prisma.appointmentStatusHistory.count(),
    feedback: await prisma.feedback.count(),
    supportRequests: await prisma.supportRequest.count(),
    faqEntries: await prisma.faqEntry.count(),
  };

  console.log('\nChronoCare seed completed successfully.');
  console.table(counts);

  if (
    counts.clinics !== 5 ||
    counts.doctors !== 50 ||
    counts.patients !== 1000 ||
    counts.appointments !== 10000
  ) {
    throw new Error('Seed data count verification failed.');
  }
}

main()
  .catch((error) => {
    console.error('ChronoCare seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
