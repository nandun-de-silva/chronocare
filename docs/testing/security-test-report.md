# ChronoCare security test report (CC-58)

| | |
| --- | --- |
| Ticket | CC-58 Security testing: injection, XSS, broken access control and brute force |
| Owner / reviewer | Nandun / Chavinda |
| Plan | `docs/testing/CC-36-test-plan.md` A.7 (TC-SEC-*), CC-30 sections 7, 8 and 11 |
| System tested | Our own build only: `develop` plus this branch, on the test laptop and on the GitHub Actions MySQL 8 database. Fictional test accounts only (`@cc58.test`). |
| Status | **Round 1, 25 Nov 2026. Round 2, 1 Dec 2026** (section 6): the Sprint 4 routes CC-44, CC-48, CC-52, CC-53 and CC-54. The doctor page (CC-106) was merged on 1 Dec and tested the same day. |

## 1. How we tested

| Method | Tool | Where |
| --- | --- | --- |
| Automated attacks on the real API and real MySQL | Jest + Supertest | `server/tests/integration/security.int.test.js` (new, 53 tests), run by CI on every pull request |
| Unit tests of each control | Jest, Vitest | `server/tests/*.test.js`, `client/src/**/*.test.jsx` |
| Manual checks | `curl`, browser | HTTPS, headers and error answers on a running server (CC-96) |
| Code review | `grep` over `server/src` | Raw SQL, secrets, `dangerouslySetInnerHTML` |

No outside scanner (for example OWASP ZAP) was used, because nothing new is downloaded without the team agreeing first. This is listed as a limitation in section 7.

## 2. Results by attack (OWASP Top 10 2021)

| # | OWASP | What we tried | Expected | Result |
| --- | --- | --- | --- | --- |
| 1 | A01 Broken access control | 12 protected routes × no login and each of the 4 roles (patient, doctor, receptionist, admin) | 401 without login; 403 for every role except the allowed one | **Pass** (CI run 45595166093, 25 Nov 2026) |
| 2 | A01 IDOR | Patient A reads, lists and confirms patient B's appointment by changing the ID | 404, nothing changes, B still sees it | **Pass** (CI run 45595166093, 25 Nov 2026) |
| 3 | A01 Mass assignment | Profile update with `email`, `role`, `roleId`, `nicNumber` | 400, nothing changes | **Pass** (CI run 45595166093, 25 Nov 2026) |
| 4 | A01 CSRF | Logged-in request with no `X-ChronoCare-Request` header; with `Origin: https://evil.example`; with `Origin: null`; CORS preflight from another site | 403, no change, session still valid; no CORS permission | **Pass** (CI run 45595166093, 25 Nov 2026); unit tests `check-origin.test.js` **pass** |
| 5 | A03 SQL injection | 6 payloads (`' OR '1'='1`, `UNION SELECT`, `DROP TABLE`, `%`, `_`) in the login password, login email, doctor search name, and query and URL IDs | 401 / 400 / empty results, never 500; database unchanged | **Pass** (CI run 45595166093, 25 Nov 2026) |
| 6 | A03 SQL injection (code) | Every raw SQL in `server/src` checked | Only Prisma tagged templates, no `$queryRawUnsafe` | **Pass** (25 Nov). 16 uses, all `` $queryRaw`...` `` or `` $executeRaw`...` ``. `Prisma.raw` is used only with fixed column names in `admin-reports.service.js`. |
| 7 | A03 Stored XSS | `<script>` and `<img onerror>` saved as a profile address, read back; same text rendered in a doctor card | Stored as plain text, sent as JSON with `nosniff` and a CSP without inline scripts; React shows it as text | API: **Pass** (CI run 45595166093, 25 Nov 2026). Browser side: `client/src/components/xss.test.jsx` **pass** (no `script` or `img` element created) |
| 8 | A07 Brute force | 5 wrong passwords, then the right one | Locked for 15 minutes, right password also refused, same message as an unknown email, no session cookie | **Pass** (CI run 45595166093, 25 Nov 2026); unit tests `login.test.js` **pass** |
| 9 | A07 Login messages | Unknown email vs wrong password vs locked | Identical answer | **Pass** (CI run 45595166093, 25 Nov 2026) |
| 10 | A07 Sessions | Cookie flags; new token per login; reuse of a saved cookie after logout; 31 minutes idle; past 8 hours; forged cookie (`alg: none`, wrong key, garbage); deactivation and role change during a session | HttpOnly, SameSite=Lax, Path=/api; all refused at once | **Pass** (CI run 45595166093, 25 Nov 2026); unit tests `auth-middleware.test.js` **pass** |
| 11 | A07 MFA replay | Same TOTP code twice, 5 wrong codes, recovery code twice | Refused, locked, single use | **Pass**: `mfa.int.test.js` (CI, CC-91) |
| 12 | A02 / A05 Transport and headers | HTTP, TLS 1.1, TLS 1.2; CSP, HSTS, `X-Powered-By` | Redirect, refuse, accept; headers present | **Pass**: manual `curl` check 25 Nov (CC-96) and `deployment.test.js` |
| 13 | A04 / A05 Error details | Broken JSON body, body over 100 kB, database error | Fixed messages, no request text, stack or database codes | **Fail → fixed (F-01)**. Unit tests **pass**; API on MySQL **Pass** (CI run 45595166093, 25 Nov 2026) |
| 14 | A09 Logging | Audit rows after failed logins; an admin opening a patient's account | Rows written, no password in any column; the view is audited | Failed logins: **Pass** (CI run 45595166093, 25 Nov 2026). View: **Fail → fixed (F-02)**, unit tests pass |
| 15 | A06 Vulnerable components | `npm audit` | 0 known vulnerabilities | **Pass**: 0 after CC-90 (24 Nov) |
| 16 | A08 Integrity | Backup files changed by one byte, or the wrong key | Restore refused | **Pass**: `backup.test.js`, `backup-restore.int.test.js` (CI, CC-96) |
| 17 | A10 SSRF | Any route that fetches a URL given by a user | None exists | **Not applicable**: the API never fetches user-supplied URLs (code review) |

