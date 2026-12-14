# CC-36 Test plan (Chapter 5): first draft

- **Jira ticket:** CC-36 (plan ref S2-21), priority High
- **Branch:** docs/CC-36-test-plan
- **Output:** docs/testing/test-plan.md, PDF copy, and Chapter 5 of the report
- **Owner:** Chamathka (5 points, due Wed 11 Nov 2026 per the Sprint 2 plan in CC-80)
- **Reviewer:** Nandun
- **Depends on:** frozen requirements (CC-16 review, Fri 6 Nov 2026; freeze Sun 8 Nov 2026) and the CC-12 priorities agreed there
- **Version:** Draft v2.1, Wed 11 Nov 2026 (v2 revised after review by Nandun; v1 Mon 9 Nov 2026). The final version is due by the end of Sprint 3.
- **Status:** Reviewed draft; v2.1 clarifies current CI coverage, the separate Selenium schedule, and the dependency on real-MySQL tests. Repository and Jira claims have not been re-verified for this revision. Items still marked **[TO CONFIRM]** are listed in section 13.

## 1. Purpose and scope

This plan sets out how every ChronoCare requirement will be tested, so each test is traced to a requirement
from the start. It covers:

- all functional requirements (FR) from CC-2 to CC-6: **188**;
- all non-functional requirements (NFR) from CC-10: **29**;
- all security and privacy requirements (SEC and PRV) from CC-9: **41**.

That is **258 requirement IDs**, each with one planned test case in the traceability matrix (Appendix A). The
matrix IDs, short names and priorities are taken from the CC-12 MoSCoW prioritisation (final candidate, priorities
agreed at the CC-16 review), and the IDs were checked against the Sprint 1 requirement files: none is missing and none
is extra. On 11 Nov 2026 every matrix priority was compared line by line with the CC-12 file in the repository: all 258
match (173 Must, 64 Should, 19 Could, 2 Won't).

Out of scope: tests for anything listed as Won't have in CC-12 (online payment, calendar file download, SMS, own
video system, file attachments on support requests). FR-BOOK-10 and FR-BOOK-11 keep a reserved test case ID but are not run
in this version.

Requirements come from the brief and a study of existing systems, with no interviews (CC-1 D8). Likewise, testing
uses fictional data only (CC-9 PRV-07).

## 2. References

| Source | Used for |
| --- | --- |
| CI6125 coursework brief 2026-27 | Mandatory requirements, deliverables (Task 6 names Git, Bitbucket, JIRA and Selenium) |
| CC-2, CC-3, CC-4, CC-5, CC-6 | Functional requirements and the test evidence tables they contain (for example CC-3 section 6) |
| CC-9 | Security and privacy requirements, implicit requirements O1 to O6 |
| CC-10 | Non-functional targets and the way each one is to be tested |
| CC-11 | Assumptions; AS-02 (NIC/passport), AS-04 (public search), AS-13 (reception view only), AS-18 (2-hour limit) and AS-24 (24-hour reminder) were settled at CC-16 |
| CC-12 | Requirement short names and MoSCoW priorities (final candidate, agreed at CC-16) |
| CC-16 | Requirements review and freeze: agreed values used as test expectations (section 13) |
| CC-30 | Security design: lock-out, session, password and link-expiry values, email in development (Mailpit), route roles |
| CC-72 | CI pipeline (GitHub Actions `CI / build-and-test`), required check on every pull request into develop |
| CC-1 | Workflow decisions D3 to D6 (branch, pull request, In Review column) |

## 3. Test levels and tools

| Code | Level | Tool | What it checks | Who runs it |
| --- | --- | --- | --- | --- |
| U | Unit | Jest | Business rules in single functions (slot rules, duplicate checks, report formulas, password rules) | Each developer for their own code |
| A | API / integration | Jest + Supertest | Back-end routes: validation, role and ownership checks, status changes, notifications created. Today the tests replace the database with a Jest mock of the Prisma client, so they run in CI without MySQL. Rules that depend on the database itself (two bookings at the same moment, unique email and NIC, the lock-out SQL) also need a run against a real MySQL test database (section 5.1) | Each developer; CI on every pull request |
| E | End-to-end | Selenium | Real user flows in the browser on the running front end and back end | Feature owner; full suite before each release |
| P | Performance and load | k6 or JMeter (CC-10) **[TO CONFIRM which]** | Response-time and concurrency targets in CC-10 | Chavinda (CC-10 owner) |
| X | Accessibility | Lighthouse or axe (CC-10) | WCAG 2.1 AA and contrast checks on every screen | Hiruni (front-end lead) |
| M | Manual check or review | Checklists, browser developer tools, design and code review, restore drill | Items a script cannot judge: configuration, design rules, device checks | Owner named in section 9 |
| UAT | User acceptance | Written scripts per role | The four role journeys and the usability target, run by people who did not build the feature | Team members from other areas, plus invited testers |

Rules for all automated tests:

- Every Jest and Selenium test name **starts with its test case ID**, for example `TC-BOOK-05`, so a test report can be
  matched to the matrix line by line. The tests already in `server/tests` (CC-32 to CC-34) were written before this
  plan and do not have IDs yet; their owner adds the IDs when the test cases are written in Sprint 3.
- The unit and mocked-database API tests for core booking rules (double booking, past and overlapping bookings, rescheduling and cancelling: CC-3 FR-BOOK-05 to 07 and FR-RSC) must pass in CI before any merge to develop (CC-10 NFR-MNT-05). These tests do not prove behaviour that depends on MySQL itself. Once the real-MySQL test suite and CI service described in section 5.1 are in place, the database-dependent booking tests must also pass as a required CI check before merge. Until then, record this coverage as outstanding rather than treating mocked tests as evidence of real-database behaviour. The reviewer attaches the available test results to the pull request.
- Back-end unit and API tests aim to cover at least 70% of the code (NFR-MNT-02, a Should target). The coverage report
  (`jest --coverage`) is produced in Sprint 5.
- Selenium runs in Chrome, Edge and Firefox on Windows. Android (Chrome) and iOS (Safari) are checked by hand with the same test cases,
  or in browser device mode if no iPhone is available (NFR-RESP-03).

Planned number of requirements per level (a requirement with two levels is counted under each):

| Level | U | A | E | P | X | M | UAT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Requirements | 28 | 216 | 63 | 4 | 2 | 23 | 15 |

### 3.1 Verification and validation

Testing is one part of the quality approach (brief Task 5). The others are checks on the work before it runs:

| Approach | Type | How it is done in ChronoCare | Evidence |
| --- | --- | --- | --- |
| Requirements review | Verification | Every requirement file reviewed in a pull request, then the CC-16 review and freeze | Pull request comments, CC-16 record |
| Design review | Verification | Design documents (CC-25, CC-26, CC-30 and others) reviewed in pull requests before coding | Pull request reviews |
| Code review | Verification | Every change through a pull request with one approval (CC-1 D5, NFR-MNT-01) | GitHub pull request history |
| Static checks | Verification | ESLint and Prettier run in CI on every pull request (NFR-MNT-04) | CI log |
| Automated tests | Verification | Unit (U) and API/integration (A) Jest tests run in CI. Selenium end-to-end tests (E) are run separately under the CC-82 setup and the pre-release schedule in section 3; they are not currently part of the CI check. | CI log and Jest report for U/A; Selenium run report for E |
| Acceptance testing | Validation | UAT scripts per role (section 10), usability task NFR-USE-01 | UAT results |

**Measuring how well it worked:** the test report in Chapter 5 records, for each level, the number of test cases run and
passed and the Bugs found, and which stage found each Bug (review, CI, end-to-end, UAT). Bugs found late, or after
release, show where an earlier check should be stronger. This is the evaluation of effectiveness that Task 5 asks for.

## 4. What is tested in each area

