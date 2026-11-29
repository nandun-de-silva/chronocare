// Healthcare service management by the administrator (CC-46, UC-41). Design: CC-29 UC-41;
// CC-6 FR-ADM-10 to 12 and FR-ADM-08; CC-75 11.3.
//
// Rules used everywhere in this file:
// - Every change and its audit row are saved in ONE transaction.
// - A service is deactivated only when no future appointment for it remains (FR-ADM-08,
//   FR-ADM-12). The administrator cancels them first on the Affected appointments screen
//   (UC-40). Reassigning to another doctor would not help, because the service itself is
//   being withdrawn, so only "Cancel" is offered for services.
// - Past appointments and reports keep the service name: every appointment stores its own
//   copy (serviceNameSnapshot, CC-26), so renaming or deactivating never changes them.
// - "Linked to clinics": ChronoCare has no separate service-clinic table (CC-26). A service
//   is offered at the clinics of the doctors who offer it, so the page shows those clinics.
const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');
const affected = require('./affected-appointments.service');
const { literal } = require('../utils/like');

const notFound = () => httpError(404, 'NOT_FOUND', 'Service not found.');
const nameTaken = () =>
  httpError(409, 'NAME_TAKEN', 'A service with this name already exists.', {
    name: ['A service with this name already exists.'],
  });

const SERVICE_SELECT = {
  id: true,
  name: true,
  description: true,
  usualDuration: true,
  isActive: true,
  createdAt: true,
  specialisation: { select: { id: true, name: true, isActive: true } },
  doctors: {
    select: {
      doctor: {
        select: {
          id: true,
          isActive: true,
          user: { select: { fullName: true } },
          clinics: { select: { clinic: { select: { id: true, name: true } } } },
        },
      },
    },
  },
};

