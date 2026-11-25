// CC-96 on real MySQL: a backup of the test database restores into a separate
// database and passes every restore check (CC-30 section 6, CC-10 NFR-AVL-03).
// Needs mysqldump and mysql (installed with MySQL, and on the GitHub runner).
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const prisma = require('../../src/lib/prisma');

const JOBS = path.join(__dirname, '..', '..', 'src', 'jobs');

describe('daily backup and restore test (CC-96)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc96-int-'));
  const key = crypto.randomBytes(32).toString('hex');

  // Runs a job like the scheduler does, from a folder with no server/.env.
  const runJob = (job, backupKey = key) => {
    const result = spawnSync(process.execPath, [path.join(JOBS, job)], {
      cwd: dir,
      env: { ...process.env, BACKUP_DIR: dir, BACKUP_ENCRYPTION_KEY: backupKey },
      encoding: 'utf8',
    });
    return { status: result.status, stdout: result.stdout, stderr: result.stderr };
  };
  const lastLogLine = () =>
    fs.readFileSync(path.join(dir, 'restore-log.md'), 'utf8').trim().split('\n').pop();

  afterAll(async () => {
    fs.rmSync(dir, { recursive: true, force: true });
    await prisma.$disconnect();
  });

  it('makes an encrypted backup with a manifest that matches the database', async () => {
    expect(runJob('backup.js')).toMatchObject({ status: 0 });

    const manifestName = fs.readdirSync(dir).find((f) => f.endsWith('.manifest.json'));
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, manifestName), 'utf8'));
    const rowsFor = (table) =>
      Object.entries(manifest.rows).find(([t]) => t.toLowerCase() === table)[1];

    expect(manifest.migration).toMatch(/^\d{14}_/);
    expect(manifest.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(rowsFor('role')).toBe(await prisma.role.count());
    expect(rowsFor('clinic')).toBe(await prisma.clinic.count());
    // The file on disk is encrypted: no SQL or seed data can be read in it.
    expect(fs.readFileSync(path.join(dir, manifest.file)).includes('INSERT INTO')).toBe(false);
  }, 180000);

  it('restores into chronocare_test_restore, passes every check and records it', async () => {
    const restore = runJob('restore-test.js');
    expect(restore).toMatchObject({
      status: 0,
      stdout: expect.stringMatching(/Restore test PASS/),
    });
    expect(restore.stdout).not.toMatch(/FAIL/);
    expect(lastLogLine()).toMatch(/chronocare_test_restore \| (\d+) of \1 \| \d+ s \| PASS \|$/);

    // The test database is deleted afterwards.
    const left = await prisma.$queryRaw`SHOW DATABASES LIKE 'chronocare_test_restore'`;
    expect(left).toHaveLength(0);
  }, 300000);

  it('fails and records FAIL with the wrong key', () => {
    const wrongKey = runJob('restore-test.js', crypto.randomBytes(32).toString('hex'));

    expect(wrongKey.status).toBe(1);
    expect(lastLogLine()).toMatch(/\| FAIL \|$/);
  }, 120000);
});
