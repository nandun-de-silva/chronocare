const prisma = require('../lib/prisma');
const { sendMail } = require('../lib/mailer');
const accountEmail = require('./account-email.service');

const TIME_ZONE = 'Asia/Colombo';

// Fields required to create in-app notifications and optional email copies.
const NOTIFY_USER_SELECT = {
  id: true,
  fullName: true,
  email: true,
  emailCopyEnabled: true,
};

// Format dates and times using Sri Lankan local time.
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

// Describe an appointment consistently in patient-facing messages.
function describeAppointment({ reference, startsAt, doctorName, clinicName }) {
  return `${reference} with Dr ${doctorName} at ${clinicName} on ${when(startsAt)}`;
}

// Save the in-app notification and, when enabled, an email notification.
// Both records are written through the caller's transaction.
async function notify(tx, { user, appointmentId, type, title, message }) {
  const notification = {
    userId: user.id,
    appointmentId,
    type,
    status: 'PENDING',
    title,
    message,
  };

  const saved = [];

  const inApp = await tx.notification.create({
    data: {
      ...notification,
      channel: 'IN_APP',
    },
  });

  saved.push(inApp);

  if (user.emailCopyEnabled) {
    const email = await tx.notification.create({
      data: {
        ...notification,
        channel: 'EMAIL',
      },
    });

    saved.push(email);
  }

  return saved;
}

// Deliver pending email notifications after the transaction has committed.
async function deliverPendingEmails() {
  const pending = await prisma.notification.findMany({
    where: {
      channel: 'EMAIL',
      status: 'PENDING',
    },
    include: {
      user: {
        select: {
          fullName: true,
          email: true,
        },
      },
    },
    orderBy: { id: 'asc' },
  });

  for (const notification of pending) {
    try {
      await sendMail({
        to: notification.user.email,
        subject: notification.title,
        text: `Hello ${notification.user.fullName},\n\n` + `${notification.message}\n\nChronoCare`,
      });

      await prisma.notification.update({
        where: { id: notification.id },
        data: {
          status: 'SENT',
          sentAt: new Date(),
        },
      });
    } catch (err) {
      console.error(`EMAIL_SEND_FAILED notification ${notification.id} (${err.code || err.name})`);

      await prisma.notification.update({
        where: { id: notification.id },
        data: {
          status: 'FAILED',
          sentAt: null,
        },
      });
    }
  }
}

// Queue email delivery so it does not delay the appointment transaction.
function deliverSoon() {
  accountEmail.sendLater(deliverPendingEmails);
}

module.exports = {
  NOTIFY_USER_SELECT,
  when,
  describeAppointment,
  notify,
  deliverSoon,
};
