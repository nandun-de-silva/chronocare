// Runs the MySQL command-line tools (mysqldump, mysql) for the backup jobs (CC-96).
// The password is never put on the command line, where other programs could read it:
// it goes into a temporary option file that only this user can read, deleted afterwards.
// SQL is sent on standard input, not as an argument.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

// Where the MySQL installer puts the tools on Windows (setup guide 1.3).
const WINDOWS_DIRS = [
  'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin',
  'C:\\Program Files\\MySQL\\MySQL Server 8.4\\bin',
];

// mysql://USER:PASSWORD@HOST:PORT/DATABASE, with %40 style escapes (setup guide 3.2).
function connectionFromUrl(url) {
  const u = new URL(url);
  if (u.protocol !== 'mysql:') throw new Error('DATABASE_URL must start with mysql://');
  const database = decodeURIComponent(u.pathname.replace(/^\//, ''));
  if (!database) throw new Error('DATABASE_URL has no database name');
  return {
    host: u.hostname || 'localhost',
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database,
  };
}

// The same connection, but to another database (the restore test database).
function urlWithDatabase(url, database) {
  const u = new URL(url);
  u.pathname = `/${encodeURIComponent(database)}`;
  return u.toString();
}

// Only plain names are ever put into SQL, so a strange name cannot inject SQL.
function assertPlainName(name) {
  if (!/^[A-Za-z0-9_]+$/.test(name)) throw new Error(`Unexpected database or table name: ${name}`);
  return name;
}

function optionFileText({ host, port, user, password }) {
  const quote = (v) => `"${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  return [
    '[client]',
    `host=${quote(host)}`,
    `port=${port}`,
    `user=${quote(user)}`,
    `password=${quote(password)}`,
    '',
  ].join('\n');
}

async function withOptionFile(connection, work) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chronocare-mysql-'));
  const file = path.join(dir, 'client.cnf');
  fs.writeFileSync(file, optionFileText(connection), { mode: 0o600 });
  try {
    return await work(file);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function findTool(name, binDir) {
  const exe = process.platform === 'win32' ? `${name}.exe` : name;
  const dirs = [binDir, ...(process.platform === 'win32' ? WINDOWS_DIRS : [])].filter(Boolean);
  const found = dirs.map((dir) => path.join(dir, exe)).find((file) => fs.existsSync(file));
  return found || exe; // otherwise rely on the PATH
}

// Starts a tool. The option file must be the first argument (a MySQL rule).
function startTool(tool, optionFile, args) {
  return spawn(tool, [`--defaults-extra-file=${optionFile}`, ...args], { windowsHide: true });
}

// Resolves when the tool ends with exit code 0; otherwise rejects with its error text.
function finished(child, label) {
  let errorText = '';
  child.stderr.on('data', (data) => {
    errorText += data;
  });
  return new Promise((resolve, reject) => {
    child.on('error', (error) =>
      reject(new Error(`${label} could not start (${error.message}). Set MYSQL_BIN_DIR.`)),
    );
    child.on('close', (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`${label} failed: ${errorText.trim() || `exit code ${code}`}`)),
    );
  });
}

// mysql.exe ends its lines with \r\n on Windows. Without removing the \r, the last
// column of every row would keep it ("612\r"), and comparisons would fail.
function parseRows(output) {
  return output
    .split(/\r?\n/)
    .filter((line) => line !== '')
    .map((line) => line.split('\t'));
}

// Runs SQL with the mysql tool and returns the result rows as arrays of text.
async function runSql(tool, optionFile, database, sql) {
  const args = ['--batch', '--skip-column-names', '--default-character-set=utf8mb4'];
  const child = startTool(tool, optionFile, database ? [...args, database] : args);
  let output = '';
  child.stdout.on('data', (data) => {
    output += data;
  });
  const done = finished(child, 'mysql');
  child.stdin.end(sql);
  await done;
  return parseRows(output);
}

module.exports = {
  connectionFromUrl,
  urlWithDatabase,
  assertPlainName,
  optionFileText,
  withOptionFile,
  findTool,
  startTool,
  finished,
  parseRows,
  runSql,
};
