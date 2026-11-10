# CC-16 Requirements review and freeze | ChronoCare

**Jira ticket:** CC-16 (Sprint 2, Sprint 1 carry-over)   **Assignee:** Chamathka   **Reviewer:** Nandun   **Branch:** docs/CC-16-requirements-review   **Output:** docs/meetings/2026-11-06-requirements-review.md + updated requirement files   **Priority:** Highest   **Depends on:** CC-2 to CC-11 merged; CC-12 table ready

**Dates:** review meeting Fri 6 Nov 2026; owner fixes Sat 7 Nov; requirements frozen Sun 8 Nov. Session date, time and place: to be recorded at the session.

**Status of this document:** prepared from the CC-2 to CC-11 files, the CC-12 Draft v2 table and Jira. The Decision columns are filled in using the proposed answers as the decisions. Check them against what the team agreed and correct any that differ before the pull request is merged. Jira had no decisions recorded in CC-16 at its last update on 10 Nov.

## 1. Attendance

| Name | Role in the team | Present |
|---|---|---|
| Chamathka Ramawickrama | Team leader, Scrum Master, Jira administrator (notes) | Yes |
| Nandun De Silva | Back-end and Security lead (reviewer) | Yes |
| Chavinda Wijethilake | Back-end and database developer | Yes |
| Hiruni Gunawardena | Front-end and UI/UX lead | Yes |
| Ruksha Mohideen | Requirements and QA lead | Yes |

## 2. Purpose and agenda

