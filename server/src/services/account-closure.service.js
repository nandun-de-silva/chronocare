// Account closure (CC-93, UC-49; CC-9 PRV-04; CC-30 section 6 "Account closure").
// The patient asks; an administrator carries it out. Personal data is erased or replaced
// straight away. The appointment rows the clinic must keep stay, linked only by ID
// (pseudonymised) for the agreed retention period (CC-16 D-23).
const audit = require('../lib/audit');
const { httpError } = require('../lib/http-error');
const { sendMail } = require('../lib/mailer');
const prisma = require('../lib/prisma');

const ACTIVE = ['Pending', 'Confirmed', 'Rescheduled'];
const REMOVED = '[removed after account closure]';

// ---------- Patient ----------

async function closureStatus(actor) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: actor.userId },
    select: { closureRequestedAt: true },
  });
  return { requestedAt: user.closureRequestedAt };
}

async function requestClosure(actor, { ip }) {
  const now = new Date();
  // Only the first request counts, so pressing twice does not notify twice.
  const { count } = await prisma.user.updateMany({
    where: { id: actor.userId, closureRequestedAt: null },
    data: { closureRequestedAt: now },
  });
  if (count === 1) {
    await audit.record('ACCOUNT_CLOSURE_REQUESTED', {
      userId: actor.userId,
      recordId: actor.userId,
      ip,
    });
    await notifyAdmins(actor.userId);
  }
  return {
    message: 'Your request was sent. We will email you when your account is closed.',
  };
}

// Best effort: a failed notification never loses the request (FR-NOT-10).
async function notifyAdmins(userId) {
  try {
    const admins = await prisma.user.findMany({
      where: { isActive: true, role: { code: 'ADMIN' } },
      select: { id: true },
    });
    if (admins.length === 0) return;
    await prisma.notification.createMany({
      data: admins.map((admin) => ({
        userId: admin.id,
        type: 'SYSTEM',
        channel: 'IN_APP',
        status: 'PENDING',
        title: 'Account closure request',
        message: `Patient account #${userId} has asked for its account to be closed.`,
      })),
    });
  } catch {
    console.error(`CLOSURE_NOTIFICATION_FAILED user ${userId}`);
  }
}

// ---------- Administrator ----------

async function listRequests() {
  const users = await prisma.user.findMany({
    where: { closureRequestedAt: { not: null }, closedAt: null },
    orderBy: { closureRequestedAt: 'asc' },
    select: {
      id: true,
      fullName: true,
      email: true,
      closureRequestedAt: true,
      patient: { select: { id: true } },
    },
  });
  const counts = await Promise.all(
    users.map((u) =>
      u.patient ? upcomingAppointments(prisma, u.patient.id).then((rows) => rows.length) : 0,
    ),
  );
  return users.map((u, i) => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    requestedAt: u.closureRequestedAt,
    upcomingAppointments: counts[i],
  }));
}

function upcomingAppointments(db, patientId) {
  return db.appointment.findMany({
    where: {
      patientId,
      status: { in: ACTIVE },
      lastTimeSlot: { is: { startsAt: { gt: new Date() } } },
    },
    select: { id: true, reference: true },
  });
}

async function closeAccount(userId, { actor, ip }) {
  const now = new Date();
  const result = await prisma.$transaction(async (tx) => {
    // Lock the account row, so two administrators cannot close it at the same moment.
    await tx.$queryRaw`SELECT id FROM \`User\` WHERE id = ${userId} FOR UPDATE`;
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        closureRequestedAt: true,
        closedAt: true,
        role: { select: { code: true } },
        patient: { select: { id: true } },
      },
    });
    if (!user || user.role.code !== 'PATIENT' || !user.patient) {
      throw httpError(404, 'NOT_FOUND', 'Patient account not found.');
    }
    if (user.closedAt) throw httpError(409, 'ALREADY_CLOSED', 'This account is already closed.');
    if (!user.closureRequestedAt) {
      throw httpError(
        409,
        'NO_REQUEST',
        'This patient has not asked for the account to be closed.',
      );
    }

    // UC-49 5a: upcoming appointments are cancelled first, so the patient and doctor are told.
    const upcoming = await upcomingAppointments(tx, user.patient.id);
    if (upcoming.length > 0) {
      throw httpError(
        409,
        'UPCOMING_APPOINTMENTS',
        'Cancel this patient’s upcoming appointments before closing the account.',
        { appointments: upcoming.map((a) => a.reference) },
      );
    }

    const patientId = user.patient.id;
    await tx.user.update({
      where: { id: userId },
      data: {
        fullName: `Closed account #${userId}`,
        email: `closed-${userId}@closed.invalid`,
        passwordHash: null,
        isActive: false,
        emailVerifiedAt: null,
        failedLoginCount: 0,
        lockedUntil: null,
        remindersEnabled: false,
        emailCopyEnabled: false,
        closedAt: now,
      },
    });
    await tx.patient.update({
      where: { id: patientId },
      data: {
        nicNumber: null,
        passportNumber: null,
        mobileNumber: '',
        dateOfBirth: null,
        address: null,
        preferredClinicId: null,
        preferredConsultationTypeId: null,
        preferredContactMethod: null,
      },
    });
    // Free text that could identify the patient is cleared; the rows themselves stay.
    await tx.appointment.updateMany({ where: { patientId }, data: { reason: null } });
    await tx.feedback.updateMany({ where: { patientId }, data: { comment: null } });
    const requests = await tx.supportRequest.findMany({ where: { userId }, select: { id: true } });
    const requestIds = requests.map((r) => r.id);
    await tx.supportRequest.updateMany({
      where: { userId },
      data: { subject: REMOVED, description: REMOVED },
    });
    if (requestIds.length > 0) {
      await tx.supportReply.updateMany({
        where: { supportRequestId: { in: requestIds } },
        data: { message: REMOVED },
      });
    }
    await tx.privacyConsent.updateMany({ where: { userId }, data: { ipAddress: null } });
    await tx.notification.deleteMany({ where: { userId } });
    await tx.userSession.deleteMany({ where: { userId } });
    await tx.accountToken.deleteMany({ where: { userId } });
    await tx.auditLog.create({
      data: {
        userId: actor.userId,
        action: 'ACCOUNT_CLOSED',
        recordType: 'User',
        recordId: String(userId),
        ipAddress: ip || null,
      },
    });
    return { email: user.email, fullName: user.fullName };
  });

  sendClosedEmail(result).catch(() => {});
  return { message: 'The account has been closed and the personal data erased.' };
}

// Sent to the address captured before it was erased. Nothing is stored about it,
// because the account no longer has any personal data.
async function sendClosedEmail({ email, fullName }) {
  try {
    await sendMail({
      to: email,
      subject: 'Your ChronoCare account has been closed',
      text:
        `Hello ${fullName},\n\n` +
        'As you asked, your ChronoCare account has been closed and your personal details have ' +
        'been erased. Appointment records the clinic must keep are held without your name or ' +
        'contact details for the agreed retention period.\n\n' +
        'ChronoCare',
    });
  } catch (err) {
    console.error(`EMAIL_SEND_FAILED account closed (${err.code || err.name})`);
  }
}

module.exports = { closureStatus, requestClosure, listRequests, closeAccount };
