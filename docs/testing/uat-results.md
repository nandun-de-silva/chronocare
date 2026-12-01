# ChronoCare User Acceptance Testing Results

**Ticket:** CC-60
**Branch:** test/CC-60-uat-results
**Status:** UAT preparation â€” execution pending
**Prepared:** 1 December 2026

## 1. Purpose

This document records user acceptance testing (UAT) against the ChronoCare functional requirements.

Testing must be performed by people other than the developers responsible for the features being tested. The purpose is to confirm whether the implemented system supports the expected user workflows and meets the agreed requirements.

No test results, participant feedback, timings or sign-offs should be invented. Complete the relevant sections after each actual UAT session.

## 2. Test environment

| Item | Details |
|---|---|
| Application version / commit | TO FILL |
| Test environment URL | TO FILL |
| Test date(s) | TO FILL |
| Facilitator | TO FILL |
| Browser and version | TO FILL |
| Email testing service | Mailpit |
| Test data | Fictional data only |

## 3. Entry criteria

UAT execution should begin only when:

- [ ] CC-59 Must journeys have passed.
- [ ] No unresolved Critical or High severity defects remain.
- [ ] The required application features are available in the test environment.
- [ ] Test accounts and fictional test data are prepared.
- [ ] The facilitator has reviewed the scripts and consent instructions.

**Entry status:** PENDING VERIFICATION

Do not treat this preparation document as evidence that the entry criteria have passed.

## 4. UAT execution summary

Use only: Pass, Fail, Blocked or Not Run.

| Test ID | Area | Requirement IDs | Purpose | Result | Defect reference |
|---|---|---|---|---|---|
| UAT-01 | Patient registration and booking | CC-2: FR-REG-01â€“07, FR-DUP-01â€“04, FR-LOG-01â€“04, FR-RBAC-06; CC-3: FR-BOOK-01â€“09; CC-9: SEC-ID-01; CC-3: FR-STAT-01â€“03; CC-4: FR-NOT-01; CC-5: FR-SRCH-01â€“11, FR-SRCH-13, FR-DPROF-01â€“07 | Register, verify, log in, find a doctor and complete a booking | TO FILL | TO FILL |
| UAT-02 | Appointment management | CC-2: FR-RBAC-03, FR-RBAC-04, FR-RBAC-06; CC-3: FR-RSC-01â€“07, FR-STAT-01, FR-STAT-03â€“07; CC-4: FR-NOT-02â€“04; CC-5: FR-PDASH-04â€“06, FR-PDASH-08 | Reschedule and cancel appointments, including the two-hour restriction | TO FILL | TO FILL |
| UAT-03 | Support | CC-2: FR-RBAC-03â€“06; CC-4: FR-SUP-01â€“08, FR-SUP-15, FR-NOT-06 | Submit a support request, receive a staff reply and view its status | TO FILL | TO FILL |
| UAT-04 | Doctor | CC-2: FR-RBAC-03â€“05, FR-RBAC-07; CC-3: FR-DOC-01â€“08, FR-STAT-05â€“06 | View assigned appointments and complete permitted consultation actions | TO FILL | TO FILL |
| UAT-05 | Receptionist | CC-2: FR-RBAC-03â€“05, FR-RBAC-08; CC-3: FR-STAT-05â€“06; CC-4: FR-REC-01â€“05, FR-REC-07â€“08, FR-REC-11â€“12, FR-REC-14â€“15, FR-SUP-06â€“08, FR-NOT-02â€“04 | Manage clinic appointments, handle support requests and check receptionist permissions | TO FILL | TO FILL |
| UAT-06 | Administrator | CC-2: FR-RBAC-03â€“05, FR-RBAC-09, FR-USR-01â€“07, FR-LOG-03; CC-6: FR-ADM-01â€“08; CC-4: FR-NOT-08 | Manage staff accounts, doctors and clinic assignments, including deactivation where supported | TO FILL | TO FILL |
| UAT-07 | Reports | CC-2: FR-RBAC-03â€“05, FR-RBAC-09; CC-6: FR-RPT-01â€“11 | Access and verify the five administrative reports and their available filters and exports | TO FILL | TO FILL |
| UAT-08 | First-time user | CC-3: FR-BOOK-01â€“09; CC-5: FR-SRCH-01â€“11, FR-SRCH-13, FR-DPROF-01â€“07 | Evaluate whether new users can independently find a doctor and complete a booking | TO FILL | TO FILL |

