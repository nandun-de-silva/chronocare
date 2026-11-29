// Doctor management by the administrator (CC-45, UC-39). Design: CC-29 UC-39 and the
// "deactivate a doctor" sequence; CC-6 FR-ADM-01 to 08; CC-30 4.7 (setup link);
// CC-9 SEC-ID-05, SEC-AC-04, SEC-LOG-01.
//
// Rules used everywhere in this file:
// - Every change and its audit row are saved in ONE transaction.
// - A doctor record and its Doctor user account are created together (FR-ADM-04) and are
//   active or deactivated together (FR-ADM-07).
// - The new doctor never gets a password from the administrator: the account has none and
//   the doctor chooses it through the one-time setup link (SEC-ID-05, CC-40's function).
// - A doctor is deactivated only when no future appointment remains (FR-ADM-08); the
//   administrator first handles them on the Affected appointments screen (UC-40).
const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');
const { createSetupToken, sendSetupLinkLater } = require('./account-setup.service');
const affected = require('./affected-appointments.service');
const { literal } = require('../utils/like');

const PAGE_SIZE = 20;

const notFound = () => httpError(404, 'NOT_FOUND', 'Doctor not found.');
const conflict = (code, message, fields) => httpError(409, code, message, fields);
const emailTaken = () =>
  conflict('EMAIL_TAKEN', 'This email address is already used by another account.', {
    email: ['This email address is already used by another account.'],
  });
const slmcTaken = () =>
  conflict('SLMC_TAKEN', 'This SLMC number is already used by another doctor.', {
    slmcNumber: ['This SLMC number is already used by another doctor.'],
  });

const NAMED = { select: { id: true, name: true } };

const DOCTOR_SELECT = {
  id: true,
  slmcNumber: true,
  mobileNumber: true,
  isActive: true,
  createdAt: true,
  specialisation: NAMED,
  clinics: { select: { clinic: NAMED }, orderBy: { clinic: { name: 'asc' } } },
  services: { select: { service: NAMED }, orderBy: { service: { name: 'asc' } } },
  consultationTypes: {
    select: { consultationType: NAMED },
    orderBy: { consultationType: { name: 'asc' } },
  },
  user: {
    select: {
      id: true,
      fullName: true,
      email: true,
      isActive: true,
      passwordHash: true,
      lockedUntil: true,
    },
  },
};

// "Pending setup" = the doctor has not used the setup link yet (UC-48).
function statusOf(doctor) {
  if (!doctor.isActive || !doctor.user.isActive) return 'DEACTIVATED';
  if (!doctor.user.passwordHash) return 'PENDING_SETUP';
  return 'ACTIVE';
}

// What the API returns: never the password hash.
function toView(d) {
  return {
    id: d.id,
    userId: d.user.id,
    fullName: d.user.fullName,
    email: d.user.email,
    mobileNumber: d.mobileNumber,
    slmcNumber: d.slmcNumber,
    status: statusOf(d),
    locked: Boolean(d.user.lockedUntil && d.user.lockedUntil > new Date()),
    specialisation: d.specialisation,
    clinics: d.clinics.map((c) => c.clinic),
    services: d.services.map((s) => s.service),
    consultationTypes: d.consultationTypes.map((t) => t.consultationType),
    createdAt: d.createdAt,
  };
}

function auditRow(tx, action, { actor, ip }, doctorId) {
  return tx.auditLog.create({
    data: {
      userId: actor.userId, // who did it
      action,
      recordType: 'Doctor',
      recordId: String(doctorId), // which doctor changed
      ipAddress: ip || null,
    },
  });
}

async function loadDoctor(db, id) {
  const doctor = await db.doctor.findUnique({ where: { id }, select: DOCTOR_SELECT });
  if (!doctor) throw notFound();
  return doctor;
}

