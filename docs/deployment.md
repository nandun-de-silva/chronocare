# ChronoCare demo deployment, backups and restore (CC-96)

| | |
| --- | --- |
| Ticket | CC-96 Deploy the demo over HTTPS with daily backups and a tested restore |
| Owner / reviewer | Nandun / Chavinda |
| Requirements | CC-9 SEC-DATA-01, SEC-DATA-02, SEC-DATA-04; CC-10 NFR-AVL-02, NFR-AVL-03 |
| Design | CC-25 `docs/design/architecture.md` section 6; CC-30 `docs/design/security-design.md` sections 4.9 and 6 |

## 1. Hosting decision

Decided by Nandun on 24 Nov 2026 (comment on CC-96): **the demo runs on a team laptop**. ChronoCare is not hosted on the internet. This is stated as a limitation in the report (section 10).

The layout is the one in CC-25 section 6, on one machine:

| Part | Where it runs |
| --- | --- |
| Website (built React files) | Served by the API itself (`SERVE_CLIENT=true`), so the site and `/api` share one address, as in CC-25 |
| API | One Node.js process, HTTPS on port **4443**; port **8080** only redirects to HTTPS |
| Database | MySQL 8 on the same laptop |
| Email | Mailpit on the same laptop (no real emails are sent in the demo) |
| Backups | Encrypted files in `C:\ChronoCare-demo\backups`, outside the repository |

The address is **https://chronocare.localhost:4443**. Chrome, Edge and Firefox send every `*.localhost` name to the laptop itself, so no hosts file change is needed. We use `chronocare.localhost` and not plain `localhost` because the HTTPS pages send an HSTS header. That header would also force HTTPS on `http://localhost:5173` and break `npm run dev` on the same laptop.

## 2. Folder outside the repository

Everything secret or personal stays out of Git (SEC-DATA-02). Make this folder once:

```text
C:\ChronoCare-demo\
  certs\      HTTPS certificate and key
  backups\    encrypted backups, manifests, restore-log.md
  secrets\    retention.env (section 7)
  demo.env    the demo settings (section 3.3)
```

`.gitignore` also ignores `*.pem`, `*.key`, `*.crt`, `*.enc` and `backups/` in case a file is ever copied into the repository by mistake.

## 3. One-time setup

### 3.1 Build the website

From the main folder:

```powershell
npm ci
npm run prisma:generate -w server
npm run build
```

### 3.2 Make the HTTPS certificate

In **Git Bash** (it includes `openssl`), run this as one line:

```bash
cd /c/ChronoCare-demo/certs && MSYS_NO_PATHCONV=1 openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 30 -keyout chronocare.localhost.key -out chronocare.localhost.crt -subj "/CN=chronocare.localhost" -addext "subjectAltName=DNS:chronocare.localhost" -addext "basicConstraints=critical,CA:FALSE" -addext "extendedKeyUsage=serverAuth"
```

- The certificate is valid for 30 days and only for `chronocare.localhost`. `CA:FALSE` means it cannot be used to sign certificates for other websites.
- It is self-signed, so the browser shows a warning the first time. For the demo, either click **Advanced → Continue**, or trust it on that laptop only: open `chronocare.localhost.crt`, then **Install Certificate → Current User → Trusted Root Certification Authorities**. Remove it again after the demo (`certmgr.msc`).
- Never share or commit the `.key` file.

### 3.3 The demo settings file

The demo uses its own settings file, so `server/.env` stays as it is for development. Create `C:\ChronoCare-demo\demo.env`:

```ini
NODE_ENV=production
PORT=4443
HTTP_REDIRECT_PORT=8080
CLIENT_ORIGIN=https://chronocare.localhost:4443
SERVE_CLIENT=true
TRUST_PROXY=0
TLS_CERT_FILE=C:\ChronoCare-demo\certs\chronocare.localhost.crt
TLS_KEY_FILE=C:\ChronoCare-demo\certs\chronocare.localhost.key
MFA_ENCRYPTION_KEY=<64 hex characters>
BACKUP_DIR=C:\ChronoCare-demo\backups
BACKUP_ENCRYPTION_KEY=<another 64 hex characters>
BACKUP_RETENTION_DAYS=30
```

