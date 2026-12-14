// Handle affected appointments (UC-40; CC-6 FR-ADM-08). Before a doctor (CC-45), a
// service (CC-46) or a clinic (CC-55) is deactivated, or a schedule change removes booked
// time slots (CC-55, FR-ADM-19), the administrator reassigns or cancels every future
// appointment it still has. Design: CC-29 UC-40 and the "deactivate a doctor" sequence.
//
// "Future" = status Confirmed or Rescheduled and the start time has not passed (FR-ADM-08).
// Past, Completed and Cancelled appointments are never changed, and nothing is deleted.
//
// Each cancel or reassign is ONE transaction with its slot change, status history row,
// audit row and Pending notification rows. It is saved only if the appointment's status
// is still the one the administrator saw (UC-40 3d), so a patient cancelling at the same
// moment is never overwritten. Emails go out after the commit (FR-NOT-10).
const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');
const { lockBookingRows } = require('./booking.service');
const { when, addNotices, sendNoticesLater } = require('./appointment-notices.service');

const FUTURE_STATUSES = ['Confirmed', 'Rescheduled'];
const CLINIC_REASON = 'Cancelled by clinic'; // FR-ADM-08 wording

// Prisma filter for the future appointments of a doctor, a service, a clinic or one
// session. appointmentIds narrows it to the ones a schedule change would remove (CC-55).
function futureWhere(
  { doctorId, serviceId, clinicId, sessionId, appointmentIds },
  now = new Date(),
) {
  const where = {
    status: { in: FUTURE_STATUSES },
    lastTimeSlot: { startsAt: { gt: now } },
  };
  if (doctorId) where.lastTimeSlot.session = { doctorId };
  if (clinicId) where.lastTimeSlot.session = { ...where.lastTimeSlot.session, clinicId };
  if (sessionId) where.lastTimeSlot.sessionId = sessionId;
  if (serviceId) where.serviceId = serviceId;
  if (appointmentIds) where.id = { in: appointmentIds };
  return where;
}

// isActive and emailCopyEnabled let notify() skip the email copy when it is turned off
// (CC-53, FR-NOT-11, FR-NOT-13).
const PERSON = {
  select: { id: true, email: true, fullName: true, isActive: true, emailCopyEnabled: true },
};

const APPOINTMENT_SELECT = {
  id: true,
  reference: true,
  status: true,
  timeSlotId: true,
  serviceId: true,
  serviceNameSnapshot: true,
  patient: { select: { user: PERSON } },
  lastTimeSlot: {
    select: {
      startsAt: true,
      endsAt: true,
      session: {
        select: {
          clinic: { select: { id: true, name: true } },
          doctor: { select: { id: true, specialisationId: true, user: PERSON } },
        },
      },
    },
  },
};

// What the administrator sees (UC-40 step 1). Patient names appear on this screen only
// (CC-29 reviewer notes); never their contact details.
function toView(a) {
  const { session } = a.lastTimeSlot;
  return {
    id: a.id,
    reference: a.reference,
    status: a.status,
    startsAt: a.lastTimeSlot.startsAt,
    endsAt: a.lastTimeSlot.endsAt,
    patientName: a.patient.user.fullName,
    serviceName: a.serviceNameSnapshot,
    clinic: session.clinic,
    doctor: { id: session.doctor.id, fullName: session.doctor.user.fullName },
  };
}

function countFuture(db, scope) {
  return db.appointment.count({ where: futureWhere(scope) });
}

// GET .../affected-appointments
async function listAffected(scope) {
  const rows = await prisma.appointment.findMany({
    where: futureWhere(scope),
    select: APPOINTMENT_SELECT,
    orderBy: [{ lastTimeSlot: { startsAt: 'asc' } }, { id: 'asc' }],
    take: 500, // a doctor or service will not have more than this many future bookings
  });
  return rows.map(toView);
}

const notFound = () => httpError(404, 'NOT_FOUND', 'Appointment not found.');
const changed = (status) =>
  httpError(
    409,
    'APPOINTMENT_CHANGED',
    `This appointment changed while you were working (it is now ${status}). The list has been refreshed.`,
  );

// Loads a future appointment and checks it is still what the administrator saw.
async function loadFuture(tx, appointmentId, expectedStatus) {
  const a = await tx.appointment.findUnique({
    where: { id: appointmentId },
    select: APPOINTMENT_SELECT,
  });
  if (!a) throw notFound();
  if (a.status !== expectedStatus) throw changed(a.status);
  if (!FUTURE_STATUSES.includes(a.status) || a.lastTimeSlot.startsAt <= new Date()) {
    throw httpError(
      409,
      'NOT_A_FUTURE_APPOINTMENT',
      'Only future Confirmed or Rescheduled appointments can be changed here.',
    );
  }
  return a;
}