function toView(s) {
  const doctors = s.doctors
    .map(({ doctor }) => ({
      id: doctor.id,
      fullName: doctor.user.fullName,
      isActive: doctor.isActive,
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
  // Clinics where an ACTIVE doctor offers the service.
  const clinics = new Map();
  for (const { doctor } of s.doctors) {
    if (!doctor.isActive) continue;
    for (const { clinic } of doctor.clinics) clinics.set(clinic.id, clinic);
  }
  return {
    id: s.id,
    name: s.name,
    description: s.description,
    usualDuration: s.usualDuration,
    status: s.isActive ? 'ACTIVE' : 'DEACTIVATED',
    specialisation: { id: s.specialisation.id, name: s.specialisation.name },
    doctors,
    clinics: [...clinics.values()].sort((a, b) => a.name.localeCompare(b.name)),
    createdAt: s.createdAt,
  };
}

function auditRow(tx, action, { actor, ip }, serviceId) {
  return tx.auditLog.create({
    data: {
      userId: actor.userId,
      action,
      recordType: 'Service',
      recordId: String(serviceId),
      ipAddress: ip || null,
    },
  });
}

async function loadService(db, id) {
  const service = await db.service.findUnique({ where: { id }, select: SERVICE_SELECT });
  if (!service) throw notFound();
  return service;
}

// Only an active specialisation can be chosen (FR-ADM-09); the current one stays allowed.
async function checkSpecialisation(specialisationId, current) {
  if (specialisationId === undefined || specialisationId === current) return;
  const found = await prisma.specialisation.count({
    where: { id: specialisationId, isActive: true },
  });
  if (found !== 1) {
    throw httpError(400, 'VALIDATION_ERROR', 'Choose a specialisation from the list.', {
      specialisationId: ['Choose a specialisation from the list.'],
    });
  }
}

// GET /api/admin/services (FR-ADM-11: all services, filtered by status)
async function listServices({ search, status, specialisationId }) {
  const where = { AND: [] };
  if (search) where.AND.push({ name: { contains: literal(search) } });
  if (status) where.AND.push({ isActive: status === 'ACTIVE' });
  if (specialisationId) where.AND.push({ specialisationId });
  const services = await prisma.service.findMany({
    where,
    select: SERVICE_SELECT,
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  });
  return services.map(toView);
}

// GET /api/admin/services/:id
async function getService(id) {
  const service = toView(await loadService(prisma, id));
  service.futureAppointments = await affected.countFuture(prisma, { serviceId: id });
  return service;
}

// GET /api/admin/services/options: specialisations and doctors for the form.
async function formOptions() {
  const [specialisations, doctors] = await Promise.all([
    prisma.specialisation.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.doctor.findMany({
      where: { isActive: true, user: { isActive: true } },
      select: { id: true, specialisationId: true, user: { select: { fullName: true } } },
      orderBy: { user: { fullName: 'asc' } },
    }),
  ]);
  return {
    specialisations,
    doctors: doctors.map((d) => ({
      id: d.id,
      fullName: d.user.fullName,
      specialisationId: d.specialisationId,
    })),
  };
}

// POST /api/admin/services (FR-ADM-10, UC-41 main flow)
async function createService(input, { actor, ip }) {
  await checkSpecialisation(input.specialisationId);
  let id;
  try {
    id = await prisma.$transaction(async (tx) => {
      const service = await tx.service.create({ data: input, select: { id: true } });
      await auditRow(tx, 'SERVICE_CREATED', { actor, ip }, service.id);
      return service.id;
    });
  } catch (err) {
    if (err.code === 'P2002') throw nameTaken();
    throw err;
  }
  return getService(id);
}

// PATCH /api/admin/services/:id (FR-ADM-11): the same checks as adding.
async function updateService(id, changes, { actor, ip }) {
  const service = await loadService(prisma, id);
  await checkSpecialisation(changes.specialisationId, service.specialisation.id);
  try {
    await prisma.$transaction(async (tx) => {
      await tx.service.update({ where: { id }, data: changes });
      await auditRow(tx, 'SERVICE_UPDATED', { actor, ip }, id);
    });
  } catch (err) {
    if (err.code === 'P2002') throw nameTaken();
    throw err;
  }
  return getService(id);
}

// PUT /api/admin/services/:id/doctors: which doctors offer it (the other side of the
// doctor form's service list in CC-45). New links need active doctors.
async function setDoctors(id, { doctorIds }, { actor, ip }) {
  const service = await loadService(prisma, id);
  const wanted = [...new Set(doctorIds)];
  const current = service.doctors.map(({ doctor }) => doctor.id);
  const newOnes = wanted.filter((d) => !current.includes(d));
  if (newOnes.length) {
    const found = await prisma.doctor.count({
      where: { id: { in: newOnes }, isActive: true, user: { isActive: true } },
    });
    if (found !== newOnes.length) {
      throw httpError(400, 'VALIDATION_ERROR', 'Choose doctors from the list.', {
        doctorIds: ['Choose doctors from the list.'],
      });
    }
  }
  await prisma.$transaction(async (tx) => {
    await tx.doctorService.deleteMany({ where: { serviceId: id, doctorId: { notIn: wanted } } });
    await tx.doctorService.createMany({
      data: wanted.map((doctorId) => ({ doctorId, serviceId: id })),
      skipDuplicates: true,
    });
    await auditRow(tx, 'SERVICE_DOCTORS_CHANGED', { actor, ip }, id);
  });
  return getService(id);
}

// POST /api/admin/services/:id/deactivate (FR-ADM-12; UC-41 3a)
async function deactivateService(id, { actor, ip }) {
  const service = await loadService(prisma, id);
  if (!service.isActive) return getService(id);

  await prisma.$transaction(async (tx) => {
    // Lock the service row, THEN count again, so a booking made at the same moment is
    // either found here or refused by the booking service (same idea as UC-39 1b.5).
    await tx.$queryRaw`SELECT id FROM \`Service\` WHERE id = ${id} FOR UPDATE`;
    const remaining = await affected.countFuture(tx, { serviceId: id });
    if (remaining > 0) {
      throw httpError(
        409,
        'FUTURE_APPOINTMENTS',
        `"${service.name}" still has ${remaining} future appointment(s). Cancel each one first.`,
        { futureAppointments: [String(remaining)] },
      );
    }
    await tx.service.update({ where: { id }, data: { isActive: false } });
    await auditRow(tx, 'SERVICE_DEACTIVATED', { actor, ip }, id);
  });
  return getService(id);
}

// POST /api/admin/services/:id/reactivate (UC-41 3b)
async function reactivateService(id, { actor, ip }) {
  const service = await loadService(prisma, id);
  if (service.isActive) return getService(id);
  await prisma.$transaction(async (tx) => {
    await tx.service.update({ where: { id }, data: { isActive: true } });
    await auditRow(tx, 'SERVICE_REACTIVATED', { actor, ip }, id);
  });
  return getService(id);
}

// GET /api/admin/services/:id/affected-appointments (UC-40 step 1)
async function affectedAppointments(id) {
  await loadService(prisma, id);
  return affected.listAffected({ serviceId: id });
}

module.exports = {
  listServices,
  getService,
  formOptions,
  createService,
  updateService,
  setDoctors,
  deactivateService,
  reactivateService,
  affectedAppointments,
};