- Make each key with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` (setup guide 3.3).
- `MFA_ENCRYPTION_KEY` must be the **same** value as in `server/.env` if an administrator has already set up two-step sign-in, otherwise their codes stop working.
- **Keep a copy of `BACKUP_ENCRYPTION_KEY` somewhere safe and separate from the laptop** (for example a password manager). Without it no backup can be restored. It is never stored in the backup folder.
- Every other setting (`DATABASE_URL`, `PASSWORD_PEPPER`, `JWT_SECRET`, SMTP) still comes from `server/.env`. Node reads `demo.env` first, and `server/.env` only fills in what is missing. So the demo uses the same database as development, which holds fictional seed data only (PRV-07).

`config/env.js` refuses to start in production without HTTPS: it needs `TLS_CERT_FILE` and `TLS_KEY_FILE` (or `TRUST_PROXY` of 1 or more behind an HTTPS proxy), `CLIENT_ORIGIN` must start with `https://`, and `MFA_ENCRYPTION_KEY` is required.

## 4. Start the demo

Start Mailpit (setup guide 1.5). Then, from the `server` folder:

```powershell
node --env-file=C:\ChronoCare-demo\demo.env src/server.js
```

You should see:

```text
ChronoCare running on https://chronocare.localhost:4443 (HTTPS port 4443, production)
HTTP port 8080 redirects to HTTPS
```

Open https://chronocare.localhost:4443. Opening http://chronocare.localhost:8080 must take you to the HTTPS address. Stop with **Ctrl+C**.

What this gives (SEC-DATA-01, CC-30 section 6):

- TLS 1.2 or later only (`minVersion: 'TLSv1.2'` in `server/src/lib/https.js`).
- Plain HTTP answers only with a `308` redirect to `CLIENT_ORIGIN`. It never uses the request's Host header, so it cannot be used to redirect to another website.
- The `cc_session` cookie is `Secure` in production (CC-30 3.2), so the browser never sends it over HTTP.
- The website gets the same helmet headers as the API, including Content-Security-Policy and HSTS.
- `trust proxy` is `0` on the laptop, because no proxy sits in front of the API. A client cannot fake its IP address with an `X-Forwarded-For` header. Behind a real HTTPS proxy, set `TRUST_PROXY=1`.

## 5. Daily backups (SEC-DATA-04, NFR-AVL-03)

### 5.1 What one backup is

`npm run job:backup -w server` (`server/src/jobs/backup.js`) makes two files in `BACKUP_DIR`:

| File | Contents |
| --- | --- |
| `chronocare-<UTC time>.sql.gz.enc` | `mysqldump` of the whole database (one consistent snapshot, `--single-transaction`, the app keeps running), gzipped, then encrypted with **AES-256-GCM**. GCM also detects any change to the file, so a damaged or edited backup is refused instead of restored. |
| `chronocare-<UTC time>.manifest.json` | Backup time, Prisma migration version, row count of every table, highest `AuditLog.id`, file size and the SHA-256 of the encrypted file (CC-30 section 6 *Manifest*). |

- The row counts are taken from the dump itself, so they always match what the backup holds.
- The MySQL password is never put on a command line. It goes into a temporary option file that only this user can read, and the file is deleted afterwards.
- Backups older than `BACKUP_RETENTION_DAYS` (**30**, decision 13) are deleted at the end of each run. Only files with ChronoCare backup names are ever deleted.

### 5.2 First run

From the `server` folder:

```powershell
node --env-file=C:\ChronoCare-demo\demo.env src/jobs/backup.js
```

### 5.3 Run it every day (Windows Task Scheduler)

In **PowerShell**, change the path in the first line to your repository folder, then run:

```powershell
$server = 'C:\Users\<you>\Desktop\Ace\Projects\ChronoCare\chronocare\server'
$action = New-ScheduledTaskAction -Execute 'node.exe' -Argument '--env-file=C:\ChronoCare-demo\demo.env src/jobs/backup.js' -WorkingDirectory $server
$trigger = New-ScheduledTaskTrigger -Daily -At 2am
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'ChronoCare daily backup' -Action $action -Trigger $trigger -Settings $settings
```

