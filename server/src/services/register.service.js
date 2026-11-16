// Patient registration (CC-32). Design: CC-30 section 4.2.
const prisma = require('../lib/prisma');
const { hashPassword } = require('../lib/password');
const { passwordProblem } = require('../lib/password-rules');
const { httpError } = require('../lib/http-error');
const { getCurrentNotice } = require('./privacy.service');
const { issueToken } = require('../lib/account-token');
const accountEmail = require('./account-email.service');

// Success and duplicates get exactly the same answer (CC-30 4.2 step 5, SEC-PW-04).
// Every case sends an email to the entered address or its owner (CC-38), so the text is
// true for all of them. Until a patient verifies, User.emailVerifiedAt stays empty and
// booking is refused (SEC-ID-01, CC-30 4.3).
const SAME_RESPONSE = {
  message:
    'Thank you. If these details can be used, your account has been created and we have ' +
    'sent a link to your email address. Open it to verify your email before you book.',
};

async function registerPatient(input, { ip } = {}) {
  const problem = passwordProblem(input.password, input);
  if (problem) {
    throw httpError(400, 'VALIDATION_ERROR', problem, { password: [problem] });
  }

  // Consent only counts for the notice the patient actually read (PRV-01). Checked
  // before the duplicate checks, so the answer never depends on whether the email exists.
  const notice = await getCurrentNotice();
  if (!notice) {
    throw new Error('No privacy notice in the database. Run the seed script.');
  }
  if (notice.version !== input.privacyNoticeVersion) {
    throw httpError(
      409,
      'NOTICE_CHANGED',
      'The privacy notice has changed. Please read the new version and agree again.',
    );
  }

  // Hash before the duplicate checks, so a duplicate takes as long as a new account.
  const passwordHash = await hashPassword(input.password);

  const [emailTaken, nicTaken, passportTaken] = await Promise.all([
    prisma.user.findUnique({ where: { email: input.email }, select: { id: true } }),
    input.nicNumber
      ? prisma.patient.findUnique({ where: { nicNumber: input.nicNumber }, select: { id: true } })
      : null,
    input.passportNumber
      ? prisma.patient.findUnique({
          where: { passportNumber: input.passportNumber },
          select: { id: true },
        })
      : null,
  ]);
  // NIC or passport already used by another patient (FR-DUP-02).
  const idTaken = nicTaken || passportTaken;

  if (emailTaken) {
    // Tell the owner of that account; the person registering sees the normal answer.
    accountEmail.sendLater(() =>
      accountEmail.sendAlreadyRegisteredEmail({ userId: emailTaken.id, email: input.email }),
    );
    return SAME_RESPONSE;
  }

  if (idTaken) {
    // Ask the entered address to contact the clinic. The other owner is not told.
    accountEmail.sendLater(() => accountEmail.sendIdentityInUseEmail({ email: input.email }));
    await prisma.auditLog.create({
      data: {
        action: 'REGISTRATION_DUPLICATE_ID',
        recordType: 'Patient',
        recordId: String(idTaken.id),
        ipAddress: ip,
      },
    });
    return SAME_RESPONSE;
  }

  let created; // { userId, token } once the transaction has committed
  try {
    // One transaction: either everything is saved, or nothing is.
    created = await prisma.$transaction(async (tx) => {
      const role = await tx.role.findUnique({ where: { code: 'PATIENT' } });
      if (!role) {
        throw new Error('Patient role missing. Run the seed script.');
      }

      const user = await tx.user.create({
        data: {
          roleId: role.id, // always Patient, never taken from the request (FR-REG-06)
          fullName: input.fullName,
          email: input.email,
          passwordHash,
          patient: {
            create: {
              mobileNumber: input.mobileNumber,
              nicNumber: input.nicNumber,
              passportNumber: input.passportNumber,
              preferredClinicId: input.preferredClinicId,
              preferredConsultationTypeId: input.preferredConsultationTypeId,
              preferredContactMethod: input.preferredContactMethod,
            },
          },
          privacyConsents: { create: { privacyNoticeId: notice.id, ipAddress: ip } },
        },
      });

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: 'ACCOUNT_CREATED',
          recordType: 'User',
          recordId: String(user.id),
          ipAddress: ip,
        },
      });
      // Verification token in the same transaction: no account without a token (CC-38).
      const token = await issueToken(tx, { userId: user.id, purpose: 'EMAIL_VERIFICATION' });
      return { userId: user.id, token };
    });
  } catch (err) {
    // P2002 = unique index hit: two registrations arrived at the same moment (FR-DUP-03).
    if (err.code === 'P2002') return SAME_RESPONSE;
    // P2003 = the chosen clinic or consultation type does not exist.
    if (err.code === 'P2003') {
      throw httpError(
        400,
        'VALIDATION_ERROR',
        'Choose a clinic and consultation type from the list.',
      );
    }
    throw err;
  }

  // After the commit: the link exists only here and in the email (CC-30 4.3).
  accountEmail.sendLater(() =>
    accountEmail.sendVerificationEmail({
      userId: created.userId,
      email: input.email,
      fullName: input.fullName,
      token: created.token,
    }),
  );
  return SAME_RESPONSE;
}

module.exports = { registerPatient };