| Area | Requirements | Main test conditions (source) |
| --- | --- | --- |
| Registration and duplicates | FR-REG, FR-DUP | Valid and invalid email, mobile and NIC/passport; same email in different letter case; two registrations at the same moment create one account; wording does not reveal registered emails (CC-2, SEC-PW-04) |
| Login, sessions, roles | FR-LOG, FR-RBAC, FR-USR, SEC-SES, SEC-AC | Wrong password, deactivated account, role-based menus; every route tested with each of the four roles and with changed record IDs; session ends after 30 minutes idle and 8 hours total, and after logout, reset or role change |
| Booking and statuses | FR-BOOK, FR-STAT | Valid booking is Confirmed with a reference number; two users book the same slot together and only one succeeds; past slot, overlapping slot and slot outside the doctor's sessions are rejected; status history records date, time and user (CC-3 section 6) |
| Rescheduling and cancelling | FR-RSC | Old slot becomes free; change inside the 2-hour limit is blocked and shows the clinic phone number; failed reschedule leaves the original appointment unchanged (stop the server or take the new slot during the test) |
| Doctor availability and dashboard | FR-AVL, FR-DOC | New sessions appear in search; a booked slot cannot be blocked; a patient cannot change a schedule; today's and upcoming lists are correct; another doctor's patient cannot be opened |
| Search, profiles, dashboard | FR-SRCH, FR-DPROF, FR-PPROF, FR-PDASH | Filters work alone and together; booked and deactivated items never shown; profile edits validated; email and NIC/passport cannot be changed by the patient |
| Support | FR-SUP | Request created with reference and status Open; patient sees only own requests; reply and status change reach the patient; audit entry written |
| Notifications | FR-NOT | One notification per event (booked, rescheduled, cancelled, reminder at 24 hours, support reply, deactivation); no medical details; booking still saved when email is switched off (NFR-AVL-04) |
| Reception | FR-REC | Book, reschedule and cancel for a registered patient; receptionist cannot use admin functions or change schedules; arrival mark does not change the status; every action recorded |
| Admin and reports | FR-ADM, FR-RPT | Duplicate SLMC number or email rejected; deactivation lists future appointments and completes only when none remain; overlapping sessions rejected; cancellation rate worked example (20 booked, 3 by patients, 1 by clinic gives 20.0%, 15.0%, 5.0%, CC-6 FR-RPT-05); reports show no patient identity |
| Performance and scale | NFR-PERF, NFR-SCAL | Search within 2 s for 95% of searches, booking changes within 3 s for 95%, any page usable within 3 s on Fast 4G, 12-month report within 5 s; load rises to 500 virtual users |
| Reliability and data | NFR-AVL, NFR-DATA | Server stopped during booking, reschedule and cancel leaves nothing half-saved; backup restored into a test environment within 4 hours and checked; times correct from a computer set to another time zone and around midnight Asia/Colombo |
| Usability, mobile, accessibility | NFR-USE, NFR-RESP, NFR-ACC | First-time patient books in 5 steps and 3 minutes; screens checked at 360, 768, 1280 and 1920 px; tap targets at least 44 x 44 px; keyboard-only booking; contrast at least 4.5:1 |
| Security and privacy | SEC, PRV | Injection and script payloads, CSRF, headers and CORS, lock-out for 15 minutes after 5 failures, link expiry (verification 24 hours, reset 30 minutes, staff setup 72 hours as a CC-30 design choice), audit log contents, consent record, account closure |

## 5. Test environment and test data plan

### 5.1 Environment

| Item | Plan |
| --- | --- |
| Test environment | The team's own test environment (CC-10 A1), separate from any real clinic data. If the system is not deployed online, availability is measured on the test server over the testing sprints (NFR-AVL-01). |
| Browsers | Latest two versions of Chrome, Edge and Firefox on Windows; Chrome on Android; Safari on iOS (NFR-RESP-03). |
| Screen widths | 360, 768, 1280 and 1920 px (NFR-RESP-01). |
| Network | "Fast 4G" profile in browser developer tools, mid-range phone profile (NFR-PERF-03). |
| Time zone | Asia/Colombo (UTC+5:30). Times are stored in UTC and tests are also run from a computer set to another time zone (NFR-DATA-01). |
| Email | Outgoing email goes to **Mailpit**, a local email-capture tool (SMTP on `localhost:1025`, inbox at `http://localhost:8025`), so messages and links can be read and checked without real addresses (CC-30 decision 5). Email is switched off for the failure test (NFR-AVL-04). |
| Database | Tests that need real database behaviour use a separate MySQL database `chronocare_test` (the address set in `server/tests/setup.js`), never the development database. Current API tests mock Prisma, and the CI workflow has no MySQL service; therefore, database-dependent behaviour (including simultaneous booking/concurrency, unique email and NIC constraints, and lock-out SQL) is not yet verified by CI. Before these behaviours can be treated as covered for merge, write the real-MySQL integration tests, add a MySQL service and test-database setup to `.github/workflows/ci.yml`, and make those tests a required passing CI check. The owner and target sprint for this work remain **[TO CONFIRM]**. |
| Source and CI | Unit and mocked-database API tests live in the team's GitHub repository (`nandun-de-silva/chronocare`) and run on every pull request into develop through GitHub Actions (CC-72, merged as PR #19, required check `CI / build-and-test`). Back-end tests are in `server/tests/` as `<name>.test.js` (checked 11 Nov 2026). Selenium setup and the smoke test are tracked separately in CC-82; Selenium runs are not currently part of `CI / build-and-test`. The Selenium folder and execution arrangement remain **[TO CONFIRM]**. |

### 5.2 Test data

All data is fictional. Real patient, doctor or staff data is never used (CC-9 PRV-07, CC-11 AS-29).

| Data set | Content | Used for |
| --- | --- | --- |
| Standard volume set | At least 50 doctors, 5 clinics, 1,000 patients and 10,000 appointments (CC-10 section 4) | Performance, scalability, reports, search |
| Role accounts | At least one active account for each role (Patient, Doctor, Receptionist, Administrator), a deactivated account of each role, and the seeded first administrator (CC-11 AS-06) | Login, RBAC, ownership tests |
| Booking edge set | Slots starting in the past, starting in exactly 2 hours, and just inside and outside the 2-hour limit; two patients with overlapping appointments; a slot booked just before and after midnight Asia/Colombo | FR-BOOK, FR-RSC, NFR-DATA-01 |
| Concurrency pair | Two test users and one free slot, started together by a script | FR-BOOK-05, FR-DUP-03 |
| Deactivation set | A doctor, a service and a clinic that each have future Confirmed and Rescheduled appointments, and a second active doctor with the same specialisation | FR-ADM-07, FR-ADM-08, FR-ADM-12, FR-ADM-15 |
| Duplicate set | Same email in different letter case and with spaces; same NIC or passport with a different email | FR-DUP-01, FR-DUP-02 |
| Input set | 500-character and 501-character reason text; empty required fields; script and SQL-injection strings; passwords of 14, 15, 64 and 65 characters (the allowed range is 15 to 64, CC-30 4.1), a common password, a password containing the user's name | FR-BOOK-03, SEC-IN, SEC-PW |
| Cancellation-rate set | 20 booked appointments, 3 cancelled by patients and 1 by the clinic | FR-RPT-05 |

Data handling: the data is created by a seed script kept in the repository, loaded before each test run, and reset
afterwards, so every run starts from the same state. The load tests use the standard volume set.

## 6. Entry and exit criteria

The numbers below were reviewed by Nandun on 11 Nov 2026 and are confirmed by the team at the Sprint 2 review (CC-83) **[TO CONFIRM]**.