// Only active items can be chosen (FR-ADM-02, 03). Items the doctor already has stay
// allowed, so saving the form does not fail because one of them was deactivated later.
async function checkChoices(db, model, ids, field, label, alreadyLinked = []) {
  const wanted = [...new Set(ids)];
  const newOnes = wanted.filter((id) => !alreadyLinked.includes(id));
  if (newOnes.length === 0) return wanted;
  const found = await db[model].count({ where: { id: { in: newOnes }, isActive: true } });
  if (found !== newOnes.length) {
    throw httpError(400, 'VALIDATION_ERROR', `Choose ${label} from the list.`, {
      [field]: [`Choose ${label} from the list.`],
    });
  }
  return wanted;
}

// Friendlier than a database error: say which field is already used (FR-ADM-01).
async function checkUnique(db, { email, slmcNumber }, doctor) {
  if (email) {
    const other = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (other && (!doctor || other.id !== doctor.user.id)) throw emailTaken();
  }
  if (slmcNumber) {
    const other = await db.doctor.findUnique({ where: { slmcNumber }, select: { id: true } });
    if (other && (!doctor || other.id !== doctor.id)) throw slmcTaken();
  }
}

// Two administrators saving the same email or SLMC number at the same moment: the
// database's unique index decides, and the loser gets the same 409 as above.
function uniqueError(err) {
  if (err.code !== 'P2002') return err;
  const target = String(err.meta?.target || '');
  return /slmc/i.test(target) ? slmcTaken() : emailTaken();
}