// The status changes only if it is still the one that was read (UC-40 3d).
async function setStatusIfUnchanged(tx, a, data) {
  const result = await tx.appointment.updateMany({ where: { id: a.id, status: a.status }, data });
  if (result.count !== 1) throw changed('different');
}

function auditRow(tx, action, { actor, ip }, appointmentId) {
  return tx.auditLog.create({
    data: {
      userId: actor.userId,
      action,
      recordType: 'Appointment',
      recordId: String(appointmentId),
      ipAddress: ip || null,
    },
  });
}

// POST /api/admin/appointments/:id/cancel (UC-40 3c)
async function cancelByClinic(appointmentId, { expectedStatus }, { actor, ip }) {
  const notices = await prisma.$transaction(async (tx) => {
    const a = await loadFuture(tx, appointmentId, expectedStatus);
    const now = new Date();
    await setStatusIfUnchanged(tx, a, {
      status: 'Cancelled',
      cancelledAt: now,
      cancellationSource: 'ADMIN',
      cancelledByUserId: actor.userId,
      cancellationReason: CLINIC_REASON,
    });
    // The slot is freed: the allocation row is what stops a second booking (CC-26).
    await tx.slotAllocation.deleteMany({ where: { appointmentId: a.id } });
    await tx.appointmentStatusHistory.create({
      data: {
        appointmentId: a.id,
        previousStatus: a.status,
        newStatus: 'Cancelled',
        previousTimeSlotId: a.timeSlotId,
        changedByUserId: actor.userId,
        reason: CLINIC_REASON,
      },
    });
    await auditRow(tx, 'APPOINTMENT_CANCELLED', { actor, ip }, a.id);

    const { session } = a.lastTimeSlot;
    const what = `${a.reference} on ${when(a.lastTimeSlot.startsAt)} at ${session.clinic.name}`;
    return addNotices(tx, [
      {
        user: a.patient.user,
        appointmentId: a.id,
        type: 'APPOINTMENT_CANCELLED',
        title: 'Your ChronoCare appointment was cancelled',
        message:
          `We are sorry: your appointment ${what} with Dr ${session.doctor.user.fullName} ` +
          'has been cancelled by the clinic. You can book a new time on ChronoCare.',
      },
      {
        user: session.doctor.user,
        appointmentId: a.id,
        type: 'APPOINTMENT_CANCELLED',
        title: 'An appointment with you was cancelled',
        message: `Appointment ${what} has been cancelled by the clinic.`,
      },
    ]);
  });
  sendNoticesLater(notices);
  return { message: 'Appointment cancelled. The patient and the doctor are being told.' };
}

// Free slots of other active doctors with the same specialisation at the same start time
// (UC-40 3a.1, FR-ADM-08). A slot is free when it is active and has no allocation.
// excludeClinicId: when a clinic is being deactivated, only OTHER clinics are offered
// (UC-42 3a.2), because the appointment cannot stay at the clinic that is closing.
async function findFreeSlots(db, a, onlyDoctorId, excludeClinicId) {
  const { startsAt } = a.lastTimeSlot;
  const current = a.lastTimeSlot.session.doctor;
  return db.timeSlot.findMany({
    where: {
      startsAt,
      isActive: true,
      activeAllocation: null,
      session: {
        isActive: true,
        clinic: excludeClinicId
          ? { isActive: true, id: { not: excludeClinicId } }
          : { isActive: true },
        doctor: {
          id: onlyDoctorId ? onlyDoctorId : { not: current.id },
          isActive: true,
          specialisationId: current.specialisationId,
          user: { isActive: true },
          // Not blocked (leave, training ...) at that time.
          availabilityBlocks: {
            none: { startsAt: { lt: a.lastTimeSlot.endsAt }, endsAt: { gt: startsAt } },
          },
        },
      },
    },
    select: {
      id: true,
      session: {
        select: {
          clinic: { select: { id: true, name: true } },
          doctor: { select: { id: true, user: PERSON } },
        },
      },
    },
    orderBy: { id: 'asc' },
  });
}

// GET /api/admin/appointments/:id/reassign-options (UC-40 3a.1)
async function reassignOptions(appointmentId, { excludeClinicId } = {}) {
  const a = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    select: APPOINTMENT_SELECT,
  });
  if (!a) throw notFound();
  const slots = await findFreeSlots(prisma, a, undefined, excludeClinicId);
  // Doctors at the same clinic first: the patient does not have to travel elsewhere.
  const sameClinic = a.lastTimeSlot.session.clinic.id;
  slots.sort((x, y) => (x.session.clinic.id !== sameClinic) - (y.session.clinic.id !== sameClinic));
  // One choice per doctor (the first free slot at that time).
  const byDoctor = new Map();
  for (const s of slots) {
    if (!byDoctor.has(s.session.doctor.id)) {
      byDoctor.set(s.session.doctor.id, {
        doctorId: s.session.doctor.id,
        fullName: s.session.doctor.user.fullName,
        clinic: s.session.clinic,
      });
    }
  }
  return [...byDoctor.values()];
}