CI run 45595166093 (25 Nov 2026, commit 1e0c11a): **649 of 649** API unit tests and **88 of 88** MySQL integration tests passed, including all 53 in `security.int.test.js`. The web tests (120 of 120) passed locally and in CI.

## 3. Findings

| ID | Severity | Finding | Requirement | Status |
| --- | --- | --- | --- | --- |
| F-01 | Low | Sending broken JSON returned the parser's own message, which repeats part of the request (`Unexpected token 'x', "{"email": x" is not valid JSON`). A body over 100 kB answered with the code `BAD_REQUEST`. A Prisma error code (for example `P2002`) would have been shown on a 500 answer. No stack trace, file path or data leaked. | SEC-DATA-05 | **Fixed** in `errorHandler.js` and retested (unit). Broken JSON now gets `INVALID_JSON` with a fixed message, a large body gets `413 PAYLOAD_TOO_LARGE`, and database codes become `INTERNAL_ERROR`. Jira Bug **CC-103** |
| F-02 | Medium | An administrator opening a patient's account (`GET /api/admin/users/:id`: name, email, status, last login) wrote no audit row, although CC-30 section 8 lists `PATIENT_RECORD_VIEWED` and SEC-LOG-02 is a Must. Changes were already audited. | SEC-LOG-02 | **Fixed** in `admin-users.service.js`: opening a patient's account writes `PATIENT_RECORD_VIEWED` (actor, patient's user ID, IP) **before** the details are returned, and nothing is shown if the audit row cannot be written. Staff accounts are not audited (not a patient record). Retested (unit). Jira Bug **CC-104** |
| F-03 | Low | The search boxes used Prisma `contains` (MySQL `LIKE '%text%'`). The text is sent as a parameter, so no SQL can be injected, but `%` and `_` were not escaped: a doctor search for `%` returned every active doctor. The data is public, so nothing leaked, but a search for `_` or `100%` gave wrong results. The same applied to the admin and audit-log searches. | SEC-IN-02, FR-SRCH-08 | **Fixed**: new `utils/like.js` `literal()` escapes `%`, `_` and `\` in all 13 `contains` filters. Retested in CI (each payload separately, plus a normal name search still finds doctors). Jira Bug **CC-105** |
| F-04 | Medium | Round 2. The receptionist patient search (CC-54) used `contains` without `literal()`, so F-03 came back there: a search for `%%` or `__` matched every patient (up to 20), with name and full mobile number. Only logged-in receptionists can search. | SEC-IN-02 | **Fixed** in `reception.service.js` (`literal()` on the name and mobile filters). `security.int.test.js` round 2 fails on the old code and passes now. Jira Bug **CC-109** |
| F-05 | Medium | Round 2. The receptionist patient search wrote no audit row, although security-design 5.3 says every search writes `PATIENT_SEARCH` (who searched and how many matches, never the text). | SEC-LOG-02 | **Fixed**: each search writes `PATIENT_SEARCH` with `recordId` `results=N` before the matches are returned. Jira Bug **CC-110** |
| F-06 | Medium | Round 2. A receptionist opening an appointment (`GET /api/reception/appointments/:id`: patient name and mobile number) wrote no audit row. | SEC-LOG-02 | **Fixed**: writes `PATIENT_RECORD_VIEWED` (recordType Patient) before the details are returned, as F-02 does for admins. Jira Bug **CC-111** |
| F-07 | Low (team decision) | Round 2. Security-design 5.3 says the patient search needs 3 characters (or a full mobile or NIC), and each match shows only the name, the last 3 digits of the mobile number and the year of birth. The built search accepts 2 characters and shows the full mobile number (the NIC is masked). The design marks this "to be confirmed when the reception tickets are built". | PRV-03, FR-REC-03 | **Open**: not changed, because it changes the reception screens. The team decides: change the code, or record it as an accepted risk (section 5). |

No Critical or High findings in round 1 (one Medium, two Low, all fixed). The admin user **list** can be filtered to patients and shows name, email and status, but it is not audited per search. This is accepted for now (section 5). The receptionist patient search (`PATIENT_SEARCH`, CC-30 5.3) is checked in round 2.

## 4. SEC requirements (CC-36 A.7)

| Requirement | Test case | Evidence | Result |
| --- | --- | --- | --- |
| SEC-ID-01 verification email, unverified cannot book | TC-SEC-ID-01 | `email-verification.test.js`; `booking.service.test.js` ("rejects a patient whose account has not verified their email") | Pass |
| SEC-ID-02 verification link single use, 24 h | TC-SEC-ID-02 | `email-verification.test.js` (used or expired link refused). The 24 hours is a constant in `lib/account-token.js`, checked by code review; no test changes the clock to 24 h | Pass |
| SEC-ID-03 reset link single use, 30 min | TC-SEC-ID-03 | `password-reset.test.js` ("makes a 30-minute PASSWORD_RESET token") | Pass |
| SEC-ID-04 end other sessions after reset or change | TC-SEC-ID-04 | `change-password.int.test.js`, `password-reset.test.js` | Pass |
| SEC-ID-05 setup link, admins never see passwords | TC-SEC-ID-05 | `admin-users.test.js` | Pass |
| SEC-PW-01 15 to 64 characters | TC-SEC-PW-01 | `password-rules.test.js`, `register.schema.test.js` | Pass |
| SEC-PW-02 common or breached passwords refused | TC-SEC-PW-02 | `password-rules.test.js` | Pass |
| SEC-PW-03 bcrypt hash only | TC-SEC-PW-03 | `password.test.js` | Pass |
| SEC-PW-04 generic messages | TC-SEC-PW-04 | `security.int.test.js` #9, `login.test.js` | Pass (unit and CI) |
| SEC-PW-05 lock 15 min after 5 failures | TC-SEC-PW-05 | `security.int.test.js` #8, `login.test.js` | Pass (unit and CI) |
| SEC-PW-06 limits per IP | TC-SEC-PW-06 | `rate-limit.test.js` | Pass |
| SEC-SES-01 30 min idle, 8 h total | TC-SEC-SES-01 | `security.int.test.js` #10 | Pass (CI) |
| SEC-SES-02 cookie HttpOnly, Secure, SameSite | TC-SEC-SES-02 | `security.int.test.js` #10. `Secure` is set in production only (checked in code, `session.js`) | Pass (CI) |
| SEC-SES-03 logout etc. end the session on the server | TC-SEC-SES-03 | `security.int.test.js` #10 | Pass (CI) |
| SEC-SES-04 new session ID per login | TC-SEC-SES-04 | `security.int.test.js` #10, `mfa.int.test.js` | Pass (CI) |
| SEC-AC-01 deny by default | TC-SEC-AC-01 | `route-safety.test.js`, `security.int.test.js` #1 | Pass (unit and CI) |
| SEC-AC-02 ownership on every request | TC-SEC-AC-02 | `security.int.test.js` #2, `patient-dashboard.test.js` | Pass (unit and CI) |
| SEC-AC-03 least privilege | TC-SEC-AC-03 | `security.int.test.js` #1, #3 | Pass (CI) |
| SEC-AC-04 role change or deactivation at once | TC-SEC-AC-04 | `security.int.test.js` #10, `auth-middleware.test.js` | Pass (unit and CI) |
| SEC-AC-05 admin second factor | TC-SEC-AC-05 | `mfa.int.test.js`, `totp.test.js` | Pass |
| SEC-DATA-01 HTTPS, TLS 1.2+ | TC-SEC-DATA-01 | CC-96 manual check, `deployment.test.js` | Pass |
| SEC-DATA-02 secrets outside Git | TC-SEC-DATA-02 | `git ls-files` shows no `.env`, key or certificate; CI needs no secrets | Pass |
| SEC-DATA-03 consultation notes restricted | TC-SEC-DATA-03 | `security.int.test.js` round 2 (doctor pages), `doctor-notes.int.test.js` | Pass (1 Dec run and CI run 46693447815, commit c6cb846) |
| SEC-DATA-04 backup and tested restore | TC-SEC-DATA-04 | `backup-restore.int.test.js` (CI). The real restore on the demo laptop is recorded in `docs/deployment.md` 6.2 | CI pass; laptop run pending |
| SEC-DATA-05 no technical details in errors | TC-SEC-DATA-05 | F-01, `errorHandler.test.js`, `security.int.test.js` #13 | Fixed; unit pass |
| SEC-IN-01 server-side validation | TC-SEC-IN-01 | Zod schemas with `.strict()`; `register.schema.test.js`, `zod-messages.test.js` | Pass |
| SEC-IN-02 parameterised queries | TC-SEC-IN-02 | #5, #6 | Pass (code review and CI) |
| SEC-IN-03 encode user text | TC-SEC-IN-03 | #7, `xss.test.jsx`, ESLint `react/no-danger` | Pass (web and CI) |
| SEC-IN-04 headers and strict CORS | TC-SEC-IN-04 | `health.test.js`, #4, #12 | Pass |
| SEC-IN-05 CSRF | TC-SEC-IN-05 | `check-origin.test.js`, #4 | Pass (unit and CI) |
| SEC-LOG-01 security events logged | TC-SEC-LOG-01 | `audit-log.test.js`, `audit-log.int.test.js` | Pass |
| SEC-LOG-02 staff views and changes logged | TC-SEC-LOG-02 | Changes: every admin change writes its own action (`ROLE_CHANGED`, `ACCOUNT_UPDATED`, `DOCTOR_UPDATED` ...). Admin views: **F-02**, fixed. Receptionist search and views: **F-05**, **F-06**, fixed in round 2, `security.int.test.js` round 2. Doctor views, new notes and note reads (CC-106): `security.int.test.js` round 2 | Fixed; pass (CI) |
| SEC-LOG-03 no passwords or tokens in audit rows | TC-SEC-LOG-03 | #14 | Pass (CI) |
| SEC-LOG-04 audit log read-only, admin view only | TC-SEC-LOG-04 | No update or delete routes (`admin.routes.js`); `audit-log.int.test.js` | Pass |

## 5. Accepted risks

| Risk | Why accepted |
| --- | --- |
| Rate limits are kept in memory | One API process (CC-30 section 7, decision 10). Must move to a shared store before running more than one process. |
| Self-signed certificate on the demo laptop | Demo only (CC-96 section 10). |
| The admin user list (filtered to patients) is not audited per search | Administrators are trusted with all clinics (AS-07). Each patient they **open** is audited (F-02), and the list shows no medical or contact details beyond the email. |
| No outside scanner run | See section 7. |

## 6. Round 2 (Sprint 4 features, 1 Dec 2026)

New tests are in `server/tests/integration/security.int.test.js` (section "Round 2", plus 6 new rows in the role
matrix). Results below are from a run on 1 Dec 2026 on `develop` `ae80048` with these changes: Windows, Node 26, a
separate MySQL 8.0 test database. **145 of 145** integration tests, **800** API and **150** website unit tests passed.
**CI run 46581671511 (Node 20, 1 Dec 2026, commit 82d4205):** the same numbers, all passed.

| # | Feature | What we tried | Expected | Result |
| --- | --- | --- | --- | --- |
| R2-1 | CC-44, CC-52, CC-54 | 6 more routes (support, reception) × no login and each role | 401 without login; 403 for every other role | Pass (1 Dec run and CI) |
| R2-2 | CC-48 | Doctor and admin call reschedule and cancel | 403 | Pass (1 Dec run) |
| R2-3 | CC-48 | Another patient's appointment; inside the 2-hour cut-off; a receptionist at another clinic | 404 / refused, nothing changes | Already covered: `appointment-change.int.test.js`, `reception.int.test.js` (CI) |
| R2-3b | CC-48 | An appointment that has already started; moving to a past slot | Refused | Already covered: `appointment-change.test.js` (unit, CI) |
| R2-4 | CC-52 | `<script>` and `<img onerror>` in a support request subject and message | Stored as plain text, sent as JSON with `nosniff` | Pass (1 Dec run) |
| R2-5 | CC-52 | Patient and doctor call the staff support routes; another patient's request | 403 / refused | Pass (1 Dec run); other patient's request: `support.int.test.js` (CI) |
| R2-6 | CC-53 | Patient A marks patient B's notification as read | 404, B's row unchanged, not in A's list | Pass (1 Dec run) |
| R2-7 | CC-53 PRV-06 | Book with a reason, confirm, cancel; read every notification for the patient and doctor | The reason appears in none | Pass (1 Dec run) |
| R2-8 | CC-54 | Patient search audited, `%%` and `__` as wildcards, opening an appointment audited | Audit rows written; no wildcard matches | **Fail → fixed** (F-04, F-05, F-06) |
| R2-9 | CC-54 | Search limits and fields (design 5.3) | 3 characters; masked mobile; year of birth | **Open, team decision** (F-07) |
| R2-10 | CC-106 | Four doctor routes × no login and each role; another doctor opens, completes, reads and writes notes; the patient of the appointment, the clinic's receptionist and an administrator read the note | 401, 403 or 404; nothing changes and the note text is never sent | Pass (1 Dec run and CI run 46693447815, commit c6cb846) |
| R2-11 | CC-106 | Open an appointment, write and read its note, then look at the audit log | One audit row each, without the note text | Pass (1 Dec run and CI run 46693447815, commit c6cb846) |

Note: the earlier plan in this section said "the 24-hour rule". The requirement is two hours (CC-12 FR-RSC-01,
FR-RSC-04, FR-RSC-06; AS-18), and that is what the code and `appointment-change.int.test.js` check.

Each new test was shown to fail when the code was wrong, and the code was then restored:

- The four reception tests fail on `develop` before the fixes: 4 failures, then 2 after F-04, 1 after F-05, 0 after F-06.
- The search audit test also fails if the search text is written to the audit row.
- The notification test fails without the owner check, and the change-route test fails if doctors and administrators are allowed.
- The staff support test fails if patients and doctors are allowed. Of the six new role-matrix rows, only the escalate row was checked this way.
- The script test fails if the request is sent as HTML, and the PRV-06 test fails if a notice contains the reason (both 1 Dec).
- Doctor pages: the tests fail when the owner check of the appointment page, of Mark Completed or of the notes is removed, when other roles are allowed, when a view or a note read is not audited, and when the note text is written to the audit log.

Doctor pages run, 1 Dec 2026, on this branch with `develop` `22494dd` (Windows, Node 26, separate MySQL 8.0 test database): 865 API and 175 website unit tests and 174 of 174 integration tests passed. CI run 46693447815 (Node 20, commit c6cb846): 868 API and 184 website unit tests and 221 of 221 integration tests passed. The numbers are higher because `develop` had more tests by then.

## 7. Limitations

- No dynamic scanner (OWASP ZAP, Burp) was run. The tests cover the OWASP categories by hand-written attacks only.
- The attacks were run on the test laptop and the CI database, not on a hosted copy (CC-96 section 1).
- The tests are written by the team that built the system, so a missed rule may be missed in both the code and the test.