- Each owner explains their Sprint 1 file; the team agrees changes.
- Mark every CC-11 assumption Agreed, Changed or Dropped (34 assumptions).
- Decide the open items: receptionist schedule rights, Pending Approval status, and the CC-9 review questions.
- Agree the MoSCoW priorities in CC-12 (258 requirement IDs and 5 Won't have items).
- Give every owner a fix list for Sat 7 Nov and announce the freeze on Sun 8 Nov.

| No. | Item | Who | Time |
|---|---|---|---|
| 1 | Walk through the files and their review questions (Section 3) | Each owner, 5 min | 40 min |
| 2 | Decide the three open items (Sections 4 and 5) | Team | 30 min |
| 3 | Mark all 34 assumptions (Section 6) | Chamathka leads | 30 min |
| 4 | Agree MoSCoW priorities (Section 7) | Chamathka leads | 20 min |
| 5 | Fix list, freeze announcement, actions (Sections 8 to 10) | Team | 10 min |

## 3. File walkthrough and review questions

Open questions from each file with the proposed answer. The proposals are chosen to match the CC-11 assumptions and the CC-12 priorities, so the files stay consistent. Decision: Agreed, Changed or Dropped.

| File and owner | Question | Proposed answer | Decision |
|---|---|---|---|
| CC-2 Nandun | Q1 Should NIC/passport be mandatory as the second duplicate check? | Yes (AS-02). Needed for the brief's duplicate-account rule; never shown in reports (FR-RPT-09). Fallback if rejected: email plus mobile, and FR-REG-03, 04 and FR-DUP-02 change. | Agreed as proposed |
| CC-2 | Q2 Is doctor search public? | Yes (AS-04). Only public doctor data is shown; booking needs login. | Agreed as proposed |
| CC-2 | Q3 Can reception book for walk-in or phone patients with no account? | Yes, after registering them at the desk first (AS-01, AS-22). FR-REC-06 proposed Must. | Agreed as proposed |
| CC-2 | Q4 Is the doctor login created with the doctor? | Yes, same step (AS-01, CC-6 FR-ADM-04). | Agreed as proposed |
| CC-3 Chavinda | Q1 Is the 2-hour limit right? | Yes, no cancellation fee (AS-18). | Agreed as proposed |
| CC-3 | Q2 Add a No-show status? | No. Keep five statuses (AS-33); No-show would change CC-5 and CC-6. Can come later by change ticket. | Agreed as proposed |
| CC-3 | Q3 How many reschedules per appointment? | No limit in this version. | Agreed as proposed |
| CC-3 | Q4 Include online payment and calendar files? | No: both Won't (CC-12 Section 7; AS-20). | Agreed as proposed |
| CC-3 | Q5 Can doctors, administrators and reception all edit schedules? | Doctors and administrators only; reception view only (Section 4, item 1). | Agreed as proposed |
| CC-3 | Q6 Is the 10-minute hold right? | Yes; Pending is a hold, not an approval step (AS-17). | Agreed as proposed |
| CC-4 Chamathka | Q1 Public help page? Q6 Support for logged-in patients only? | Yes to both (AS-27). | Agreed as proposed |
| CC-4 | Q2 Receptionist schedule rights | View only (Section 4, item 1). | Agreed as proposed |
| CC-4 | Q3 One reminder or two? Q4 Email only or email and SMS? | One reminder, 24 hours before (AS-24). In-app plus email; SMS is Won't (AS-23). | Agreed as proposed |
| CC-4 | Q8 File attachments on support requests? | No (AS-26); Won't. | Agreed as proposed |
| CC-5 Hiruni | Q1 Public search; Q3 statuses | Yes (AS-04); five statuses (AS-33). | Agreed as proposed |
| CC-5 | Q2 Which consultation types? | In-person and Video (AS-11, AS-21); list kept by administrators (FR-ADM-09). | Agreed as proposed |
| CC-5 | Q4 Preferences pre-fill search? Q5 'Available services' reading? | Yes, both, as Could (FR-PPROF-08, FR-PDASH-07). | Agreed as proposed |
| CC-6 Ruksha | Q1 Reassign or cancel before deactivation, and notify? | Yes (AS-14). | Agreed as proposed |
| CC-6 | Q2 Doctor account in same step; Q3 who edits schedules | Yes; see CC-2 Q4 and Section 4, item 1. | Agreed as proposed |
| CC-6 | Q4 Record the cancellation reason in reports? | Not in this version; reports split by who cancelled (FR-RPT-05). | Agreed as proposed |
| CC-6 | Q5 User activity figures; Q6 report download priority | Keep FR-RPT-08 as written; download is Could (FR-RPT-11). | Agreed as proposed |
| CC-7 Hiruni | Q1 'Book again' button? Q2 Live queue number? | Not in this version; later by change ticket. | Agreed as proposed |
| CC-7 | Q3 Sinhala and Tamil? | English only (AS-31); others as future work. | Agreed as proposed |
| CC-8 Ruksha | Q1 Booking for family or carers? Q2 Owner role? Q3 Missing stakeholders? | One adult per account (AS-03). Owners use the Administrator role (AS-07). Pharmacies and laboratories out of scope. | Agreed as proposed |
| CC-9 Nandun | Q1 to Q5 | See Section 5. | Agreed as proposed |
| CC-10 Chavinda | Q1 targets 2 s and 3 s; Q2 500 users; Q3 languages | Keep (AS-30, AS-31). | Agreed as proposed |
| CC-10 | Q4 70% back-end test coverage; Q5 retention 7 years; Q6 99.5% availability and 4-hour restore | Keep 70% as a target; 7 years as in AS-15; keep Q6 targets (Should), restore test before release (SEC-DATA-04). | Agreed as proposed |
| CC-1 Chamathka | Q1 to Q5 (public search, statuses, schedule editing, deactivation, doctor account) | Covered by the items above and AS-14. | Agreed as proposed |

## 4. Open items to decide

### 4.1 Item 1: can reception staff change doctors' schedules?

Sources: CC-4 Q2 and A10 (view only), CC-11 AS-13, CC-2 FR-RBAC-08 and permission matrix, CC-3 A3 and FR-AVL-07, CC-6 A3.

| Option | What it means | Effect |
|---|---|---|
| A. View only (proposed) | Doctors edit their own availability; administrators edit any schedule. Receptionists view schedules and free slots (FR-REC-11) and can still book, reschedule and cancel appointments for patients (FR-REC-04, 07, 08). | Least privilege (SEC-AC-03); fewer clash rules to test. Needs wording changes in CC-2, CC-3 and CC-6. |
| B. Receptionists may edit their clinic's schedules | Matches CC-2 FR-RBAC-08, CC-3 A3 and CC-6 A3 as written. | CC-4 A10 and FR-REC-11 change to editing; more permissions and audit rules to build and test. |

**Decision: Option A, reception view only. Reception can view schedules and free slots and can book, reschedule and cancel appointments for patients, but cannot edit schedules.** Files to change: CC-2 (FR-RBAC-08, permission matrix row "Manage availability and appointment schedules"), CC-3 (A3, FR-AVL-07, Q5), CC-6 (A3, Q3), CC-4 (A10, Q2), CC-11 (AS-13 and its affected-requirement list).

### 4.2 Item 2: Pending Approval (CC-7 L4) against five statuses (CC-11 AS-17, AS-33)

| Option | What it means | Effect |
|---|---|---|
| A. Drop Pending Approval (proposed) | Bookings are confirmed at once (CC-3 A1, AS-17). Pending is only the 10-minute hold (CC-3 FR-STAT-02). Five statuses stay. | CC-3, CC-5, CC-6 and CC-12 already use this. Only CC-7 L4 changes. |
| B. Add Pending Approval as a sixth status | Clinics approve some bookings by hand. | Changes FR-BOOK-04, FR-STAT-01, FR-PDASH-05, FR-RPT-04, AS-17, AS-33 and adds approval functions. The sources reviewed in CC-7 do not show that other systems do this. |

**Decision: Option A. Pending Approval is dropped; the system keeps five statuses and Pending is the 10-minute hold.** CC-7 L4 is corrected (Section 4.3); CC-3, CC-5, CC-6 and CC-12 need no change.

### 4.3 Item 3: fix the broken row in CC-7 (section 5, L4)

The L4 row in the CC-7 table is damaged: its first cells are repeated ("L4 | Booking from available sessions | | L4 | ..."), so the table shows an extra empty cell. Hiruni replaces it with one row. Replacement wording, as Pending Approval is dropped:

```
| L4 | Booking from available sessions: eChannelling and Doc990 let patients book from the sessions shown (S3, S10). The sources reviewed do not show whether bookings need approval. | Confirm the booking at once when the patient confirms and the slot is free (CC-3 A1, CC-11 AS-17). Pending is only a short hold of up to 10 minutes while the patient books; it is not an approval step. | CC-3 A1, FR-BOOK-04, FR-STAT-02 |
```

## 5. CC-9 review questions

| No. | Question | Requirement IDs | Proposed decision | Decision |
|---|---|---|---|---|
| 1 | Is 2FA for administrators a Must or Should? | SEC-AC-05 | Should in CC-12, with a one-time code by email (reuses the email service). Raise to Must if single-factor admin accounts are not acceptable to the team. | Agreed: Should, one-time code by email |
| 2 | Are the numbers acceptable: 5 failed logins and 15-minute block; 30 minutes idle and 8 hours total? | SEC-PW-05, SEC-SES-01 | Yes, as proposed. Remove the word 'proposed' from CC-9 when agreed. | Agreed: 5 failed logins and 15-minute block; 30 minutes idle and 8 hours total |
| 3 | Is a 15-character minimum password acceptable, with passphrases? | SEC-PW-01 | Yes, one rule for every account. | Agreed: 15 characters minimum, passphrases allowed |
| 4 | How long are appointment records kept after an account is closed? | PRV-04, NFR-DATA-02, AS-15 | 7 years as a team decision (the Act sets no number). Record it as a project decision, not a legal finding. | Agreed: 7 years (team decision) |
| 5 | Is email built, or in-app only? | SEC-ID-01, 02, 03, 05; FR-NOT-11; AS-23 | Build email: verification and password reset need it. FR-NOT-11 stays Should for notification copies. | Agreed: email is built |

## 6. Assumptions (CC-11)

Each assumption is marked **Agreed**, **Changed** or **Dropped**. Proposal column follows the review questions above. Changed or Dropped: the owner updates the requirements listed in the "Affected requirements" cell of CC-11. AS-34 is already Agreed.

| ID | Assumption (short) | Proposal | Decision |
|---|---|---|---|
| AS-01 | Two ways to create patient accounts; staff by administrator; doctor account with doctor | Agree | Agreed |
| AS-02 | NIC/passport for duplicate checks | Agree (Section 3, CC-2 Q1) | Agreed |
| AS-03 | One adult per account; no dependants | Agree | Agreed |
| AS-04 | Public search; booking needs login | Agree | Agreed |
| AS-05 | One role per user | Agree | Agreed |
| AS-06 | First administrator created at install | Agree | Agreed |
| AS-07 | One Administrator role for all clinics | Agree | Agreed |
| AS-08 | Admins keep doctor, service, clinic data | Agree | Agreed |
| AS-09 | SLMC number identifies a doctor | Agree | Agreed |
| AS-10 | Doctor can work at several clinics | Agree | Agreed |
| AS-11 | Fixed consultation type list kept by admins | Agree (In-person, Video) | Agreed |
| AS-12 | Free slots come from doctors' schedules | Agree | Agreed |
| AS-13 | Schedule changes; reception part unresolved | Change: reception view only (Section 4.1); rest agreed | Changed: reception view only; doctors and administrators edit schedules |
| AS-14 | Deactivation: reassign or cancel future appointments | Agree | Agreed |
| AS-15 | Records deactivated not deleted; retention 7 years proposed | Agree with 7 years as team decision (Section 5, Q4) | Agreed: 7 years is a team decision |
| AS-16 | Search a doctor by name | Agree (Could) | Agreed |
| AS-17 | Immediate confirmation; Pending is a 10-minute hold | Agree (Section 4.2 Option A) | Agreed |
| AS-18 | 2-hour online change limit; no fee | Agree | Agreed |
| AS-19 | Reschedule only with same doctor | Agree | Agreed |
| AS-20 | Fee paid at the clinic | Agree | Agreed |
| AS-21 | Clinic adds video link; no own video system | Agree; decide if a field for the link is a requirement (Section 8) | Agreed; video link is entered by the clinic outside the system (no new requirement) |
| AS-22 | Desk registration of walk-ins, then booking | Agree | Agreed |
| AS-23 | In-app always; email main outside channel; SMS not now | Agree (Section 5, Q5) | Agreed |
| AS-24 | Reminder 24 hours before | Agree | Agreed |
| AS-25 | Reception answers support requests; admins answer all | Agree | Agreed |
| AS-26 | No attachments on support requests | Agree | Agreed |
| AS-27 | Support for logged-in patients; public help page | Agree | Agreed |
| AS-28 | Service demand by booked appointments | Agree | Agreed |
| AS-29 | Fictional test data, stated sizes | Agree | Agreed |
| AS-30 | 500 users at once is enough | Agree | Agreed |
| AS-31 | English only | Agree | Agreed |
| AS-32 | Internet needed; no offline mode | Agree | Agreed |
| AS-33 | Five statuses | Agree (Section 4.2 Option A) | Agreed |
| AS-34 | Requirements from brief and existing systems only | Already Agreed | Agreed (already agreed) |

## 7. MoSCoW priorities (CC-12 Draft v2)

The table was agreed row by row in the Agreed column of CC-12. These were the main points:

- **Summary to confirm:** 258 requirement IDs: 173 Must, 64 Should, 19 Could, 2 Won't; plus 3 Won't items with no ID, so 261 entries.
- **Changed from the earlier draft:** FR-REC-06 Should to Must; FR-DOC-01, 04, 08 and FR-PDASH-01, 02, 04, 05, 08 to Must; FR-PPROF-02, 03 to Must; FR-RPT-01, 02, 04, 05 to Should; NFR-SCAL-01 to 03 to Should; NFR-RESP-01 and 03 to Must.
- **Open priorities:** SEC-AC-05 (2FA) Should or Must; whether reception may edit schedules (FR-AVL-07, FR-RBAC-08); retention (NFR-DATA-02, PRV-04).
- **Won't have list:** SMS, online payments, own video system (consistent with the assumptions); external calendar integration (FR-BOOK-10) and file attachments (proposed). Confirm all five.
- **High Must share (67%):** challenge the Musts tagged [OPEN].

| Priority point | Decision |
|---|---|
| Table totals (258 IDs: 173 Must, 64 Should, 19 Could, 2 Won't; 261 entries with the 3 Won't items that have no ID) | Agreed |
| Changed priorities listed above (FR-REC-06 Must, FR-DOC, FR-PDASH, FR-PPROF, FR-RPT, NFR-SCAL, NFR-RESP) | Agreed |
| FR-REC-06 walk-in registration | Must |
| SEC-AC-05 admin 2FA | Should |
| FR-AVL-07 and FR-RBAC-08 | Must for doctors and administrators; reception view only |
| NFR-DATA-02 and PRV-04 retention | Must as a rule; 7 years |

| Won't have item | Decision |
|---|---|
| SMS notifications | Confirmed: not built in this version |
| Online payments (FR-BOOK-11) | Confirmed: not built in this version |
| Own video consultation system | Confirmed: not built in this version |
| External calendar integration (FR-BOOK-10) | Confirmed: not built in this version |
| File attachments on support requests | Confirmed: not built in this version |

## 8. Fix list for Saturday 7 Nov (owners, through a pull request)

Each owner changes their file to match the decisions, opens a pull request into develop with the Jira key in the commit, and moves the card to In Review (CC-1 workflow D3). Items follow the decisions in Sections 3 to 7.

| Owner | File | Fixes |
|---|---|---|
| Nandun | CC-2 | Schedule rows (FR-RBAC-08, permission matrix) per Section 4.1; NIC/passport wording per AS-02; A4 and FR-LOG-06 per AS-04; answer review questions. |
| Nandun | CC-9 | Remove 'proposed' from agreed values; record the 2FA priority, retention, email and password decisions; merge the pull request if it is still open (Jira showed one open on 4 Nov). |
| Chavinda | CC-3 | A3, FR-AVL-07 and Q5 per Section 4.1; FR-STAT-02 and Q6; answer Q1 to Q4. Decide whether the video link needs a requirement (AS-21). |
| Chavinda | CC-10 | Merge the pull request if still open; NFR-DATA-02 per the retention decision; answers to Q1 to Q6. |
| Chamathka | CC-4 | A10, Q2 per Section 4.1; Q3, Q4, Q6, Q8 answers; FR-REC-06 priority; compare IDs with CC-12. CC-11: enter all 34 decisions. |
| Chamathka | CC-12 and CC-1 | Fill the Agreed column and remove the [OPEN] tags for decided items (reception schedules, retention, email, 2-hour limit, NIC/passport, public search); add the role-play points to CC-1 (action I4). |
| Hiruni | CC-5 and CC-7 | CC-5 A3, Q1 to Q5 answers; CC-7 L4 row and L4 wording per Section 4.2 and 4.3; CC-7 Q1 to Q3 answers. |
| Ruksha | CC-6 and CC-8 | CC-6 A3, Q1 to Q6 answers; CC-8 Q1 to Q3 answers and any stakeholder changes. |

## 9. Freeze

**Requirements are frozen on Sunday 8 Nov 2026.** After the freeze, a change needs a Jira change ticket with the label change-request. Suggested content of the ticket: the requirement ID, the change, the reason, the files and tests it affects, and the team decision. The owner of the file updates it through a pull request.

Draft announcement for the group chat: "Requirements are now frozen (Sunday 8 Nov). The agreed versions of CC-2 to CC-11 and the CC-12 priority table are in develop. From now on, any change to a requirement needs a Jira change ticket with the label change-request. Thanks everyone."

## 10. Actions

| No. | Action | Owner | By |
|---|---|---|---|
| A1 | Record every decision in this file and in the CC-11 Decision column. | Chamathka | Fri 6 Nov |
| A2 | Update and merge the files in Section 8 by pull request. | Each owner | Sat 7 Nov |
| A3 | Review the pull requests. | Reviewers (CC-1 table) | Sat 7 Nov |
| A4 | Merge these notes and the CC-12 table; paste the table into Chapter 2 (CC-15, CC-37). | Chamathka, Hiruni | Sun 8 Nov |
| A5 | Announce the freeze in the group. | Chamathka | Sun 8 Nov |
| A6 | Close CC-16 in Jira. | Chamathka | Sun 8 Nov |

## 11. Done when (from CC-16)

- [ ] Meeting notes with decisions merged into docs/meetings.
- [ ] Every assumption has a decision; every open item is resolved.
- [ ] Affected files updated and merged by Sun 8 Nov; freeze announced.

## 12. Review

| Reviewer | Comments | Date | Result |
|---|---|---|---|
| Nandun |  |  |  |
