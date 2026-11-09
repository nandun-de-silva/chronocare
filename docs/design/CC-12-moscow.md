# CC-12 MoSCoW prioritisation | ChronoCare

- **Jira ticket:** CC-12 (Sprint 2, epic CC-70 Requirements analysis)
- **Notes by:** Chamathka (assignee)
- **Reviewer:** Chavinda
- **Output:** `docs/requirements/CC-12-moscow.md` + PDF in shared folder + Chapter 2 priorities
- **Due:** Thu 5 Nov 2026
- **Table goes to:** Requirements review on Fri 6 Nov 2026 (CC-16)
- **Status:** Draft v5 (9 Nov 2026, updated after the reviewer comments and CC-16 discussion-point review; source-checked against the material available in this draft). Every requirement from CC-2, CC-3, CC-4, CC-5, CC-6, CC-9 and CC-10 remains listed individually with a proposed priority and reason. The Agreed column remains blank because no recorded CC-16 decisions or attendance record were supplied with this update. Recommendations are identified as proposals; unresolved team decisions remain [OPEN].

## 1. Attendance

Names and roles are from the CC-1 kickoff notes (attendance table). "Hiruni" in the other files is the short form of Hirunie Gunawardena. Mark attendance at the session.

| Name | Role in the team | Present |
| --- | --- | --- |
| Chamathka Ramawickrama | Team leader, Scrum Master, Jira administrator |Present |
| Nandun De Silva | Back-end and Security lead |Present |
| Chavinda Wijethilake | Back-end and database developer |Present|
| Hirunie Gunawardena | Front-end and UI/UX lead |Present |
| Ruksha Mohideen | Requirements and QA lead |Present |

## 2. Purpose of the meeting

- Run a team session to mark every requirement Must / Should / Could / Won't, so the team knows what is built first and what is left out.
- Give every functional requirement (FR), non-functional requirement (NFR) and CC-9 security and privacy requirement one agreed priority.
- Agree the Won't have (this version) list, with the reason for each item.
- Prepare one table for the requirements review on Fri 6 Nov (CC-16).

## 3. Agenda

1. List every FR ID from CC-2 to CC-6, every NFR from CC-10 and every SEC and PRV ID from CC-9 in one table: ID, short name, priority, reason.
2. Start from the priorities already proposed in each requirement file (for example CC-4).
3. Check the assumptions that affect priority (Section 6): CC-11 AS-01, AS-02, AS-04, AS-13, AS-15, AS-17, AS-18, AS-20, AS-21, AS-22, AS-23, AS-24, AS-26, AS-27, AS-30, AS-31 and AS-33.
4. Confirm the Won't have (this version) list with the reason for each item.
5. Take the table to the requirements review on Fri 6 Nov (CC-16) and record the agreed priority for each item.

## 4. Requirement files covered

