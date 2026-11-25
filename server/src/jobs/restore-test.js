// npm run job:restore-test -w server [-- manifest-file] [-- --keep]
// (CC-96, CC-30 section 6 Restore testing, CC-10 NFR-AVL-03)
//
// Restores a backup into a SEPARATE database (<live name>_restore), never the live one,
// and passes only if:
//   1. the file's SHA-256 matches the manifest, and it decrypts with the key
//   2. every table has the same row count as the manifest (not the live database,
//      which has changed since), with the same migration and highest AuditLog id
//   3. the app starts against it: /api/health says the database is up, appointments
//      can be read, and the login route answers (a wrong password is refused)
// The result is added to restore-log.md in BACKUP_DIR. The test database is deleted
// afterwards unless --keep is given.
const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream/promises');

// The restored database must be chosen before config/env.js is loaded, because the
// app and Prisma read DATABASE_URL from it. dotenv never overwrites a value already set.
require('dotenv').config();
const tools = require('../lib/mysql-tools');
const backupFile = require('../lib/backup-file');

const LIVE_URL = process.env.DATABASE_URL;
const keep = process.argv.includes('--keep');
const manifestArg = process.argv.slice(2).find((arg) => !arg.startsWith('--'));

function restoreName(liveName) {
  const name = tools.assertPlainName(`${liveName}_restore`);
  if (name === liveName) throw new Error('The restore database must not be the live database');
  return name;
}

function check(results, name, ok, detail) {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` (${detail})` : ''}`);
}

async function restoreInto(optionFile, mysql, database, manifest, key) {
  await tools.runSql(
    mysql,
    optionFile,
    null,
    `DROP DATABASE IF EXISTS \`${database}\`; CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4;`,
  );
  const child = tools.startTool(mysql, optionFile, ['--default-character-set=utf8mb4', database]);
  const results = await Promise.allSettled([
    pipeline(...backupFile.readDecrypted(manifest.dataPath, key), child.stdin),
    tools.finished(child, 'mysql'),
  ]);
  const failed = results.find((r) => r.status === 'rejected');
  if (failed) throw failed.reason;
}

async function compareWithManifest(optionFile, mysql, database, manifest, results) {
  const tables = Object.keys(manifest.rows).map(tools.assertPlainName);
  const countSql = tables.map((t) => `SELECT '${t}', COUNT(*) FROM \`${t}\``).join(' UNION ALL ');
  const counted = Object.fromEntries(
    (await tools.runSql(mysql, optionFile, database, `${countSql};`)).map(([t, n]) => [
      t,
      Number(n),
    ]),
  );
  const wrong = tables.filter((t) => counted[t] !== manifest.rows[t]);
  const total = tables.reduce((sum, t) => sum + manifest.rows[t], 0);
  check(
    results,
    'Row counts match the manifest',
    wrong.length === 0,
    wrong.length
      ? `different: ${wrong.map((t) => `${t} ${counted[t]} vs ${manifest.rows[t]}`).join(', ')}`
      : `${tables.length} tables, ${total} rows`,
  );

  const [[migration] = []] = await tools.runSql(
    mysql,
    optionFile,
    database,
    'SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name DESC LIMIT 1;',
  );
  check(results, 'Migration version matches', migration === manifest.migration, migration);

  const auditTable = tables.find((t) => t.toLowerCase() === 'auditlog');
  if (auditTable) {
    const [[maxId] = []] = await tools.runSql(
      mysql,
      optionFile,
      database,
      `SELECT MAX(id) FROM \`${auditTable}\`;`,
    );
    const found = maxId === 'NULL' ? null : maxId;
    check(results, 'Highest AuditLog id matches', found === manifest.maxAuditLogId, found);
  }
}

// Starts the real app against the restored database, inside this process.
async function smokeTest(manifest, results) {
  const env = require('../config/env');
  const app = require('../app');
  const prisma = require('../lib/prisma');
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    const health = await (await fetch(`${base}/health`)).json();
    check(
      results,
      'App starts, /api/health database up',
      health.database === 'up',
      health.database,
    );

    const appointmentRows = Object.entries(manifest.rows).find(
      ([t]) => t.toLowerCase() === 'appointment',
    );
    const expected = Math.min(5, appointmentRows ? appointmentRows[1] : 0);
    const latest = await prisma.appointment.findMany({
      take: 5,
      orderBy: { id: 'desc' },
      select: { id: true },
    });
    check(
      results,
      'Appointments can be read',
      latest.length === expected,
      `${latest.length} of the latest 5`,
    );

    const patient = await prisma.user.findFirst({
      where: { role: { code: 'PATIENT' } },
      select: { email: true },
    });
    if (patient) {
      const res = await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-ChronoCare-Request': '1',
          Origin: env.CLIENT_ORIGIN,
        },
        body: JSON.stringify({
          email: patient.email,
          password: 'cc96-restore-test-wrong-password',
        }),
      });
      check(
        results,
        'Login route answers (wrong password refused)',
        res.status === 401,
        `HTTP ${res.status}`,
      );
    }
  } finally {
    server.closeAllConnections(); // fetch keeps connections open; close them now
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  }
}