`-StartWhenAvailable` runs a missed backup as soon as it can afterwards, once the laptop is on and the user is logged in. The two battery options are needed because Windows otherwise skips the task when the laptop is not plugged in. The task runs only while its user is logged in. Check it in **Task Scheduler → Task Scheduler Library → ChronoCare daily backup** (Last Run Result `0x0` = success). Remove it after the project with `Unregister-ScheduledTask -TaskName 'ChronoCare daily backup'`.

The task was created on the demo laptop on 1 Dec 2026 and started once by hand: result `0`, and a new backup file was made at 12:28 (Sri Lanka time).

**Who can read the backups:** only the Back-end lead (Nandun) and one named deputy (*to be named by the team*), CC-30 section 6. The files are encrypted, so a copy in a shared place is useless without the key.

## 6. Restore test

### 6.1 Run it

Before release (CC-102, code freeze Wed 9 Dec) and then monthly, from the `server` folder:

```powershell
node --env-file=C:\ChronoCare-demo\demo.env src/jobs/restore-test.js
```

It takes the newest backup (or the manifest file given after the command). It restores the backup into a **separate** database, `<live name>_restore`, never the live one, and checks:

1. The file's SHA-256 matches the manifest, and the file decrypts with the key. This is checked before anything is written to MySQL.
2. Every table has the same row count as **the manifest** (not the live database, which has changed since), with the same migration version and the same highest `AuditLog.id`.
3. The app starts against the restored database, `/api/health` reports the database `up`, the latest appointments can be read, and the login route answers (a wrong password is refused with `401`).

Every run, pass or fail, adds one line to `BACKUP_DIR\restore-log.md` with the date, the backup, the checks passed, the time taken and the result. The restored database is deleted at the end. Add `--keep` at the end of the command to keep it for a look.

`server/tests/integration/backup-restore.int.test.js` runs the same backup and restore test on MySQL in CI on every pull request. It also checks that a wrong key gives `FAIL`.

### 6.2 Restore test record

Copy each real run from `restore-log.md` here. Only real runs are recorded.

| Date | Backup | Rows | Checks passed | Time | Result | Run by |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-01 06:49 UTC (12:19 Sri Lanka time) | `chronocare-20261201T064907Z.sql.gz.enc` | 34 tables, 81,803 rows | 9 of 9 | 16 s | PASS | Nandun |

NFR-AVL-03 sets a recovery target of 4 hours and at most one day of lost data. A daily backup meets the one-day limit, and the *Time* column shows the restore time against the 4-hour target.

## 7. Audit-log retention account (CC-30 4.9, decision 12)

The daily audit retention job runs with its own limited MySQL account, **outside** the API process. This account can only clear IP addresses and delete old audit rows. It cannot change who did what.

**7.1 Create the account** (MySQL Workbench or the `mysql` tool, as `root`). Choose a strong password:

```sql
CREATE USER 'chronocare_retention'@'localhost' IDENTIFIED BY '<strong password>';
GRANT SELECT, DELETE ON chronocare.AuditLog TO 'chronocare_retention'@'localhost';
GRANT UPDATE (ipAddress) ON chronocare.AuditLog TO 'chronocare_retention'@'localhost';
```

**7.2 Keep its password out of the API's settings.** Create `C:\ChronoCare-demo\secrets\retention.env` with one line (encode special characters as in setup guide 3.2):

```ini
AUDIT_RETENTION_DATABASE_URL=mysql://chronocare_retention:<password>@localhost:3306/chronocare
```

**7.3 Schedule it** at 02:30 every day, in PowerShell, with the same `$server` as in 5.3:

```powershell
$action = New-ScheduledTaskAction -Execute 'node.exe' -Argument '--env-file=C:\ChronoCare-demo\secrets\retention.env src/jobs/audit-retention.js' -WorkingDirectory $server
$trigger = New-ScheduledTaskTrigger -Daily -At 2:30am
Register-ScheduledTask -TaskName 'ChronoCare audit retention' -Action $action -Trigger $trigger -Settings (New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries)
```

