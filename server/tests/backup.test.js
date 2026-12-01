// CC-96: the backup file format, the row counter, retention and the MySQL helpers.
// The real backup and restore against MySQL are in tests/integration/backup-restore.int.test.js.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Readable, Writable } = require('stream');
const { pipeline } = require('stream/promises');

const backupFile = require('../src/lib/backup-file');
const tools = require('../src/lib/mysql-tools');

const DUMP = [
  'CREATE TABLE `Clinic` (',
  ') ENGINE=InnoDB;',
  'CREATE TABLE `AuditLog` (',
  ') ENGINE=InnoDB;',
  "INSERT INTO `AuditLog` VALUES (7,NULL,'LOGIN_FAILED','User','1',NULL,'2026-11-25');",
  "INSERT INTO `AuditLog` VALUES (12,NULL,'a value with VALUES (99 inside','User','1',NULL,'2026-11-25');",
  "INSERT INTO `AuditLog` VALUES (9,NULL,'x','User','1',NULL,'2026-11-25');",
  'CREATE TABLE `Doctor` (',
  "INSERT INTO `Doctor` VALUES (1,'Nimal Perera  Colombo');",
  '',
].join('\n');

async function readAll(streams) {
  const parts = [];
  await pipeline(
    ...streams,
    new Writable({
      write(chunk, _enc, done) {
        parts.push(chunk);
        done();
      },
    }),
  );
  return Buffer.concat(parts).toString('utf8');
}

describe('encrypted backup files', () => {
  let dir;
  const key = crypto.randomBytes(32);

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc96-backup-'));
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('decrypts back to exactly the original dump', async () => {
    const file = path.join(dir, 'b.enc');
    await backupFile.writeEncrypted(Readable.from([DUMP]), file, key);

    expect(fs.readFileSync(file).includes('Nimal')).toBe(false); // not readable on disk
    expect(await readAll(backupFile.readDecrypted(file, key))).toBe(DUMP);
    expect(await backupFile.verifyDecrypts(file, key)).toBe(Buffer.byteLength(DUMP));
  });

  it('fails with the wrong key', async () => {
    const file = path.join(dir, 'b.enc');
    await backupFile.writeEncrypted(Readable.from([DUMP]), file, key);

    await expect(backupFile.verifyDecrypts(file, crypto.randomBytes(32))).rejects.toThrow();
  });

  it('fails when one byte of the file was changed', async () => {
    const file = path.join(dir, 'b.enc');
    await backupFile.writeEncrypted(Readable.from([DUMP]), file, key);
    const bytes = fs.readFileSync(file);
    bytes[30] ^= 0xff;
    fs.writeFileSync(file, bytes);

    await expect(backupFile.verifyDecrypts(file, key)).rejects.toThrow();
  });

  it('refuses a file that is not a ChronoCare backup', () => {
    const file = path.join(dir, 'other.enc');
    fs.writeFileSync(file, Buffer.alloc(64));
    expect(() => backupFile.readDecrypted(file, key)).toThrow(/Not a ChronoCare backup/);
  });

  it('checks the key length', () => {
    expect(() => backupFile.keyFromHex('abcd')).toThrow(/64 hex/);
  });
});

describe('DumpCounter', () => {
  it('counts rows per table, keeps empty tables and finds the highest AuditLog id', async () => {
    const counter = new backupFile.DumpCounter();
    // Split the text in awkward places, as a real stream would.
    const chunks = DUMP.match(/[\s\S]{1,7}/g);
    const out = await readAll([Readable.from(chunks), counter]);

    expect(out).toBe(DUMP); // passes the dump through unchanged
    expect(counter.result()).toEqual({
      rows: { Clinic: 0, AuditLog: 3, Doctor: 1 },
      maxAuditLogId: '12',
    });
  });

  it('reports no AuditLog id when there are no audit rows', async () => {
    const counter = new backupFile.DumpCounter();
    await readAll([Readable.from(['CREATE TABLE `auditlog` (\n']), counter]);
    expect(counter.result()).toEqual({ rows: { auditlog: 0 }, maxAuditLogId: null });
  });
});

describe('backup names and retention (30 days, decision 13)', () => {
  const now = new Date('2026-11-25T02:00:00Z');

  it('names files by UTC time', () => {
    expect(backupFile.backupNames(now)).toEqual({
      data: 'chronocare-20261125T020000Z.sql.gz.enc',
      manifest: 'chronocare-20261125T020000Z.manifest.json',
    });
  });

  it('deletes only our own backup files older than the retention period', () => {
    const files = [
      'chronocare-20261024T020000Z.sql.gz.enc', // 32 days old
      'chronocare-20261024T020000Z.manifest.json',
      'chronocare-20261027T020000Z.sql.gz.enc', // 29 days old
      'restore-log.md',
      'chronocare-old-notes.txt',
    ];
    expect(backupFile.filesToDelete(files, now, 30)).toEqual([
      'chronocare-20261024T020000Z.sql.gz.enc',
      'chronocare-20261024T020000Z.manifest.json',
    ]);
  });

  it('finds the newest manifest', () => {
    const files = [
      'chronocare-20261124T020000Z.manifest.json',
      'chronocare-20261125T020000Z.manifest.json',
      'x.json',
    ];
    expect(backupFile.latestManifest(files)).toBe('chronocare-20261125T020000Z.manifest.json');
    expect(backupFile.latestManifest([])).toBeNull();
  });
});

describe('mysql-tools', () => {
  it('reads DATABASE_URL, including escaped special characters', () => {
    expect(
      tools.connectionFromUrl('mysql://root:p%40ss%3Aw%2Frd@127.0.0.1:3307/chronocare'),
    ).toEqual({
      host: '127.0.0.1',
      port: 3307,
      user: 'root',
      password: 'p@ss:w/rd',
      database: 'chronocare',
    });
    expect(() => tools.connectionFromUrl('postgres://x@y/z')).toThrow(/mysql:\/\//);
  });

  it('points the same connection at another database', () => {
    expect(
      tools.urlWithDatabase('mysql://u:p@localhost:3306/chronocare', 'chronocare_restore'),
    ).toBe('mysql://u:p@localhost:3306/chronocare_restore');
  });

  it('quotes the password in the option file, so quotes and backslashes are safe', () => {
    const text = tools.optionFileText({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: 'a"b\\c',
    });
    expect(text).toContain('password="a\\"b\\\\c"');
  });

  it('only allows plain names in SQL', () => {
    expect(tools.assertPlainName('chronocare_restore')).toBe('chronocare_restore');
    expect(() => tools.assertPlainName('x`; DROP DATABASE chronocare; --')).toThrow(/Unexpected/);
  });
});

describe('mysql output (runSql)', () => {
  it.each([
    ['Linux', '\n'],
    ['Windows', '\r\n'],
  ])('reads the rows without line endings on %s', (_system, eol) => {
    const output = ['612', 'Appointment\t10000', 'NULL'].join(eol) + eol;

    expect(tools.parseRows(output)).toEqual([['612'], ['Appointment', '10000'], ['NULL']]);
  });
});