| Stage | Entry criteria | Exit criteria |
| --- | --- | --- |
| Unit and API tests (per feature) | Requirement file frozen; feature code pushed on its feature branch; test database and seed data available | All tests for the feature's Must requirements pass; tests for Should requirements run; no open Critical or High bug on the feature |
| End-to-end tests | API tests for the feature pass; feature is merged to develop and deployed to the test environment; test accounts and data loaded | All Must end-to-end tests pass in Chrome, Edge and Firefox; failures logged as Bugs in Jira |
| Non-functional and security tests | Standard volume set loaded; target values agreed at CC-16 | Every NFR and SEC target measured and recorded; each miss logged as a Bug or accepted as a change request by the team |
| User acceptance testing | All Must end-to-end tests pass; no open Critical or High bug | Every UAT script run at least once; usability task met by at least 3 testers who have not used the system (NFR-USE-01); no open Critical bug |
| Release (end of testing) | All stages above complete | 100% of Must test cases run and passed; no open Critical or High bug; coverage report produced, with any shortfall below the 70% target explained (NFR-MNT-02 is a Should); open Medium and Low bugs listed in the report with a reason |

Suspension rule: if the booking, login or database set-up is broken so that most tests cannot run, testing of that
stage stops, a Bug is raised, and testing resumes after the fix is retested.

## 7. Test case template

Every member writes the test cases for their own feature with this template. One test case covers one requirement ID
(or part of it), and test cases of one feature are kept together in `docs/testing/test-cases/`
**[TO CONFIRM folder]** with the file name `TC-<feature>.md`.

| Field | What to write |
| --- | --- |
| Test case ID | `TC-` followed by the requirement ID. Only the `FR-` prefix is dropped (FR-BOOK-05 gives TC-BOOK-05); NFR, SEC and PRV keep theirs (TC-NFR-PERF-01, TC-SEC-PW-05, TC-PRV-01), as in Appendix A. Add a letter for more than one case on a requirement (TC-BOOK-05a, TC-BOOK-05b). |
| Title | One line saying what is checked |
| Requirement ID(s) | The FR, NFR, SEC or PRV ID(s), taken from the requirement file |
| Level | U, A, E, P, X, M or UAT (section 3) |
| Priority | Must, Should or Could, from the frozen MoSCoW table |
| Type | Positive, negative or boundary |
| Preconditions | Account, role, data set and state needed before the test starts |
| Test data | Exact values or the data set name (section 5.2) |
| Steps | Numbered actions |
| Expected result | What the requirement says should happen, in measurable words |
| Actual result | What happened (filled in when run) |
| Status | Not run, Pass, Fail or Blocked |
| Bug key | Jira key of the Bug if the test failed (for example CC-123) |
| Tester and date | Name, date, and the commit or build tested |

Example, taken from the CC-3 test evidence (double booking):

| Field | Entry |
| --- | --- |
| Test case ID | TC-BOOK-05 |
| Title | Two patients book the same free slot at the same moment |
| Requirement ID(s) | FR-BOOK-05 (CC-9 O1) |
| Level | U, A |
| Priority | Must |
| Type | Negative (concurrency) |
| Preconditions | Two verified patient accounts; one free future slot of an active doctor (concurrency pair, section 5.2) |
| Test data | Patient A, Patient B, slot S |
| Steps | 1. Send a booking for slot S as Patient A and as Patient B at the same moment (script). 2. Read the appointments for slot S. |
| Expected result | Exactly one appointment is saved for slot S. The other request is refused with a message that the slot is no longer free. |
| Actual result | (to be filled in) |
| Status | Not run |
| Bug key | none |
| Tester and date | (to be filled in) |

Automated tests use the same ID in the test name, so the report can be traced back to the matrix:

```js
// Jest + Supertest: placeholder names, adjust to the real routes
describe('TC-BOOK-05 two patients book the same slot together', () => {
  it('saves one appointment and refuses the other', async () => {
    // send both requests together, then check the appointment count for the slot is 1
  });
});
```

## 8. Bug process in Jira

Bugs are raised in Jira with the work type **Bug** and follow the same workflow as every other task (CC-1 D3, D4).

1. **Find:** the tester records the failed test case and keeps the evidence (screenshot, response, log).
2. **Raise:** create a Jira Bug with the fields below and link it to the Jira ticket of the feature.
3. **Triage:** the Scrum Master (Chamathka) and the feature owner check the severity within one working day and assign the Bug.
4. **Fix:** the assignee branches from develop, commits with the Jira key, pushes, opens a pull request into develop, adds a reviewer and moves the card to **In Review** (CC-1 D3, D4). develop is protected: a merge needs one approval and a passing `CI / build-and-test` check (D5, CC-72), so the fix's tests must pass before it is merged.
5. **Retest:** a team member other than the fixer re-runs the failed test case and the related regression tests, then moves the card to Done. If it still fails, the Bug is reopened with a comment.
6. **Report:** the open and closed Bugs by severity are summarised in the test report in Chapter 5.

| Bug field | Content |
| --- | --- |
| Summary | One line: what is wrong and where |
| Requirement ID and test case ID | For example FR-BOOK-05, TC-BOOK-05 |
| Steps to reproduce | Numbered, with the test data used |
| Expected and actual result | Side by side |
| Environment | Browser and version, device, screen width, build or commit |
| Severity | Critical, High, Medium or Low (table below) |
| Evidence | Screenshot, response body or log (no real personal data) |
| Labels | Feature area (for example booking), `security` for SEC and PRV bugs |

| Severity | Meaning | Target response |
| --- | --- | --- |
| Critical | Data loss or leak, security hole, double booking, or the system cannot be used | Fix first; same day **[TO CONFIRM]** |
| High | A Must function fails and there is no workaround | Fix before the next test stage |
| Medium | A Should function fails, or a Must function fails but a workaround exists | Fix before release if time allows |
| Low | Cosmetic or wording issue | Fix when convenient |

Security bugs are described without real credentials and are discussed with Nandun (Security lead) before the
details are written in a public place.

## 9. Roles and responsibilities

| Person | Role in testing |
| --- | --- |
| Chamathka | Keeps the matrix and this plan up to date; triages Bugs in Jira; owns CC-4 test cases (support, notifications, reception) |
| Nandun | Reviews this plan; owns CC-2 and CC-9 test cases (login, roles, security, privacy); sets up CI and the test environment |
| Chavinda | Owns CC-3 and CC-10 test cases (booking, availability, doctor dashboard, performance, scalability, reliability, usability, data); runs load tests |
| Hiruni | Owns CC-5 test cases (search, profiles, dashboard); runs accessibility and responsive checks; assembles Chapter 5 |
| Ruksha | Owns CC-6 test cases (admin and reports); leads UAT scripts and the traceability check (Requirements and QA lead) |

Each owner writes, runs and updates the test cases for their own requirement file, using the template in section 7. A
member never retests their own fix (section 8).

## 10. User acceptance testing

UAT scripts are written per role, from the CC-1 role-play and the requirement files. Each script lists the requirement IDs it covers.

| Script | Role | Journey | Main requirements |
| --- | --- | --- | --- |
| UAT-01 | Patient | Register, verify email, log in, search for a doctor by specialisation and clinic, book a slot, see it on the dashboard | FR-REG-01, FR-SRCH-02, FR-SRCH-07, FR-BOOK-01, FR-BOOK-04, FR-PDASH-01, SEC-ID-01 |
| UAT-02 | Patient | Reschedule and cancel an appointment, and try to change one inside the 2-hour limit | FR-RSC-01, FR-RSC-04, FR-RSC-06 |
| UAT-03 | Patient | Send a support request, read the reply, reply back | FR-SUP-01, FR-SUP-07, FR-SUP-08, FR-NOT-06 |
| UAT-04 | Doctor | Log in, see today's appointments, set availability, mark an appointment Completed | FR-DOC-01, FR-AVL-01, FR-DOC-04 |
| UAT-05 | Receptionist | Book for a registered patient on the phone, reschedule, cancel with a reason, mark arrival | FR-REC-04, FR-REC-07, FR-REC-08, FR-REC-09 |
| UAT-06 | Administrator | Add a doctor, assign clinic and services, deactivate a doctor who has future appointments | FR-ADM-01, FR-ADM-04, FR-ADM-07, FR-ADM-08 |
| UAT-07 | Administrator | Generate the five reports for a date range and check no patient identity is shown | FR-RPT-01, FR-RPT-02, FR-RPT-09 |
| UAT-08 | New patient | Timed task: find a doctor and book in 5 steps or fewer and within 3 minutes | NFR-USE-01 |

