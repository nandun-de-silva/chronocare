// The backup file format and its manifest (CC-96, CC-30 section 6 Backups).
//
// File: "CCBACKUP1" + 12-byte IV + AES-256-GCM(gzip(mysqldump output)) + 16-byte tag.
// AES-256-GCM both hides the data and proves it was not changed: with a wrong key or a
// changed byte, decryption fails at the end instead of restoring damaged data.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { pipeline } = require('stream/promises');
const { Transform, Writable } = require('stream');
const { StringDecoder } = require('string_decoder');

const MAGIC = Buffer.from('CCBACKUP1');
const IV_BYTES = 12;
const TAG_BYTES = 16;
const HEADER_BYTES = MAGIC.length + IV_BYTES;

const NAME = /^chronocare-(\d{8}T\d{6}Z)\.(sql\.gz\.enc|manifest\.json)$/;

// 2026-11-25T14:30:00.123Z -> 20261125T143000Z (UTC, sorts by time)
function stampFor(date) {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

function backupNames(date) {
  const stamp = stampFor(date);
  return { data: `chronocare-${stamp}.sql.gz.enc`, manifest: `chronocare-${stamp}.manifest.json` };
}

function dateFromStamp(stamp) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(stamp);
  return new Date(Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]));
}

// Backup files older than the retention period (30 days, decision 13). Only our own
// file names are ever chosen, so nothing else in the folder can be deleted.
function filesToDelete(fileNames, now, retentionDays) {
  const cutoff = now.getTime() - retentionDays * 24 * 60 * 60 * 1000;
  return fileNames.filter((name) => {
    const m = NAME.exec(name);
    return m && dateFromStamp(m[1]).getTime() < cutoff;
  });
}

function latestManifest(fileNames) {
  return (
    fileNames
      .filter((name) => NAME.test(name) && name.endsWith('.manifest.json'))
      .sort()
      .pop() || null
  );
}

function keyFromHex(hex) {
  const key = Buffer.from(hex, 'hex');
  if (key.length !== 32) throw new Error('BACKUP_ENCRYPTION_KEY must be 64 hex characters');
  return key;
}

// Streams source -> gzip -> AES-256-GCM -> file.
async function writeEncrypted(source, file, key) {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  fs.writeFileSync(file, Buffer.concat([MAGIC, iv]), { mode: 0o600 });
  await pipeline(source, zlib.createGzip(), cipher, fs.createWriteStream(file, { flags: 'a' }));
  fs.appendFileSync(file, cipher.getAuthTag());
}

// Returns a stream of the original dump text. Errors if the key is wrong or the file changed.
function readDecrypted(file, key) {
  const { size } = fs.statSync(file);
  if (size < HEADER_BYTES + TAG_BYTES) throw new Error('Backup file is too short');
  const fd = fs.openSync(file, 'r');
  const header = Buffer.alloc(HEADER_BYTES);
  const tag = Buffer.alloc(TAG_BYTES);
  try {
    fs.readSync(fd, header, 0, HEADER_BYTES, 0);
    fs.readSync(fd, tag, 0, TAG_BYTES, size - TAG_BYTES);
  } finally {
    fs.closeSync(fd);
  }
  if (!header.subarray(0, MAGIC.length).equals(MAGIC))
    throw new Error('Not a ChronoCare backup file');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, header.subarray(MAGIC.length));
  decipher.setAuthTag(tag);
  const body = fs.createReadStream(file, { start: HEADER_BYTES, end: size - TAG_BYTES - 1 });
  return [body, decipher, zlib.createGunzip()];
}

// Decrypts the whole file without keeping it, to prove the key and the file are good
// before anything is written to MySQL.
async function verifyDecrypts(file, key) {
  let bytes = 0;
  const sink = new Writable({
    write(chunk, _enc, done) {
      bytes += chunk.length;
      done();
    },
  });
  await pipeline(...readDecrypted(file, key), sink);
  return bytes;
}

async function sha256File(file) {
  const hash = crypto.createHash('sha256');
  await pipeline(fs.createReadStream(file), hash);
  return hash.digest('hex');
}

// Passes the mysqldump text through unchanged and counts the rows of every table on
// the way. The dump is made with --skip-extended-insert, so each row is one line
// "INSERT INTO `Table` VALUES (...)". The counts come from the same snapshot as the
// dump, so they always match what the backup really holds.
class DumpCounter extends Transform {
  constructor() {
    super();
    this.decoder = new StringDecoder('utf8');
    this.rest = '';
    this.rows = {};
    this.maxAuditLogId = null;
  }

  readLine(line) {
    const table = /^CREATE TABLE `([^`]+)`/.exec(line);
    if (table) {
      this.rows[table[1]] = this.rows[table[1]] || 0;
      return;
    }
    const insert = /^INSERT INTO `([^`]+)` VALUES \((\d+)?/.exec(line);
    if (!insert) return;
    this.rows[insert[1]] = (this.rows[insert[1]] || 0) + 1;
    if (insert[1].toLowerCase() === 'auditlog' && insert[2]) {
      const id = BigInt(insert[2]);
      if (this.maxAuditLogId === null || id > this.maxAuditLogId) this.maxAuditLogId = id;
    }
  }

  _transform(chunk, _enc, done) {
    const lines = (this.rest + this.decoder.write(chunk)).split('\n');
    this.rest = lines.pop();
    lines.forEach((line) => this.readLine(line));
    done(null, chunk);
  }

  _flush(done) {
    this.readLine(this.rest + this.decoder.end());
    done();
  }

  result() {
    return {
      rows: this.rows,
      maxAuditLogId: this.maxAuditLogId === null ? null : String(this.maxAuditLogId),
    };
  }
}

function readManifest(file) {
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  return { ...manifest, dataPath: path.join(path.dirname(file), manifest.file) };
}

module.exports = {
  backupNames,
  filesToDelete,
  latestManifest,
  keyFromHex,
  writeEncrypted,
  readDecrypted,
  verifyDecrypts,
  sha256File,
  DumpCounter,
  readManifest,
};
