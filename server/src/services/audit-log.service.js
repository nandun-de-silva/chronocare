// Read-only view of the audit log for administrators (CC-57, UC-07, CC-30 section 8).
// This file only reads: no API route updates or deletes audit rows (SEC-LOG-04).
const prisma = require('../lib/prisma');
const { literal } = require('../utils/like');

const PAGE_SIZE = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

// Dates on the page are Sri Lanka dates, so a day starts at 00:00 in Asia/Colombo.
const colomboDayStart = (date) => new Date(`${date}T00:00:00.000+05:30`);

function buildWhere({ search, action, from, to }) {
  const where = {};
  if (action) where.action = action;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = colomboDayStart(from);
    if (to) where.createdAt.lt = new Date(colomboDayStart(to).getTime() + DAY_MS);
  }
  if (search) {
    where.OR = [
      { recordId: search },
      { actor: { is: { email: { contains: literal(search) } } } },
      { actor: { is: { fullName: { contains: literal(search) } } } },
    ];
  }
  return where;
}

const toView = (row) => ({
  id: row.id.toString(), // BigInt cannot be sent as JSON
  createdAt: row.createdAt,
  user: row.actor?.email ?? null,
  action: row.action,
  recordType: row.recordType,
  recordId: row.recordId,
  ipAddress: row.ipAddress,
});

async function listAuditLog({ page = 1, ...filters }) {
  const where = buildWhere(filters);
  const [total, rows, actions] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        createdAt: true,
        action: true,
        recordType: true,
        recordId: true,
        ipAddress: true,
        actor: { select: { email: true } },
      },
    }),
    prisma.auditLog.findMany({
      distinct: ['action'],
      orderBy: { action: 'asc' },
      select: { action: true },
    }),
  ]);
  return {
    entries: rows.map(toView),
    actions: actions.map((row) => row.action),
    total,
    page,
    pageSize: PAGE_SIZE,
  };
}

module.exports = { PAGE_SIZE, buildWhere, listAuditLog };