UAT is run by people other than the feature owner. The usability task UAT-08 needs at least 3 people who have not used
the system (NFR-USE-01). Results and any Bugs are recorded in the same test case template.

## 11. Schedule

| When | Test activity |
| --- | --- |
| Mon 9 to Wed 11 Nov | First draft of this plan written and reviewed; test case template shared with the team |
| Sprint 2 (ends Wed 11 Nov) | UI style guide and design review (NFR-USE-04, NFR-MNT-03); Selenium set-up and smoke test (CC-82) |
| End of Sprint 3 | **Final version of this plan due**; test cases written for every matrix line; seed data script ready |
| Sprints 4 and 5 | Test execution at all levels; Bugs raised and retested; fictional data only (CC-9 PRV-07); coverage report (NFR-MNT-02) in Sprint 5 |
| End of testing | Test report and updated matrix with results in Chapter 5 |

Sprint 2 dates are from the CC-80 plan; dates for Sprints 3 to 5 are kept in Jira and are not repeated here **[TO CONFIRM]**.

## 12. Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Requirements change after the freeze (Sun 8 Nov) | Matrix and test cases go out of date | Changes only through a Jira change-request ticket; the owner updates the matrix line in the same pull request |
| Values still to be confirmed (retention legal basis, section 13) | Test expectations change | Matrix marks the affected lines Yes in the Open column; write those test cases last |
| Heavy Must list (173 of 258 IDs, 67%) | Too many tests for the time | Run Must tests first; share test writing across owners; automate the core rules |
| No iPhone or real devices for every check | Weaker mobile evidence | Use browser device mode and record that choice in the report (NFR-RESP-03) |
| Load targets cannot be reproduced on a laptop | Performance results not comparable | Record the machine used; use the same data size each time (section 5.2) |
| Tests with a mocked database miss real database errors | A double booking or duplicate account passes the mocked-database CI tests but fails on MySQL; current CI does not verify database constraints or concurrency | Write concurrency, uniqueness and other database-dependent tests against the separate MySQL test database; add MySQL to CI and make these tests a required passing check before merge (section 5.1). Assign an owner and target sprint **[TO CONFIRM]** |
| Owners test their own work only | Blind spots | Cross-testing in UAT and retest by someone other than the fixer |

## 13. Open points and what the review settled

v1 was written from the Sprint 1 requirement files, the CC-12 draft and the CC-80 notes, without reading GitHub or
Jira. At the review on 11 Nov 2026 it was checked against the repository. Settled:

1. **Source versions and priorities.** All 258 matrix priorities match the CC-12 final candidate (agreed at CC-16).
   CC-12 no longer has [OPEN] tags, so the 26 Open marks of v1 are removed except the two in point 5.
2. **CC-16 values used as test expectations:** NIC/passport required and unique (AS-02); public search and profiles
   without login (AS-04); receptionists view schedules only (AS-13); 2-hour reschedule and cancel limit (AS-18); one
   reminder 24 hours before (AS-24); 10-minute Pending hold (FR-STAT-02); password 15 to 64 characters; lock-out 15
   minutes after 5 failures; session 30 minutes idle and 8 hours total; administrator second factor is Should. The
   requirement wording of FR-REG-03, FR-LOG-06, FR-RBAC-08 and FR-AVL-07 in Appendix A is updated to match.
3. **Notification priorities.** FR-REC-06 is Must in CC-12. FR-NOT-08 stays Should but is part of the FR-ADM-08 (Must)
   acceptance criteria, so the two test cases are run together. Email is needed by Must items (SEC-ID-01, SEC-ID-03,
   SEC-ID-05, FR-REC-06), so email sending is tested even though FR-NOT-11 (email copies) is Should.
4. **Won't have.** FR-BOOK-10 and FR-BOOK-11 are Won't in CC-12; their reserved test cases are closed as Excluded.
5. **Still open:** the 7-year retention (NFR-DATA-02, PRV-04) is a team decision whose legal basis is not yet
   confirmed, so those two lines keep Open = Yes. Performance, scale and availability targets (NFR-PERF-01,
   NFR-SCAL-01, NFR-AVL-01) are agreed, but their load profile and measurement method are written with the test cases.

Still **[TO CONFIRM]**:

- The load tool (k6 or JMeter, CC-10 names both), the Selenium folder and execution arrangement (CC-82), the test case folder, and the owner and target sprint for adding real-MySQL integration tests plus a MySQL service to CI. Jira keys for test tasks and Bugs also remain to be confirmed.
- SEC-AC-05 method: settled by CC-87 (16 Nov 2026) as an authenticator app (TOTP) with recovery codes, and CC-12 and
  CC-30 now agree. TC-SEC-AC-05 is written when the Sprint 4 build ticket starts.
- The entry and exit numbers (section 6) and the same-day target for Critical Bugs (section 8), at the Sprint 2 review (CC-83).
- Sprint 3 to 5 dates (kept in Jira).

## 14. Review

| Reviewer | Comments | Date | Result |
| --- | --- | --- | --- |
| Nandun | Checked against the repository: priorities match CC-12, CC-16 values applied, Open marks cleared, email tool (Mailpit) and test folder filled in, mocked database noted, password boundaries fixed, test ID rule clarified, verification and validation section added (brief Task 5) | 11 Nov 2026 | Approved with the changes in v2 |

## Appendix A. Traceability matrix

