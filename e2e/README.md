# ChronoCare end-to-end tests (CC-82)

These tests open the real website in a browser with **Selenium WebDriver** and check what a user sees. They support CC-10 NFR-RESP-03 (works in Chrome, Edge and Firefox). Unit and API tests stay in `server/tests` and `client/src` (Jest and Vitest).

## Run the smoke test

1. Install everything once from the repository root: `npm ci`
2. Start the website in one terminal: `npm run dev` (or `npm run dev -w client` for the website only)
3. In a second terminal, from the repository root:

```powershell
npm run test:e2e
```

Expected result:

```text
✔ home page opens with the ChronoCare title
✔ home page shows the welcome heading
ℹ pass 2
ℹ fail 0
```

The first run takes longer: Selenium Manager downloads the driver that matches your browser. You need the browser itself installed.

## Other browsers and options

| Setting | Example (PowerShell) | Default |
|---|---|---|
| Browser | `$env:E2E_BROWSER="MicrosoftEdge"; npm run test:e2e` or `"firefox"` | `chrome` |
| Show the browser window | `$env:E2E_HEADLESS="false"; npm run test:e2e` | hidden (headless) |
| Website address | `$env:E2E_BASE_URL="http://localhost:5173"` | `http://localhost:5173` |

In cmd use `set E2E_BROWSER=firefox` and then `npm run test:e2e`.

Checked on 14 Nov 2026: both tests pass in Chrome, Edge and Firefox on Windows 11.

## The user journeys (CC-59)

`account.test.js`, `booking.test.js`, `staff.test.js` and `doctor.test.js` run the CC-36 E-level journeys:

| File | Journey | TC IDs |
|---|---|---|
| `account.test.js` | Register (privacy notice accepted), verify the email from the real email, log in, menu and page blocking, log out | TC-REG-01, TC-PRV-01, TC-SEC-ID-01, TC-LOG-04, TC-PDASH-01, TC-RBAC-05, TC-LOG-05 |
| `booking.test.js` | Search by name and specialisation, open the profile, book, see it on the dashboard, reschedule, cancel | TC-SRCH-02, TC-SRCH-11, TC-DPROF-02 to 04, 06, 07, TC-BOOK-01, 04, TC-PDASH-02, 04, 05, 08, TC-RSC-01, 04 |
| `staff.test.js` | Support request; reception finds a patient and books for them; admin deactivates and reactivates a doctor; where staff land after login | TC-SUP-01, TC-REC-01, TC-REC-04, TC-RBAC-05, TC-ADM-07, TC-LOG-04 |
| `doctor.test.js` | Doctor lands on the dashboard, sees today's appointments (a cancelled one labelled), opens one, marks it Completed, adds a private note, is refused admin and reception pages | TC-LOG-04, TC-DOC-01, 03, 04, 05, 08, TC-RBAC-05 |

The doctor journey makes today's appointments straight in the database, because the website only books future
times and a doctor can mark an appointment Completed only once it has started.

### What they need

They write fictional data (names and emails ending in `cc59.test`) straight into the database, so they need a
**test database** that the running API also uses. Never point them at a development or demo database.

1. A database whose name ends in `_test`, migrated and seeded:
   `TEST_DATABASE_URL=<url> node server/tests/integration/reset-db.js`
2. The API and the website (`npm run dev`) started with `DATABASE_URL` set to that same database, and email sent to
   Mailpit (the defaults in `server/.env.example` already do this).
3. Mailpit running (`mailpit.exe`; its web page and API on port 8025).
4. In the terminal that runs the tests:

| Setting | What | Default |
|---|---|---|
| `E2E_DATABASE_URL` | the same `*_test` database as the API (required; the tests refuse any other name) | none |
| `MAILPIT_URL` | Mailpit's web address | `http://localhost:8025` |
| `E2E_WAIT_MS` | how long each step waits for the page | `10000` |
| `CHROMEDRIVER_PATH`, `MSEDGEDRIVER_PATH`, `GECKODRIVER_PATH` | a driver you downloaded yourself; otherwise Selenium Manager finds one | none |

The files run one at a time (`--test-concurrency=1`). The API's rate limits (CC-30 section 7: for example 10 logins
and 10 account set-ups per 15 minutes per address) are kept in the API's memory, so **restart the API before each full
run**, or a second run within 15 minutes is refused with 429.

Clean up afterwards by resetting the test database (step 1 again).

## Adding tests

- One file per feature in `e2e/tests/`, named `*.test.js` (for example `login.test.js`).
- Tests use Node's built-in test runner (`node:test`) and `assert`, so there is nothing else to install.
- Find elements the way a user would: by heading, label or button text, not by CSS class.
- These tests are not part of CI yet (CI has no browser or running website). Whether to add them is a team decision (TO DECIDE). Run them before a release and before each sprint review (CC-36 test plan, section 3).
