// Emails about appointments the clinic has changed (CC-45, UC-40; CC-4 FR-NOT-02 to 04,
// FR-NOT-08, FR-NOT-10). Used when an administrator cancels or reassigns an appointment
// before deactivating a doctor (CC-45) or a service (CC-46).
//
// How it works (the same rule as every other email in ChronoCare):
// 1. Inside the change's transaction, addNotices() writes one Notification row per person,
//    status PENDING. If the change rolls back, so do the rows: nobody hears about a change
//    that did not happen.
// 2. After the commit, sendNoticesLater() emails each person and marks the row SENT or
//    FAILED. A failed email never undoes the change (FR-NOT-10).
// Emails never contain medical details (CC-9 PRV-06, CC-4 FR-NOT-12): only the reference,
// date, time, clinic and doctor.
const prisma = require('../lib/prisma');
const { sendMail } = require('../lib/mailer');
const accountEmail = require('./account-email.service');

const TIME_ZONE = 'Asia/Colombo';

// "Mon 23 Nov 2026 at 09:30" in Sri Lanka time, whatever the server's time zone is.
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

// notices: [{ user: { id, email, fullName }, type, title, message, appointmentId }]
// Returns the notices with the id of their Notification row, for sendNoticesLater().
async function addNotices(tx, notices) {
  const saved = [];
  for (const notice of notices) {
    const row = await tx.notification.create({
      data: {
        userId: notice.user.id,
        appointmentId: notice.appointmentId,
        type: notice.type,
        channel: 'EMAIL',
        status: 'PENDING',
        title: notice.title,
        message: notice.message,
      },
      select: { id: true },
    });
    saved.push({ ...notice, notificationId: row.id });
  }
  return saved;
}

async function sendOne(notice) {
  let ok = true;
  try {
    await sendMail({
      to: notice.user.email,
      subject: notice.title,
      text: `Hello ${notice.user.fullName},\n\n${notice.message}\n\nChronoCare`,
    });
  } catch (err) {
    ok = false;
    // The error code only: never the address (SEC-LOG-03).
    console.error(
      `EMAIL_SEND_FAILED notification ${notice.notificationId} (${err.code || err.name})`,
    );
  }
  await prisma.notification.update({
    where: { id: notice.notificationId },
    data: { status: ok ? 'SENT' : 'FAILED', sentAt: ok ? new Date() : null },
  });
}

// After the commit, never throws.
function sendNoticesLater(notices) {
  for (const notice of notices) accountEmail.sendLater(() => sendOne(notice));
}

module.exports = { when, addNotices, sendNoticesLater };
