// npm run job:backup -w server (CC-96, CC-9 SEC-DATA-04, CC-10 NFR-AVL-03).
// Makes one encrypted mysqldump of the database and its manifest in BACKUP_DIR, then
// deletes backups older than BACKUP_RETENTION_DAYS (30). Windows Task Scheduler runs
// it once a day (docs/deployment.md section 5).
const fs = require('fs');
const path = require('path');

const env = require('../config/env');
const tools = require('../lib/mysql-tools');
const backupFile = require('../lib/backup-file');

const LATEST_MIGRATION_SQL =
  'SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ' +
  'ORDER BY migration_name DESC LIMIT 1;';

function checkSettings() {
  if (!env.BACKUP_DIR || !env.BACKUP_ENCRYPTION_KEY) {
    throw new Error(
      'Set BACKUP_DIR and BACKUP_ENCRYPTION_KEY in server/.env (docs/deployment.md section 5)',
    );
  }
  const repo = path.resolve(__dirname, '..', '..', '..');
  const dir = path.resolve(env.BACKUP_DIR);
  if (dir === repo || dir.startsWith(repo + path.sep)) {
    throw new Error('BACKUP_DIR must be outside the repository, so backups can never be committed');
  }
  return dir;
}

async function main() {
  const dir = checkSettings();
  const key = backupFile.keyFromHex(env.BACKUP_ENCRYPTION_KEY);
  const connection = tools.connectionFromUrl(env.DATABASE_URL);
  const mysql = tools.findTool('mysql', env.MYSQL_BIN_DIR);
  const mysqldump = tools.findTool('mysqldump', env.MYSQL_BIN_DIR);

  fs.mkdirSync(dir, { recursive: true });
  const startedAt = new Date();
  const names = backupFile.backupNames(startedAt);
  const dataPath = path.join(dir, names.data);
  const counter = new backupFile.DumpCounter();

  try {
    await tools.withOptionFile(connection, async (optionFile) => {
      const [[migration] = []] = await tools.runSql(
        mysql,
        optionFile,
        connection.database,
        LATEST_MIGRATION_SQL,
      );
      const dump = tools.startTool(mysqldump, optionFile, [
        '--single-transaction', // one consistent snapshot, without stopping the app
        '--quick',
        '--skip-extended-insert', // one row per line, so DumpCounter can count rows
        '--no-autocommit', // faster restore: one commit per table
        '--no-tablespaces',
        '--hex-blob',
        '--set-gtid-purged=OFF',
        '--default-character-set=utf8mb4',
        connection.database,
      ]);
      dump.stdin.end();
      // Wait for both, so the file is closed before a failed one is deleted.
      const results = await Promise.allSettled([
        backupFile.writeEncrypted(dump.stdout.pipe(counter), dataPath, key),
        tools.finished(dump, 'mysqldump'),
      ]);
      const failed = results.find((r) => r.status === 'rejected');
      if (failed) throw failed.reason;
      counter.migration = migration || null;
    });
  } catch (error) {
    fs.rmSync(dataPath, { force: true }); // never leave half a backup behind
    throw error;
  }

  const { rows, maxAuditLogId } = counter.result();
  const manifest = {
    file: names.data,
    createdAt: startedAt.toISOString(),
    finishedAt: new Date().toISOString(),
    database: connection.database,
    migration: counter.migration,
    rows,
    maxAuditLogId,
    sizeBytes: fs.statSync(dataPath).size,
    sha256: await backupFile.sha256File(dataPath),
    encryption: 'AES-256-GCM, gzip inside',
  };
  fs.writeFileSync(path.join(dir, names.manifest), `${JSON.stringify(manifest, null, 2)}\n`, {
    mode: 0o600,
  });

  const old = backupFile.filesToDelete(fs.readdirSync(dir), new Date(), env.BACKUP_RETENTION_DAYS);
  old.forEach((name) => fs.rmSync(path.join(dir, name), { force: true }));

  const total = Object.values(rows).reduce((sum, n) => sum + n, 0);
  console.log(`Backup finished: ${names.data}`);
  console.log(
    `  ${Object.keys(rows).length} tables, ${total} rows, migration ${manifest.migration}`,
  );
  console.log(`  SHA-256 ${manifest.sha256}`);
  console.log(`  ${old.length} files older than ${env.BACKUP_RETENTION_DAYS} days deleted`);
}

main().catch((error) => {
  console.error('Backup failed:', error.message);
  process.exitCode = 1;
});
