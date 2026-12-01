/*
 * Reception (CC-54; UC-26 to UC-30; CC-4 FR-REC-01 to 15; api.md section 8).
 *
 * Clinic scope: every query is limited to the receptionist's assigned clinics,
 * taken from the session (req.user.clinicIds).
 *
 * Reception uses the same business services as patients:
 * - Booking: booking.service createPendingBooking with staff.
 * - Reschedule and cancel: appointment-change.service.
 * - Walk-in registration: duplicate checks and the CC-40 setup link.
 *
 * Reception-specific functions include the day view, patient search, arrival
 * and completion. Schedules are view-only.
 * Every change writes an audit row.
 */

const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');
const { parseColomboDateTime, formatColomboDate } = require('../utils/colombo-time');
const { literal } = require('../utils/like');
const booking = require('./booking.service');
const { createSetupToken, sendSetupLinkLater } = require('./account-setup.service');
const { getCurrentNotice } = require('./privacy.service');

const ACTIVE = ['Confirmed', 'Rescheduled'];
const SEARCH_LIMIT = 20;

const notFound = () => httpError(404, 'NOT_FOUND', 'Appointment not found.');

function clinicIdsOf(actor) {
  return actor?.role === 'RECEPTIONIST' ? actor.clinicIds || [] : [];
}

