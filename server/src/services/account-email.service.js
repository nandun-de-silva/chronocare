// Account emails (CC-38): verification link, and the neutral notices for duplicate
// registrations (CC-30 4.2 step 5). Emails never contain medical details (PRV-06).
//
// Link emails are sent straight after the database commit and NOT through a PENDING
// Notification row: the row would have to store the link, and anyone who can read the
// database could then use it (CC-30 4.3). A Notification row is still written, without
// the link, to record that the email was sent or failed (FR-NOT-10).
const prisma = require('../lib/prisma');
const env = require('../config/env');
const { sendMail } = require('../lib/mailer');

const VERIFY_TITLE = 'Verify your ChronoCare email address';

// The token goes after "#": browsers never send that part to a server, so it does not
// end up in request logs, history or the Referer header (CC-30 4.3).
function verificationLink(token) {
  return `${env.CLIENT_ORIGIN}/verify-email#token=${token}`;
}

// Writes the delivery record. Best effort: a failure here must not hide the email result.
async function recordEmail(userId, title, ok) {
  try {
    await prisma.notification.create({
      data: {
        userId,
        type: 'SYSTEM',
        channel: 'EMAIL',
        status: ok ? 'SENT' : 'FAILED',
        title,
        message: ok ? 'Email sent.' : 'Email could not be sent.',
        sentAt: ok ? new Date() : null,
      },
    });
  } catch {
    console.error(`NOTIFICATION_RECORD_FAILED "${title}" at ${new Date().toISOString()}`);
  }
}

// Never throws: the account is already saved, and a failed email must not undo it (FR-NOT-10).
// The patient can ask for a new link later (resend).
async function sendVerificationEmail({ userId, email, fullName, token }) {
  const link = verificationLink(token);
  let ok = true;
  try {
    await sendMail({
      to: email,
      subject: VERIFY_TITLE,
      text:
        `Hello ${fullName},\n\n` +
        'Please confirm that this is your email address by opening the link below and ' +
        'selecting "Confirm my email". You need to do this before you can book appointments.\n\n' +
        `${link}\n\n` +
        'The link works once and expires in 24 hours.\n' +
        'If you did not create a ChronoCare account, you can ignore this email.\n\n' +
        'ChronoCare',
    });
  } catch (err) {
    ok = false;
    // Log the error code only: never the link or the address (SEC-LOG-03).
    console.error(`EMAIL_SEND_FAILED verification user ${userId} (${err.code || err.name})`);
  }
  await recordEmail(userId, VERIFY_TITLE, ok);
  return ok;
}

// Someone tried to register with an email that already has an account. The owner is told,
// but the person registering sees the normal answer (SEC-PW-04).
async function sendAlreadyRegisteredEmail({ userId, email }) {
  const title = 'Someone tried to create a ChronoCare account with your email';
  let ok = true;
  try {
    await sendMail({
      to: email,
      subject: title,
      text:
        'Hello,\n\n' +
        'Someone tried to create a new ChronoCare account with this email address, ' +
        'but you already have an account.\n\n' +
        'If it was you, log in here (use "Forgot password" on that page if you need to):\n\n' +
        // A link always on its own line with nothing after it: email apps would include
        // a full stop in the link and open the wrong page.
        `${env.CLIENT_ORIGIN}/login\n\n` +
        'If it was not you, you do not need to do anything.\n\n' +
        'ChronoCare',
    });
  } catch (err) {
    ok = false;
    console.error(`EMAIL_SEND_FAILED already-registered user ${userId} (${err.code || err.name})`);
  }
  await recordEmail(userId, title, ok);
}

// The NIC or passport belongs to another patient. The entered address is asked to contact
// the clinic; the other patient is never told (CC-30 4.2). No account exists for this
// address, so there is no Notification row.
async function sendIdentityInUseEmail({ email }) {
  try {
    await sendMail({
      to: email,
      subject: 'About your ChronoCare registration',
      text:
        'Hello,\n\n' +
        'We could not create a ChronoCare account with the details you entered. ' +
        'Please contact the clinic reception and they will help you.\n\n' +
        'ChronoCare',
    });
  } catch (err) {
    console.error(`EMAIL_SEND_FAILED identity-in-use (${err.code || err.name})`);
  }
}

// Runs an email task after the HTTP answer has been sent, so the answer takes the same
// time whether or not an email goes out (no timing hint about existing accounts).
function sendLater(task) {
  setImmediate(() => {
    task().catch((err) => console.error(`EMAIL_TASK_FAILED (${err.code || err.name})`));
  });
}

module.exports = {
  VERIFY_TITLE,
  verificationLink,
  sendVerificationEmail,
  sendAlreadyRegisteredEmail,
  sendIdentityInUseEmail,
  sendLater,
};
