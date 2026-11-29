// User management by the administrator (CC-40, UC-06). Design: CC-30 4.7 and 5.3;
// CC-2 FR-USR-01 to 07; CC-9 SEC-ID-05, SEC-AC-03, SEC-AC-04, SEC-LOG-01.
//
// Rules used everywhere in this file:
// - Every change and its audit row are saved in ONE transaction (fail closed).
// - A change to what a user may do (role, deactivation, clinics) ends all their sessions
//   in that same transaction, so the old cookie gets 401 at once (SEC-AC-04).
// - At least one active administrator always remains (FR-USR-07), and an administrator
//   cannot deactivate or demote themselves (they would lock themselves out mid-task).
const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');
const { STAFF_ROLES } = require('../schemas/admin-users.schema');
const { createSetupToken, sendSetupLinkLater } = require('./account-setup.service');
const { literal } = require('../utils/like');

const PAGE_SIZE = 20;

const notFound = () => httpError(404, 'NOT_FOUND', 'User not found.');
const conflict = (code, message, fields) => httpError(409, code, message, fields);
const emailTaken = () =>
  conflict('EMAIL_TAKEN', 'This email address is already used by another account.', {
    email: ['This email address is already used by another account.'],
  });

const USER_SELECT = {
  id: true,
  fullName: true,
  email: true,
  isActive: true,
  passwordHash: true,
  lockedUntil: true,
  emailVerifiedAt: true,
  lastLoginAt: true,
  createdAt: true,
  role: { select: { code: true } },
  receptionistClinics: {
    where: { isActive: true },
    select: { clinic: { select: { id: true, name: true } } },
  },
  doctor: { select: { clinics: { select: { clinic: { select: { id: true, name: true } } } } } },
};

// "Pending setup" = created by an administrator, setup link not used yet (UC-48).
function statusOf(user) {
  if (!user.isActive) return 'DEACTIVATED';
  if (!user.passwordHash) return 'PENDING_SETUP';
  return 'ACTIVE';
}

// What the API returns: never the password hash.
function toView(user) {
  const clinics = user.doctor
    ? user.doctor.clinics.map((c) => c.clinic)
    : user.receptionistClinics.map((c) => c.clinic);
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role.code,
    status: statusOf(user),
    locked: Boolean(user.lockedUntil && user.lockedUntil > new Date()),
    emailVerified: Boolean(user.emailVerifiedAt),
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    clinics,
  };
}

function auditRow(tx, action, { actor, targetId, ip }) {
  return tx.auditLog.create({
    data: {
      userId: actor.userId, // who did it
      action,
      recordType: 'User',
      recordId: String(targetId), // whose account changed
      ipAddress: ip || null,
    },
  });
}