All of these were Done in Jira on 3 Nov 2026 or earlier, with their pull requests merged. Checked on GitHub through Jira on 6 Nov: CC-9 (PR #2), CC-10 (PR #6) and CC-4 (PR #15) are merged. Jira still shows an open pull request on CC-9 only because PR #22 (CC-30 security design) mentions CC-9. CC-4 was checked against Draft v3 (PDF in the OneDrive folder) on 6 Nov.

| Ticket | Task | Owner | Reviewer | File |
| --- | --- | --- | --- | --- |
| CC-2 | Registration, login, roles and user management (FR) | Nandun | Hiruni | docs/requirements/CC-2-auth-requirements.md |
| CC-3 | Booking, rescheduling, cancellation and doctor availability (FR) | Chavinda | Nandun | docs/requirements/CC-3-booking-requirements.md |
| CC-4 | Support facility, notifications and reception (FR) | Chamathka | Ruksha | docs/requirements/CC-4-support-notifications-requirements.md |
| CC-5 | Search, doctor profiles, patient profile and dashboard (FR) | Hiruni | Chamathka | docs/requirements/CC-5-search-profile-requirements.md |
| CC-6 | Admin management and reports (FR) | Ruksha | Chavinda | docs/requirements/CC-6-admin-reports-requirements.md |
| CC-9 | Hidden, implicit and security requirements (SEC, PRV) | Nandun | Chamathka | docs/requirements/CC-9-hidden-security-requirements.md |
| CC-10 | Non-functional requirements (NFR) | Chavinda | Nandun | docs/requirements/CC-10-non-functional-requirements.md |
| CC-11 | Assumptions list | Chamathka | Chavinda | docs/requirements/CC-11-assumptions.md |

## 5. MoSCoW table

### 5.0 Priority key

| Priority | Meaning |
| --- | --- |
| Must | The system does not work, or breaks a rule of the brief, privacy or security, without it. Built first. |
| Should | Important and useful, but the system still works without it. Built after the Musts if time allows. |
| Could | Nice to have. Built only if time is left. |
| Won't | Not built in this version. Listed with the reason, so nobody expects it. It does not mean unimportant or never. |

Tags in the Why column: **[OPEN]** = the priority (or, for CC-9 rules, the value of the rule) depends on a decision the team has not yet agreed, kept visible until agreed. **[CHANGED]** = differs from the earlier draft or from the priority proposed in the source file. IDs and short names come from the source files; no requirement was added or rewritten.

### 5.1 Functional requirements

#### 5.1.1 CC-2 Registration, login, roles and user management (34 requirements)

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| FR-REG-01 | Register as a patient with email and password | Must | No registration means no patient accounts; nothing else can be used (AS-01). | |
| FR-REG-02 | Reject an invalid email format and name the wrong field | Must | Brief requires a valid email; bad data must not enter the system. | |
| FR-REG-03 | Require full name and mobile number (NIC/passport only if AS-02 is agreed) | Must | Minimum profile data from the brief. [OPEN] the NIC/passport part depends on AS-02. | |
| FR-REG-04 | Reject an invalid mobile or NIC/passport format | Must | Format checks support input validation (SEC-IN-01) and the duplicate checks. [OPEN] Follows the AS-02 decision (Section 6.3). | |
| FR-REG-05 | Optional appointment preferences at registration | Should | Named in the brief, but optional and can be set later in the profile (FR-PPROF-04). | |
| FR-REG-06 | Self-registered accounts always get the Patient role | Must | Stops privilege escalation through public registration (AS-01, AS-05). | |
| FR-REG-07 | Confirm registration and direct the patient to log in | Should | Good feedback, but the account works without this screen. | |
| FR-DUP-01 | Reject a duplicate email (ignore case and spaces) | Must | Brief: duplicate patient accounts must be prevented. CC-4 FR-REC-06 reuses this check for walk-ins. | |
| FR-DUP-02 | Reject a duplicate NIC/passport number | Must | Email alone cannot stop one person registering twice. [OPEN] only if AS-02 is agreed; fallback is email plus mobile. | |
| FR-DUP-03 | Keep accounts unique when two registrations arrive together | Must | The duplicate rule must also hold under simultaneous requests. Applies to whichever identifiers are collected (Section 6.3). | |
| FR-DUP-04 | Rejected duplicate creates or changes nothing; direct to login or reset | Must | Prevents partial records. Message wording follows SEC-PW-04 (no email disclosure). | |
| FR-LOG-01 | Log in with email and password (all roles) | Must | Every personal or role-based function needs a logged-in user. | |
| FR-LOG-02 | Refuse wrong email or password | Must | Basic authentication rule. | |
| FR-LOG-03 | Refuse login for a deactivated account | Must | Deactivation must really remove access (FR-USR-05, FR-ADM-07, SEC-AC-04). | |
| FR-LOG-04 | After login go to the dashboard for the user's role | Must | Each role needs its starting screen (FR-PDASH-01, FR-DOC-01, FR-REC-01). | |
| FR-LOG-05 | Log out; protected pages then need login again | Must | Needed for shared reception computers; see SEC-SES-03. | |
| FR-LOG-06 | Login required except public pages (and public search if AS-04 agreed) | Must | Protects every private function. [OPEN] public doctor search depends on AS-04. | |
| FR-RBAC-01 | Support four roles: Patient, Doctor, Receptionist, Administrator | Must | Role-based access control is mandatory in the brief (AS-05). | |
| FR-RBAC-02 | Every account has exactly one role | Must | Keeps RBAC simple and auditable (AS-05). | |
| FR-RBAC-03 | Back end checks the role on every protected request | Must | Hiding buttons is not security; the brief puts authorisation in the back end. | |
| FR-RBAC-04 | Deny disallowed requests with 'access denied' and do nothing | Must | Mandatory RBAC; also logged under SEC-LOG-01. | |
| FR-RBAC-05 | Front end shows each user only the menus allowed for their role | Should | Usability on top of FR-RBAC-03. The server check is the real protection. | |
| FR-RBAC-06 | Patient can view and change only their own data | Must | Privacy rule; CC-4 FR-SUP-05 relies on it. Same as SEC-AC-02. | |
| FR-RBAC-07 | Doctor sees patient details only for their own appointments | Must | Privacy and least privilege for health data (SEC-AC-03). | |
| FR-RBAC-08 | Receptionist limited to appointments and view-only schedules of assigned clinic(s) | Must | Clinic-only access and privacy rule used by CC-4. Proposed: receptionists view schedules but do not edit them; doctors and administrators edit. [OPEN] Conflicting source wording must be confirmed under AS-13 / CC-4 Q2. | |
| FR-RBAC-09 | Only administrators manage users, doctors, services, clinics, clinic schedules and reports | Must | Keeps admin functions away from other roles; CC-4 FR-REC-14 relies on it. | |
| FR-RBAC-10 | Doctor manages only their own availability and schedule | Must | Brief gives doctors control of their own availability; blocks edits to other doctors. | |
| FR-USR-01 | Administrator creates Doctor, Receptionist and Administrator accounts | Must | Staff cannot self-register (AS-01). CC-4 FR-REC-01 depends on it. | |
| FR-USR-02 | Administrator lists, searches and filters user accounts | Should | Makes admin work practical; accounts can be created without it. | |
| FR-USR-03 | Administrator views and updates any user's account details | Should | Needed for corrections, but not for the system to run. | |
| FR-USR-04 | Administrator changes a user's role | Should | Roles can be fixed by creating a new account at first (AS-05). | |
| FR-USR-05 | Administrator deactivates and reactivates accounts, keeping history | Must | Brief says deactivate, not delete; supports FR-LOG-03 and AS-15. | |
| FR-USR-06 | Administrator assigns receptionists and doctors to clinics | Must | Clinic-only access (FR-RBAC-08) and CC-4 FR-REC rules need this link. | |
| FR-USR-07 | Cannot deactivate or demote the last active administrator | Should | Safety guard against lock-out; system runs without it (AS-06). | |

#### 5.1.2 CC-3 Booking, rescheduling, cancellation and doctor availability (42 requirements)

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| FR-BOOK-01 | Verified logged-in patient books a free slot from a doctor profile | Must | Core purpose of ChronoCare. Needs SEC-ID-01 (verified email). | |
| FR-BOOK-02 | Show booking summary (doctor, clinic, time, type, fee) and ask to confirm | Must | Prevents wrong bookings; shows the fee paid at the clinic (AS-20). | |
| FR-BOOK-03 | Optional reason for the visit (up to 500 characters) | Could | Optional extra; booking works without it. | |
| FR-BOOK-04 | Create appointment as Confirmed with reference number and confirmation screen | Must | Proof of booking; immediate confirmation per AS-17, with no staff approval. Any Pending hold (FR-STAT-02) ends when the patient confirms. [OPEN] AS-17: CC-7 L4 allows a Pending Approval status if clinics must approve. See the note after 5.1.2. | |
| FR-BOOK-05 | Only one appointment per slot, even for simultaneous bookings | Must | Double booking breaks the system (CC-9 O1). Checked on the server. | |
| FR-BOOK-06 | Reject a booking for a slot in the past | Must | Basic correctness (CC-9 O2). | |
| FR-BOOK-07 | Reject a booking overlapping the patient's other active appointment | Must | Basic correctness (CC-9 O2). | |
| FR-BOOK-08 | Reject booking with a deactivated doctor, service or clinic | Must | Stops bookings that cannot be served (AS-14). | |
| FR-BOOK-09 | Trigger the booking confirmation notification | Must | Links booking to CC-4 FR-NOT-01 (Must). | |
| FR-BOOK-10 | Add a confirmed appointment to the patient's calendar (.ics file) | Won't | Calendar integration is optional in the brief; not needed to book. Proposed, confirm (Section 7). [OPEN] CC-3 question 4. | |
| FR-BOOK-11 | Pay the consultation fee online | Won't | Online payment is not in scope; the fee is paid at the clinic (AS-20). Proposed, confirm (Section 7). [OPEN] AS-20 and CC-3 question 4. | |
| FR-BOOK-12 | Reject a booking outside the doctor's sessions or in a blocked period | Must | Server must not trust a stale screen (FR-AVL-03). The part about blocked periods applies only when FR-AVL-03 is built; the rule about sessions is the Must. [OPEN] See the note after 5.1.2. | |
| FR-BOOK-13 | Clear failure message and no half-finished change | Must | Bookings must never be lost or half-saved (NFR-AVL-02). | |
| FR-STAT-01 | Every appointment has one of five statuses | Must | Single status list for CC-3, CC-5, CC-6 (AS-33). No sixth status is added here. [OPEN] AS-33; CC-3 question 2 (No-show status) is also open. | |
| FR-STAT-02 | Pending is a 10-minute hold while the patient books | Should | Helps the booking flow: the slot is held while the patient confirms. It is not an approval step; FR-BOOK-04 sets Confirmed at once when the patient confirms. Without the hold, FR-BOOK-04 and FR-BOOK-05 still work. [OPEN] 10 minutes (CC-3 Q6). See the note after 5.1.2. | |
| FR-STAT-03 | Confirmed and Rescheduled meanings | Must | Status meaning is needed for dashboards and reports. | |
| FR-STAT-04 | Cancelled records who cancelled and the reason; cannot change again | Must | Needed for notifications (FR-NOT-03) and cancellation report. | |
| FR-STAT-05 | Doctor or reception marks an appointment Completed | Must | Completed status is needed for reports and feedback. | |
| FR-STAT-06 | Record every status change with date, time and user | Must | Accountability; CC-4 FR-REC-15 relies on it. | |
| FR-STAT-07 | Patient sees the current status of each appointment | Must | Brief requires status tracking. | |
| FR-RSC-01 | Patient reschedules to another slot of the same doctor, up to 2 hours before | Must | Brief names rescheduling. [OPEN] 2-hour limit (AS-18). | |
| FR-RSC-02 | Rescheduling uses booking checks; secure new slot before releasing old | Must | Prevents losing the original appointment. | |
| FR-RSC-03 | Old slot freed immediately; reference number kept | Must | Freed slots must be reusable (CC-9 O3). | |
| FR-RSC-04 | Patient cancels own appointment up to 2 hours before, with confirmation | Must | Brief names cancellation. [OPEN] 2-hour limit (AS-18). | |
| FR-RSC-05 | Cancelled slot freed immediately | Must | CC-9 O3. | |
| FR-RSC-06 | Inside 2 hours, block online changes and show the clinic phone number | Must | Enforces AS-18; the patient must phone the clinic. [OPEN] 2 hours. | |
| FR-RSC-07 | Reschedule and cancellation notify patient and doctor | Must | CC-4 FR-NOT-02 to 04 are Must. | |
| FR-AVL-01 | Doctor creates and updates own sessions | Must | Booking cannot offer slots without availability (FR-REC-11 uses it). | |
| FR-AVL-02 | Doctor sets a repeating weekly pattern of sessions | Should | Saves effort, but sessions can be entered one by one. | |
| FR-AVL-03 | Doctor blocks a date or time range (for example leave) | Should | Important in practice, but admins can edit schedules meanwhile. [OPEN] FR-BOOK-12 (Must) refers to blocked periods; raise to Must if the team wants blocking in the first release. See the note after 5.1.2. | |
| FR-AVL-04 | A booked slot cannot be removed; affected appointments are listed | Must | Booked appointments are never moved or cancelled silently (AS-13). | |
| FR-AVL-05 | Availability changes update search and profiles at once | Must | Shown slots must be bookable (AS-12). | |
| FR-AVL-06 | Calendar view of the doctor's sessions | Should | Convenient; sessions can be managed in a list. | |
| FR-AVL-07 | Only the doctor and administrators change a doctor's sessions | Must | Controls who edits schedules. Proposed view-only receptionist access; [OPEN] confirm against AS-13 and CC-4 Q2 before treating this wording as final. | |
| FR-DOC-01 | Doctor dashboard: today's appointments in time order | Must | Doctors need to see their day (brief). Changed from the earlier group-level Should. | |
| FR-DOC-02 | Upcoming appointments with date and clinic filters | Should | Brief asks for upcoming; filters are extra. | |
| FR-DOC-03 | Open an appointment to see the patient's limited details | Should | Helps consultations; limited to own patients (FR-RBAC-07). | |
| FR-DOC-04 | Doctor marks an appointment Completed | Must | Main route to Completed (FR-STAT-05); reception is only a back-up (FR-REC-10). | |
| FR-DOC-05 | Doctor adds private consultation notes | Should | Brief mentions consultation information; adds health data risk (SEC-DATA-03). | |
| FR-DOC-06 | Doctor updates own description, consultation types and fee | Should | Improves profiles (CC-5); admins can also supply them (FR-ADM-03). | |
| FR-DOC-07 | Counts of appointments today and this week | Could | Nice summary only. | |
| FR-DOC-08 | Cancelled and rescheduled appointments clearly marked, not shown as active | Must | A doctor must not prepare for a cancelled appointment. | |

**Note: booking process and status (FR-BOOK-04, FR-STAT-02).** The intended process is:

1. The patient picks a free slot (FR-BOOK-01). The system may hold it as **Pending** for up to 10 minutes while the patient checks the summary (FR-BOOK-02) and confirms (FR-STAT-02, Should).
2. When the patient confirms, the appointment is **Confirmed** at once and gets a reference number (FR-BOOK-04, Must). No staff approval is needed.
3. If the patient does not confirm within 10 minutes, the hold ends and the slot is free again.

Pending is a short hold, not an approval step, so there is no sixth status (AS-17, AS-33) and the two rows do not conflict. The hold is only Should, so it can be left out: FR-BOOK-04 and the double-booking rule FR-BOOK-05 still work without it. The Pending Approval status proposed in CC-7 L4 is excluded from the current proposal. If the team decides that clinics must approve bookings, it must revise AS-17 and the appointment-status model explicitly; Pending Approval must not be confused with the 10-minute Pending hold. CC-3 should state in one sentence that Pending ends when the patient confirms.

**Note: doctor availability (FR-AVL-03, FR-BOOK-12).** FR-BOOK-12 has two parts. Rejecting a booking outside the doctor's sessions is the Must, because it protects the schedule. Rejecting a booking inside a blocked period can only exist when doctors can block dates (FR-AVL-03, Should), so that part follows FR-AVL-03 and is not a separate Must. Until FR-AVL-03 is built, leave is handled by removing sessions (FR-AVL-01, FR-ADM-16), and FR-AVL-04 protects appointments that are already booked. If the team wants blocked periods in the first release, raise FR-AVL-03 to Must at CC-16. CC-3 should word FR-BOOK-12 as "inside a blocked period, if blocked periods exist".

#### 5.1.3 CC-4 Support facility (FR-SUP) (15 requirements)

| ID | Short name | In file | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- | --- |
| FR-SUP-01 | Submit a support request (type, subject, description) | Must | Must | The brief asks for a dedicated support facility; without submitting there is no facility. | |
| FR-SUP-02 | Unique reference number, status Open | Must | Must | Every request must be traceable. | |
| FR-SUP-03 | Validate a request before saving | Must | Must | Input validation is a security rule (SEC-IN-01). | |
| FR-SUP-04 | Statuses Open, In Progress, Resolved, Closed, visible to patient | Must | Must | Patients must see progress (CC-9 O6). | |
| FR-SUP-05 | Patient sees own requests only | Must | Must | Privacy rule (CC-2 FR-RBAC-06). | |
| FR-SUP-06 | Routing to clinic reception or administrators, filtering | Must | Must | Requests need a receiver (AS-25). | |
| FR-SUP-07 | Staff reply and change status | Must | Must | Without replies there is no support. | |
| FR-SUP-08 | Patient replies while not Closed, one conversation | Must | Must | Two-way communication. | |
| FR-SUP-09 | Link a request to the patient's own appointment | Should | Should | Gives staff context, but a request works without it. | |
| FR-SUP-10 | Reopen a Resolved request within 7 days | Should | Should | Convenience only. [OPEN] Depends on CC-4 A7, which is unconfirmed and not in the CC-11 list (Section 8, item 13). | |
| FR-SUP-11 | Feedback invitation after a Completed appointment (rating 1 to 5) | Should | Should | Feedback can already be sent as a request type. | |
| FR-SUP-12 | Public help page (FAQ, contact details, opening hours) | Should | Should | Helpful, but the core facility works without it. [OPEN] Public access depends on CC-4 Q1 and AS-27 (provisional). | |
| FR-SUP-13 | Escalate a request to administrators | Could | Could | Administrators already see all requests (FR-SUP-06). | |
| FR-SUP-14 | Administrator manages FAQ entries | Could | Could | Only needed if the FAQ exists. | |
| FR-SUP-15 | Audit record of who created, replied or changed a request | Must | Must | Accountability under CC-9. | |

#### 5.1.4 CC-4 Notifications (FR-NOT) (13 requirements)

| ID | Short name | In file | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- | --- |
| FR-NOT-01 | Booking confirmation to the patient | Must | Must | The brief names booked appointments. | |
| FR-NOT-02 | Reschedule notification (old and new time) | Must | Must | A missed change means a missed visit. | |
| FR-NOT-03 | Cancellation notification (who cancelled) | Must | Must | The patient must know the slot is gone. | |
| FR-NOT-04 | Notify the doctor of booked, rescheduled, cancelled appointments | Must | Must | Doctors must know their schedule changes. | |
| FR-NOT-05 | Reminder 24 hours before the appointment | Must | Must | The brief names approaching appointments. [OPEN] timing and a second reminder (AS-24, CC-4 Q3). | |
| FR-NOT-06 | Notify the patient of a support reply or status change | Must | Must | Without it the patient does not know a reply exists. | |
| FR-NOT-07 | Notify reception or administrators of a new request | Should | Should | Staff can find requests in their list. | |
| FR-NOT-08 | Notify patients when a doctor, service or clinic is deactivated | Should | Must | [CHANGED, was Should in CC-4] [OPEN] FR-ADM-08 is Must and requires every affected patient to be told (CC-6 cites this row). FR-NOT-02 shows only the old and new date and time, so it does not tell a patient that the doctor or clinic changed when the time stays the same. Alternative: keep Should and reword FR-NOT-02 or CC-6 FR-ADM-08. Confirm at CC-16 (see the note after 5.1.4). | |
| FR-NOT-09 | In-app notification list with unread count | Must | Must | In-app is always shown (AS-23). | |
| FR-NOT-10 | A failed notification must not block the action | Must | Must | Availability rule (NFR-AVL-04). | |
| FR-NOT-11 | Email copies of key notifications | Should | Should | In-app covers the need. [OPEN] AS-23 calls email the main outside channel, and CC-9 SEC-ID-01 and SEC-ID-03 need email sending (CC-9 question 5). See the note after 5.1.4. | |
| FR-NOT-12 | No medical details in email or SMS | Must | Must | Privacy rule (CC-9 PRV-06). | |
| FR-NOT-13 | User chooses optional notifications (turn off email copies) | Could | Could | The system works with fixed settings (AS-23). [OPEN] Depends on AS-23 (opt-out of email copies). | |

**Note: notifications and email (AS-23).** Emails have two different purposes, so they have different priorities:

| Type of email | Requirements | Purpose | Priority |
| --- | --- | --- | --- |
| Essential account-security emails | SEC-ID-01 (verification), SEC-ID-02 (verification link rules), SEC-ID-03 (password reset link), SEC-ID-05 (one-time setup link for staff and desk-registered patients), SEC-PW-05 (lock-out notice, if sent by email) | Prove who owns an address, recover accounts and start staff accounts. Without them a patient cannot book (FR-BOOK-01). | Must |
| Optional email copies of appointment and support notifications | FR-NOT-11 | A second copy of what is already in the app (FR-NOT-09). | Should |
| Patient choice to turn copies off | FR-NOT-13 | Convenience. | Could |
| Privacy rule for every email | FR-NOT-12, PRV-06 | No medical details in any email. | Must |

AS-23 is still Open. The priorities for email follow its parts like this:

| Part of AS-23 | Requirement | Priority | Why |
| --- | --- | --- | --- |
| Notifications are always shown in the system | FR-NOT-09 and the in-app side of FR-NOT-01 to FR-NOT-06 | Must | Meets the brief (S3) without any outside service. It still works if email is never built. |
| Email is the main outside channel, sent to the verified address | FR-NOT-11 | Should | A second copy of FR-NOT-01 to 03 and FR-NOT-05. The same information is already in the app, so the system works without it. |
| A patient can turn the email copies off | FR-NOT-13 | Could | A convenience. With fixed settings (email on) the system works. |
| SMS is not in this version | Section 7 | Won't | The brief makes SMS optional. |
| Email and SMS carry no medical details | FR-NOT-12, PRV-06 | Must | A privacy rule that applies whenever any email is sent, so it is Must even though FR-NOT-11 is Should. |

"Main outside channel" in AS-23 means email is the only channel outside the system. It is not a priority. Email sending is still needed for the account-security rules SEC-ID-01, 02, 03 and 05 (all Must: verification, password reset and one-time setup links). So the email service is required for CC-9 whether or not appointment emails (FR-NOT-11) are built, and FR-NOT-11 reuses it at low extra cost. Two decisions stay open for CC-16:

1. If CC-9 question 5 decides that email is **not** built, SEC-ID-01 (and FR-BOOK-01, which needs a verified email) must change, and FR-NOT-11 becomes Won't.
2. FR-NOT-05 (the reminder) is Must, but while FR-NOT-11 is only Should it reaches the patient in the app only, so a patient who does not log in will not see it. The team either accepts an in-app reminder for this version or raises the email copy of the reminder to Must.

**Note: FR-ADM-08 (Must) and FR-NOT-08.** Recommendation: the existing reschedule and cancellation notifications are not enough on their own, so a separate deactivation notice is needed (FR-NOT-08, proposed Must). This is a proposed resolution, not a recorded CC-16 agreement. FR-ADM-08 is Must because the brief lets administrators deactivate doctors, services and clinics (S8), and deactivating one that has booked patients without handling those appointments would break CC-9 O5. CC-6 FR-ADM-08 says every affected patient and doctor is notified and cites FR-NOT-02 to 04 and FR-NOT-08. FR-NOT-02 (reschedule), FR-NOT-03 (cancel) and FR-NOT-04 (doctor) are Must and cover a cancelled appointment and the doctor's side. They do not cover a reassigned appointment fully: FR-NOT-02 shows the old and new date and time, but a reassignment keeps the date and time and changes the doctor, so the patient would not be told who the new doctor is. A Must requirement should not rely on a Should row for that, so FR-NOT-08 is proposed as Must (it was Should in CC-4). If the team prefers to keep FR-NOT-08 as Should, then FR-NOT-02 (CC-4) must be reworded to show a changed doctor or clinic, or CC-6 FR-ADM-08 must stop citing FR-NOT-08.

#### 5.1.5 CC-4 Reception (FR-REC) (15 requirements)

| ID | Short name | In file | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- | --- |
| FR-REC-01 | Reception login and dashboard | Must | Must | Reception is a role of the brief and needs a starting screen. | |
| FR-REC-02 | View and filter appointments of the clinic | Must | Must | The daily work of reception. | |
| FR-REC-03 | Search a registered patient | Must | Must | Staff cannot serve a patient they cannot find. | |
| FR-REC-04 | Book on behalf of a registered patient | Must | Must | Many patients book by phone or at the desk. | |
| FR-REC-05 | Prevent double booking for reception | Must | Must | Data integrity rule shared with CC-3. | |
| FR-REC-06 | Register a walk-in patient without an account | Should | Must | [CHANGED, was Should] AS-01 and AS-22 make desk registration one of two accepted routes, and reception books only for registered patients. Without it a walk-in cannot be booked. Confirm at CC-16. [OPEN] AS-01 and AS-22 are still Open. It is one flow with SEC-ID-05 (one-time setup link); see the note after 5.1.5. | |
| FR-REC-07 | Reschedule on behalf of a patient | Must | Must | Reception handles affected appointments and calls inside the 2-hour limit (AS-13, AS-18). | |
| FR-REC-08 | Cancel on behalf of a patient with a reason | Must | Must | Same reason as FR-REC-07. | |
| FR-REC-09 | Arrival indicator and undo | Should | Should | Helps the day's flow; an indicator, not a sixth status (CC-4 A11). | |
| FR-REC-10 | Mark an appointment Completed if the doctor has not | Should | Should | Doctor can do this (FR-STAT-05); reception is a back-up. | |
| FR-REC-11 | View (not change) doctors' schedules and free slots | Must | Must | Needed to book and answer patients. [OPEN] view only vs edit (AS-13, CC-4 Q2). | |
| FR-REC-12 | Handle support requests of the clinic | Must | Must | Reception is the first responder (AS-25). | |
| FR-REC-13 | Print or export the day's appointment list | Could | Could | Convenience; the screen already shows the list. | |
| FR-REC-14 | No administrator functions, limited patient details | Must | Must | Access and privacy rule (FR-RBAC-09, PRV-02). | |
| FR-REC-15 | Record every reception action with user, date, time | Must | Must | Accountability (FR-STAT-06, SEC-LOG-02). | |

**Note: walk-in registration (FR-REC-06) and SEC-ID-05.** FR-REC-06 lets reception create a patient account at the desk so that a walk-in can be booked, because reception books only for registered patients (AS-22). The account has no password yet: SEC-ID-05 sends the patient a one-time setup link so that they set their own password and nobody at the clinic ever sees it. The two rows are one flow and carry the same priority (Must). The duplicate checks FR-DUP-01 to 04 apply to desk registration. The one-time setup link requires the email service, which is already a Must dependency for account verification and password reset (SEC-ID-01 to 03). Therefore, the draft's recommended baseline is that essential email sending is built; omitting email would require the team to change several Must requirements and the verified-email booking rule, not merely choose an alternative for FR-REC-06. SEC-ID-05 also remains Must for staff accounts under FR-USR-01.

#### 5.1.6 CC-5 Search, doctor profiles, patient profile and dashboard (39 requirements)

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| FR-SRCH-01 | Central directory of active doctors and services | Must | Patients must find a doctor before they can book. | |
| FR-SRCH-02 | Search doctors by specialisation | Must | Named in the brief. | |
| FR-SRCH-03 | Search services by name | Must | Named in the brief. | |
| FR-SRCH-04 | Filter doctors by clinic | Must | Named in the brief; AS-10. | |
| FR-SRCH-05 | Filter doctors by availability | Must | Named in the brief; uses live schedules (AS-12). | |
| FR-SRCH-06 | Filter doctors by consultation type | Must | Named in the brief; AS-11 (type list still open). | |
| FR-SRCH-07 | Combine several filters at once | Should | Makes search practical; single filters still work. | |
| FR-SRCH-08 | Search a doctor by name (partial, any case) | Could | Not in the brief (AS-16, easy to drop at review). [OPEN] AS-16. | |
| FR-SRCH-09 | Result shows name, specialisation, clinic, types, next slot | Should | Helps choice; the profile has the details. | |
| FR-SRCH-10 | 'No results' message with option to clear filters | Should | Good usability only. | |
| FR-SRCH-11 | Select a doctor in results to open the profile | Must | Link between search and booking. | |
| FR-SRCH-12 | Deactivated doctors, services and clinics excluded from search | Must | Brief allows deactivation; CC-9 O5; booking them must be impossible. | |
| FR-SRCH-13 | A booked slot is never shown as available | Must | Protects booking integrity (FR-BOOK-05). | |
| FR-DPROF-01 | Profile page for each active doctor | Must | Brief requires doctor profiles. | |
| FR-DPROF-02 | Show name and specialisation | Must | Named in the brief. | |
| FR-DPROF-03 | Show clinic locations of the doctor | Must | Named in the brief (AS-10). | |
| FR-DPROF-04 | Show consultation types offered | Must | Named in the brief (AS-11). | |
| FR-DPROF-05 | Show dates with free slots | Should | Convenience; FR-DPROF-06 gives the slots themselves. | |
| FR-DPROF-06 | Show free slots for a chosen date, with clinic and type | Must | Patients must see slots to book (brief S2, S3). | |
| FR-DPROF-07 | Select a slot and continue to booking; login/register first if needed | Must | Hand-over to booking (CC-3). [OPEN] public access (AS-04). | |
| FR-DPROF-08 | Deactivated doctor's profile hidden; old link shows a message | Must | Same reason as FR-SRCH-12. | |
| FR-PPROF-01 | Keep one profile per patient: name, contact, preferences | Must | Created at registration (FR-REG-03, 05); stored patient data. | |
| FR-PPROF-02 | Patient views own profile | Must | PDPA right of access (CC-9 PRV-03). | |
| FR-PPROF-03 | Patient updates name and contact details | Must | PDPA right to correct data (CC-9 PRV-03). | |
| FR-PPROF-04 | Patient sets and changes appointment preferences | Should | Preferences improve service; booking works without them. | |
| FR-PPROF-05 | Validate profile fields before saving | Must | Input validation (SEC-IN-01). | |
| FR-PPROF-06 | Confirm that profile changes were saved | Should | Usability (NFR-USE-03). | |
| FR-PPROF-07 | Patient cannot change email or NIC/passport on the profile page | Must | Protects the duplicate-account checks (FR-DUP). | |
| FR-PPROF-08 | Pre-select preferred clinic and type as search filters | Could | Convenience; open question 4 in CC-5. [OPEN] CC-5 question 4. | |
| FR-PDASH-01 | Patient dashboard after login | Must | Starting screen for patients. Changed from the earlier group-level Should. | |
| FR-PDASH-02 | List upcoming appointments, soonest first | Must | Patients must see what they booked. Changed from Should. | |
| FR-PDASH-03 | List previous appointments, most recent first | Should | Brief asks for it; history is not needed to book. | |
| FR-PDASH-04 | Each appointment shows doctor, clinic, date, time, type, status | Must | Details needed to use the appointment. | |
| FR-PDASH-05 | Status shown is one of the five agreed statuses | Must | Consistency with AS-33 and FR-STAT-01. | |
| FR-PDASH-06 | Dashboard shows notifications, unread marked | Should | The notification list itself is Must in FR-NOT-09. | |
| FR-PDASH-07 | Show active services, each opening the filtered directory | Could | Brief wording unclear (CC-5 question 5). [OPEN] CC-5 question 5. | |
| FR-PDASH-08 | Open an appointment for details and reschedule/cancel options | Must | The place where patients use FR-RSC. | |
| FR-PDASH-09 | Message when there are no upcoming appointments | Could | Polish only. | |
| FR-PDASH-10 | Links to directory and profile | Should | Navigation help. | |

#### 5.1.7 CC-6 Administration and reports (30 requirements)

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| FR-ADM-01 | Add a doctor (name, specialisation, SLMC no., email, mobile) | Must | Administrator supplies all doctor data (AS-08, AS-09). | |
| FR-ADM-02 | Assign a doctor to one or more clinics | Must | Schedules cannot exist without a clinic (AS-10). | |
| FR-ADM-03 | Set services and consultation types of each doctor | Must | Needed for search and profiles (AS-11). | |
| FR-ADM-04 | Create the doctor's login account in the same step | Must | Doctors cannot log in otherwise (AS-01). | |
| FR-ADM-05 | Update a doctor's details, clinics, services, types | Must | Records must be kept correct. | |
| FR-ADM-06 | Searchable, filterable list of all doctors | Should | Practical for admins; add and edit work without it. | |
| FR-ADM-07 | Deactivate and reactivate a doctor | Must | Brief names deactivation; records kept (AS-15). | |
| FR-ADM-08 | Handle future appointments before deactivation (reassign or cancel, notify) | Must | Protects patients (AS-14, CC-9 O5). [OPEN] Its patient notice cites FR-NOT-08, now proposed Must (see the note after 5.1.4). | |
| FR-ADM-09 | Maintain lists of specialisations and consultation types | Should | Lists could be seeded first; needed for filters (AS-11). | |
| FR-ADM-10 | Add a service | Must | Administrator supplies service data (AS-08). | |
| FR-ADM-11 | Update a service and list services by status | Must | Records must be kept correct. | |
| FR-ADM-12 | Deactivate and reactivate a service | Must | Brief names deactivation (AS-14, AS-15). | |
| FR-ADM-13 | Add a clinic with address, contact and opening hours | Must | Administrator supplies clinic data (AS-08). | |
| FR-ADM-14 | Update a clinic and list clinics by status | Must | Records must be kept correct. | |
| FR-ADM-15 | Deactivate and reactivate a clinic | Must | Brief names deactivation (AS-14, AS-15). | |
| FR-ADM-16 | Administrator creates and updates a doctor's schedule as sessions | Must | Booking needs schedules; doctors also manage their own sessions under FR-AVL-01. Proposed: receptionists view only; [OPEN] confirm the receptionist permission decision under AS-13. | |
| FR-ADM-17 | Reject overlapping sessions or sessions outside clinic hours | Must | Data integrity of schedules. | |
| FR-ADM-18 | Schedule changes update bookable slots immediately | Must | Slots shown must be real (AS-12). | |
| FR-ADM-19 | Schedule change removing booked slots: handle affected appointments first | Must | Booked appointments are never lost silently (AS-13). | |
| FR-RPT-01 | Choose and generate the five reports | Should | Named in the brief (S3, S4) but the system runs without it. It provides the report-selection/generation function; each report keeps its own priority. The first-release build proposal is FR-RPT-04 and FR-RPT-05 only; FR-RPT-06 to 08 remain Could. [OPEN] Team confirmation of report scope is still required. Changed from the earlier group-level Could. | |
| FR-RPT-02 | Date range and clinic filters (default last 30 days) | Should | Makes reports usable; part of the reporting core. | |
| FR-RPT-03 | Totals plus a chart over time (day, week, month) | Could | Charts are polish; totals are enough at first. | |
| FR-RPT-04 | Appointment activity report by status, clinic, doctor | Should | Brief names appointment activity. | |
| FR-RPT-05 | Cancellations report with defined cancellation rate | Should | Brief names cancellations; formula is already defined. | |
| FR-RPT-06 | Clinic activity report | Could | Management value only. | |
| FR-RPT-07 | Service demand report and trend | Could | Management value only (AS-28). | |
| FR-RPT-08 | User activity report (registrations, logins, failed logins) | Could | Management value only; needs the audit log. | |
| FR-RPT-09 | Reports show totals only, no identifiable patients | Must | Privacy rule (CC-9 PRV-05); applies to every report built. | |
| FR-RPT-10 | Say so when a report has no data | Could | Polish only. | |
| FR-RPT-11 | Download a report as PDF or CSV | Could | Convenience; screen view is enough (CC-6 question 6). [OPEN] CC-6 question 6 asks for this priority. | |

**Note: the five reports (FR-RPT-01).** FR-RPT-01 names five report options, but it does not make all five part of the first-release build. The proposed first-release scope is limited to FR-RPT-04 and FR-RPT-05. The remaining three are deferred as Could unless the team changes the scope:

| Report | Requirement | Priority |
| --- | --- | --- |
| Appointment activity | FR-RPT-04 | Should |
| Cancellations | FR-RPT-05 | Should |
| Clinic activity | FR-RPT-06 | Could |
| Service demand | FR-RPT-07 | Could |
| User activity | FR-RPT-08 | Could |

FR-RPT-01 is Should because it is the report-selection and generation function for the two proposed first-release reports. It does not require building the three Could reports. FR-RPT-02 (filters, Should) and FR-RPT-03 (charts, Could) apply only where the relevant report is built, and FR-RPT-09 (totals only, Must) applies to every report that is built. CC-16 should confirm this limited scope; no meeting decision is recorded in the supplied material.

### 5.2 Non-functional requirements (CC-10, 29 requirements)

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| NFR-PERF-01 | Search results within 2 seconds for 95% of searches | Should | Measurable target that improves use; the system works if slower. [OPEN] target (CC-10 Q1). | |
| NFR-PERF-02 | Booking, rescheduling, cancelling within 3 seconds for 95% | Should | Same reason as NFR-PERF-01. | |
| NFR-PERF-03 | Any page usable within 3 seconds on 4G | Should | Supports mobile use. | |
| NFR-PERF-04 | 12-month reports generated within 5 seconds | Could | Reports are not core (FR-RPT is Should or Could). | |
| NFR-SCAL-01 | Support 500 users at the same time | Should | Brief makes scalability mandatory, so raised from the earlier Could. [OPEN] 500 users (AS-30). | |
| NFR-SCAL-02 | No session data kept in one server's memory | Should | Cheap if designed early, costly to retrofit; works with SEC-SES-03. | |
| NFR-SCAL-03 | New clinic, doctor or service needs no code change | Should | Already met by FR-ADM-10 to 15 if data-driven. | |
| NFR-AVL-01 | 99.5% monthly availability | Should | Patients book at any time. [OPEN] target (CC-10 Q6). | |
| NFR-AVL-02 | A confirmed booking is never lost; no half-saved changes | Must | Losing bookings is not acceptable (FR-BOOK-13). | |
| NFR-AVL-03 | Daily backup; restore within 4 hours, at most one day lost | Must | Losing patient data is not acceptable (SEC-DATA-04). Replaces the earlier 'NFR-DATA backup' row. [OPEN] 4 hours (CC-10 Q6). Same requirement as SEC-DATA-04: build and test it once (Section 5.8). | |
| NFR-AVL-04 | Email or SMS failure must not stop the system | Must | CC-4 FR-NOT-10 depends on it. Text verified in CC-10. | |
| NFR-USE-01 | First-time patient books in 5 steps or fewer, within 3 minutes | Should | Core usability goal of the brief; system works without the target. | |
| NFR-USE-02 | Form errors beside the field, in plain language | Should | Usability. | |
| NFR-USE-03 | Clear success or failure message for data-changing actions | Should | Usability. | |
| NFR-USE-04 | Consistent layout, colours, buttons, wording | Could | Polish; style guide comes in Sprint 2. | |
| NFR-USE-05 | English UI; DD/MM/YYYY, 12-hour time, LKR | Should | Defines display formats. [OPEN] languages (AS-31, CC-7 question 3). | |
| NFR-RESP-01 | Every screen works from 360 px to 1920 px | Must | Brief: mobile responsiveness is mandatory. Raised from the earlier Should. | |
| NFR-RESP-02 | Tap targets at least 44 x 44 px on mobile | Should | Supports NFR-RESP-01; a miss does not stop use. | |
| NFR-RESP-03 | Works in latest two versions of Chrome, Edge, Firefox; Chrome on Android; Safari on iOS | Must | Brief: cross-browser compatibility is mandatory. Raised from the earlier Should. | |
| NFR-ACC-01 | Meet WCAG 2.1 level AA | Should | Kept as a target for this version, not a hard gate. | |
| NFR-ACC-02 | Every function usable by keyboard only | Should | Part of the accessibility target. | |
| NFR-ACC-03 | Contrast ratio 4.5:1 and text alternatives | Should | Part of the accessibility target. | |
| NFR-MNT-01 | All code in Git; every change by reviewed pull request | Must | Brief requires Git; develop and main are protected (CC-1 D5). Enforced by CC-72 (CI) and the branch protection rules. | |
| NFR-MNT-02 | Automated tests cover at least 70% of back-end code | Should | Quality aim. [OPEN] achievability (CC-10 Q4). CC-72 runs the tests, but its description sets no coverage limit. | |
| NFR-MNT-03 | Separate front end and back end with a documented API; layered back end | Must | The brief defines these as separate system components. | |
| NFR-MNT-04 | One agreed code style, checked by a linter | Should | [CHANGED, was Could] CC-72 (Done) runs the linter on every pull request, so it is already enforced and costs no extra effort. [OPEN] Confirm at CC-16 (note after 5.2). | |
| NFR-MNT-05 | Core booking rules have automated tests that pass before merge | Must | [CHANGED, was Should] Protects the Must booking rules (FR-BOOK-05 to 07, FR-RSC); CC-72 (Done) runs the tests on every pull request and blocks a failing one. [OPEN] Confirm at CC-16 (note after 5.2). | |
| NFR-DATA-01 | All times in Sri Lanka time (Asia/Colombo), stored in UTC | Must | A wrong time zone breaks bookings and reminders (CC-9 O4). Replaces the earlier time-zone row. | |
| NFR-DATA-02 | Retain appointment and audit records for the period approved by the team (7 years proposed) | Must | A retention rule is needed for the PDPA (PRV-04). [OPEN] The 7-year period is a proposal only (AS-15, CC-9 question 4), not a verified legal or clinic requirement. Do not treat the duration as agreed until action A7 is completed. | |

**Note: linting, automated tests and CI (CC-72).** According to the CC-72 information recorded in this draft (Done, PR #19), a GitHub Actions workflow runs the linter and tests on pull requests to develop and main, with required status checks. Its Jira ticket covers NFR-MNT-01, NFR-MNT-04 and NFR-MNT-05. The proposed priorities are aligned with that implementation; they are not recorded as team-approved CC-16 decisions:

| Requirement | Was | Now | Reason |
| --- | --- | --- | --- |
| NFR-MNT-01 Git and reviewed pull requests | Must | Must | Enforced by branch protection and the CI check. |
| NFR-MNT-04 Linter | Could | Should (proposed) | CI already enforces it; retain Should as the proposed priority because it is an established quality check, while acknowledging the team could classify it differently. |
| NFR-MNT-05 Booking-rule tests pass before merge | Should | Must (proposed) | The booking rules it protects (FR-BOOK-05 to 07) are Must, and CI blocks a failing test. |
| NFR-MNT-02 70% coverage | Should | Should, [OPEN] | CC-72 runs the tests, but its description sets no coverage limit. |

### 5.3 Security and privacy requirements (CC-9, 41 requirements)

CC-10 does not repeat security rules; it points to CC-9. They are therefore prioritised here. Where a CC-9 value is only proposed (password length, lock-out numbers, session limits, 2FA, retention), the priority applies to having the rule and the value stays open (Section 8.1).

**Account and identity (SEC-ID)**

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| SEC-ID-01 | Verification email; unverified patients cannot book | Must | Proves the patient owns the address; needed for FR-BOOK-01. [OPEN] Needs email sending (CC-9 question 5). | |
| SEC-ID-02 | Verification links single-use, expire after 24 hours | Must | Part of a safe verification flow. [OPEN] Needs email to be built (CC-9 question 5). | |
| SEC-ID-03 | Password reset by single-use link valid for 30 minutes | Must | Users must be able to recover accounts; locked users need it (SEC-PW-05). [OPEN] Needs email to be built (CC-9 question 5). | |
| SEC-ID-04 | End other sessions after password reset or change | Should | Important, but depends on session records (SEC-SES-03). | |
| SEC-ID-05 | Staff and desk-registered patients get a one-time setup link; admins never see passwords | Must | Needed for FR-USR-01 and walk-in registration (AS-22). [OPEN] Needs email to be built (CC-9 question 5). Needed by FR-REC-06 and FR-USR-01. | |

**Passwords and login (SEC-PW)**

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| SEC-PW-01 | Passwords at least 15 characters, passphrases allowed, no composition rules | Must | Basic password protection. [OPEN] 15 characters (CC-9 question 3). | |
| SEC-PW-02 | Reject common or breached passwords | Should | Strong extra protection; system runs without it. | |
| SEC-PW-03 | Passwords stored only as bcrypt or Argon2id hash | Must | Stolen database must not reveal passwords. | |
| SEC-PW-04 | Generic login and registration messages | Must | Stops attackers learning who is a patient; privacy. | |
| SEC-PW-05 | Lock account for 15 minutes after 5 failed logins and tell the owner | Must | Brute-force protection. [OPEN] numbers 5 and 15 minutes are proposed (CC-9 question 2). | |
| SEC-PW-06 | Limit login, registration and reset requests per IP address | Should | Defence against automated attacks across accounts. [OPEN] Limits are proposed values (CC-9 question 2). | |

**Sessions (SEC-SES)**

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| SEC-SES-01 | Session ends after 30 minutes idle and 8 hours total, enforced on the server | Must | Reception computers are shared. [OPEN] values are proposed (CC-9 question 2). | |
| SEC-SES-02 | Session cookie HttpOnly, Secure, SameSite; not in local storage or URL | Must | Prevents session theft. | |
| SEC-SES-03 | Logout, reset, role change or deactivation end the session on the server | Must | Logout must really end access (FR-LOG-05, SEC-AC-04). | |
| SEC-SES-04 | New session identifier after login and privilege change | Should | Prevents session fixation; usually provided by frameworks. | |

**Access control (SEC-AC)**

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| SEC-AC-01 | Deny by default; every route states its allowed roles | Must | Missing route protection is the most common access-control flaw. | |
| SEC-AC-02 | Check record ownership on every request | Must | Stops reading other patients' data by changing an ID. | |
| SEC-AC-03 | Least privilege for each role | Must | Limits damage from misused accounts. | |
| SEC-AC-04 | Role change or deactivation takes effect immediately, including open sessions | Must | A dismissed staff member must lose access at once. | |
| SEC-AC-05 | Administrator accounts need a second login factor (2FA) | Should | [OPEN] Must or Should (CC-9 question 1). Proposed Should because SEC-PW, SEC-LOG and SEC-AC-04 reduce the risk; raise to Must if the team will not accept single-factor admin accounts. | |

**Data protection (SEC-DATA)**

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| SEC-DATA-01 | HTTPS (TLS 1.2+) for all traffic; HTTP redirected | Must | Protects passwords and health data in transit. | |
| SEC-DATA-02 | Secrets kept outside source code, never in Git | Must | Code is shared on GitHub. | |
| SEC-DATA-03 | Consultation notes limited to treating doctor, patient and admins where needed | Must | Health data is special category under the PDPA. Applies when FR-DOC-05 is built. | |
| SEC-DATA-04 | Daily database backup; restore tested before release | Must | Same requirement as NFR-AVL-03 (which holds the 4-hour and one-day targets): build and test it once (Section 5.8). The security reason is that a lost or corrupted database must not lose patient data. | |
| SEC-DATA-05 | Error messages show no technical details | Should | Reduces information leaks; low effort. | |

**Input handling (SEC-IN)**

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| SEC-IN-01 | Validate all input on the server | Must | Browser checks can be bypassed. | |
| SEC-IN-02 | Parameterised queries or ORM only | Must | Prevents SQL injection. | |
| SEC-IN-03 | Encode user text before display | Must | Prevents cross-site scripting (for example support messages read by staff). | |
| SEC-IN-04 | Security headers and a strict CORS policy | Should | Defence in depth; real protection is SEC-AC-01 and SEC-AC-02. | |
| SEC-IN-05 | CSRF protection on data-changing requests | Must | Session cookies are sent automatically, so forged bookings are possible. | |

**Logging and auditing (SEC-LOG)**

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| SEC-LOG-01 | Audit log of security events | Must | Misuse must be detectable; FR-RPT-08 uses it. | |
| SEC-LOG-02 | Log when staff view or change a patient record | Must | Accountability for health data (FR-REC-15). | |
| SEC-LOG-03 | Audit entries hold no passwords, tokens or medical details | Must | The log must not become a new leak. | |
| SEC-LOG-04 | Audit log cannot be edited or deleted; admin-only view | Should | Protects log integrity; log works without it at first. | |

**Privacy (PRV)**

| ID | Short name | MoSCoW | Why this priority | Agreed |
| --- | --- | --- | --- | --- |
| PRV-01 | Privacy notice and explicit consent at registration, with date and version | Must | PDPA consent basis. | |
| PRV-02 | Collect only the data needed | Must | Data minimisation. Interacts with the NIC question (AS-02). | |
| PRV-03 | Patient can view and correct own personal data | Must | PDPA rights; delivered by FR-PPROF-02 and 03. | |
| PRV-04 | Patient can withdraw consent; data erased or anonymised except retained records | Must | PDPA right. An administrator-run closure is acceptable at first. [OPEN] retention period (AS-15). | |
| PRV-05 | Reports show totals and trends only | Must | Same as FR-RPT-09. | |
| PRV-06 | No medical details in email or SMS | Must | Same as FR-NOT-12. | |
| PRV-07 | Test data is fictional | Must | Real patient data must never be used for testing (AS-29). | |

### 5.4 Summary

Counted from the tables above by script: each ID once, no group headings.

| Priority | FR (CC-2 to CC-6) | NFR (CC-10) | Security and privacy (CC-9) | Total |
| --- | --- | --- | --- | --- |
| Must have | 132 | 10 | 33 | 175 |
| Should have | 38 | 17 | 8 | 63 |
| Could have | 16 | 2 | 0 | 18 |
| Won't have: requirement rows (FR-BOOK-10, FR-BOOK-11) | 2 | 0 | 0 | 2 |
| **Total requirement IDs** | 188 | 29 | 41 | 258 |
| Won't have: exclusions with no requirement ID (SMS, own video system, file attachments) | | | | 3 |
| **Total entries, including all 5 Won't have items in Section 7** | | | | 261 |

By source file: CC-2 34, CC-3 42, CC-4 43 (support 15, notifications 13, reception 15), CC-5 39, CC-6 30 = 188 FR; CC-10 29 NFR; CC-9 41 (SEC 34, PRV 7). The 258 IDs match the 258 IDs in the source files exactly: none missing, none extra.

Must is high (175 of 258 IDs, 68%) because the brief makes security and privacy the top priority and 43 of the Musts are CC-9 or CC-10 rules. 30 of the 175 Musts are marked [OPEN] and 51 rows in all are marked [OPEN]. If the team needs to cut scope, review the Musts marked [OPEN] first.

### 5.5 Changes from the earlier draft and from the source files

| Item | Earlier | Now | Reason |
| --- | --- | --- | --- |
| FR-REC-06 (register walk-in) | Should | Must (proposed) | AS-01 and AS-22 accept desk registration as a normal route; reception books only for registered patients. |
| FR-NOT-08 (notify patients on deactivation) | Should (CC-4 and Draft v2) | Must (proposed, new in v3) | FR-ADM-08 is Must and needs it; FR-NOT-02 does not tell the patient about a changed doctor (note after 5.1.4). |
| NFR-MNT-04 (linter) | Could | Should (proposed, new in v4) | CC-72 already runs the linter on every pull request (note after 5.2). |
| NFR-MNT-05 (booking-rule tests) | Should | Must (proposed, new in v4) | Protects the Must booking rules; CC-72 blocks a failing test (note after 5.2). |
| FR-DOC-01, FR-DOC-04, FR-DOC-08 | Should (group) | Must | Doctor needs a view of the day, a way to mark Completed, and to avoid cancelled appointments. Other FR-DOC rows stay Should or Could. |
| FR-PDASH-01, 02, 04, 05, 08 | Should (group) | Must | Patients need to see and manage their appointments; other FR-PDASH rows stay Should or Could. |
| FR-PPROF-02, 03 | Should (group) | Must | PDPA rights of access and correction (PRV-03). |
| FR-RPT-01, 02, 04, 05 | Could (group) | Should | Reports are expected by the brief (S3, S4); FR-RPT-09 (privacy) is Must. |
| NFR-SCAL-01 to 03 | Could | Should | Brief lists scalability as mandatory. |
| NFR-RESP-01, NFR-RESP-03 | Should | Must | Brief makes mobile responsiveness and cross-browser compatibility mandatory. |
| FR-BOOK-10, FR-BOOK-11 | Not listed | Won't | Calendar file and online payment are outside this version (AS-20). |
| Backup and time-zone rows | NFR-DATA (backup), NFR-? | NFR-AVL-03 (backup), NFR-DATA-01 (time zone) | The earlier IDs were wrong. NFR-DATA-02 is the retention rule, not backup. |
| SEC-AC-05 (2FA) | Not listed | Should, [OPEN] | CC-9 asks CC-12 to decide. |

### 5.6 Changes in Draft v3 (6 Nov)

- **CC-4 verified** against the CC-4 file (Section 8, item 11).
- **Notifications and AS-23:** relationship explained in the note after 5.1.4. No email priority changed.
- **FR-ADM-08 and FR-NOT-08:** FR-NOT-08 proposed as Must; FR-ADM-08 stays Must and is tagged [OPEN].
- **[OPEN] tags added** where a priority depends on an undecided assumption or question: FR-SUP-10, FR-SUP-12, FR-REC-06, FR-NOT-08, FR-NOT-11, FR-NOT-13, FR-ADM-08, FR-BOOK-04, FR-BOOK-10, FR-BOOK-11, FR-STAT-01, FR-SRCH-08, FR-PDASH-07, FR-PPROF-08, FR-RPT-11, SEC-ID-01, 02, 03, 05 and SEC-PW-06.
- **Agenda, Section 6.2 and Section 8** updated; attendance names checked against CC-1.
- **Counts checked** by script: all totals in 5.4 are computed from the tables.

### 5.7 Changes in Draft v4 (reviewer's comments, 6 Nov)

| No. | Comment | What changed |
| --- | --- | --- |
| 1 | Booking status: FR-BOOK-04 and FR-STAT-02 | Process written out in the note after 5.1.2: Pending is a 10-minute hold, Confirmed is set at once on confirmation, no approval step. Both rows reworded; no priority change. |
| 2 | Availability: FR-AVL-03 and FR-BOOK-12 | Scope clarified in the note after 5.1.2: the blocked-period part of FR-BOOK-12 follows FR-AVL-03. Both tagged [OPEN]. |
| 3 | NIC/passport and fallback | Section 6.3 shows what FR-REG-03, FR-REG-04, FR-DUP-02, FR-DUP-03, FR-PPROF-07 and PRV-02 become under each decision. FR-REG-04 tagged [OPEN]. |
| 4 | FR-ADM-08 and FR-NOT-08 | Answer stated at the start of the note after 5.1.4: the existing notifications are not enough, so FR-NOT-08 is proposed Must (done in v3). |
| 5 | Security emails and optional copies | Table at the start of the note after 5.1.4 separates essential security emails (Must) from optional copies (Should) and user choice (Could). |
| 6 | Five reports (FR-RPT-01) | The five reports are listed with their priorities in the note after 5.1.7. |
| 7 | Walk-in registration and SEC-ID-05 | One flow, same priority: note after 5.1.5. |
| 8 | Receptionist schedule permissions | Four rows compared under each decision in Section 8, item 1. |
| 9 | Linting, tests and CI (CC-72) | NFR-MNT-04 raised to Should and NFR-MNT-05 to Must (proposed): note after 5.2. |
| 10 | Duplicated requirements | Section 5.8. |
| 11 | Seven-year retention | Stays [OPEN] on NFR-DATA-02, PRV-04 and AS-15; verification added as action A7. |

### 5.7.1 Changes in Draft v5 (9 Nov)

- Reconciled the booking-status wording: Pending is a temporary hold only; confirmation immediately sets Confirmed. No Pending Approval status is included in the proposed flow; no-show remains a separate open decision.
- Made the receptionist schedule model internally consistent around the recommended view-only approach, while retaining the team approval as [OPEN].
- Clarified that the first-release report proposal includes FR-RPT-04 and FR-RPT-05 only; FR-RPT-06 to 08 remain Could.
- Clarified that walk-in registration and SEC-ID-05 are one Must flow and that essential account-security email is a Must dependency; optional notification copies remain separate.
- Labelled FR-NOT-08, CI priorities and the receptionist model as proposals rather than recorded CC-16 agreements.
- Kept the seven-year retention duration [OPEN] pending verification; the retention rule itself remains Must.
- Reworked Section 8 into a decision/action register. The Agreed columns remain blank because no CC-16 minutes or completed decision record was supplied.

### 5.8 Requirements that say the same thing

These pairs are listed twice because they come from different files. Each pair is built and tested once, and both IDs keep one priority. They are still counted as two IDs in 5.4.

| Pair | Priority | Build and test |
| --- | --- | --- |
| NFR-AVL-03 and SEC-DATA-04 (daily backup, tested restore) | Must | Once. NFR-AVL-03 holds the targets (restore within 4 hours, at most one day lost); SEC-DATA-04 holds the security reason and the restore test before release. |
| FR-RBAC-06 and SEC-AC-02 (patient sees only own data) | Must | Once, as an ownership check on every request. |
| FR-RPT-09 and PRV-05 (reports show totals only) | Must | Once, in the report code. |
| FR-NOT-12 and PRV-06 (no medical details in email or SMS) | Must | Once, in the message templates. |

## 6. Assumptions that affect priority

Wording below is taken from CC-11 (Draft v3). Every CC-11 decision is still Open except AS-34, so none of these is treated as confirmed. The last column is to be filled at CC-16.

### 6.1 From CC-11

| CC-11 | What it says | Effect on priority in this draft | Status | Team decision (CC-16) |
| --- | --- | --- | --- | --- |
| AS-01, AS-22 | Patient accounts are created by self-registration or by a receptionist at the desk. Reception books only for registered patients; the walk-in gets a one-time email link. | FR-REC-06 raised to Must. FR-DUP-01 to 04 and SEC-ID-05 stay Must. | Open | |
| AS-02 | NIC/passport identifies a patient for duplicate checks. | FR-REG-03, FR-DUP-02 stay Must but conditional; fallback is email plus mobile. | Open | |
| AS-04 | Search and profiles can be used without login; booking needs login. | FR-SRCH stays Must either way; FR-LOG-06 and FR-DPROF-07 wording depends on it. | Open | |
| AS-13 | Doctors and administrators change schedules. Receptionist edit rights unresolved (CC-4 A10 proposes view only). | FR-AVL-07, FR-RBAC-08, FR-ADM-16 stay Must for doctor and admin. FR-REC-11 is Must, view only. Receptionist edit not prioritised until decided. | Open (receptionist part unresolved) | |
| AS-15 | Records are deactivated, not deleted; patient data erased on closure; 7 years is a proposal. | NFR-DATA-02 and PRV-04 are Must as rules; 7 years is not treated as agreed. | Open (7 years proposed) | |
| AS-17, AS-33 | Five statuses. Pending is a 10-minute hold, not an approval step. | FR-STAT-01 Must with five statuses; FR-STAT-02 Should; FR-BOOK-04 Must assumes immediate confirmation. No Pending Approval row exists in this table. | Open | |
| AS-18 | Online reschedule or cancel up to 2 hours before; inside that, phone the clinic. | FR-RSC-01, 04, 06 Must; FR-REC-07, 08 Must. The 2-hour value stays open. | Open | |
| AS-20 | Without online payment, the fee is paid at the clinic. | FR-BOOK-11 Won't. FR-BOOK-02 shows the fee as Must. | Open | |
| AS-21 | Video links are added by the clinic; no ChronoCare video system. | Own video system is Won't. FR-DOC-06 and FR-BOOK-02 cover consultation type only. No requirement covers where the clinic adds the link (gap, see Section 8). | Open | |
| AS-23 | Notifications always shown in the system. Email is the main outside channel; patients can turn email copies off. SMS not in this version. | FR-NOT-09 Must; FR-NOT-11 Should; FR-NOT-13 Could; SMS Won't. Explained in the note after 5.1.4. | Open | |
| AS-24 | Reminder 24 hours before. | FR-NOT-05 Must; timing and second reminder open (CC-4 Q3). | Open | |
| AS-26, AS-27 | No file attachments on support requests; help page public (provisional). | Attachments Won't; FR-SUP-12 Should, tagged [OPEN]. | Open | |
| AS-30, AS-31 | 500 users; English only. | NFR-SCAL-01 Should; NFR-USE-05 Should. | Open | |

### 6.2 From the CC-4 file

Checked against CC-4 Draft v3 on 6 Nov. Four CC-4 assumptions (A7, A8, A9, A11) have no AS number in CC-11 (Section 8, item 13).

| CC-4 | What it says | In CC-11? | Effect |
| --- | --- | --- | --- |
| A2 | No file attachments on support requests. | AS-26 | Attachments are Won't. |
| A3 | In-app and email in the first version; SMS not in this version. | AS-23 | FR-NOT-11 Should; SMS is Won't. |
| A7 | A patient can reopen a Resolved request within 7 days. | **No** | FR-SUP-10 Should, tagged [OPEN]. |
| A10 / Q2 | Receptionists view schedules but do not change them. Conflicts with CC-2 FR-RBAC-08, CC-3 A3 and CC-6 A3. | AS-13 (open) | FR-REC-11 Must, view only. Open. |
| A11 | "Arrived" is an indicator, not a sixth status. | **No** (CC-4 cites it as "CC-11 A-33", which is AS-33) | FR-REC-09 Should; statuses stay at five. |

### 6.3 NIC/passport (AS-02): what changes with the decision

AS-02 is Open. CC-2 says that if it is not agreed, the fallback is email plus mobile number and FR-REG-03, FR-REG-04 and FR-DUP-02 are changed to match. The requirements below follow the final decision at CC-16, and Nandun (owner of CC-2) updates the files afterwards.

| Requirement | If AS-02 is agreed (NIC/passport collected) | If not agreed (fallback: email plus mobile) |
| --- | --- | --- |
| FR-REG-03 | Full name, mobile number and NIC/passport are required. | Full name and mobile number are required. |
| FR-REG-04 | Mobile and NIC/passport formats are checked. | Only the mobile format is checked. |
| FR-DUP-02 | A duplicate NIC/passport is rejected, even with a different email. | The duplicate check uses email plus mobile number; the exact rule is written into CC-2. |
| FR-DUP-03 | Simultaneous registrations stay unique for email and NIC/passport. | The same, for email and mobile number. |
| FR-PPROF-07 | Patient cannot change email or NIC/passport. | Patient cannot change the identifiers used for the duplicate check. |
| PRV-02 | The NIC is extra personal data and must be justified as needed. | Less personal data is collected. |
| Priority | All stay Must. | All stay Must; only the wording changes. |

## 7. Won't have (this version)

Won't have means not built in this version. It does not mean unimportant or never. The first three match the scope in the CC-11 assumptions; the last two are proposals that need confirmation. Even for the first three, the CC-11 assumptions (AS-20, AS-21, AS-23) are still marked Open.

| Item | What is excluded | Why it is left out | References | Status |
| --- | --- | --- | --- | --- |
| SMS notifications | Sending notifications as text messages through an SMS provider. | The brief makes SMS optional. In-app and email already cover every notification in CC-4; SMS adds provider cost and setup. FR-NOT-12 would apply if SMS is added later. | CC-11 AS-23; CC-4 A3; FR-NOT-01 to 06, FR-NOT-11, FR-NOT-12 | Consistent with assumptions; confirm |
| Online payments | Paying the consultation fee online through a payment gateway. | Booking does not need payment. Payments add security and compliance work. The fee is paid at the clinic. | FR-BOOK-11; CC-11 AS-20; CC-3 A4 | Consistent with assumptions; confirm |
| ChronoCare's own video consultation system | Built-in video calls inside ChronoCare. | Too large to build now and not needed to book. The clinic provides a meeting link; booking records the consultation type. | CC-11 AS-21; CC-3 A6; FR-BOOK-02 | Consistent with assumptions; confirm |
| External calendar integration | Adding an appointment to an outside calendar, here the .ics file download. | The brief lists it as optional. Not needed to book; each calendar service adds an integration. | FR-BOOK-10; CC-3 S7 | Proposed, confirm |
| File attachments on support requests | Uploading files to a support request. | Uploads add security risk and storage. Requests work with text only. | CC-11 AS-26; CC-4 A2 and Q8; SEC-IN-01 | Proposed, confirm |

## 8. Open items that can affect priority

This register separates (a) points clarified by the current draft, (b) proposed resolutions that still need team approval, and (c) matters that cannot be settled without a recorded decision or verification. The supplied material does not contain CC-16 minutes or completed decision fields, so no item is labelled as formally agreed.

1. **Receptionist schedule permissions — OPEN; view-only is the recommended option** (CC-4 Q2, CC-11 AS-13). Affects CC-2 FR-RBAC-08, CC-3 FR-AVL-07, CC-6 FR-ADM-16 and CC-4 FR-REC-11. The draft now consistently expresses the proposed model: receptionists view schedules; doctors and administrators edit. The team must confirm or reject it. The four rows read like this under each decision:

| Row | Says now | If view only (CC-4 A10, proposed) | If receptionists may edit (CC-2 FR-RBAC-08, CC-3 A3, CC-6 A3) |
| --- | --- | --- | --- |
| FR-REC-11 | View, not change (Must) | No change. | Becomes view and edit; CC-4 rewritten. |
| FR-RBAC-08 | Assigned-clinic appointments and view-only schedules (Must; proposed) | No change. | Reword to grant schedule editing within assigned clinics. |
| FR-AVL-07 | Doctor and administrators change sessions (Must; proposed) | No change. | Add receptionists with an explicit clinic scope. |
| FR-ADM-16 | Administrator creates/updates schedules; doctor manages own sessions | No change. | Add receptionist editing within assigned clinics. |

2. **Appointment status — core process clarified; no-show remains OPEN.** The proposal uses five appointment statuses; Pending is a temporary 10-minute slot hold and not a sixth status or staff approval step. The Pending Approval idea from CC-7 L4 is not included in the proposed flow. The team still needs to decide whether No-show is required (CC-3 question 2) and confirm AS-17 / AS-33.
3. Public search without login (CC-2 A4, CC-5 A3, CC-11 AS-04). Affects FR-LOG-06 and FR-DPROF-07.
4. CC-9 security decisions (Section 8.1): 2FA, lock-out numbers, password length, session limits and retention duration remain open. Essential account-security email is a Must in the proposed baseline; the open email decision is whether appointment reminders also need an email copy.
5. **Notifications — partially OPEN.** The proposed baseline is in-app notifications plus essential account/security emails; SMS remains Won't. FR-NOT-05 is Must, but the team must decide whether the 24-hour reminder is in-app only or also an email Must, and whether a second reminder is required (CC-4 Q3/Q4; AS-23/AS-24). Optional email copies under FR-NOT-11 remain Should.
6. Requirement splitting. Done: all grouped rows are replaced by 258 individual rows. Stays open until the team confirms each priority and the Agreed column is filled.
7. **NIC/passport duplicate check — OPEN.** AS-02 is not decided in the supplied material. Section 6.3 preserves both outcomes: NIC/passport collection with format/duplicate checks, or email plus mobile fallback. Nandun must update CC-2 after the team decision.
8. **Walk-in registration — Must proposed, decision dependent on AS-01/AS-22.** FR-REC-06 and SEC-ID-05 are one flow; the email service is a Must dependency under the proposed baseline.
9. **Two-hour online change limit and cancellation fee — OPEN.** The draft applies the two-hour limit as proposed in AS-18; CC-3 question 1 / the relevant clinic policy must confirm the limit and whether any cancellation fee exists. Do not infer a fee from this draft.
10. **Video meeting link — OPEN REQUIREMENTS GAP.** AS-21 says the clinic adds a link, but no requirement in CC-3 or CC-4 identifies where it is entered or shown. No new requirement has been invented; CC-3/CC-4 owners must decide whether to add one through change control.
11. **CC-4 verification (done 6 Nov).** The 43 CC-4 IDs were checked against the CC-4 file (Draft v3): the IDs, the counts (support 15, notifications 13, reception 15) and the priority in the file all match the "In file" column, apart from FR-REC-06 (Should in the file, proposed Must here). Short names match the requirement text. One priority was then changed on purpose: FR-NOT-08 (item 14). Chamathka and Ruksha to confirm.
12. **High Must proportion — REVIEW REQUIRED.** 175 of 258 IDs (68%) are Must in this proposal. At review, challenge Must rows marked [OPEN] and record any changed priorities in the Agreed column; do not change counts unless the underlying table changes.
13. **CC-11 gap — ACTION REQUIRED.** CC-4 A7 (reopen within 7 days), A8 (no medical questions), A9 (receptionist works for one or more clinics) and A11 (Arrived indicator) are not represented as assumptions in CC-11 in the material checked. Chamathka must add them to CC-11 or document why they are not assumptions; FR-SUP-10 and FR-REC-09 remain conditional on the source decisions.
14. **FR-NOT-08 and FR-ADM-08 — PROPOSED RESOLUTION.** Keep FR-ADM-08 Must and raise FR-NOT-08 to Must because the reassignment/deactivation notice conveys a change of doctor/clinic that the old/new time notice does not. If the team rejects this, it must explicitly reword FR-NOT-02 or revise the notification dependency in FR-ADM-08. See note after 5.1.4.
15. **Email and AS-23 — BASELINE CLARIFIED; REMINDER CHANNEL OPEN.** Essential email sending is Must because SEC-ID-01 to 03 and SEC-ID-05 depend on it. FR-NOT-11 optional copies remain Should; FR-NOT-13 opt-out remains Could; SMS remains Won't. The unresolved decision is whether the 24-hour reminder must also be emailed and whether a second reminder is needed.
16. **Pull request status — recorded as resolved in the source notes.** PR #2 (CC-9) and PR #6 (CC-10) are recorded as merged; the open PR shown in the CC-9 Jira panel is #22 (CC-30), not the CC-9 requirements PR. Recheck live Jira/GitHub before relying on this status if it has since changed.
17. **Booking status — PROPOSED FLOW CLARIFIED.** Pending is only a 10-minute temporary hold; on patient confirmation the appointment becomes Confirmed immediately. No staff approval status is included. Only the no-show question and final confirmation of AS-17/AS-33 remain open.
18. **Blocked periods — OPEN SCOPE DECISION.** Rejecting bookings outside doctor sessions is Must. Rejecting bookings inside blocked periods is applicable only if FR-AVL-03 is implemented. Decide whether FR-AVL-03 (blocking dates/time ranges) is Must or Should for the first release; FR-BOOK-12 must not imply a blocked-period capability when it is not built.
19. **Five reports (FR-RPT-01). RESOLVED IN THE PROPOSAL:** the proposed first-release build contains FR-RPT-04 (appointment activity) and FR-RPT-05 (cancellations) only. FR-RPT-06 to 08 remain Could. CC-16 approval of this scope is still required; see the note after 5.1.7.
20. **Walk-in registration and SEC-ID-05. CLARIFIED:** these are one Must flow. Essential email sending is also Must for SEC-ID-01 to 03, so the baseline assumes email is built. If the team rejects email, it must explicitly revisit those security requirements and FR-BOOK-01; this is not a simple walk-in-only alternative. See the note after 5.1.5 and Section 8.1.
21. **Linter and tests in CI. PROPOSED:** retain NFR-MNT-04 as Should and raise NFR-MNT-05 to Must because CC-72 runs both in CI and the latter protects Must booking rules. Confirm the priorities at the team review; see the note after 5.2.
22. **Retention period. OPEN:** the retention rule remains Must, but seven years is unverified. Nandun must verify the period against the applicable PDPA requirements and clinic needs before it is stated as agreed; see action A7.

### 8.1 CC-9 security items and review questions

| Question | Requirement IDs | Proposed in CC-9 | Priority in this draft | Decision at CC-16 | Date |
| --- | --- | --- | --- | --- | --- |
| 2FA for administrators | SEC-AC-05 | Second factor by email code or authenticator app; "Must or Should, decide in CC-12" | Should, [OPEN]. Raise to Must if single-factor admin accounts are not acceptable. | | |
| Lock-out numbers | SEC-PW-05, SEC-PW-06 | 5 failed logins, 15-minute block (proposed) | Must (rule); numbers open | | |
| Session limits | SEC-SES-01 | 30 minutes idle, 8 hours total (proposed) | Must (rule); numbers open | | |
| Password length | SEC-PW-01 | 15 characters minimum, passphrases allowed | Must (rule); length open (CC-9 question 3) | | |
| Retention period | PRV-04, NFR-DATA-02, AS-15 | 7 years (team proposal, not agreed) | Must (rule); period open | | |
| Email service and notification copies | SEC-ID-01, 02, 03, 05; FR-NOT-11, FR-NOT-12; PRV-06 | Essential verification, reset and setup links require email; optional appointment/support copies are a separate feature | Essential email service: Must (proposed baseline); FR-NOT-11: Should; reminder email channel: [OPEN] | | |

## 9. Actions

| No. | Action | Owner | By |
| --- | --- | --- | --- |
| A1 | Complete the MoSCoW table and open the pull request on docs/CC-12-moscow. | Chamathka | Thu 5 Nov |
| A2 | Review and merge the pull request. | Chavinda (reviewer) | After the PR is opened |
| A3 | Check the CC-4 rows (43 IDs) against the CC-4 file. **Done 6 Nov** (Section 8, item 11); Chamathka and Ruksha to confirm. | Chamathka, Ruksha | Before Fri 6 Nov |
| A4 | Bring the table to the requirements review and record the agreed priority for each item (CC-16). | Chamathka | Fri 6 Nov |
| A5 | Paste the table into Chapter 2. | Chamathka | After the PR is merged |
| A6 | Add CC-4 A7, A8, A9 and A11 to CC-11 (Section 8, item 13). | Chamathka | Before the freeze, Sun 8 Nov |
| A7 | Verify the 7-year retention period (NFR-DATA-02, PRV-04, AS-15) against the PDPA and clinic needs, and report at CC-16. | Nandun | Before the freeze, Sun 8 Nov |
| A8 | Reword CC-3 FR-BOOK-12 ("if blocked periods exist") and add one sentence to FR-STAT-02 that Pending ends when the patient confirms. | Chavinda | After CC-16, Sat 7 Nov |
| A9 | After the team decision, update CC-2 (AS-02 outcome, Section 6.3) and the receptionist permission rows (Section 8, item 1) to match the decision. | Nandun | After review |
| A10 | Confirm first-release report scope (FR-RPT-04 and FR-RPT-05 only) and record the decision in the Agreed column. | Ruksha | Requirements freeze |
| A11 | Confirm reminder channel/frequency, no-show status and blocked-period scope; update CC-3/CC-4 if needed. | Chavinda, Chamathka | Requirements freeze |
| A12 | Verify the retention period and add missing CC-4 assumptions to CC-11; record evidence and decisions. | Nandun, Chamathka | Requirements freeze |

## 10. Done when (from CC-12)

- [ ] Every FR, NFR and CC-9 requirement has one agreed priority.
- [ ] Won't-have list agreed at the review.
- [ ] PR reviewed by Chavinda and merged; table pasted into Chapter 2.

## 11. Next meeting

Requirements review on Fri 6 Nov (CC-16), then fixes by owners on Sat 7 Nov, and requirements frozen on Sun 8 Nov. After the freeze, changes go only through a Jira change ticket with the label `change-request`.

## 12. Review

| Reviewer | Comments | Date | Result |
| --- | --- | --- | --- |
| Chavinda | | | |
