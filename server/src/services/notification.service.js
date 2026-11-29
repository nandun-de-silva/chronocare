// Notifications (CC-53; CC-4 FR-NOT-01 to 13, api.md section 10). The ONE place that
// creates notification rows and sends notification emails. Booking (CC-41), reschedule and
// cancel (CC-48), staff support replies (CC-52) and affected appointments (CC-45, CC-46,
// CC-55) all call notify().
//
// How it works:
// 1. notify(tx, ...) runs INSIDE the change's transaction. It writes an IN_APP row (always,
//    FR-NOT-09) and, if the person wants email copies (FR-NOT-11, FR-NOT-13), an EMAIL row
//    with status PENDING. If the change rolls back, so do the rows: nobody hears about a
//    change that did not happen.
// 2. After the commit the caller runs deliverSoon(). It sends the PENDING email rows and
//    marks each one SENT or FAILED. A failed email is recorded and never undoes the change
//    (FR-NOT-10). The job in server.js also runs every minute, so a row is still sent if
//    the API restarted before deliverSoon() ran.
// 3. queueReminders() runs every 5 minutes and adds one reminder for each appointment that
//    starts in the next 24 hours (FR-NOT-05).
//
// Emails never contain medical details (CC-9 PRV-06, FR-NOT-12): only the reference, date,
// time, clinic and doctor. Never put the reason for visit, the service or notes in a message.
const prisma = require('../lib/prisma');
const { sendMail } = require('../lib/mailer');
const accountEmail = require('./account-email.service');

const TIME_ZONE = 'Asia/Colombo';
const ACTIVE_STATUSES = ['Confirmed', 'Rescheduled'];
const REMINDER_HOURS = 24; // AS-24
const HOUR_MS = 60 * 60 * 1000;
// A row that was claimed but never finished (the API stopped mid-send) is tried again
// after this long.
const CLAIM_TIMEOUT_MS = 10 * 60 * 1000;
const BATCH_SIZE = 50;

// The fields notify() needs about the person. Select these wherever you load a user.
const NOTIFY_USER_SELECT = {
  id: true,
  email: true,
  fullName: true,
  isActive: true,
  emailCopyEnabled: true,
  remindersEnabled: true,
};