### 4.1 Traceability notes

- UAT-01 covers patient registration and email verification in accordance with the relevant CC-2 and CC-9 requirements. UAT-08 uses pre-created, verified accounts to focus on the doctor-search and booking experience rather than registration.
- UAT-04 should test consultation notes under CC-3 FR-DOC-05 only if that functionality is implemented and available in the test environment.
- UAT-04 availability checks should cover the implemented doctor functions. Do not assume that every availability requirement is implemented.
- CC-3 FR-AVL-07 refers to receptionist schedule changes, but CC-4 FR-REC-11 explicitly states that receptionists may view schedules and free slots but cannot create, change or block sessions. UAT-05 must follow the more specific CC-4 restriction and must not test receptionist schedule editing.
- UAT-05 FR-REC-09 (arrival indicator) and FR-REC-10 (marking appointments Completed) are Should requirements. They may be tested as additional checks if implemented, but should not be treated as Must acceptance criteria.
- UAT-06 should test only the administrator functions covered by the script. Do not claim that all administrator functions have been accepted based on doctor and staff account management alone.
- UAT-07 should cover the five reports defined by CC-6 FR-RPT-01: appointment activity, cancellations, clinic activity, service demand and user activity.
- Optional Should and Could requirements should only be recorded as tested when the relevant functionality is implemented and available.


## 5. UAT-08 usability results

**Required participants:** At least three non-team participants who have never used ChronoCare.

| Participant code | Completed booking? | Number of steps | Time taken | Assistance required? | Result |
|---|---|---|---|---|---|
| P01 | TO FILL | TO FILL | TO FILL | TO FILL | TO FILL |
| P02 | TO FILL | TO FILL | TO FILL | TO FILL | TO FILL |
| P03 | TO FILL | TO FILL | TO FILL | TO FILL | TO FILL |

**Target:** Complete a booking in five steps or fewer and within three minutes, without assistance.

Agree on what counts as one step before the first participant starts. Use the same counting method for all participants. Record actual times, steps, assistance and outcomes.

Additional participants may be recorded using anonymous participant codes.

## 6. Participant feedback

Record anonymous participant codes only. Do not record participant names or personal medical information.

| Participant code | Positive feedback | Difficulties | Suggested improvements |
|---|---|---|---|
| P01 | TO FILL | TO FILL | TO FILL |
| P02 | TO FILL | TO FILL | TO FILL |
| P03 | TO FILL | TO FILL | TO FILL |

## 7. Defects and changes

Record defects in `uat/defect-log.md`. Each defect should be linked to its relevant UAT test and requirement ID.

Record any corrective changes and retesting evidence here.

**Changes resulting from UAT:** TO FILL

## 8. Exit criteria

- [ ] Every UAT script has been executed at least once.
- [ ] UAT-08 has been completed by at least three eligible participants.
- [ ] UAT-08 timing and step-count results have been recorded.
- [ ] No unresolved Critical defects remain.
- [ ] Failed and blocked tests have documented explanations.
- [ ] Participant feedback has been reviewed.
- [ ] Outstanding issues and recommendations have been documented.

## 9. Sign-off

| Role | Name / identifier | Decision | Date |
|---|---|---|---|
| UAT facilitator | TO FILL | TO FILL | TO FILL |
| Project representative | TO FILL | TO FILL | TO FILL |

**Overall UAT outcome:** TO FILL

**Notes:** UAT must not be marked as completed or accepted until the actual sessions have been conducted and the exit criteria have been addressed.