function nextDay(date) {
  const d = new Date(`${date}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function auditRow(tx, action, actor, ip, recordType, recordId) {
  return tx.auditLog.create({
    data: {
      userId: actor.userId,
      action,
      recordType,
      recordId: String(recordId),
      ipAddress: ip || null,
    },
  });
}

// ---- Day view (FR-REC-01, 02, 09) ----

// GET /api/reception/day?date=&clinicId=&doctorId=&status=
async function dayView(actor, { date, clinicId, doctorId, status } = {}, now = new Date()) {
  const clinicIds = clinicIdsOf(actor);
  const day = date || formatColomboDate(now);

  if (clinicId && !clinicIds.includes(clinicId)) {
    throw httpError(404, 'NOT_FOUND', 'Clinic not found.');
  }

  const scope = clinicId ? [clinicId] : clinicIds;

  const [appointments, clinics, doctors, openSupport] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        confirmedAt: { not: null },
        ...(status ? { status } : {}),
        lastTimeSlot: {
          is: {
            startsAt: {
              gte: parseColomboDateTime(day, '00:00'),
              lt: parseColomboDateTime(nextDay(day), '00:00'),
            },
            session: {
              is: { clinicId: { in: scope }, ...(doctorId ? { doctorId } : {}) },
            },
          },
        },
      },
      orderBy: [{ lastTimeSlot: { startsAt: 'asc' } }, { id: 'asc' }],
      select: {
        id: true,
        reference: true,
        status: true,
        serviceNameSnapshot: true,
        consultationType: { select: { name: true } },
        patient: {
          select: {
            id: true,
            mobileNumber: true,
            user: { select: { fullName: true } },
          },
        },
        arrival: { select: { arrivedAt: true } },
        lastTimeSlot: {
          select: {
            startsAt: true,
            endsAt: true,
            session: {
              select: {
                clinic: { select: { id: true, name: true } },
                doctor: {
                  select: {
                    id: true,
                    user: { select: { fullName: true } },
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.clinic.findMany({
      where: { id: { in: clinicIds } },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, phoneNumber: true },
    }),
    prisma.doctor.findMany({
      where: { clinics: { some: { clinicId: { in: clinicIds } } } },
      orderBy: { user: { fullName: 'asc' } },
      select: {
        id: true,
        isActive: true,
        user: { select: { fullName: true } },
      },
    }),
    prisma.supportRequest.count({
      where: { clinicId: { in: clinicIds }, status: 'OPEN' },
    }),
  ]);

  const rows = appointments.map((a) => ({
    id: a.id,
    reference: a.reference,
    status: a.status,
    startsAt: a.lastTimeSlot.startsAt,
    endsAt: a.lastTimeSlot.endsAt,
    service: a.serviceNameSnapshot,
    consultationType: a.consultationType?.name ?? null,
    patient: {
      id: a.patient.id,
      name: a.patient.user.fullName,
      mobileNumber: a.patient.mobileNumber,
    },
    doctor: {
      id: a.lastTimeSlot.session.doctor.id,
      name: a.lastTimeSlot.session.doctor.user.fullName,
    },
    clinic: a.lastTimeSlot.session.clinic,
    arrivedAt: a.arrival?.arrivedAt ?? null,
    canMarkArrived: ACTIVE.includes(a.status),
    canComplete: ACTIVE.includes(a.status) && a.lastTimeSlot.startsAt <= now,
  }));

  return {
    date: day,
    counts: {
      total: rows.filter((r) => r.status !== 'Cancelled').length,
      arrived: rows.filter((r) => r.arrivedAt).length,
      cancelled: rows.filter((r) => r.status === 'Cancelled').length,
    },
    openSupportRequests: openSupport,
    clinics,
    doctors: doctors.map((d) => ({
      id: d.id,
      name: d.user.fullName,
      isActive: d.isActive,
    })),
    appointments: rows,
  };
}

// ---- Patient search (FR-REC-03) ----

function maskId(value) {
  return value ? `\u2022\u2022\u2022\u2022${value.slice(-4)}` : null;
}

// GET /api/reception/patients?q= - name, phone, appointment reference or NIC/passport.
// Returns only what is needed to pick the right person (FR-REC-14, PRV-02).
// The NIC or passport is masked, and no medical information is returned.
// Every search writes PATIENT_SEARCH: who searched and how many matches, never the search
// text (security-design 5.3, SEC-LOG-02, SEC-LOG-03). The row is written before the
// matches are returned, so nothing is shown if it cannot be written (CC-58 F-05).
async function searchPatients(actor, q, { ip } = {}) {
  const term = q.trim();
  const compact = term.replace(/[\s-]/g, '');

  const rows = await prisma.patient.findMany({
    where: {
      user: { is: { closedAt: null } },
      OR: [
        // literal(): % and _ are plain text, as in every other search (CC-58 F-03, F-04).
        { user: { is: { fullName: { contains: literal(term) } } } },
        { mobileNumber: { contains: literal(compact) } },
        { nicNumber: compact.toUpperCase() },
        { passportNumber: compact.toUpperCase() },
        { appointments: { some: { reference: term.toUpperCase() } } },
      ],
    },
    orderBy: { user: { fullName: 'asc' } },
    take: SEARCH_LIMIT,
    select: {
      id: true,
      mobileNumber: true,
      nicNumber: true,
      passportNumber: true,
      user: {
        select: {
          fullName: true,
          isActive: true,
          passwordHash: true,
        },
      },
    },
  });

  await auditRow(prisma, 'PATIENT_SEARCH', actor, ip, 'Patient', `results=${rows.length}`);

  return rows.map((p) => ({
    id: p.id,
    name: p.user.fullName,
    mobileNumber: p.mobileNumber,
    idNumber: maskId(p.nicNumber || p.passportNumber),
    active: p.user.isActive,
    accountSetUp: p.user.passwordHash !== null,
  }));
}

// ---- Walk-in registration (FR-REC-06) ----

// POST /api/reception/patients/walk-in
// The same details and duplicate checks as self-registration (CC-2 FR-REG, FR-DUP).
// Staff may be told about a duplicate so they can search for the existing patient.
// The patient receives a one-time setup link instead of an initial password.
async function registerWalkIn(actor, input, { ip } = {}) {
  const notice = await getCurrentNotice();

  if (!notice) {
    throw new Error('No privacy notice in the database. Run the seed script.');
  }

  const [emailTaken, idTaken] = await Promise.all([
    prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    }),
    input.nicNumber || input.passportNumber
      ? prisma.patient.findFirst({
          where: {
            OR: [
              ...(input.nicNumber ? [{ nicNumber: input.nicNumber }] : []),
              ...(input.passportNumber ? [{ passportNumber: input.passportNumber }] : []),
            ],
          },
          select: { id: true },
        })
      : null,
  ]);

  if (emailTaken || idTaken) {
    throw httpError(
      409,
      'PATIENT_EXISTS',
      'A patient with this email, NIC or passport number is already registered. Search for them instead.',
    );
  }

  let created;

  try {
    created = await prisma.$transaction(async (tx) => {
      const role = await tx.role.findUniqueOrThrow({
        where: { code: 'PATIENT' },
      });

      const user = await tx.user.create({
        data: {
          roleId: role.id,
          fullName: input.fullName,
          email: input.email,
          passwordHash: null,
          patient: {
            create: {
              mobileNumber: input.mobileNumber,
              nicNumber: input.nicNumber,
              passportNumber: input.passportNumber,
              preferredClinicId: input.preferredClinicId,
            },
          },
          privacyConsents: {
            create: {
              privacyNoticeId: notice.id,
              ipAddress: ip || null,
            },
          },
        },
        include: { patient: { select: { id: true } } },
      });

      await auditRow(tx, 'WALK_IN_REGISTERED', actor, ip, 'User', user.id);

      const token = await createSetupToken(tx, user.id);

      return { user, token };
    });
  } catch (err) {
    if (err.code === 'P2002') {
      throw httpError(
        409,
        'PATIENT_EXISTS',
        'This patient has just been registered. Search for them.',
      );
    }

    throw err;
  }

  sendSetupLinkLater({
    userId: created.user.id,
    email: input.email,
    fullName: input.fullName,
    role: 'PATIENT',
    token: created.token,
  });

  return {
    id: created.user.patient.id,
    name: input.fullName,
    mobileNumber: input.mobileNumber,
    message: 'Patient registered. They will get an email to set their password.',
  };
}

// ---- Booking for a patient (FR-REC-04, 05) ----

// POST /api/reception/appointments
// Uses the same booking service and checks as a patient's own booking.
async function bookForPatient(actor, input, { ip } = {}) {
  const exists = await prisma.patient.findFirst({
    where: {
      id: input.patientId,
      user: { is: { isActive: true, closedAt: null } },
    },
    select: { id: true },
  });

  if (!exists) {
    throw httpError(404, 'PATIENT_NOT_FOUND', 'Patient not found.');
  }

  const a = await booking.createPendingBooking({
    patientId: input.patientId,
    userId: actor.userId,
    timeSlotId: input.timeSlotId,
    serviceId: input.serviceId,
    consultationTypeId: input.consultationTypeId,
    reason: input.reason,
    staff: { clinicIds: clinicIdsOf(actor), ip },
  });

  return {
    id: a.id,
    reference: a.reference,
    status: a.status,
    startsAt: a.lastTimeSlot.startsAt,
  };
}

// The doctors at my clinics with what they offer, for the booking form.
// GET /api/reception/doctors
async function doctorsForBooking(actor) {
  const clinicIds = clinicIdsOf(actor);

  const rows = await prisma.doctor.findMany({
    where: {
      isActive: true,
      user: { is: { isActive: true } },
      clinics: { some: { clinicId: { in: clinicIds } } },
    },
    orderBy: { user: { fullName: 'asc' } },
    select: {
      id: true,
      user: { select: { fullName: true } },
      specialisation: { select: { name: true } },
      clinics: {
        where: { clinicId: { in: clinicIds } },
        select: { clinic: { select: { id: true, name: true } } },
      },
      services: {
        where: { service: { is: { isActive: true } } },
        select: { service: { select: { id: true, name: true } } },
      },
      consultationTypes: {
        where: { consultationType: { is: { isActive: true } } },
        select: { consultationType: { select: { id: true, name: true } } },
      },
    },
  });

  return rows.map((d) => ({
    id: d.id,
    name: d.user.fullName,
    specialisation: d.specialisation?.name ?? null,
    clinics: d.clinics.map((c) => c.clinic),
    services: d.services.map((s) => s.service),
    consultationTypes: d.consultationTypes.map((t) => t.consultationType),
  }));
}

// ---- One appointment, arrival and completion (FR-REC-09, 10) ----

const inMyClinics = (actor, appointmentId) => ({
  id: appointmentId,
  confirmedAt: { not: null },
  lastTimeSlot: {
    is: {
      session: {
        is: { clinicId: { in: clinicIdsOf(actor) } },
      },
    },
  },
});

// GET /api/reception/appointments/:appointmentId
async function getAppointment(actor, appointmentId, { ip } = {}, now = new Date()) {
  const a = await prisma.appointment.findFirst({
    where: inMyClinics(actor, appointmentId),
    select: {
      id: true,
      reference: true,
      status: true,
      serviceNameSnapshot: true,
      cancellationReason: true,
      consultationType: { select: { name: true } },
      patient: {
        select: {
          id: true,
          mobileNumber: true,
          user: { select: { fullName: true } },
        },
      },
      arrival: { select: { arrivedAt: true } },
      lastTimeSlot: {
        select: {
          startsAt: true,
          endsAt: true,
          session: {
            select: {
              clinic: { select: { id: true, name: true } },
              doctor: {
                select: {
                  id: true,
                  user: { select: { fullName: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!a) throw notFound();
  // Staff opening a patient's booking is audited before it is shown (SEC-LOG-02, CC-58 F-06).
  await auditRow(prisma, 'PATIENT_RECORD_VIEWED', actor, ip, 'Patient', a.patient.id);

  const active = ACTIVE.includes(a.status);

  return {
    id: a.id,
    reference: a.reference,
    status: a.status,
    startsAt: a.lastTimeSlot.startsAt,
    endsAt: a.lastTimeSlot.endsAt,
    service: a.serviceNameSnapshot,
    consultationType: a.consultationType?.name ?? null,
    cancellationReason: a.status === 'Cancelled' ? a.cancellationReason : null,
    patient: {
      id: a.patient.id,
      name: a.patient.user.fullName,
      mobileNumber: a.patient.mobileNumber,
    },
    doctor: {
      id: a.lastTimeSlot.session.doctor.id,
      name: a.lastTimeSlot.session.doctor.user.fullName,
    },
    clinic: a.lastTimeSlot.session.clinic,
    arrivedAt: a.arrival?.arrivedAt ?? null,
    canChange: active && a.lastTimeSlot.startsAt > now,
    canMarkArrived: active,
    canComplete: active && a.lastTimeSlot.startsAt <= now,
  };
}

async function lockInMyClinics(tx, actor, appointmentId) {
  await tx.$queryRaw`
    SELECT id FROM Appointment
    WHERE id = ${appointmentId}
    FOR UPDATE
  `;

  const a = await tx.appointment.findFirst({
    where: inMyClinics(actor, appointmentId),
    select: {
      id: true,
      status: true,
      patientId: true,
      timeSlotId: true,
      lastTimeSlot: { select: { startsAt: true } },
      arrival: { select: { id: true } },
    },
  });

  if (!a) throw notFound();

  return a;
}

// POST /api/reception/appointments/:id/arrival
// Only on the appointment's day (Sri Lanka date), and only for active appointments.
async function markArrived(actor, appointmentId, { ip } = {}, now = new Date()) {
  return prisma.$transaction(async (tx) => {
    const a = await lockInMyClinics(tx, actor, appointmentId);

    if (!ACTIVE.includes(a.status)) {
      throw httpError(409, 'APPOINTMENT_NOT_ACTIVE', `This appointment is ${a.status}.`);
    }

    if (formatColomboDate(a.lastTimeSlot.startsAt) !== formatColomboDate(now)) {
      throw httpError(
        409,
        'NOT_APPOINTMENT_DAY',
        'Arrival can only be marked on the day of the appointment.',
      );
    }

    if (a.arrival) return { id: a.id, arrived: true };

    const row = await tx.patientArrival.create({
      data: {
        appointmentId: a.id,
        patientId: a.patientId,
        recordedByUserId: actor.userId,
        arrivedAt: now,
      },
      select: { arrivedAt: true },
    });

    await auditRow(tx, 'PATIENT_ARRIVED', actor, ip, 'Appointment', a.id);

    return { id: a.id, arrived: true, arrivedAt: row.arrivedAt };
  });
}

// DELETE /api/reception/appointments/:id/arrival
async function undoArrival(actor, appointmentId, { ip } = {}) {
  return prisma.$transaction(async (tx) => {
    const a = await lockInMyClinics(tx, actor, appointmentId);

    if (a.status === 'Cancelled') {
      throw httpError(
        409,
        'APPOINTMENT_NOT_ACTIVE',
        'A cancelled appointment cannot have its arrival undone.',
      );
    }

    if (!a.arrival) return { id: a.id, arrived: false };

    if (a.status === 'Completed') {
      throw httpError(409, 'APPOINTMENT_COMPLETED', 'The appointment is already Completed.');
    }

    await tx.patientArrival.delete({ where: { id: a.arrival.id } });

    await auditRow(tx, 'PATIENT_ARRIVAL_UNDONE', actor, ip, 'Appointment', a.id);

    return { id: a.id, arrived: false };
  });
}

// POST /api/reception/appointments/:id/complete
// The same rule as the doctor's: active appointment and only after its start time.
async function complete(actor, appointmentId, { ip } = {}, now = new Date()) {
  return prisma.$transaction(async (tx) => {
    const a = await lockInMyClinics(tx, actor, appointmentId);

    if (!ACTIVE.includes(a.status)) {
      throw httpError(
        409,
        'APPOINTMENT_NOT_COMPLETABLE',
        `This appointment is ${a.status} and cannot be marked Completed.`,
      );
    }

    if (a.lastTimeSlot.startsAt > now) {
      throw httpError(
        409,
        'APPOINTMENT_NOT_STARTED',
        'An appointment can be marked Completed only after it has started.',
      );
    }

    await tx.appointment.update({
      where: { id: a.id },
      data: { status: 'Completed' },
    });

    await tx.appointmentStatusHistory.create({
      data: {
        appointmentId: a.id,
        previousStatus: a.status,
        newStatus: 'Completed',
        previousTimeSlotId: a.timeSlotId,
        newTimeSlotId: a.timeSlotId,
        changedByUserId: actor.userId,
        reason: 'Marked Completed by reception.',
      },
    });

    await auditRow(tx, 'APPOINTMENT_COMPLETED_BY_RECEPTION', actor, ip, 'Appointment', a.id);

    return { id: a.id, status: 'Completed' };
  });
}

// ---- Schedules, view only (FR-REC-11) ----

// GET /api/reception/schedules?date=
// Lists sessions at the receptionist's clinics. This service has no schedule mutations.
async function schedules(actor, { date } = {}, now = new Date()) {
  const day = date || formatColomboDate(now);

  const sessions = await prisma.session.findMany({
    where: {
      isActive: true,
      clinicId: { in: clinicIdsOf(actor) },
      startsAt: {
        gte: parseColomboDateTime(day, '00:00'),
        lt: parseColomboDateTime(nextDay(day), '00:00'),
      },
    },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      startsAt: true,
      endsAt: true,
      clinic: { select: { id: true, name: true } },
      doctor: {
        select: {
          id: true,
          user: { select: { fullName: true } },
        },
      },
      timeSlots: {
        where: { isActive: true },
        orderBy: { startsAt: 'asc' },
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          activeAllocation: { select: { id: true } },
        },
      },
    },
  });

  return {
    date: day,
    sessions: sessions.map((s) => ({
      id: s.id,
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      clinic: s.clinic,
      doctor: { id: s.doctor.id, name: s.doctor.user.fullName },
      slots: s.timeSlots.map((t) => ({
        id: t.id,
        startsAt: t.startsAt,
        endsAt: t.endsAt,
        free: t.activeAllocation === null && t.startsAt > now,
      })),
    })),
  };
}

module.exports = {
  dayView,
  searchPatients,
  registerWalkIn,
  bookForPatient,
  doctorsForBooking,
  getAppointment,
  markArrived,
  undoArrival,
  complete,
  schedules,
};