// GET /api/admin/doctors (FR-ADM-06): deactivated doctors are listed too, marked as such.
async function listDoctors({ search, specialisationId, clinicId, status, page }) {
  const where = { AND: [] };
  if (search) {
    where.AND.push({
      OR: [
        { user: { fullName: { contains: literal(search) } } },
        { user: { email: { contains: literal(search) } } },
        { slmcNumber: { contains: literal(search) } },
      ],
    });
  }
  if (specialisationId) where.AND.push({ specialisationId });
  if (clinicId) where.AND.push({ clinics: { some: { clinicId } } });
  if (status === 'ACTIVE') where.AND.push({ isActive: true, user: { isActive: true } });
  if (status === 'DEACTIVATED') {
    where.AND.push({ OR: [{ isActive: false }, { user: { isActive: false } }] });
  }

  const [total, doctors] = await Promise.all([
    prisma.doctor.count({ where }),
    prisma.doctor.findMany({
      where,
      select: DOCTOR_SELECT,
      orderBy: [{ user: { fullName: 'asc' } }, { id: 'asc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  return { doctors: doctors.map(toView), total, page, pageSize: PAGE_SIZE };
}

// GET /api/admin/doctors/:id (FR-ADM-05: current details shown for editing)
async function getDoctor(id) {
  const doctor = toView(await loadDoctor(prisma, id));
  doctor.futureAppointments = await affected.countFuture(prisma, { doctorId: id });
  return doctor;
}

// GET /api/admin/doctors/options: the lists on the doctor form (active items only).
async function formOptions() {
  const active = { where: { isActive: true }, orderBy: { name: 'asc' } };
  const [specialisations, clinics, services, consultationTypes] = await Promise.all([
    prisma.specialisation.findMany({ ...active, select: { id: true, name: true } }),
    prisma.clinic.findMany({ ...active, select: { id: true, name: true } }),
    prisma.service.findMany({
      ...active,
      select: { id: true, name: true, specialisationId: true },
    }),
    prisma.consultationType.findMany({ ...active, select: { id: true, name: true } }),
  ]);
  return { specialisations, clinics, services, consultationTypes };
}

// Replaces the doctor's clinic, service and consultation-type links (only the lists sent).
async function replaceLinks(tx, doctorId, { clinicIds, serviceIds, consultationTypeIds }) {
  if (clinicIds) {
    await tx.doctorClinic.deleteMany({ where: { doctorId, clinicId: { notIn: clinicIds } } });
    await tx.doctorClinic.createMany({
      data: clinicIds.map((clinicId) => ({ doctorId, clinicId })),
      skipDuplicates: true,
    });
  }
  if (serviceIds) {
    await tx.doctorService.deleteMany({ where: { doctorId, serviceId: { notIn: serviceIds } } });
    await tx.doctorService.createMany({
      data: serviceIds.map((serviceId) => ({ doctorId, serviceId })),
      skipDuplicates: true,
    });
  }
  if (consultationTypeIds) {
    await tx.doctorConsultationType.deleteMany({
      where: { doctorId, consultationTypeId: { notIn: consultationTypeIds } },
    });
    await tx.doctorConsultationType.createMany({
      data: consultationTypeIds.map((consultationTypeId) => ({ doctorId, consultationTypeId })),
      skipDuplicates: true,
    });
  }
}

// Checks every list that was sent; returns them without duplicates.
async function checkAllChoices(input, doctor) {
  // The ids the doctor already has (rows look like { clinic: { id, name } }).
  const linked = (list, key) => list.map((row) => row[key].id);
  const out = {};
  if (input.specialisationId !== undefined) {
    const current = doctor ? [doctor.specialisation.id] : [];
    await checkChoices(
      prisma,
      'specialisation',
      [input.specialisationId],
      'specialisationId',
      'a specialisation',
      current,
    );
  }
  if (input.clinicIds) {
    out.clinicIds = await checkChoices(
      prisma,
      'clinic',
      input.clinicIds,
      'clinicIds',
      'clinics',
      linked(doctor?.clinics || [], 'clinic'),
    );
  }
  if (input.serviceIds) {
    out.serviceIds = await checkChoices(
      prisma,
      'service',
      input.serviceIds,
      'serviceIds',
      'services',
      linked(doctor?.services || [], 'service'),
    );
  }
  if (input.consultationTypeIds) {
    out.consultationTypeIds = await checkChoices(
      prisma,
      'consultationType',
      input.consultationTypeIds,
      'consultationTypeIds',
      'consultation types',
      linked(doctor?.consultationTypes || [], 'consultationType'),
    );
  }
  return out;
}

// POST /api/admin/doctors (FR-ADM-01 to 04; UC-39 main flow step 8): the doctor, the
// links, the Doctor account WITHOUT a password, the setup token and the audit row are
// saved in one transaction. The setup email goes out after the commit (step 9).
async function createDoctor(input, { actor, ip }) {
  const links = await checkAllChoices(input);
  await checkUnique(prisma, input);

  let created;
  try {
    created = await prisma.$transaction(async (tx) => {
      const role = await tx.role.findUniqueOrThrow({ where: { code: 'DOCTOR' } });
      const user = await tx.user.create({
        data: {
          roleId: role.id,
          fullName: input.fullName,
          email: input.email,
          passwordHash: null, // chosen by the doctor through the setup link
        },
        select: { id: true },
      });
      const doctor = await tx.doctor.create({
        data: {
          userId: user.id,
          specialisationId: input.specialisationId,
          slmcNumber: input.slmcNumber,
          mobileNumber: input.mobileNumber,
        },
        select: { id: true },
      });
      await replaceLinks(tx, doctor.id, links);
      const token = await createSetupToken(tx, user.id);
      await auditRow(tx, 'ACCOUNT_CREATED', { actor, ip }, doctor.id);
      return { doctorId: doctor.id, userId: user.id, token };
    });
  } catch (err) {
    throw uniqueError(err);
  }

  sendSetupLinkLater({
    userId: created.userId,
    email: input.email,
    fullName: input.fullName,
    role: 'DOCTOR',
    token: created.token,
  });
  return getDoctor(created.doctorId);
}

// PATCH /api/admin/doctors/:id (FR-ADM-05). Also used by the three PUT routes below.
// Only the fields sent are changed; the same checks as adding apply.
async function updateDoctor(id, changes, { actor, ip }) {
  const doctor = await loadDoctor(prisma, id);
  const links = await checkAllChoices(changes, doctor);
  await checkUnique(prisma, changes, doctor);

  const userData = {};
  if (changes.fullName !== undefined) userData.fullName = changes.fullName;
  if (changes.email !== undefined && changes.email !== doctor.user.email) {
    userData.email = changes.email;
    userData.emailVerifiedAt = null; // the new address has not been proven yet
  }
  const doctorData = {};
  for (const key of ['mobileNumber', 'slmcNumber', 'specialisationId']) {
    if (changes[key] !== undefined) doctorData[key] = changes[key];
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length) {
        await tx.user.update({ where: { id: doctor.user.id }, data: userData });
      }
      if (Object.keys(doctorData).length) {
        await tx.doctor.update({ where: { id }, data: doctorData });
      }
      await replaceLinks(tx, id, links);
      await auditRow(tx, 'DOCTOR_UPDATED', { actor, ip }, id);
    });
  } catch (err) {
    throw uniqueError(err);
  }
  return getDoctor(id);
}

// POST /api/admin/doctors/:id/deactivate (FR-ADM-07, FR-ADM-08; UC-39 1b)
async function deactivateDoctor(id, { actor, ip }) {
  const doctor = await loadDoctor(prisma, id);
  if (statusOf(doctor) === 'DEACTIVATED') return getDoctor(id);

  await prisma.$transaction(async (tx) => {
    // Lock the doctor's row, THEN count again. The booking service reads this row with a
    // shared lock, so a booking and this deactivation can never overlap (UC-39 1b.5).
    await tx.$queryRaw`SELECT id FROM \`Doctor\` WHERE id = ${id} FOR UPDATE`;
    const remaining = await affected.countFuture(tx, { doctorId: id });
    if (remaining > 0) {
      throw conflict(
        'FUTURE_APPOINTMENTS',
        `Dr ${doctor.user.fullName} still has ${remaining} future appointment(s). ` +
          'Reassign or cancel each one first.',
        { futureAppointments: [String(remaining)] },
      );
    }
    // Records and history stay; the doctor is hidden and cannot log in (FR-ADM-07).
    await tx.doctor.update({ where: { id }, data: { isActive: false } });
    await tx.user.update({ where: { id: doctor.user.id }, data: { isActive: false } });
    // Every open session ends now (SEC-AC-04), and unused setup or reset links stop working.
    await tx.userSession.updateMany({
      where: { userId: doctor.user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.accountToken.updateMany({
      where: { userId: doctor.user.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    await auditRow(tx, 'ACCOUNT_DEACTIVATED', { actor, ip }, id);
  });
  return getDoctor(id);
}

// POST /api/admin/doctors/:id/reactivate (FR-ADM-07; UC-39 1c). Cancelled appointments
// stay cancelled.
async function reactivateDoctor(id, { actor, ip }) {
  const doctor = await loadDoctor(prisma, id);
  if (statusOf(doctor) !== 'DEACTIVATED') return getDoctor(id);

  await prisma.$transaction(async (tx) => {
    await tx.doctor.update({ where: { id }, data: { isActive: true } });
    await tx.user.update({ where: { id: doctor.user.id }, data: { isActive: true } });
    await auditRow(tx, 'ACCOUNT_REACTIVATED', { actor, ip }, id);
  });
  return getDoctor(id);
}

// GET /api/admin/doctors/:id/affected-appointments (UC-40 step 1)
async function affectedAppointments(id) {
  await loadDoctor(prisma, id);
  return affected.listAffected({ doctorId: id });
}

module.exports = {
  PAGE_SIZE,
  listDoctors,
  getDoctor,
  formOptions,
  createDoctor,
  updateDoctor,
  deactivateDoctor,
  reactivateDoctor,
  affectedAppointments,
};
