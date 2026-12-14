// Sends email over SMTP (CC-38). In development Mailpit catches everything
// (SMTP localhost:1025, inbox http://localhost:8025), so nothing reaches real people (PRV-07).
// Production only changes the SMTP_* settings in server/.env, never this code.
// Emails never contain medical details (CC-9 PRV-06, CC-4 FR-NOT-12).
const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter; // created on first use, so tests that never send mail never open a connection

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

// Throws if the mail server refuses or cannot be reached. Callers decide what a failure
// means: it must never undo the saved change (CC-4 FR-NOT-10).
async function sendMail({ to, subject, text, html }) {
  await getTransporter().sendMail({ from: env.MAIL_FROM, to, subject, text, html });
}

module.exports = { sendMail };