function writeRecord(dir, manifest, database, results, seconds) {
  const logFile = path.join(dir, 'restore-log.md');
  if (!fs.existsSync(logFile)) {
    fs.writeFileSync(
      logFile,
      '# ChronoCare restore test log (CC-96)\n\n| Date (UTC) | Backup | Restored into | Checks passed | Time | Result |\n| --- | --- | --- | --- | --- | --- |\n',
    );
  }
  const passed = results.filter((r) => r.ok).length;
  const result = passed === results.length ? 'PASS' : 'FAIL';
  const failedNames = results.filter((r) => !r.ok).map((r) => r.name);
  fs.appendFileSync(
    logFile,
    `| ${new Date().toISOString()} | ${manifest.file} | ${database} | ${passed} of ${results.length}${failedNames.length ? ` (failed: ${failedNames.join('; ')})` : ''} | ${seconds} s | ${result} |\n`,
  );
  return { result, logFile };
}

async function main() {
  if (!LIVE_URL)
    throw new Error('DATABASE_URL is missing - copy server/.env.example to server/.env');
  const { BACKUP_DIR, BACKUP_ENCRYPTION_KEY, MYSQL_BIN_DIR } = process.env;
  if (!BACKUP_DIR || !BACKUP_ENCRYPTION_KEY)
    throw new Error('Set BACKUP_DIR and BACKUP_ENCRYPTION_KEY in server/.env');
  const key = backupFile.keyFromHex(BACKUP_ENCRYPTION_KEY);
  const dir = path.resolve(BACKUP_DIR);
  const manifestFile = manifestArg
    ? path.resolve(manifestArg)
    : path.join(dir, backupFile.latestManifest(fs.readdirSync(dir)) || '');
  if (!fs.existsSync(manifestFile) || !manifestFile.endsWith('.manifest.json')) {
    throw new Error(`No backup manifest found in ${dir}. Run npm run job:backup -w server first.`);
  }
  const manifest = backupFile.readManifest(manifestFile);

  const live = tools.connectionFromUrl(LIVE_URL);
  const database = restoreName(live.database);
  const mysql = tools.findTool('mysql', MYSQL_BIN_DIR);
  const results = [];
  const started = Date.now();
  console.log(`Restore test of ${manifest.file} (made ${manifest.createdAt}) into ${database}`);

  try {
    await tools.withOptionFile(live, async (optionFile) => {
      const sha = await backupFile.sha256File(manifest.dataPath);
      check(results, 'SHA-256 matches the manifest', sha === manifest.sha256);
      if (sha !== manifest.sha256) return;
      await backupFile.verifyDecrypts(manifest.dataPath, key);
      check(results, 'Decrypts with the key (not changed)', true);

      await restoreInto(optionFile, mysql, database, manifest, key);
      check(results, 'Restored into a separate database', true, database);
      await compareWithManifest(optionFile, mysql, database, manifest, results);

      process.env.DATABASE_URL = tools.urlWithDatabase(LIVE_URL, database);
      await smokeTest(manifest, results);

      if (!keep) await tools.runSql(mysql, optionFile, null, `DROP DATABASE \`${database}\`;`);
    });
  } catch (error) {
    // A failed restore is recorded too: the log must show every test, not only the good ones.
    check(results, 'Restore test ran to the end', false, error.message);
  }

  const seconds = Math.round((Date.now() - started) / 1000);
  const { result, logFile } = writeRecord(dir, manifest, database, results, seconds);
  console.log(`Restore test ${result} in ${seconds} s. Recorded in ${logFile}`);
  if (keep) console.log(`The restored database ${database} was kept. Delete it when you are done.`);
  if (result !== 'PASS') process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error('Restore test failed:', error.message);
    process.exitCode = 1;
  })
  // The app's timers (rate limits, email queue) must not keep a scheduled run waiting.
  .finally(() => process.exit());