// Ends every session of a user (SEC-AC-04).
function revokeSessions(tx, userId) {
  return tx.userSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

// FR-USR-07. Locks the active administrator rows (SELECT ... FOR UPDATE) so two
// administrators demoting each other at the same moment cannot both succeed.
async function assertAnotherAdminRemains(tx, targetId) {
  const admins = await tx.$queryRaw`
    SELECT u.id FROM \`User\` u JOIN \`Role\` r ON r.id = u.roleId
    WHERE r.code = 'ADMIN' AND u.isActive = true
    FOR UPDATE`;
  if (!admins.some((a) => Number(a.id) !== targetId)) {
    throw conflict(
      'LAST_ADMIN',
      'This is the last active administrator. Make another account an administrator first.',
    );
  }
}

async function loadUser(db, id) {
  const user = await db.user.findUnique({ where: { id }, select: USER_SELECT });
  if (!user) throw notFound();
  return user;
}

function refuseSelf(actor, id, what) {
  if (actor.userId === id) {
    throw conflict('OWN_ACCOUNT', `You cannot ${what} your own account.`);
  }
}

// Doctors' accounts belong to their doctor profile (CC-45, FR-ADM-08): deactivating one
// must first deal with their future appointments, so it is done on the Doctors page.
function refuseDoctor(user, what) {
  if (user.role.code === 'DOCTOR') {
    throw conflict('MANAGED_ON_DOCTORS_PAGE', `${what} doctors on the Doctors page.`);
  }
}

async function checkClinics(db, clinicIds) {
  if (clinicIds.length === 0) return;
  const found = await db.clinic.count({ where: { id: { in: clinicIds }, isActive: true } });
  if (found !== new Set(clinicIds).size) {
    throw httpError(400, 'VALIDATION_ERROR', 'Choose clinics from the list.', {
      clinicIds: ['Choose clinics from the list.'],
    });
  }
}

// GET /api/admin/users (FR-USR-02)
async function listUsers({ search, role, status, page }) {
  const where = { AND: [] };
  if (search) {
    where.AND.push({
      OR: [{ fullName: { contains: literal(search) } }, { email: { contains: literal(search) } }],
    });
  }
  if (role) where.AND.push({ role: { code: role } });
  if (status === 'ACTIVE') where.AND.push({ isActive: true, passwordHash: { not: null } });
  if (status === 'PENDING_SETUP') where.AND.push({ isActive: true, passwordHash: null });
  if (status === 'DEACTIVATED') where.AND.push({ isActive: false });

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: USER_SELECT,
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  return { users: users.map(toView), total, page, pageSize: PAGE_SIZE };
}

// The account as the admin pages show it, after a change (the change has its own audit row).
async function viewUser(id) {
  return toView(await loadUser(prisma, id));
}

// GET /api/admin/users/:id (FR-USR-03)
// Opening a patient's account is a read of a patient record, so it is audited before
// the details are returned (SEC-LOG-02, CC-30 5.3; CC-58 F-02). If the audit row
// cannot be written, nothing is shown.
async function getUser(id, { actor, ip }) {
  const user = await loadUser(prisma, id);
  if (user.role.code === 'PATIENT') {
    await auditRow(prisma, 'PATIENT_RECORD_VIEWED', { actor, targetId: id, ip });
  }
  return toView(user);
}

// POST /api/admin/users (FR-USR-01, SEC-ID-05): no password; a setup link is sent.
async function createStaff({ fullName, email, role, clinicIds }, { actor, ip }) {
  const clinics = role === 'RECEPTIONIST' ? clinicIds : [];
  await checkClinics(prisma, clinics);

  let created;
  try {
    created = await prisma.$transaction(async (tx) => {
      const roleRow = await tx.role.findUniqueOrThrow({ where: { code: role } });
      const user = await tx.user.create({
        data: {
          roleId: roleRow.id,
          fullName,
          email,
          passwordHash: null, // chosen by the user through the setup link
          receptionistClinics: { create: clinics.map((clinicId) => ({ clinicId })) },
        },
        select: { id: true },
      });
      const token = await createSetupToken(tx, user.id);
      await auditRow(tx, 'ACCOUNT_CREATED', { actor, targetId: user.id, ip });
      return { id: user.id, token };
    });
  } catch (err) {
    if (err.code === 'P2002') throw emailTaken();
    throw err;
  }

  sendSetupLinkLater({ userId: created.id, email, fullName, role, token: created.token });
  return viewUser(created.id);
}

// PATCH /api/admin/users/:id (FR-USR-03): name and email.
async function updateDetails(id, changes, { actor, ip }) {
  const user = await loadUser(prisma, id);
  const data = {};
  if (changes.fullName !== undefined && changes.fullName !== user.fullName) {
    data.fullName = changes.fullName;
  }
  if (changes.email !== undefined && changes.email !== user.email) {
    data.email = changes.email;
    data.emailVerifiedAt = null; // the new address has not been proven yet
  }
  if (Object.keys(data).length === 0) return toView(user);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id }, data });
      await auditRow(tx, 'ACCOUNT_UPDATED', { actor, targetId: id, ip });
    });
  } catch (err) {
    if (err.code === 'P2002') throw emailTaken();
    throw err;
  }
  return viewUser(id);
}

// PATCH /api/admin/users/:id/role (FR-USR-04, FR-USR-07, SEC-AC-04)
async function changeRole(id, { role }, { actor, ip }) {
  refuseSelf(actor, id, 'change the role of');
  const user = await loadUser(prisma, id);
  if (!STAFF_ROLES.includes(user.role.code)) {
    throw conflict(
      'ROLE_CHANGE_NOT_SUPPORTED',
      'Only Receptionist and Administrator roles can be changed here. Patients and doctors ' +
        'have their own profiles (doctors are managed on the Doctors page).',
    );
  }
  if (user.role.code === role) return toView(user);

  await prisma.$transaction(async (tx) => {
    if (user.role.code === 'ADMIN') await assertAnotherAdminRemains(tx, id);
    const roleRow = await tx.role.findUniqueOrThrow({ where: { code: role } });
    await tx.user.update({ where: { id }, data: { roleId: roleRow.id } });
    if (user.role.code === 'RECEPTIONIST') {
      // An administrator is not tied to clinics: end the old assignments (kept as history).
      await tx.receptionistClinic.updateMany({
        where: { userId: id, isActive: true },
        data: { isActive: false, deactivatedAt: new Date() },
      });
    }
    await revokeSessions(tx, id);
    await auditRow(tx, 'ROLE_CHANGED', { actor, targetId: id, ip });
  });
  return viewUser(id);
}

