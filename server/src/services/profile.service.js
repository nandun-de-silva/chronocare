// The logged-in patient's own profile (CC-50, UC-10; CC-5 FR-PPROF-01 to 07, CC-9 PRV-03).
// Every query starts from actor.userId and actor.patientId, which come from the session,
// never from the request, so a patient can only ever see or change their own profile.
const { httpError } = require('../lib/http-error');
const prisma = require('../lib/prisma');

const PROFILE_SELECT = {
  fullName: true,
  email: true,
  remindersEnabled: true,
  emailCopyEnabled: true,
  patient: {
    select: {
      nicNumber: true,
      passportNumber: true,
      mobileNumber: true,
      address: true,
      preferredClinicId: true,
      preferredConsultationTypeId: true,
      preferredContactMethod: true,
    },
  },
};

const USER_FIELDS = ['fullName', 'remindersEnabled', 'emailCopyEnabled'];
const PATIENT_FIELDS = [
  'mobileNumber',
  'address',
  'preferredClinicId',
  'preferredConsultationTypeId',
  'preferredContactMethod',
];

const pick = (source, keys) =>
  Object.fromEntries(keys.filter((key) => source[key] !== undefined).map((k) => [k, source[k]]));

const fieldError = (field, message) =>
  httpError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', {
    [field]: [message],
  });

function toView(user) {
  return {
    fullName: user.fullName,
    email: user.email,
    nicNumber: user.patient.nicNumber,
    passportNumber: user.patient.passportNumber,
    mobileNumber: user.patient.mobileNumber,
    address: user.patient.address,
    preferredClinicId: user.patient.preferredClinicId,
    preferredConsultationTypeId: user.patient.preferredConsultationTypeId,
    preferredContactMethod: user.patient.preferredContactMethod,
    remindersEnabled: user.remindersEnabled,
    emailCopyEnabled: user.emailCopyEnabled,
  };
}

async function loadProfile(db, actor) {
  const user = await db.user.findUnique({ where: { id: actor.userId }, select: PROFILE_SELECT });
  // A patient account always has a patient row; 404 if somehow it does not.
  if (!user?.patient) throw httpError(404, 'NOT_FOUND', 'Profile not found.');
  return user;
}

// GET /api/users/me (FR-PPROF-02)
async function getProfile(actor) {
  return toView(await loadProfile(prisma, actor));
}

// A NEW preference must point at something a patient could actually choose. A value that
// is already saved is not checked again: if an administrator has since deactivated that
// clinic or consultation type, the patient must still be able to save other changes.
async function checkPreferences(changes, saved) {
  if (changes.preferredClinicId && changes.preferredClinicId !== saved.preferredClinicId) {
    const clinic = await prisma.clinic.findFirst({
      where: { id: changes.preferredClinicId, isActive: true },
      select: { id: true },
    });
    if (!clinic) throw fieldError('preferredClinicId', 'Choose a clinic from the list.');
  }
  if (
    changes.preferredConsultationTypeId &&
    changes.preferredConsultationTypeId !== saved.preferredConsultationTypeId
  ) {
    const type = await prisma.consultationType.findFirst({
      where: { id: changes.preferredConsultationTypeId, isActive: true },
      select: { id: true },
    });
    if (!type) {
      throw fieldError('preferredConsultationTypeId', 'Choose a consultation type from the list.');
    }
  }
}

// PATCH /api/users/me (FR-PPROF-03 to 06). All or nothing: every check runs before
// anything is saved, and the change and its audit row are one transaction.
async function updateProfile(actor, changes, { ip } = {}) {
  const current = await loadProfile(prisma, actor);
  await checkPreferences(changes, current.patient);
  const userData = pick(changes, USER_FIELDS);
  const patientData = pick(changes, PATIENT_FIELDS);

  const user = await prisma.$transaction(async (tx) => {
    await loadProfile(tx, actor);
    if (Object.keys(userData).length > 0) {
      await tx.user.update({ where: { id: actor.userId }, data: userData });
    }
    if (Object.keys(patientData).length > 0) {
      await tx.patient.update({ where: { userId: actor.userId }, data: patientData });
    }
    // Which fields changed is recorded, never their values (SEC-LOG-03, PRV-03).
    await tx.auditLog.create({
      data: {
        userId: actor.userId,
        action: 'PROFILE_UPDATED',
        recordType: 'Patient',
        recordId: String(actor.patientId ?? actor.userId),
        ipAddress: ip || null,
      },
    });
    return loadProfile(tx, actor);
  });

  return { message: 'Your profile changes were saved.', profile: toView(user) };
}

module.exports = { getProfile, updateProfile };
