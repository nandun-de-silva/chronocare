// Patient support requests (CC-44, UC-23; CC-4 FR-SUP-01 to 05, 09, 15, FR-NOT-07).
// Staff replies and status changes come in Sprint 4 (CC-52).
const crypto = require('crypto');

const audit = require('../lib/audit');
const { httpError } = require('../lib/http-error');
const prisma = require('../lib/prisma');
const notifications = require('./notification.service');

const TYPE_LABELS = {
  INQUIRY: 'Inquiry',
  COMPLAINT: 'Complaint',
  FEEDBACK: 'Feedback',
  APPOINTMENT_REQUEST: 'Appointment request',
};

// The reference uses the year in Sri Lanka, where the clinics work.
function buildReference(id, now = new Date()) {
  const year = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
  }).format(now);
  return `SR-${year}-${String(id).padStart(5, '0')}`;
}

// A linked appointment must be the patient's own, and its clinic takes priority
// over a clinic chosen on the form (UC-23 step 6). Another patient's appointment
// gets the same answer as one that does not exist, so IDs cannot be probed.
async function resolveClinicId(tx, { clinicId, appointmentId }, patientId) {
  if (appointmentId) {
    const appointment = await tx.appointment.findFirst({
      where: { id: appointmentId, patientId },
      select: { lastTimeSlot: { select: { session: { select: { clinicId: true } } } } },
    });
    if (!appointment) {
      throw httpError(404, 'APPOINTMENT_NOT_FOUND', "We couldn't find that appointment.");
    }
    return appointment.lastTimeSlot.session.clinicId;
  }

  if (clinicId) {
    const clinic = await tx.clinic.findFirst({
      where: { id: clinicId, isActive: true },
      select: { id: true },
    });
    if (!clinic) {
      throw httpError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', {
        clinicId: ['Choose a clinic from the list.'],
      });
    }
    return clinic.id;
  }

  return null;
}

// FR-SUP-06: the clinic's receptionists, or the administrators when there is no clinic.
async function findRecipientIds(clinicId) {
  if (clinicId) {
    const rows = await prisma.receptionistClinic.findMany({
      where: { clinicId, isActive: true, receptionist: { isActive: true } },
      select: { userId: true },
    });
    return rows.map((row) => row.userId);
  }
  const admins = await prisma.user.findMany({
    where: { isActive: true, role: { code: 'ADMIN' } },
    select: { id: true },
  });
  return admins.map((admin) => admin.id);
}

// Runs after the commit. A failure is recorded and never undoes the saved request
// (FR-NOT-10). The message has no patient text, only the reference and the type.
async function notifyStaff(request, ip) {
  try {
    const userIds = await findRecipientIds(request.clinicId);
    // CC-53: the shared notification function; in-app only for staff alerts.
    for (const userId of userIds) {
      await notifications.notify(prisma, {
        user: { id: userId },
        appointmentId: request.appointmentId,
        type: 'SYSTEM',
        title: 'New support request',
        message: `Support request ${request.reference} (${TYPE_LABELS[request.type]}) needs a reply.`,
        email: false,
      });
    }
  } catch {
    console.error(`SUPPORT_NOTIFICATION_FAILED request ${request.id}`);
    await audit.record('SUPPORT_NOTIFICATION_FAILED', {
      recordType: 'SupportRequest',
      recordId: request.id,
      ip,
    });
  }
}

const toSummary = (row) => ({
  id: row.id,
  reference: row.reference,
  type: row.type,
  subject: row.subject,
  status: row.status,
  createdAt: row.createdAt,
});

async function createRequest(input, { actor, ip }) {
  const request = await prisma.$transaction(async (tx) => {
    const clinicId = await resolveClinicId(tx, input, actor.patientId);

    // The reference needs the new row's ID, so a temporary unique value goes in first.
    const created = await tx.supportRequest.create({
      data: {
        reference: `TMP-${crypto.randomBytes(8).toString('hex')}`,
        userId: actor.userId,
        type: input.type,
        clinicId,
        appointmentId: input.appointmentId ?? null,
        subject: input.subject,
        description: input.description,
      },
      select: { id: true },
    });

    const saved = await tx.supportRequest.update({
      where: { id: created.id },
      data: { reference: buildReference(created.id) },
    });

    // Inside the transaction: no request without its audit row (FR-SUP-15).
    await tx.auditLog.create({
      data: {
        userId: actor.userId,
        action: 'SUPPORT_REQUEST_CREATED',
        recordType: 'SupportRequest',
        recordId: String(saved.id),
        ipAddress: ip || null,
      },
    });

    return saved;
  });

  await notifyStaff(request, ip);
  return toSummary(request);
}

async function listRequests(actor) {
  const rows = await prisma.supportRequest.findMany({
    where: { userId: actor.userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 100,
    select: {
      id: true,
      reference: true,
      type: true,
      subject: true,
      status: true,
      createdAt: true,
    },
  });
  return rows.map(toSummary);
}

async function getRequest(id, actor) {
  // Filtering by owner means another patient's request answers 404 (FR-RBAC-06).
  const row = await prisma.supportRequest.findFirst({
    where: { id, userId: actor.userId },
    include: {
      clinic: { select: { name: true } },
      appointment: {
        select: { reference: true, lastTimeSlot: { select: { startsAt: true } } },
      },
      replies: {
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, authorUserId: true, message: true, createdAt: true },
      },
    },
  });
  if (!row) throw httpError(404, 'NOT_FOUND', 'Support request not found.');

  return {
    ...toSummary(row),
    description: row.description,
    clinic: row.clinic?.name ?? null,
    appointment: row.appointment
      ? { reference: row.appointment.reference, startsAt: row.appointment.lastTimeSlot.startsAt }
      : null,
    // CC-52: reply while not Closed (FR-SUP-08); reopen a Resolved one within 7 days.
    canReply: row.status !== 'CLOSED',
    canReopen:
      row.status === 'RESOLVED' &&
      row.resolvedAt !== null &&
      Date.now() - row.resolvedAt.getTime() <= 7 * 24 * 60 * 60 * 1000,
    // Staff user IDs are not sent to patients.
    replies: row.replies.map((reply) => ({
      id: reply.id,
      author: reply.authorUserId === actor.userId ? 'You' : 'Clinic staff',
      message: reply.message,
      createdAt: reply.createdAt,
    })),
  };
}

// The patient's own appointments for the "Related appointment" drop-down.
async function listAppointmentOptions(actor) {
  const rows = await prisma.appointment.findMany({
    where: { patientId: actor.patientId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 50,
    select: {
      id: true,
      reference: true,
      lastTimeSlot: {
        select: {
          startsAt: true,
          session: {
            select: {
              clinic: { select: { id: true, name: true } },
              doctor: { select: { user: { select: { fullName: true } } } },
            },
          },
        },
      },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    reference: row.reference,
    startsAt: row.lastTimeSlot.startsAt,
    doctorName: row.lastTimeSlot.session.doctor.user.fullName,
    clinicId: row.lastTimeSlot.session.clinic.id,
    clinicName: row.lastTimeSlot.session.clinic.name,
  }));
}

module.exports = {
  buildReference,
  createRequest,
  listRequests,
  getRequest,
  listAppointmentOptions,
};