// POST /api/admin/users/:id/deactivate (FR-USR-05, FR-USR-07)
async function deactivate(id, { actor, ip }) {
  refuseSelf(actor, id, 'deactivate');
  const user = await loadUser(prisma, id);
  refuseDoctor(user, 'Deactivate');
  if (!user.isActive) return toView(user);

  await prisma.$transaction(async (tx) => {
    if (user.role.code === 'ADMIN') await assertAnotherAdminRemains(tx, id);
    // Records and appointment history stay; only logging in stops (FR-USR-05).
    await tx.user.update({ where: { id }, data: { isActive: false } });
    await revokeSessions(tx, id);
    // Any unused setup or reset link stops working too.
    await tx.accountToken.updateMany({
      where: { userId: id, usedAt: null },
      data: { usedAt: new Date() },
    });
    await auditRow(tx, 'ACCOUNT_DEACTIVATED', { actor, targetId: id, ip });
  });
  return viewUser(id);
}

// POST /api/admin/users/:id/reactivate (FR-USR-05)
async function reactivate(id, { actor, ip }) {
  const user = await loadUser(prisma, id);
  refuseDoctor(user, 'Reactivate');
  if (user.isActive) return toView(user);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data: { isActive: true } });
    await auditRow(tx, 'ACCOUNT_REACTIVATED', { actor, targetId: id, ip });
  });
  return viewUser(id);
}

// PUT /api/admin/users/:id/clinics (FR-USR-06). Receptionists only: a doctor's clinics
// are part of the doctor profile (CC-45).
async function setClinics(id, { clinicIds }, { actor, ip }) {
  const user = await loadUser(prisma, id);
  if (user.role.code !== 'RECEPTIONIST') {
    throw conflict(
      'NOT_A_RECEPTIONIST',
      'Clinics can be set here for receptionists only. Set a doctor’s clinics on the Doctors page.',
    );
  }
  const wanted = [...new Set(clinicIds)];
  await checkClinics(prisma, wanted);

  await prisma.$transaction(async (tx) => {
    const now = new Date();
    // Old assignments are ended, not deleted, so the history stays.
    await tx.receptionistClinic.updateMany({
      where: { userId: id, isActive: true, clinicId: { notIn: wanted } },
      data: { isActive: false, deactivatedAt: now },
    });
    for (const clinicId of wanted) {
      await tx.receptionistClinic.upsert({
        where: { userId_clinicId: { userId: id, clinicId } },
        update: { isActive: true, deactivatedAt: null },
        create: { userId: id, clinicId },
      });
    }
    // The clinic list is read at login and on every request; ending the sessions makes
    // the change certain everywhere (SEC-AC-04).
    await revokeSessions(tx, id);
    await auditRow(tx, 'CLINIC_ASSIGNMENT_CHANGED', { actor, targetId: id, ip });
  });
  return viewUser(id);
}

// POST /api/admin/users/:id/unlock: ends a lock-out early (CC-30 4.4).
async function unlock(id, { actor, ip }) {
  await loadUser(prisma, id);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: { failedLoginCount: 0, mfaFailedCount: 0, lockedUntil: null },
    });
    await auditRow(tx, 'ACCOUNT_UNLOCKED', { actor, targetId: id, ip });
  });
  return viewUser(id);
}

// POST /api/admin/users/:id/resend-setup (UC-06 3b): the old link stops working.
async function resendSetup(id, { actor, ip }) {
  const user = await loadUser(prisma, id);
  if (!user.isActive || user.passwordHash) {
    throw conflict(
      'SETUP_NOT_PENDING',
      'This account is already set up or deactivated, so no setup link is needed.',
    );
  }
  const token = await prisma.$transaction(async (tx) => {
    const t = await createSetupToken(tx, id);
    await auditRow(tx, 'SETUP_LINK_RESENT', { actor, targetId: id, ip });
    return t;
  });
  sendSetupLinkLater({
    userId: id,
    email: user.email,
    fullName: user.fullName,
    role: user.role.code,
    token,
  });
  return { message: 'A new setup link has been sent. The old link no longer works.' };
}

module.exports = {
  PAGE_SIZE,
  listUsers,
  getUser,
  createStaff,
  updateDetails,
  changeRole,
  deactivate,
  reactivate,
  setClinics,
  unlock,
  resendSetup,
};