// "Mon, 23 Nov 2026 at 09:30" in Sri Lanka time, whatever the server's time zone is.
function when(date) {
  const day = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${day} at ${time}`;
}

// "CC-APT-1A2B with Dr Nimal Perera at ChronoCare Colombo on Mon, 23 Nov 2026 at 09:30".
// Only the details FR-NOT-12 allows.
function describeAppointment({ reference, startsAt, doctorName, clinicName }) {
  return `${reference} with Dr ${doctorName} at ${clinicName} on ${when(startsAt)}`;
}

// Inside the change's transaction. user: at least { id }; pass emailCopyEnabled and
// isActive too (NOTIFY_USER_SELECT), otherwise an email copy is queued (the default, A3).
// email: false for in-app only. Returns the ids of the new rows.
async function notify(tx, { user, type, title, message, appointmentId = null, email = true }) {
  const base = { userId: user.id, appointmentId, type, title, message };
  const inApp = await tx.notification.create({
    data: { ...base, channel: 'IN_APP', status: 'SENT', sentAt: new Date() },
    select: { id: true },
  });

  let emailId = null;
  if (email && user.emailCopyEnabled !== false && user.isActive !== false) {
    const row = await tx.notification.create({
      data: { ...base, channel: 'EMAIL', status: 'PENDING' },
      select: { id: true },
    });
    emailId = row.id;
  }
  return { inAppId: inApp.id, emailId };
}

// Sends one claimed email row and records the result. Never throws.
async function sendRow(row) {
  let ok = true;
  try {
    if (!row.user.isActive) throw Object.assign(new Error('inactive'), { code: 'INACTIVE' });
    await sendMail({
      to: row.user.email,
      subject: row.title,
      text:
        `Hello ${row.user.fullName},\n\n${row.message}\n\n` +
        'You can see all your notifications when you log in to ChronoCare.\n\nChronoCare',
    });
  } catch (err) {
    ok = false;
    // The row id and error code only: never the address or the message (SEC-LOG-03).
    console.error(`EMAIL_SEND_FAILED notification ${row.id} (${err.code || err.name})`);
  }
  try {
    await prisma.notification.update({
      where: { id: row.id },
      data: { status: ok ? 'SENT' : 'FAILED', sentAt: ok ? new Date() : null },
    });
  } catch (err) {
    console.error(`NOTIFICATION_UPDATE_FAILED ${row.id} (${err.code || err.name})`);
  }
  return ok;
}

// Sends every PENDING email row (in batches) and returns { sent, failed }.
// Safe to run twice at the same time: each row is first "claimed" with a conditional
// update on the sentAt value we read, so only one run sends it (api.md 14.8).
async function sendQueuedEmails(now = new Date()) {
  const result = { sent: 0, failed: 0 };
  for (;;) {
    const rows = await prisma.notification.findMany({
      where: {
        channel: 'EMAIL',
        status: 'PENDING',
        OR: [{ sentAt: null }, { sentAt: { lt: new Date(now.getTime() - CLAIM_TIMEOUT_MS) } }],
      },
      orderBy: { id: 'asc' },
      take: BATCH_SIZE,
      select: {
        id: true,
        title: true,
        message: true,
        sentAt: true,
        user: { select: { email: true, fullName: true, isActive: true } },
      },
    });
    if (rows.length === 0) return result;

    for (const row of rows) {
      // While PENDING, sentAt holds the time the row was claimed.
      const claim = await prisma.notification.updateMany({
        where: { id: row.id, status: 'PENDING', sentAt: row.sentAt },
        data: { sentAt: new Date() },
      });
      if (claim.count !== 1) continue; // another run has it
      if (await sendRow(row)) result.sent += 1;
      else result.failed += 1;
    }
    if (rows.length < BATCH_SIZE) return result;
  }
}

// After the commit. Starts sending in the background; never throws. Calls made while a
// run is going ask it to go round once more instead of starting a second run.
let running = false;
let again = false;
function deliverSoon() {
  if (running) {
    again = true;
    return;
  }
  running = true;
  accountEmail.sendLater(async () => {
    try {
      do {
        again = false;
        await sendQueuedEmails();
      } while (again);
    } finally {
      running = false;
    }
  });
}

// FR-NOT-05: one reminder per appointment, 24 hours before it starts. Not for Cancelled,
// Completed or Pending, and not when the patient turned reminders off (FR-NOT-13).
// "Sent once": a reminder already made for this start time is never made again, even when
// the job runs twice at once (the appointment row is locked while checking). If the
// appointment is rescheduled to another day, the new time gets its own reminder.
async function queueReminders(now = new Date()) {
  const until = new Date(now.getTime() + REMINDER_HOURS * HOUR_MS);
  const due = await prisma.appointment.findMany({
    where: {
      status: { in: ACTIVE_STATUSES },
      lastTimeSlot: { is: { startsAt: { gt: now, lte: until } } },
      patient: { is: { user: { is: { remindersEnabled: true, isActive: true } } } },
    },
    select: { id: true },
    take: 500,
  });

  let queued = 0;
  for (const { id } of due) {
    const made = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM Appointment WHERE id = ${id} FOR UPDATE`;
      const a = await tx.appointment.findUnique({
        where: { id },
        select: {
          id: true,
          reference: true,
          status: true,
          patient: { select: { user: { select: NOTIFY_USER_SELECT } } },
          lastTimeSlot: {
            select: {
              startsAt: true,
              session: {
                select: {
                  clinic: { select: { name: true } },
                  doctor: { select: { user: { select: { fullName: true } } } },
                },
              },
            },
          },
        },
      });
      if (!a || !ACTIVE_STATUSES.includes(a.status)) return false;
      const { startsAt, session } = a.lastTimeSlot;
      const already = await tx.notification.count({
        where: {
          appointmentId: id,
          type: 'APPOINTMENT_REMINDER',
          channel: 'IN_APP',
          // A reminder for THIS start time was made inside its 24-hour window.
          createdAt: { gte: new Date(startsAt.getTime() - (REMINDER_HOURS + 1) * HOUR_MS) },
        },
      });
      if (already > 0) return false;

      await notify(tx, {
        user: a.patient.user,
        appointmentId: id,
        type: 'APPOINTMENT_REMINDER',
        title: 'Reminder: your ChronoCare appointment is tomorrow',
        message:
          `This is a reminder of your appointment ${describeAppointment({
            reference: a.reference,
            startsAt,
            doctorName: session.doctor.user.fullName,
            clinicName: session.clinic.name,
          })}. ` + 'If you cannot come, please reschedule or cancel it on ChronoCare.',
      });
      return true;
    });
    if (made) queued += 1;
  }
  if (queued > 0) deliverSoon();
  return queued;
}

// ---- The logged-in user's own in-app list (api.md 10) ----
// Every query has userId from the session, so another user's notification is "not found".

const PAGE_SIZE = 20;
const LIST_SELECT = {
  id: true,
  type: true,
  title: true,
  message: true,
  appointmentId: true,
  createdAt: true,
  readAt: true,
};
const own = (userId) => ({ userId, channel: 'IN_APP' });

async function listOwn(userId, { page = 1 } = {}) {
  const [rows, total, unread] = await Promise.all([
    prisma.notification.findMany({
      where: own(userId),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: LIST_SELECT,
    }),
    prisma.notification.count({ where: own(userId) }),
    prisma.notification.count({ where: { ...own(userId), readAt: null } }),
  ]);
  return {
    items: rows.map(({ readAt, ...n }) => ({ ...n, read: readAt !== null, readAt })),
    total,
    unread,
    page,
    pageSize: PAGE_SIZE,
  };
}

async function unreadCount(userId) {
  return { unread: await prisma.notification.count({ where: { ...own(userId), readAt: null } }) };
}

// Returns false when the notification is not this user's (the controller answers 404).
async function markRead(userId, notificationId) {
  const found = await prisma.notification.findFirst({
    where: { id: notificationId, ...own(userId) },
    select: { id: true },
  });
  if (!found) return false;
  await prisma.notification.updateMany({
    where: { id: notificationId, ...own(userId), readAt: null },
    data: { readAt: new Date(), status: 'READ' },
  });
  return true;
}

async function markAllRead(userId) {
  const { count } = await prisma.notification.updateMany({
    where: { ...own(userId), readAt: null },
    data: { readAt: new Date(), status: 'READ' },
  });
  return { updated: count };
}

module.exports = {
  NOTIFY_USER_SELECT,
  PAGE_SIZE,
  REMINDER_HOURS,
  when,
  describeAppointment,
  notify,
  sendQueuedEmails,
  deliverSoon,
  queueReminders,
  listOwn,
  unreadCount,
  markRead,
  markAllRead,
};