How to read it: **Level** uses the codes in section 3 (Excluded = Won't have). **MoSCoW** is the priority in
CC-12 (final candidate, agreed at CC-16). **Open** shows Yes where the expected value still needs confirmation (section 13, point 5).
The status of every test case is Not run at this stage.

Totals: **258** requirement IDs and **258** planned test case IDs (one per requirement).
Must 173, Should 64, Could 19, Won't 2.

| Source | FR / NFR / SEC / PRV | Requirement IDs | Test cases |
| --- | --- | --- | --- |
| CC-2 Registration, login, roles and user management | FR | 34 | 34 |
| CC-3 Booking, rescheduling, cancellation and doctor availability | FR | 42 | 42 |
| CC-4 Support facility, notifications and reception | FR | 43 | 43 |
| CC-5 Search, doctor profiles, patient profile and dashboard | FR | 39 | 39 |
| CC-6 Admin management and reports | FR | 30 | 30 |
| CC-10 Non-functional requirements | NFR | 29 | 29 |
| CC-9 Security and privacy requirements | SEC and PRV | 41 | 41 |
| **Total** | | **258** | **258** |


### A.1 CC-2 Registration, login, roles and user management (owner: Nandun, 34 requirements)

| Requirement ID | Requirement | MoSCoW | Level | Test case ID | Open |
| --- | --- | --- | --- | --- | --- |
| FR-REG-01 | Register as a patient with email and password | Must | A, E, UAT | TC-REG-01 |  |
| FR-REG-02 | Reject an invalid email format and name the wrong field | Must | U, A | TC-REG-02 |  |
| FR-REG-03 | Require full name, mobile number and NIC/passport (AS-02, agreed at CC-16) | Must | A | TC-REG-03 |  |
| FR-REG-04 | Reject an invalid mobile or NIC/passport format | Must | U, A | TC-REG-04 |  |
| FR-REG-05 | Optional appointment preferences at registration | Should | A | TC-REG-05 |  |
| FR-REG-06 | Self-registered accounts always get the Patient role | Must | A | TC-REG-06 |  |
| FR-REG-07 | Confirm registration and direct the patient to log in | Should | E | TC-REG-07 |  |
| FR-DUP-01 | Reject a duplicate email (ignore case and spaces) | Must | U, A | TC-DUP-01 |  |
| FR-DUP-02 | Reject a duplicate NIC/passport number | Must | U, A | TC-DUP-02 |  |
| FR-DUP-03 | Keep accounts unique when two registrations arrive together | Must | U, A | TC-DUP-03 |  |
| FR-DUP-04 | Rejected duplicate creates or changes nothing; direct to login or reset | Must | A | TC-DUP-04 |  |
| FR-LOG-01 | Log in with email and password (all roles) | Must | A | TC-LOG-01 |  |
| FR-LOG-02 | Refuse wrong email or password | Must | A | TC-LOG-02 |  |
| FR-LOG-03 | Refuse login for a deactivated account | Must | A | TC-LOG-03 |  |
| FR-LOG-04 | After login go to the dashboard for the user's role | Must | A, E | TC-LOG-04 |  |
| FR-LOG-05 | Log out; protected pages then need login again | Must | A, E | TC-LOG-05 |  |
| FR-LOG-06 | Login required except public pages, including public search and profiles (AS-04) | Must | A | TC-LOG-06 |  |
| FR-RBAC-01 | Support four roles: Patient, Doctor, Receptionist, Administrator | Must | A | TC-RBAC-01 |  |
| FR-RBAC-02 | Every account has exactly one role | Must | A | TC-RBAC-02 |  |
| FR-RBAC-03 | Back end checks the role on every protected request | Must | A | TC-RBAC-03 |  |
| FR-RBAC-04 | Deny disallowed requests with 'access denied' and do nothing | Must | A | TC-RBAC-04 |  |
| FR-RBAC-05 | Front end shows each user only the menus allowed for their role | Should | E | TC-RBAC-05 |  |
| FR-RBAC-06 | Patient can view and change only their own data | Must | A | TC-RBAC-06 |  |
| FR-RBAC-07 | Doctor sees patient details only for their own appointments | Must | A | TC-RBAC-07 |  |
| FR-RBAC-08 | Receptionist limited to appointments of assigned clinic(s); schedules view only | Must | A | TC-RBAC-08 |  |
| FR-RBAC-09 | Only administrators manage users, doctors, services, clinics, clinic schedules and reports | Must | A | TC-RBAC-09 |  |
| FR-RBAC-10 | Doctor manages only their own availability and schedule | Must | A | TC-RBAC-10 |  |
| FR-USR-01 | Administrator creates Doctor, Receptionist and Administrator accounts | Must | A | TC-USR-01 |  |
| FR-USR-02 | Administrator lists, searches and filters user accounts | Should | A | TC-USR-02 |  |
| FR-USR-03 | Administrator views and updates any user's account details | Should | A | TC-USR-03 |  |
| FR-USR-04 | Administrator changes a user's role | Should | A | TC-USR-04 |  |
| FR-USR-05 | Administrator deactivates and reactivates accounts, keeping history | Must | A | TC-USR-05 |  |
| FR-USR-06 | Administrator assigns receptionists and doctors to clinics | Must | A | TC-USR-06 |  |
| FR-USR-07 | Cannot deactivate or demote the last active administrator | Should | A | TC-USR-07 |  |

### A.2 CC-3 Booking, rescheduling, cancellation and doctor availability (owner: Chavinda, 42 requirements)

| Requirement ID | Requirement | MoSCoW | Level | Test case ID | Open |
| --- | --- | --- | --- | --- | --- |
| FR-BOOK-01 | Verified logged-in patient books a free slot from a doctor profile | Must | A, E, UAT | TC-BOOK-01 |  |
| FR-BOOK-02 | Show booking summary (doctor, clinic, time, type, fee) and ask to confirm | Must | A | TC-BOOK-02 |  |
| FR-BOOK-03 | Optional reason for the visit (up to 500 characters) | Could | A | TC-BOOK-03 |  |
| FR-BOOK-04 | Change appointment status to Confirmed and show its unique reference number on a confirmation screen | Must | A, E, UAT | TC-BOOK-04 |  |
| FR-BOOK-05 | Only one appointment per slot, even for simultaneous bookings | Must | U, A | TC-BOOK-05 |  |
| FR-BOOK-06 | Reject a booking for a slot in the past | Must | U, A | TC-BOOK-06 |  |
| FR-BOOK-07 | Reject a booking overlapping the patient's other active appointment | Must | U, A | TC-BOOK-07 |  |
| FR-BOOK-08 | Reject booking with a deactivated doctor, service or clinic | Must | A | TC-BOOK-08 |  |
| FR-BOOK-09 | Trigger the booking confirmation notification | Must | A | TC-BOOK-09 |  |
| FR-BOOK-10 | Add a confirmed appointment to the patient's calendar (.ics file) | Won't | Excluded | TC-BOOK-10 |  |
| FR-BOOK-11 | Pay the consultation fee online | Won't | Excluded | TC-BOOK-11 |  |
| FR-BOOK-12 | Reject a booking outside the doctor's sessions or in a blocked period | Must | U, A | TC-BOOK-12 |  |
| FR-BOOK-13 | Clear failure message and no half-finished change | Must | A | TC-BOOK-13 |  |
| FR-STAT-01 | Every appointment has one of five statuses | Must | A | TC-STAT-01 |  |
| FR-STAT-02 | Pending is a 10-minute hold while the patient books | Should | U, A | TC-STAT-02 |  |
| FR-STAT-03 | Confirmed and Rescheduled meanings | Must | A | TC-STAT-03 |  |
| FR-STAT-04 | Cancelled records who cancelled and the reason; cannot change again | Must | U, A | TC-STAT-04 |  |
| FR-STAT-05 | Doctor or reception marks an appointment Completed | Must | U, A | TC-STAT-05 |  |
| FR-STAT-06 | Record every status change with date, time and user | Must | A | TC-STAT-06 |  |
| FR-STAT-07 | Patient sees the current status of each appointment | Must | A | TC-STAT-07 |  |
| FR-RSC-01 | Patient reschedules to another slot of the same doctor, up to 2 hours before | Must | U, A, UAT | TC-RSC-01 |  |
| FR-RSC-02 | Rescheduling uses booking checks; secure new slot before releasing old | Must | U, A | TC-RSC-02 |  |
| FR-RSC-03 | Old slot freed immediately; reference number kept | Must | A | TC-RSC-03 |  |
| FR-RSC-04 | Patient cancels own appointment up to 2 hours before, with confirmation | Must | A, E, UAT | TC-RSC-04 |  |
| FR-RSC-05 | Cancelled slot freed immediately | Must | A | TC-RSC-05 |  |
| FR-RSC-06 | Inside 2 hours, block online changes and show the clinic phone number | Must | U, A | TC-RSC-06 |  |
| FR-RSC-07 | Reschedule and cancellation notify patient and doctor | Must | A | TC-RSC-07 |  |
| FR-AVL-01 | Doctor creates and updates own sessions | Must | A | TC-AVL-01 |  |
| FR-AVL-02 | Doctor sets a repeating weekly pattern of sessions | Should | A | TC-AVL-02 |  |
| FR-AVL-03 | Doctor blocks a date or time range (for example leave) | Should | A | TC-AVL-03 |  |
| FR-AVL-04 | A booked slot cannot be removed; affected appointments are listed | Must | U, A | TC-AVL-04 |  |
| FR-AVL-05 | Availability changes update search and profiles at once | Must | A | TC-AVL-05 |  |
| FR-AVL-06 | Calendar view of the doctor's sessions | Should | E | TC-AVL-06 |  |
| FR-AVL-07 | Only the doctor and administrators change a doctor's sessions; receptionists view only | Must | A | TC-AVL-07 |  |
| FR-DOC-01 | Doctor dashboard: today's appointments in time order | Must | A, E, UAT | TC-DOC-01 |  |
| FR-DOC-02 | Upcoming appointments with date and clinic filters | Should | A, E | TC-DOC-02 |  |
| FR-DOC-03 | Open an appointment to see the patient's limited details | Should | A | TC-DOC-03 |  |
| FR-DOC-04 | Doctor marks an appointment Completed | Must | A | TC-DOC-04 |  |
| FR-DOC-05 | Doctor adds private consultation notes | Should | A | TC-DOC-05 |  |
| FR-DOC-06 | Doctor updates own description, consultation types and fee | Should | A | TC-DOC-06 |  |
| FR-DOC-07 | Counts of appointments today and this week | Could | A, E | TC-DOC-07 |  |
| FR-DOC-08 | Cancelled and rescheduled appointments clearly marked, not shown as active | Must | A, E | TC-DOC-08 |  |

### A.3 CC-4 Support facility, notifications and reception (owner: Chamathka, 43 requirements)

| Requirement ID | Requirement | MoSCoW | Level | Test case ID | Open |
| --- | --- | --- | --- | --- | --- |
| FR-SUP-01 | Submit a support request (type, subject, description) | Must | A, E, UAT | TC-SUP-01 |  |
| FR-SUP-02 | Unique reference number, status Open | Must | A | TC-SUP-02 |  |
| FR-SUP-03 | Validate a request before saving | Must | U, A | TC-SUP-03 |  |
| FR-SUP-04 | Statuses Open, In Progress, Resolved, Closed, visible to patient | Must | A | TC-SUP-04 |  |
| FR-SUP-05 | Patient sees own requests only | Must | A | TC-SUP-05 |  |
| FR-SUP-06 | Routing to clinic reception or administrators, filtering | Must | A | TC-SUP-06 |  |
| FR-SUP-07 | Staff reply and change status | Must | A | TC-SUP-07 |  |
| FR-SUP-08 | Patient replies while not Closed, one conversation | Must | A | TC-SUP-08 |  |
| FR-SUP-09 | Link a request to the patient's own appointment | Should | A | TC-SUP-09 |  |
| FR-SUP-10 | Reopen a Resolved request within 7 days | Should | A | TC-SUP-10 |  |
| FR-SUP-11 | Feedback invitation after a Completed appointment (rating 1 to 5) | Should | A | TC-SUP-11 |  |
| FR-SUP-12 | Public help page (FAQ, contact details, opening hours) | Should | A, E | TC-SUP-12 |  |
| FR-SUP-13 | Escalate a request to administrators | Could | A | TC-SUP-13 |  |
| FR-SUP-14 | Administrator manages FAQ entries | Could | A, E | TC-SUP-14 |  |
| FR-SUP-15 | Audit record of who created, replied or changed a request | Must | A | TC-SUP-15 |  |
| FR-NOT-01 | Booking confirmation to the patient | Must | A | TC-NOT-01 |  |
| FR-NOT-02 | Reschedule notification (old and new time) | Must | A | TC-NOT-02 |  |
| FR-NOT-03 | Cancellation notification (who cancelled) | Must | A | TC-NOT-03 |  |
| FR-NOT-04 | Notify the doctor of booked, rescheduled, cancelled appointments | Must | A | TC-NOT-04 |  |
| FR-NOT-05 | Reminder 24 hours before the appointment | Must | U, A | TC-NOT-05 |  |
| FR-NOT-06 | Notify the patient of a support reply or status change | Must | A | TC-NOT-06 |  |
| FR-NOT-07 | Notify reception or administrators of a new request | Should | A | TC-NOT-07 |  |
| FR-NOT-08 | Notify patients when a doctor, service or clinic is deactivated | Should | A | TC-NOT-08 |  |
| FR-NOT-09 | In-app notification list with unread count | Must | A | TC-NOT-09 |  |
| FR-NOT-10 | A failed notification must not block the action | Must | A | TC-NOT-10 |  |
| FR-NOT-11 | Email copies of key notifications | Should | A | TC-NOT-11 |  |
| FR-NOT-12 | No medical details in email or SMS | Must | A | TC-NOT-12 |  |
| FR-NOT-13 | User chooses optional notifications (turn off email copies) | Could | A | TC-NOT-13 |  |
| FR-REC-01 | Reception login and dashboard | Must | A, E | TC-REC-01 |  |
| FR-REC-02 | View and filter appointments of the clinic | Must | A | TC-REC-02 |  |
| FR-REC-03 | Search a registered patient | Must | A | TC-REC-03 |  |
| FR-REC-04 | Book on behalf of a registered patient | Must | A, E, UAT | TC-REC-04 |  |
| FR-REC-05 | Prevent double booking for reception | Must | A | TC-REC-05 |  |
| FR-REC-06 | Register a walk-in patient without an account | Must | A | TC-REC-06 |  |
| FR-REC-07 | Reschedule on behalf of a patient | Must | A | TC-REC-07 |  |
| FR-REC-08 | Cancel on behalf of a patient with a reason | Must | A | TC-REC-08 |  |
| FR-REC-09 | Arrival indicator and undo | Should | A | TC-REC-09 |  |
| FR-REC-10 | Mark an appointment Completed if the doctor has not | Should | A | TC-REC-10 |  |
| FR-REC-11 | View (not change) doctors' schedules and free slots | Must | A | TC-REC-11 |  |
| FR-REC-12 | Handle support requests of the clinic | Must | A | TC-REC-12 |  |
| FR-REC-13 | Print or export the day's appointment list | Could | E | TC-REC-13 |  |
| FR-REC-14 | No administrator functions, limited patient details | Must | A | TC-REC-14 |  |
| FR-REC-15 | Record every reception action with user, date, time | Must | A | TC-REC-15 |  |

### A.4 CC-5 Search, doctor profiles, patient profile and dashboard (owner: Hiruni, 39 requirements)

| Requirement ID | Requirement | MoSCoW | Level | Test case ID | Open |
| --- | --- | --- | --- | --- | --- |
| FR-SRCH-01 | Central directory of active doctors and services | Must | A | TC-SRCH-01 |  |
| FR-SRCH-02 | Search doctors by specialisation | Must | A, E, UAT | TC-SRCH-02 |  |
| FR-SRCH-03 | Search services by name | Must | A | TC-SRCH-03 |  |
| FR-SRCH-04 | Filter doctors by clinic | Must | A | TC-SRCH-04 |  |
| FR-SRCH-05 | Filter doctors by availability | Must | A, E | TC-SRCH-05 |  |
| FR-SRCH-06 | Filter doctors by consultation type | Must | A | TC-SRCH-06 |  |
| FR-SRCH-07 | Combine several filters at once | Should | A, E, UAT | TC-SRCH-07 |  |
| FR-SRCH-08 | Search a doctor by name (partial, any case) | Could | A | TC-SRCH-08 |  |
| FR-SRCH-09 | Result shows name, specialisation, clinic, types, next slot | Should | A, E | TC-SRCH-09 |  |
| FR-SRCH-10 | 'No results' message with option to clear filters | Should | E | TC-SRCH-10 |  |
| FR-SRCH-11 | Select a doctor in results to open the profile | Must | A, E | TC-SRCH-11 |  |
| FR-SRCH-12 | Deactivated doctors, services and clinics excluded from search | Must | A | TC-SRCH-12 |  |
| FR-SRCH-13 | A booked slot is never shown as available | Must | A | TC-SRCH-13 |  |
| FR-DPROF-01 | Profile page for each active doctor | Must | A | TC-DPROF-01 |  |
| FR-DPROF-02 | Show name and specialisation | Must | A, E | TC-DPROF-02 |  |
| FR-DPROF-03 | Show clinic locations of the doctor | Must | A, E | TC-DPROF-03 |  |
| FR-DPROF-04 | Show consultation types offered | Must | A, E | TC-DPROF-04 |  |
| FR-DPROF-05 | Show dates with free slots | Should | A, E | TC-DPROF-05 |  |
| FR-DPROF-06 | Show free slots for a chosen date, with clinic and type | Must | A, E | TC-DPROF-06 |  |
| FR-DPROF-07 | Select a slot and continue to booking; login/register first if needed | Must | A, E | TC-DPROF-07 |  |
| FR-DPROF-08 | Deactivated doctor's profile hidden; old link shows a message | Must | A | TC-DPROF-08 |  |
| FR-PPROF-01 | Keep one profile per patient: name, contact, preferences | Must | A | TC-PPROF-01 |  |
| FR-PPROF-02 | Patient views own profile | Must | A | TC-PPROF-02 |  |
| FR-PPROF-03 | Patient updates name and contact details | Must | A | TC-PPROF-03 |  |
| FR-PPROF-04 | Patient sets and changes appointment preferences | Should | A | TC-PPROF-04 |  |
| FR-PPROF-05 | Validate profile fields before saving | Must | U, A | TC-PPROF-05 |  |
| FR-PPROF-06 | Confirm that profile changes were saved | Should | E | TC-PPROF-06 |  |
| FR-PPROF-07 | Patient cannot change email or NIC/passport on the profile page | Must | A | TC-PPROF-07 |  |
| FR-PPROF-08 | Pre-select preferred clinic and type as search filters | Could | A | TC-PPROF-08 |  |
| FR-PDASH-01 | Patient dashboard after login | Must | A, E, UAT | TC-PDASH-01 |  |
| FR-PDASH-02 | List upcoming appointments, soonest first | Must | A, E | TC-PDASH-02 |  |
| FR-PDASH-03 | List previous appointments, most recent first | Should | A, E | TC-PDASH-03 |  |
| FR-PDASH-04 | Each appointment shows doctor, clinic, date, time, type, status | Must | A, E | TC-PDASH-04 |  |
| FR-PDASH-05 | Status shown is one of the five agreed statuses | Must | A, E | TC-PDASH-05 |  |
| FR-PDASH-06 | Dashboard shows notifications, unread marked | Should | A, E | TC-PDASH-06 |  |
| FR-PDASH-07 | Show active services, each opening the filtered directory | Could | A, E | TC-PDASH-07 |  |
| FR-PDASH-08 | Open an appointment for details and reschedule/cancel options | Must | A, E | TC-PDASH-08 |  |
| FR-PDASH-09 | Message when there are no upcoming appointments | Could | E | TC-PDASH-09 |  |
| FR-PDASH-10 | Links to directory and profile | Should | E | TC-PDASH-10 |  |

### A.5 CC-6 Admin management and reports (owner: Ruksha, 30 requirements)

| Requirement ID | Requirement | MoSCoW | Level | Test case ID | Open |
| --- | --- | --- | --- | --- | --- |
| FR-ADM-01 | Add a doctor (name, specialisation, SLMC no., email, mobile) | Must | A | TC-ADM-01 |  |
| FR-ADM-02 | Assign a doctor to one or more clinics | Must | A | TC-ADM-02 |  |
| FR-ADM-03 | Set services and consultation types of each doctor | Must | A | TC-ADM-03 |  |
| FR-ADM-04 | Create the doctor's login account in the same step | Must | A | TC-ADM-04 |  |
| FR-ADM-05 | Update a doctor's details, clinics, services, types | Must | A | TC-ADM-05 |  |
| FR-ADM-06 | Searchable, filterable list of all doctors | Should | A | TC-ADM-06 |  |
| FR-ADM-07 | Deactivate and reactivate a doctor | Must | A, E, UAT | TC-ADM-07 |  |
| FR-ADM-08 | Handle future appointments before deactivation (reassign or cancel, notify) | Must | A, E, UAT | TC-ADM-08 |  |
| FR-ADM-09 | Maintain lists of specialisations and consultation types | Should | A | TC-ADM-09 |  |
| FR-ADM-10 | Add a service | Must | A | TC-ADM-10 |  |
| FR-ADM-11 | Update a service and list services by status | Must | A | TC-ADM-11 |  |
| FR-ADM-12 | Deactivate and reactivate a service | Must | A | TC-ADM-12 |  |
| FR-ADM-13 | Add a clinic with address, contact and opening hours | Must | A | TC-ADM-13 |  |
| FR-ADM-14 | Update a clinic and list clinics by status | Must | A | TC-ADM-14 |  |
| FR-ADM-15 | Deactivate and reactivate a clinic | Must | A | TC-ADM-15 |  |
| FR-ADM-16 | Create and update a doctor's schedule as sessions | Must | A | TC-ADM-16 |  |
| FR-ADM-17 | Reject overlapping sessions or sessions outside clinic hours | Must | U, A | TC-ADM-17 |  |
| FR-ADM-18 | Schedule changes update bookable slots immediately | Must | A | TC-ADM-18 |  |
| FR-ADM-19 | Schedule change removing booked slots: handle affected appointments first | Must | A, E | TC-ADM-19 |  |
| FR-RPT-01 | Choose and generate the five reports | Should | A, UAT | TC-RPT-01 |  |
| FR-RPT-02 | Date range and clinic filters (default last 30 days) | Should | A | TC-RPT-02 |  |
| FR-RPT-03 | Totals plus a chart over time (day, week, month) | Could | A, E | TC-RPT-03 |  |
| FR-RPT-04 | Appointment activity report by status, clinic, doctor | Should | A | TC-RPT-04 |  |
| FR-RPT-05 | Cancellations report with defined cancellation rate | Should | U, A | TC-RPT-05 |  |
| FR-RPT-06 | Clinic activity report | Could | A | TC-RPT-06 |  |
| FR-RPT-07 | Service demand report and trend | Could | A | TC-RPT-07 |  |
| FR-RPT-08 | User activity report (registrations, logins, failed logins) | Could | A | TC-RPT-08 |  |
| FR-RPT-09 | Reports show totals only, no identifiable patients | Must | A | TC-RPT-09 |  |
| FR-RPT-10 | Say so when a report has no data | Could | E | TC-RPT-10 |  |
| FR-RPT-11 | Download a report as PDF or CSV | Could | A, E | TC-RPT-11 |  |

### A.6 CC-10 Non-functional requirements (owner: Chavinda, 29 requirements)

| Requirement ID | Requirement | MoSCoW | Level | Test case ID | Open |
| --- | --- | --- | --- | --- | --- |
| NFR-PERF-01 | Search results within 2 seconds for 95% of searches | Should | P | TC-NFR-PERF-01 |  |
| NFR-PERF-02 | Booking, rescheduling, cancelling within 3 seconds for 95% | Should | P | TC-NFR-PERF-02 |  |
| NFR-PERF-03 | Any page usable within 3 seconds on 4G | Should | E, M | TC-NFR-PERF-03 |  |
| NFR-PERF-04 | 12-month reports generated within 5 seconds | Could | A, P | TC-NFR-PERF-04 |  |
| NFR-SCAL-01 | Support 500 users at the same time | Should | P | TC-NFR-SCAL-01 |  |
| NFR-SCAL-02 | No session data kept in one server's memory | Should | A, M | TC-NFR-SCAL-02 |  |
| NFR-SCAL-03 | New clinic, doctor or service needs no code change | Should | E | TC-NFR-SCAL-03 |  |
| NFR-AVL-01 | 99.5% monthly availability | Should | M | TC-NFR-AVL-01 |  |
| NFR-AVL-02 | A confirmed booking is never lost; no half-saved changes | Must | A | TC-NFR-AVL-02 |  |
| NFR-AVL-03 | Daily backup; restore within 4 hours, at most one day lost | Must | M | TC-NFR-AVL-03 |  |
| NFR-AVL-04 | Email or SMS failure must not stop the system | Must | A | TC-NFR-AVL-04 |  |
| NFR-USE-01 | First-time patient books in 5 steps or fewer, within 3 minutes | Should | UAT | TC-NFR-USE-01 |  |
| NFR-USE-02 | Form errors beside the field, in plain language | Should | E | TC-NFR-USE-02 |  |
| NFR-USE-03 | Clear success or failure message for data-changing actions | Should | E | TC-NFR-USE-03 |  |
| NFR-USE-04 | Consistent layout, colours, buttons, wording | Could | M | TC-NFR-USE-04 |  |
| NFR-USE-05 | English UI; DD/MM/YYYY, 12-hour time, LKR | Should | E, M | TC-NFR-USE-05 |  |
| NFR-RESP-01 | Every screen works from 360 px to 1920 px | Must | E | TC-NFR-RESP-01 |  |
| NFR-RESP-02 | Tap targets at least 44 x 44 px on mobile | Should | M | TC-NFR-RESP-02 |  |
| NFR-RESP-03 | Works in latest two versions of Chrome, Edge, Firefox; Chrome on Android; Safari on iOS | Must | E, M | TC-NFR-RESP-03 |  |
| NFR-ACC-01 | Meet WCAG 2.1 level AA | Should | X, M | TC-NFR-ACC-01 |  |
| NFR-ACC-02 | Every function usable by keyboard only | Should | E | TC-NFR-ACC-02 |  |
| NFR-ACC-03 | Contrast ratio 4.5:1 and text alternatives | Should | X, M | TC-NFR-ACC-03 |  |
| NFR-MNT-01 | All code in Git; every change by reviewed pull request | Must | M | TC-NFR-MNT-01 |  |
| NFR-MNT-02 | Automated tests cover at least 70% of back-end code | Should | U | TC-NFR-MNT-02 |  |
| NFR-MNT-03 | Separate front end and back end with a documented API; layered back end | Must | M | TC-NFR-MNT-03 |  |
| NFR-MNT-04 | One agreed code style, checked by a linter | Could | M | TC-NFR-MNT-04 |  |
| NFR-MNT-05 | Core booking rules have automated tests that pass before merge | Should | U | TC-NFR-MNT-05 |  |
| NFR-DATA-01 | All times in Sri Lanka time (Asia/Colombo), stored in UTC | Must | A, E | TC-NFR-DATA-01 |  |
| NFR-DATA-02 | Keep appointment and audit records at least 7 years, except removed or anonymised data | Must | M | TC-NFR-DATA-02 | Yes |

### A.7 CC-9 Security and privacy requirements (owner: Nandun, 41 requirements)

| Requirement ID | Requirement | MoSCoW | Level | Test case ID | Open |
| --- | --- | --- | --- | --- | --- |
| SEC-ID-01 | Verification email; unverified patients cannot book | Must | A, E | TC-SEC-ID-01 |  |
| SEC-ID-02 | Verification links single-use, expire after 24 hours | Must | U, A | TC-SEC-ID-02 |  |
| SEC-ID-03 | Password reset by single-use link valid for 30 minutes | Must | A, E | TC-SEC-ID-03 |  |
| SEC-ID-04 | End other sessions after password reset or change | Should | A | TC-SEC-ID-04 |  |
| SEC-ID-05 | Staff and desk-registered patients get a one-time setup link; admins never see passwords | Must | A | TC-SEC-ID-05 |  |
| SEC-PW-01 | Passwords at least 15 characters, passphrases allowed, no composition rules | Must | U, A | TC-SEC-PW-01 |  |
| SEC-PW-02 | Reject common or breached passwords | Should | U, A | TC-SEC-PW-02 |  |
| SEC-PW-03 | Passwords stored only as bcrypt or Argon2id hash | Must | U, M | TC-SEC-PW-03 |  |
| SEC-PW-04 | Generic login and registration messages | Must | A | TC-SEC-PW-04 |  |
| SEC-PW-05 | Lock account for 15 minutes after 5 failed logins and tell the owner | Must | A | TC-SEC-PW-05 |  |
| SEC-PW-06 | Limit login, registration and reset requests per IP address | Should | A | TC-SEC-PW-06 |  |
| SEC-SES-01 | Session ends after 30 minutes idle and 8 hours total, enforced on the server | Must | A | TC-SEC-SES-01 |  |
| SEC-SES-02 | Session cookie HttpOnly, Secure, SameSite; not in local storage or URL | Must | A | TC-SEC-SES-02 |  |
| SEC-SES-03 | Logout, reset, role change or deactivation end the session on the server | Must | A | TC-SEC-SES-03 |  |
| SEC-SES-04 | New session identifier after login and privilege change | Should | A | TC-SEC-SES-04 |  |
| SEC-AC-01 | Deny by default; every route states its allowed roles | Must | A, M | TC-SEC-AC-01 |  |
| SEC-AC-02 | Check record ownership on every request | Must | A | TC-SEC-AC-02 |  |
| SEC-AC-03 | Least privilege for each role | Must | A | TC-SEC-AC-03 |  |
| SEC-AC-04 | Role change or deactivation takes effect immediately, including open sessions | Must | A | TC-SEC-AC-04 |  |
| SEC-AC-05 | Administrator accounts need a second login factor (2FA) | Should | A, E | TC-SEC-AC-05 |  |
| SEC-DATA-01 | HTTPS (TLS 1.2+) for all traffic; HTTP redirected | Must | M | TC-SEC-DATA-01 |  |
| SEC-DATA-02 | Secrets kept outside source code, never in Git | Must | M | TC-SEC-DATA-02 |  |
| SEC-DATA-03 | Consultation notes limited to treating doctor, patient and admins where needed | Must | A | TC-SEC-DATA-03 |  |
| SEC-DATA-04 | Daily database backup; restore tested before release | Must | M | TC-SEC-DATA-04 |  |
| SEC-DATA-05 | Error messages show no technical details | Should | A | TC-SEC-DATA-05 |  |
| SEC-IN-01 | Validate all input on the server | Must | U, A | TC-SEC-IN-01 |  |
| SEC-IN-02 | Parameterised queries or ORM only | Must | A, M | TC-SEC-IN-02 |  |
| SEC-IN-03 | Encode user text before display | Must | A, E | TC-SEC-IN-03 |  |
| SEC-IN-04 | Security headers and a strict CORS policy | Should | A | TC-SEC-IN-04 |  |
| SEC-IN-05 | CSRF protection on data-changing requests | Must | A | TC-SEC-IN-05 |  |
| SEC-LOG-01 | Audit log of security events | Must | A | TC-SEC-LOG-01 |  |
| SEC-LOG-02 | Log when staff view or change a patient record | Must | A | TC-SEC-LOG-02 |  |
| SEC-LOG-03 | Audit entries hold no passwords, tokens or medical details | Must | A | TC-SEC-LOG-03 |  |
| SEC-LOG-04 | Audit log cannot be edited or deleted; admin-only view | Should | A | TC-SEC-LOG-04 |  |
| PRV-01 | Privacy notice and explicit consent at registration, with date and version | Must | E | TC-PRV-01 |  |
| PRV-02 | Collect only the data needed | Must | M | TC-PRV-02 |  |
| PRV-03 | Patient can view and correct own personal data | Must | A, E | TC-PRV-03 |  |
| PRV-04 | Patient can withdraw consent; data erased or anonymised except retained records | Must | A, M | TC-PRV-04 | Yes |
| PRV-05 | Reports show totals and trends only | Must | A | TC-PRV-05 |  |
| PRV-06 | No medical details in email or SMS | Must | A | TC-PRV-06 |  |
| PRV-07 | Test data is fictional | Must | M | TC-PRV-07 |  |
