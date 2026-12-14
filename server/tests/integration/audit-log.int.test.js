// Audit log view and retention against real MySQL (CC-57, CC-88).
const { prisma, createPatient, tag } = require('./helpers');

const { listAuditLog } = require('../../src/services/audit-log.service');
const { applyAuditRetention, cleanUpOldRows } = require('../../src/services/retention.service');

afterAll(() => prisma.$disconnect());

const NOW = new Date('2026-11-24T00:00:00.000Z');
const monthsAgo = (months) => {
  const date = new Date(NOW);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date;
};

test('the view filters by user, action and date, and returns BigInt ids as text', async () => {
  const patient = await createPatient();
  const action = `CC57_${tag()
    .toUpperCase()
    .replace(/[^A-Z]/g, '')}_VIEW`;
  await prisma.auditLog.create({
    data: {
      userId: patient.id,
      action,
      recordType: 'User',
      recordId: String(patient.id),
      ipAddress: '203.0.113.10',
      createdAt: new Date('2026-11-20T04:00:00.000Z'),
    },
  });

  const found = await listAuditLog({
    search: patient.email,
    action,
    from: '2026-11-20',
    to: '2026-11-20',
  });
  expect(found.total).toBe(1);
  expect(found.entries[0]).toMatchObject({ user: patient.email, action });
  expect(typeof found.entries[0].id).toBe('string');
  expect(found.actions).toContain(action);

  const otherDay = await listAuditLog({ action, from: '2026-11-21' });
  expect(otherDay.total).toBe(0);
});

test('retention clears old IPs, deletes rows over 2 years and leaves recent rows', async () => {
  const action = `CC57_${tag()
    .toUpperCase()
    .replace(/[^A-Z]/g, '')}_KEEP`;
  const row = (createdAt) => ({
    action,
    recordType: 'User',
    recordId: '1',
    ipAddress: '203.0.113.10',
    createdAt,
  });
  const recent = await prisma.auditLog.create({ data: row(monthsAgo(6)) });
  const old = await prisma.auditLog.create({ data: row(monthsAgo(13)) });
  const expired = await prisma.auditLog.create({ data: row(monthsAgo(25)) });

  await applyAuditRetention(prisma, NOW);

  expect((await prisma.auditLog.findUnique({ where: { id: recent.id } })).ipAddress).toBe(
    '203.0.113.10',
  );
  const cleared = await prisma.auditLog.findUnique({ where: { id: old.id } });
  expect(cleared.ipAddress).toBeNull();
  expect(cleared.action).toBe(action);
  expect(await prisma.auditLog.findUnique({ where: { id: expired.id } })).toBeNull();
});

test('clean-up removes only sessions that ended more than 30 days ago', async () => {
  const patient = await createPatient();
  const session = (suffix, data) =>
    prisma.userSession.create({
      data: { userId: patient.id, tokenHash: `cc57-${tag()}-${suffix}`, ...data },
    });
  const active = await session('active', { expiresAt: new Date(NOW.getTime() + 3600000) });
  const ended = await session('ended', {
    expiresAt: new Date(NOW.getTime() - 40 * 24 * 3600000),
  });

  await cleanUpOldRows(prisma, NOW);

  expect(await prisma.userSession.findUnique({ where: { id: active.id } })).not.toBeNull();
  expect(await prisma.userSession.findUnique({ where: { id: ended.id } })).toBeNull();
});