// POST /api/admin/appointments/:id/reassign (UC-40 3a.3)
async function reassign(
  appointmentId,
  { doctorId, expectedStatus, excludeClinicId },
  { actor, ip },
) {
  let notices;
  try {
    notices = await prisma.$transaction(async (tx) => {
      const a = await loadFuture(tx, appointmentId, expectedStatus);
      const [slot] = await findFreeSlots(tx, a, doctorId, excludeClinicId);
      // The same shared locks as a booking (CC-92): the new doctor, clinic or slot may be
      // switched off at this moment, and only a locking read shows that after the wait.
      const locked =
        slot &&
        (await lockBookingRows(tx, {
          doctorId: slot.session.doctor.id,
          clinicId: slot.session.clinic.id,
          serviceId: a.serviceId,
          timeSlotId: slot.id,
        }));
      // The real reason first (CC-115): another doctor would not help in this case.
      if (slot && !locked.serviceActive) {
        throw httpError(
          409,
          'NO_FREE_SLOT',
          'The service of this appointment is switched off, so it cannot be reassigned. Cancel the appointment.',
        );
      }
      if (slot && !locked.clinicActive) {
        throw httpError(
          409,
          'NO_FREE_SLOT',
          "That doctor's clinic is no longer active. Choose another doctor or cancel the appointment.",
        );
      }
      if (!slot || !locked.doctorActive || !locked.slotActive) {
        throw httpError(
          409,
          'NO_FREE_SLOT',
          'That doctor is no longer free at this time. Choose another doctor or cancel the appointment.',
        );
      }
      // Same reference, date and time; status Rescheduled (FR-ADM-08, CC-3 FR-STAT-03).
      await setStatusIfUnchanged(tx, a, { status: 'Rescheduled', timeSlotId: slot.id });
      // Moving the allocation releases the old slot. The unique timeSlotId on
      // SlotAllocation stops two appointments taking the new slot (P2002 below).
      await tx.slotAllocation.deleteMany({ where: { appointmentId: a.id } });
      await tx.slotAllocation.create({ data: { appointmentId: a.id, timeSlotId: slot.id } });
      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: a.id,
          previousStatus: a.status,
          newStatus: 'Rescheduled',
          previousTimeSlotId: a.timeSlotId,
          newTimeSlotId: slot.id,
          changedByUserId: actor.userId,
          reason: 'Reassigned by clinic to another doctor',
        },
      });
      await auditRow(tx, 'APPOINTMENT_REASSIGNED', { actor, ip }, a.id);

      const oldDoctor = a.lastTimeSlot.session.doctor.user;
      const newDoctor = slot.session.doctor.user;
      const what = `${a.reference} on ${when(a.lastTimeSlot.startsAt)}`;
      return addNotices(tx, [
        {
          user: a.patient.user,
          appointmentId: a.id,
          type: 'APPOINTMENT_RESCHEDULED',
          title: 'Your ChronoCare appointment has a new doctor',
          message:
            `Your appointment ${what} is now with Dr ${newDoctor.fullName} at ` +
            `${slot.session.clinic.name}, instead of Dr ${oldDoctor.fullName}. The date and ` +
            'time have not changed. If this does not suit you, you can cancel it on ChronoCare.',
        },
        {
          user: oldDoctor,
          appointmentId: a.id,
          type: 'APPOINTMENT_RESCHEDULED',
          title: 'An appointment was moved to another doctor',
          message: `Appointment ${what} has been moved to Dr ${newDoctor.fullName}.`,
        },
        {
          user: newDoctor,
          appointmentId: a.id,
          type: 'APPOINTMENT_RESCHEDULED',
          title: 'A new appointment was added for you',
          message: `Appointment ${what} at ${slot.session.clinic.name} has been moved to you.`,
        },
      ]);
    });
  } catch (err) {
    if (err.code === 'P2002') {
      throw httpError(409, 'NO_FREE_SLOT', 'That slot was just taken. Choose another doctor.');
    }
    throw err;
  }
  sendNoticesLater(notices);
  return { message: 'Appointment reassigned. Everyone involved is being told.' };
}

module.exports = {
  FUTURE_STATUSES,
  futureWhere,
  countFuture,
  listAffected,
  cancelByClinic,
  reassignOptions,
  reassign,
};
