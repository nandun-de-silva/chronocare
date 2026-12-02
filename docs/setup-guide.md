# ChronoCare laptop setup guide (CC-73)

This guide takes you from a new laptop to a running copy of ChronoCare: the website, the API and the MySQL database. Follow the sections in order and do every step. Each section ends with a check, so you know it worked before you move on.

The guide is written for **Windows** (VS Code terminal, PowerShell). Mac notes are given where a step is different.

**Time needed:** about 45 minutes the first time, most of it installing software.

| Section | What you do |
| --- | --- |
| [1. Install the tools](#1-install-the-tools) | Git, Node.js, MySQL 8, VS Code |
| [2. Get the code](#2-get-the-code) | Clone the repository and install packages |
| [3. Settings file](#3-create-your-settings-file-serverenv) | Create `server/.env` with your MySQL password |
| [4. Database](#4-create-the-database) | Create the `chronocare` database, its tables and the test data |
| [5. Run the project](#5-run-the-project) | Start the API and the website |
| [6. Check it works](#6-check-that-everything-works) | Health check in the browser |
| [7. Before every pull request](#7-before-every-pull-request-run-the-same-checks-as-ci) | Run the same checks as CI |
| [8. Daily workflow](#8-daily-git-workflow) | Branch, commit, push, pull request |
| [9. Troubleshooting](#9-troubleshooting) | Common problems and fixes |

**Which sections are the setup?** Sections **1 to 7** set up a laptop, and the setup test (see the [Setup test record](#setup-test-record)) covers only those. Section **8** is the routine you follow for every ticket, and section **9** is only needed when something goes wrong. You do not test sections 8 and 9 when setting up.

---

## 1. Install the tools

Install these four programs. If you already have one, only do its check.

### 1.1 Git

1. Download Git from https://git-scm.com/download/win and install it. The default options are fine.
2. Tell Git who you are. Use the **same email as your GitHub account**, so your commits show your name on GitHub:

```powershell
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

**Check:** `git --version` prints a version, for example `git version 2.47.0`.

### 1.2 Node.js (version 20 or later)

1. Download the **LTS** version from https://nodejs.org and install it with the default options. npm is installed with it.
2. **Close and reopen** VS Code or your terminal, so it can find the new `node` and `npm` commands.

**Check:**

```powershell
node -v
npm -v
```

`node -v` must show **v20 or higher**. The project needs Node 20 or later (`package.json`), and GitHub Actions CI tests on Node 20 (`.nvmrc`).

### 1.3 MySQL 8

1. Download **MySQL Community Server 8.4 LTS** for Windows (the **MSI Installer**) from https://dev.mysql.com/downloads/mysql/. On the download page, click **"No thanks, just start my download"**; you do not need an Oracle account.
2. Run the installer with the **Typical** setup. At the end, keep **"Run MySQL Configurator"** ticked and click **Finish**.
3. In **MySQL Configurator**, keep the default port **3306**.
4. Set a **root password**. Write it down: you need it in section 3.
5. Keep **"Configure MySQL Server as a Windows Service"** and **"Start the MySQL Server at System Startup"** ticked, so MySQL runs every time you turn on the laptop. Then click **Next** and **Execute** until it finishes.
6. Install **MySQL Workbench** separately from https://dev.mysql.com/downloads/workbench/ (default options).

> If MySQL 8.0 is already installed on your laptop (for example from another module), keep it. ChronoCare works with any MySQL 8 version, and you can skip to the check below.

> **Mac:** install MySQL 8 from https://dev.mysql.com/downloads/mysql/ or with Homebrew (`brew install mysql@8.4`, then `brew services start mysql@8.4`).

**Check:** open MySQL Workbench, click the **Local instance** connection, enter your root password. It must connect without an error.

### 1.4 VS Code and extensions

1. Install VS Code from https://code.visualstudio.com.
2. Open the **Extensions** panel (Ctrl+Shift+X) and install:
   - **ESLint** (Microsoft): shows code problems while you type
   - **Prettier - Code formatter** (Prettier): formats files the same way for everyone
   - **Prisma** (Prisma): colours and checks `schema.prisma` (optional, useful for back-end work)

**Check:** **ESLint** and **Prettier** appear under **Installed** in the Extensions panel (both required). **Prisma** is recommended for back-end work but optional.

### 1.5 Mailpit (fake email inbox, CC-38)

ChronoCare sends emails (verification links, and later password reset and appointment emails). On your laptop they must never go to real people, so we use **Mailpit**: a small program that catches every email the API sends and shows it in a web inbox.

1. Open https://github.com/axllent/mailpit/releases and, under the newest release, download **`mailpit-windows-amd64.zip`** (Mac: `brew install mailpit`).
2. Unzip it **outside** the `chronocare` folder, so it is never committed. Suggested: a `tools\mailpit` folder next to the repository, for example `C:\Users\<you>\Projects\ChronoCare\tools\mailpit\mailpit.exe`.
3. Start it in its own terminal and leave that window open while you work:

```powershell
C:\Users\<you>\Projects\ChronoCare\tools\mailpit\mailpit.exe
```

If Windows Firewall asks, allow **Private networks** only.

**Check:** http://localhost:8025 opens an empty inbox. Mailpit receives mail on port **1025**; that is the default in `server/.env.example`, so you do not need to add anything to your `server/.env`.

> If Mailpit is not running, registration still works, but the email is not sent: the `[server]` lines show `EMAIL_SEND_FAILED ... (ECONNREFUSED)`. Start Mailpit, then log in and use **Send a new link**.

---

## 2. Get the code

### 2.1 Accept the GitHub invitation

The repository is private. Open the invitation email from GitHub (or https://github.com/nandun-de-silva/chronocare) and click **Accept**. If you have no invitation, ask Nandun.

### 2.2 Clone the repository

Open VS Code, open a terminal (**Terminal → New Terminal**), go to the folder where you keep projects, and run:

```powershell
git clone https://github.com/nandun-de-silva/chronocare.git
cd chronocare
git checkout develop
```

The first time, a browser window opens and asks you to sign in to GitHub. Sign in and allow access.

> Do **not** clone into a OneDrive, Google Drive or Dropbox folder. Syncing thousands of `node_modules` files makes the laptop slow and can break the install. Use a normal folder such as `C:\Users\<you>\Projects`.

Now open the project in VS Code: **File → Open Folder → chronocare**.

### 2.3 Install the packages

Run this **once, in the main `chronocare` folder** (not inside `client` or `server`). It installs the packages for both the website and the API:

```powershell
npm install
```

It takes 1–3 minutes. Warnings like `npm audit` or `deprecated` are normal; **do not** run `npm audit fix --force`, because it can install breaking versions.

**Check:** the command ends without `ERR!`, and a `node_modules` folder appears in the main folder.

---

## 3. Create your settings file (`server/.env`)

The API reads its settings (port, database address and password) from a file called `server/.env`. Every laptop has its own copy, and it is **never committed to Git**, because it contains your password.

### 3.1 Copy the example file

```powershell
copy server\.env.example server\.env
```

> **Mac:** `cp server/.env.example server/.env`

### 3.2 Put in your MySQL password

Open `server/.env` in VS Code. Change **only** `YOUR_MYSQL_PASSWORD` on the `DATABASE_URL` line to the root password from step 1.3.

> Using the MySQL `root` account is fine **only for your own laptop's development database**, which holds fictional test data. A shared test or production server uses a separate database user that has rights on the `chronocare` database only (decided with deployment, CC-25).

```env
DATABASE_URL="mysql://root:YOUR_MYSQL_PASSWORD@localhost:3306/chronocare"
```

For example, if your password is `Clinic2026`:

```env
DATABASE_URL="mysql://root:Clinic2026@localhost:3306/chronocare"
```

If your password contains any of these characters, replace them in the URL (the password itself does not change). This table lists the most common ones; **any** character that has a special meaning in a URL (for example `%`, `&`, `+` or a space) must also be encoded. The simplest fix is a MySQL password made only of letters and numbers.

| Character | Write it as |
| --- | --- |
| `@` | `%40` |
| `:` | `%3A` |
| `/` | `%2F` |
| `#` | `%23` |
| `?` | `%3F` |

Example: the password `Pass@123` is written `Pass%40123`.

Leave the other lines (`PORT=4000`, `CLIENT_ORIGIN=http://localhost:5173`) as they are. Save the file.

### 3.3 Make your own secret keys

`server/.env` also has two secret keys: `PASSWORD_PEPPER` (mixed into every password before hashing, CC-32) and `JWT_SECRET` (signs the login cookie, CC-33). The example values work on your laptop, but it is better to make your own. Run this command **twice** and paste one result into each line:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

```env
PASSWORD_PEPPER=<first result>
JWT_SECRET=<second result>
```

The two keys must be different. Never share them or commit them. If you change `PASSWORD_PEPPER` later, the passwords of accounts you already registered stop working (register them again); changing `JWT_SECRET` only logs you out.

**Optional: administrator two-step sign-in (CC-91).** To try it on your laptop, run the same command once more and add `MFA_ENCRYPTION_KEY=<third result>` to `server/.env`. Then log in as an administrator, open **Administration > Sign-in security** and scan the QR code with Google or Microsoft Authenticator. After pulling this change, run `npm run prisma:migrate -w server` and `npm run prisma:generate -w server`. Do not change this key after setting up the app, or the saved secret can no longer be read.

> **Already have a `server/.env` from before CC-33?** Add the `JWT_SECRET` line yourself (copy it from `server/.env.example`), otherwise the API stops at start-up with `JWT_SECRET must be at least 32 characters`.

> **Never commit `server/.env`.** It is listed in `.gitignore`, so Git ignores it.

**Check:** run `git check-ignore -v server/.env`. It must print a line ending in `server/.env` that names `.gitignore`. If it prints **nothing**, the file is **not** ignored: stop and tell Nandun before you commit anything. Also, if `git status` ever shows `.env`, stop and tell Nandun.

The website (`client`) needs no settings file at the moment.

**Check:** `git status` does **not** list `server/.env`.

---

## 4. Create the database

Make sure MySQL is running (step 1.3), then run these two commands from the main folder:

```powershell
npm run prisma:migrate -w server
npm run prisma:seed -w server
```

- `prisma:migrate` connects to MySQL with the details in `server/.env`, creates the `chronocare` database if it does not exist, creates all the tables from the migration files in `server/prisma/migrations/` (CC-26), and generates the Prisma Client. Every laptop gets exactly the same tables.
- `prisma:seed` fills the tables with **fictional** test data: 5 clinics, 50 doctors, 1,000 patients, 10,000 appointments and more (never real patient data, CC-9 PRV-07). It deletes the old test data first, so you can run it again at any time. It takes about a minute.

**Check:**

- `prisma:migrate` ends with `Your database is now in sync with your schema` and `Generated Prisma Client`.
- `prisma:seed` ends with `ChronoCare seed completed successfully.` and a table of counts (clinics 5, doctors 50, patients 1000, appointments 10000).
- In MySQL Workbench, click refresh in the **Schemas** panel: a `chronocare` schema with tables is listed.

### 4.1 When to run it again

Run both commands again **every time you pull a change to `server/prisma/`** (for example after a new migration is merged).

> ⚠️ **A reset deletes all data in your local `chronocare` database.** Only answer **y** if that database holds nothing but the fictional test data from the seed, which is the case on every team laptop. Never reset a database with real or shared data.

If Prisma says it needs to **reset** the database (this happens if you used `prisma:push` before, or your tables no longer match the migrations), answer **y** (see the warning above); the seed then puts the test data back. You can also start completely fresh with:

```powershell
cd server
npx prisma migrate reset
cd ..
```

This deletes the local database, applies all migrations again and runs the seed.

---

## 5. Run the project

From the main folder:

```powershell
npm run dev
```

This starts both apps in the same terminal. Lines starting with `[server]` come from the API and lines starting with `[client]` come from the website. Wait until you see both:

```text
[server] ChronoCare API running on http://localhost:4000 (development)
[client]   ➜  Local:   http://localhost:5173/
```

| App | Address |
| --- | --- |
| Website (React) | http://localhost:5173 |
| API (Express) | http://localhost:4000 |
| Mailpit inbox (emails the app sends, 1.5) | http://localhost:8025 |

The website calls the API through `/api/...`; Vite passes those calls on to port 4000, so you only ever open port 5173 in the browser.

**Why port 4000 and not 5000?** Windows reserves port 5000 on some laptops, so the API would not start there.

Both apps restart by themselves when you save a file. To stop them, click in the terminal and press **Ctrl+C** (answer `Y` if asked).

---

## 6. Check that everything works

With `npm run dev` still running:

1. Open http://localhost:5173. The home page must open with the heading **Welcome to ChronoCare**.
2. Open http://localhost:4000/api/health. You must see `"status": "ok"` and `"database": "up"`, like this:

```json
{ "status": "ok", "service": "chronocare-api", "database": "up", "time": "..." }
```

3. Stop the apps with Ctrl+C and run the tests and code checks:

```powershell
npm test
npm run lint
```

`npm test` runs the API tests (Jest) and then the website tests (Vitest). Both parts must end with all tests passed, for example `Tests: 53 passed, 53 total` for the API and `Tests  6 passed (6)` for the website (the numbers grow as we add tests). `npm run lint` must finish without errors.

**If all of this works, your laptop is set up.** If something is wrong, see [9. Troubleshooting](#9-troubleshooting).

---

## 7. Before every pull request: run the same checks as CI

Every pull request is checked by **GitHub Actions CI** (`.github/workflows/ci.yml`). It runs these four commands on a clean machine. If any one fails, the PR shows a red ❌ and **cannot be merged**. Run them yourself first, from the main folder:

```powershell
npm run format:check
npm run lint
npm test
npm run build
```

| Command | What it checks | If it fails |
| --- | --- | --- |
| `npm run format:check` | Code and config files follow the Prettier style (`docs/` and `.md` files are skipped, see `.prettierignore`) | Run `npm run format`, then commit the changed files |
| `npm run lint` | ESLint finds no code problems in `client` and `server` | Fix the file and line shown in the message |
| `npm test` | All Jest + Supertest API tests and all Vitest website tests pass | Read the `Expected` / `Received` lines and fix the code or test |
| `npm run build` | The website builds for release | Fix the error shown (often a wrong import) |

`npm test` uses a fake (mocked) database, so it is fast and needs no MySQL. CI also runs the integration tests in 7.1 on its own MySQL database.

### 7.1 Integration tests on a real MySQL database (CC-88)

Some rules only MySQL can prove: no two accounts with the same email, NIC or passport; only one appointment per slot, even when two people click at the same moment; and a failed save leaves nothing half-saved. These tests live in `server/tests/integration/`, and CI runs them on every pull request against a MySQL 8 service. Run them yourself when you change the database, registration or booking code:

```powershell
npm run test:integration
```

- They use a **separate database, `chronocare_test`**, never your `chronocare` development database. It is built from `DATABASE_URL` in `server/.env` (same user and password, different database name), so you do not need to change anything. To use another database, add `TEST_DATABASE_URL=...` to `server/.env` (see `.env.example`); its name must end in `_test` or the tests refuse to run.
- **You do not create `chronocare_test` yourself.** The first run creates it, applies the migrations and runs the seed (about 15 seconds). Later runs only apply new migrations and take a few seconds. This works because `DATABASE_URL` uses the MySQL `root` account (section 3), which may create databases. If you use another MySQL account, create the database once in MySQL Workbench as root, `CREATE DATABASE chronocare_test;` then `GRANT ALL PRIVILEGES ON chronocare_test.* TO 'your_user'@'localhost';`, and the tests do the rest.
- MySQL must be running (see P1001 in [9. Troubleshooting](#9-troubleshooting)).
- To empty the test database and seed it again: `npm run test:integration:reset -w server`.
- Expect `Tests: 10 passed, 10 total` (the number grows as we add tests). New tests go in `server/tests/integration/` with names ending in `.int.test.js`. `helpers.js` there provides shared test helpers such as `createPatient()` and `createBookingFixture()` for integration tests.

---

## 8. Daily Git workflow

**Rule: one Jira ticket = one branch = one pull request into `develop`.** Never commit or push directly to `develop` or `main`; GitHub blocks it anyway.

### 8.1 Start a ticket

1. In Jira, move your ticket to **In Progress**.
2. Get the latest `develop` and create your branch from it:

```powershell
git checkout develop
git pull origin develop
git checkout -b docs/CC-xx-short-name
```

Branch names:

| Prefix | Use for | Example |
| --- | --- | --- |
| `docs/` | Requirements, design, report, meeting notes | `docs/CC-13-use-case-diagram` |
| `feature/` | Code (client or server) | `feature/CC-35-doctor-availability` |

If your branch name is in your Sprint guide, use exactly that name.

### 8.2 Work, commit and push

```powershell
git status
git add path/to/your/file
git commit -m "CC-xx Add short description"
git push -u origin docs/CC-xx-short-name
```

- Check `git status` before every commit and add **only your own files** (never `server/.env`, never another person's files).
- Start every commit message with the ticket key, for example `CC-13 Add use case diagram`.
- After the first push, later pushes on the same branch are just `git push`.

### 8.3 Open the pull request

1. On GitHub, click **Compare & pull request**.
2. Check the base: **`develop`** ← your branch (not `main`).
3. Title: `CC-xx Short title`.
4. Fill in the template: Jira ticket, what the PR does, how to check it, checklist.
5. Add the **reviewer** from your Sprint guide, assign yourself, add a label.
6. Wait for **CI / build-and-test** to turn green ✅.
7. Move the Jira ticket to **In Review**.

### 8.4 Review comments and fixes

Make the fixes on the **same branch** and push again. The open PR updates by itself, so **never open a second PR** for the same ticket.

### 8.5 "This branch is out-of-date with the base branch"

This means someone merged into `develop` after you created your branch. GitHub requires the branch to be up to date before merging.

1. On your laptop, **commit or finish** any changes you are working on first, so `git status` shows nothing to commit.
2. On the PR page, click **Update branch**. GitHub merges the latest `develop` into your branch **on GitHub**, and CI runs again.
3. Your laptop does not have that new commit yet. Make sure you are on your own branch, then pull it:

```powershell
git checkout docs/CC-xx-short-name
git pull
```

4. Carry on working and `git push` as normal.

If you skip step 3, your next `git push` is **rejected** ("fetch first"). Run `git pull`, then `git push` again.

If `git pull` reports a **merge conflict** (you and someone else changed the same lines), VS Code highlights the conflicting lines. Choose **Accept Current**, **Accept Incoming** or **Accept Both**, save, then run `git add <file>`, `git commit` and `git push`. If you are unsure, ask in WhatsApp before you choose.

### 8.6 After the merge

```powershell
git checkout develop
git pull origin develop
git branch -d docs/CC-xx-short-name
```

Move the Jira ticket to **Done**.

---

## 9. Troubleshooting

| Problem | Cause | Fix |
| --- | --- | --- |
| `node`, `npm` or `git` "is not recognized" | The terminal was open before you installed it | Close and reopen VS Code / the terminal. If it still fails, reinstall and keep "Add to PATH" ticked |
| `npm.ps1 cannot be loaded because running scripts is disabled` | PowerShell blocks scripts by default | Run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, answer `Y`, reopen the terminal |
| `git clone` says "Repository not found" | You have not accepted the GitHub invitation, or you signed in with another account | Accept the invitation (2.1). In Windows **Credential Manager**, remove the `git:https://github.com` entry and clone again |
| `npm install` fails with `EPERM` or `EBUSY` | Another program (OneDrive, antivirus, a running `npm run dev`) is using the files | Stop `npm run dev`, move the project out of OneDrive (2.2), run `npm install` again |
| `Invalid settings in server/.env: DATABASE_URL is missing` | `server/.env` does not exist or is in the wrong folder | Do step 3.1. The file must be `chronocare/server/.env`, not `chronocare/.env` |
| `Invalid settings in server/.env: JWT_SECRET must be at least 32 characters` (or `PASSWORD_PEPPER ...`) | Your `server/.env` is older than CC-32 or CC-33 | Do step 3.3 |
| `prisma:migrate` error **P1000** "Authentication failed" | Wrong password in `DATABASE_URL` | Check the password in `server/.env`, and replace special characters (3.2) |
| `prisma:migrate` error **P1001** "Can't reach database server" | MySQL is not running | Open **Services** (Win+R, `services.msc`), find **MySQL84** (or **MySQL80** for MySQL 8.0), click **Start** and set Startup type to **Automatic** |
| http://localhost:4000/api/health shows `"database": "down"` | The API runs but cannot reach MySQL. Most often `server/.env` is **missing** (check with `Test-Path server\.env`, it must print `True`), or it has the wrong password (P1000), or MySQL is not running (P1001) | Create or fix `server/.env` (3.1, 3.2) or start MySQL, **then stop and restart `npm run dev`**: the API reads `server/.env` only when it starts |
| No email in Mailpit after registering; `[server]` shows `EMAIL_SEND_FAILED ... (ECONNREFUSED)` | Mailpit is not running | Start `mailpit.exe` (1.5). Then log in as that patient and use **Send a new link** in the yellow banner |
| The verification link says "This link is no longer valid" | The link was already used, is older than 24 hours, or a newer link was sent (only the newest works) | Log in and use **Send a new link**, then open the **newest** email |
| http://localhost:4000/api/health does not open (or the home page cannot load doctors) | The API crashed or did not start | Look at the `[server]` lines in the terminal for the error message |
| `EADDRINUSE: address already in use :::4000` (or 5173) | `npm run dev` is already running in another terminal | Close the other terminal. If nothing is open, run `netstat -ano \| findstr :4000`, then `taskkill /PID <number> /F` |
| `npm run format:check` fails | A file is not in Prettier style | `npm run format`, check `git status`, commit the changed files |
| `git push` rejected: "fetch first" or "non-fast-forward" | The branch on GitHub has a commit you do not have (often after **Update branch**) | `git pull`, then `git push` |
| `npm run test:integration` says "Refusing to run integration tests on database ..." | `TEST_DATABASE_URL` names a database that does not end in `_test` | Use a name like `chronocare_test` (7.1). This protects your development data |
| CI is red on your PR | One of the CI steps failed | Click **Details** next to the check, open the red step, read the error, fix it, push again |
| You committed `server/.env` by mistake | It should never be in Git | Tell Nandun **straight away**. Then change your MySQL password, because it is now in the history |
| Something else | | Send a screenshot of the full error to the WhatsApp group |

---

## Setup test record

Each team member records here that the guide worked on their laptop. The setup test covers **sections 1 to 7**; sections 8 and 9 are not part of it. If a step failed, write the step number and what happened, so the guide can be fixed.

| Name | Laptop / OS | Date | Result | Notes |
| --- | --- | --- | --- | --- |
| Nandun | Windows 11 | 05/11/2026 | Passed (sections 4–7) | Guide author. Tools were installed before the guide was written; sections 4–7 re-run and passed |
| Hiruni | Windows 11, MySQL 8.0 | 09/11/2026 | Passed (sections 2–7, including 4.1 migrations and seed) | CC-73 reviewer. The home page first showed **Database: down** because `server/.env` was missing in her working copy; creating it (3.1) fixed it, and that cause is now in section 9. Feedback: it was not clear that section 8 is not part of the setup test, so this is now stated at the top and here |
| Chavinda | | | | |
| Chamathka | | | | |
| Ruksha | | | | |