The job gets everything else (the normal `DATABASE_URL` for its own audit row) from `server/.env`. Each run writes one `AUDIT_RETENTION_RUN` audit row with the numbers cleared and deleted.

## 8. Real restore after a failure (runbook)

Use this only when the live database is lost or damaged. It follows CC-30 section 6 *Real restore and audit history*.

1. Stop the API (Ctrl+C) and stop the scheduled tasks.
2. Pick the newest backup and run the restore test on it first (section 6). Restore only a backup that passes.
3. **Save the audit history written after the backup**, if the live database can still be read. Note `maxAuditLogId` from the manifest, then export the newer rows:
   ```powershell
   mysqldump -u root -p --no-create-info --where="id > <maxAuditLogId>" chronocare AuditLog > C:\ChronoCare-demo\backups\audit-after-backup.sql
   ```
   If the live database cannot be read, these rows are lost. Write down the gap, from the backup time to the failure, in the incident record.
4. Run the restore test again with `--keep` at the end of the command. The restored copy `chronocare_restore` is kept and becomes the live database: add `DATABASE_URL=mysql://<user>:<password>@localhost:3306/chronocare_restore` to `demo.env`. MySQL cannot rename a database, so the app is pointed at the restored one instead. The damaged `chronocare` is kept until the incident is closed.
5. Re-import `audit-after-backup.sql` into `chronocare_restore` (`mysql -u root -p chronocare_restore < ...\audit-after-backup.sql`). The rows keep their original IDs and times.
6. **Apply account closures again.** Look for `ACCOUNT_CLOSED` audit rows after the backup time, and close those accounts again before reopening (CC-30 section 6 *Account closure*).
7. Start the API, check `/api/health`, then start the scheduled tasks again.
8. Record the date, the backup used, the time taken, and any lost data in the restore test record (6.2).

## 9. How each requirement is met

| Requirement | How | Evidence |
| --- | --- | --- |
| SEC-DATA-01 HTTPS, TLS 1.2+, HTTP redirected | Section 4; production refuses to start without HTTPS | `server/tests/deployment.test.js`; manual check on 25 Nov 2026 with `curl`: HTTP gives a `308` to HTTPS, TLS 1.1 is refused, TLS 1.2 works, CSP and HSTS are sent; on 1 Dec 2026 the built site was opened in Chrome on the demo laptop at `https://chronocare.localhost:4443/doctors` and listed the doctors |
| SEC-DATA-02 secrets outside Git | `demo.env`, certificates, backups and `retention.env` live in `C:\ChronoCare-demo`; `.gitignore` covers keys, certificates and backups | `git ls-files` lists no key, certificate or backup |
| SEC-DATA-04 / NFR-AVL-03 daily backup and tested restore | Sections 5 and 6 | `backup.test.js`, `backup-restore.int.test.js` (CI), restore test record 6.2 |
| NFR-AVL-02 no lost or half-saved booking | Built in CC-41 and CC-48 (transactions). A restore brings the database back to one consistent snapshot (`--single-transaction`) | `transactions.int.test.js`, `double-booking.int.test.js` |

## 10. Limitations (for the report)

- ChronoCare runs on one team laptop, not on the internet. A real clinic would need a hosted server or a platform with managed MySQL, a certificate from a public certificate authority (for example Let's Encrypt) and an HTTPS proxy (`TRUST_PROXY=1`).
- The certificate is self-signed, so browsers warn unless it is trusted on that laptop.
- The backups are on the same laptop as the database, so a lost or broken laptop loses both. A real deployment keeps an encrypted copy somewhere else. Because the files are encrypted, the copy can be put in a shared folder that only the Back-end lead and the deputy can open.
- The backup runs only when the laptop is on and the user is logged in (a missed run starts as soon as it can once both are true).
- The restore smoke test checks that login answers. It does not log in successfully, because the seed accounts have no passwords.
- The rate limiter keeps its counts in memory (CC-30 section 7), which is fine for one API process.
