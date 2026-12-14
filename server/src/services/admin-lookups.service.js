// Specialisations and consultation types (CC-45, UC-43; CC-6 FR-ADM-09; CC-75 11.5).
// Items can be added, renamed, deactivated and reactivated. Nothing is deleted: doctors,
// services and appointments that already use an item keep it. A deactivated item cannot
// be chosen for new doctors or services (admin-doctors.service.js checks isActive).
const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');

// The two lists share one set of functions; only the table and the audit name differ.
const LISTS = {
  specialisations: { model: 'specialisation', record: 'Specialisation', label: 'specialisation' },
  'consultation-types': {
    model: 'consultationType',
    record: 'ConsultationType',
    label: 'consultation type',
  },
};

const SELECT = { id: true, name: true, description: true, isActive: true };

function listOf(kind) {
  const list = LISTS[kind];
  if (!list) throw httpError(404, 'NOT_FOUND', 'List not found.');
  return list;
}

const nameTaken = (label) =>
  httpError(409, 'NAME_TAKEN', `This ${label} already exists.`, {
    name: [`This ${label} already exists.`],
  });

function auditRow(tx, action, list, id, { actor, ip }) {
  return tx.auditLog.create({
    data: {
      userId: actor.userId,
      action,
      recordType: list.record,
      recordId: String(id),
      ipAddress: ip || null,
    },
  });
}

// GET /api/admin/specialisations, /api/admin/consultation-types (all, with status)
function listItems(kind) {
  const { model } = listOf(kind);
  return prisma[model].findMany({ select: SELECT, orderBy: { name: 'asc' } });
}

// POST (UC-43 main flow)
async function addItem(kind, { name, description }, ctx) {
  const list = listOf(kind);
  try {
    return await prisma.$transaction(async (tx) => {
      const item = await tx[list.model].create({
        data: { name, description: description || null },
        select: SELECT,
      });
      await auditRow(tx, 'LOOKUP_ADDED', list, item.id, ctx);
      return item;
    });
  } catch (err) {
    if (err.code === 'P2002') throw nameTaken(list.label);
    throw err;
  }
}

// PATCH (rename, change description, deactivate or reactivate; UC-43 3a, 3b)
async function updateItem(kind, id, changes, ctx) {
  const list = listOf(kind);
  const item = await prisma[list.model].findUnique({ where: { id }, select: SELECT });
  if (!item) throw httpError(404, 'NOT_FOUND', `This ${list.label} was not found.`);

  let action = 'LOOKUP_UPDATED';
  if (changes.isActive === false && item.isActive) action = 'LOOKUP_DEACTIVATED';
  if (changes.isActive === true && !item.isActive) action = 'LOOKUP_REACTIVATED';

  try {
    return await prisma.$transaction(async (tx) => {
      const saved = await tx[list.model].update({ where: { id }, data: changes, select: SELECT });
      await auditRow(tx, action, list, id, ctx);
      return saved;
    });
  } catch (err) {
    if (err.code === 'P2002') throw nameTaken(list.label);
    throw err;
  }
}

module.exports = { LISTS, listItems, addItem, updateItem };
