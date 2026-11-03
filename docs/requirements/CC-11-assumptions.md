# CC-11 Assumptions list

- **Jira ticket:** CC-11 (Sprint 1)
- **Owner:** Chamathka
- **Reviewer:** Chavinda
- **Source:** assumptions sections of CC-1 and CC-2 to CC-10 (see section 2)
- **Status:** Draft v3, second round of review comments from Chavinda addressed, for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

## 1. Purpose

The brief leaves some points open. Where a decision was needed to write a requirement, the owner
recorded an assumption. This document collects every assumption from the Sprint 1 files into one
numbered list, removes duplicates, and gives each one a reason, its source and the requirements
that depend on it.

At the review on Fri 6 Nov the team marks each assumption **Agreed**, **Changed** or **Dropped**.
Agreed assumptions become part of the frozen requirements on Sun 8 Nov. If one is changed or dropped,
the owner of the linked file updates the requirements listed in its "Affected requirements" cell.

The "From" column uses the file and the local ID in that file, for example CC-2 A4. "CC-1 Q2" means
open question 2 in section 7 of the CC-1 kickoff notes.

The "Affected requirements" column lists the requirement IDs, by file, that depend on the
assumption. IDs were checked against the versions of CC-2, CC-3 and CC-5 to CC-10 merged into
develop on 3 Nov, and the CC-4 version under review.

## 2. Sources checked

| Ticket | File | Checked | Assumptions taken from it |
| --- | --- | --- | --- |
| CC-1 | Kickoff meeting and role-play brainstorm | Yes | CC-1 Q1 to Q5 and D8 (AS-01, AS-04, AS-13, AS-14, AS-33, AS-34) |
| CC-2 | Registration, login, roles and user management | Yes | AS-01 to AS-06 |
| CC-3 | Booking, rescheduling, cancellation and availability | Yes | AS-13, AS-17 to AS-21 |
| CC-4 | Support facility, notifications and reception | Yes | AS-01, AS-13, AS-22 to AS-27 |
| CC-5 | Search, doctor profiles, patient profile and dashboard | Yes | AS-04, AS-08, AS-10 to AS-12, AS-16, AS-23 |
| CC-6 | Admin management and reports | Yes | AS-07, AS-09, AS-10, AS-13 to AS-15, AS-28 |
| CC-7 | Existing systems study | Yes | None. CC-7 has no assumptions section. Its findings are used as reasons: L4 in AS-17, L5 in AS-04, L10 in AS-31. Its review question 3 (Sinhala and Tamil) is linked to AS-31. |
| CC-8 | Stakeholders and their needs | Yes | None. CC-8 has no assumptions section. Its stakeholders are used as reasons: SH-06 in AS-03, SH-10 in AS-09. Its review questions 1 and 2 are linked to AS-03 and AS-07. |
| CC-9 | Hidden, implicit and security requirements | Yes | None. CC-9 has no assumptions section. Its requirements are used as reasons: PRV-04 in AS-15, SEC-ID-01 in AS-23, PRV-07 in AS-29. Its review questions 4 and 5 are linked to AS-15 and AS-23. |
| CC-10 | Non-functional requirements | Yes | AS-29 to AS-32 |

## 3. Accounts, roles and access

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| AS-01 | Every patient account has the Patient role and is created in one of two ways: the patient registers online, or a receptionist registers a walk-in patient at the desk (AS-22). Both use the same details and duplicate checks. Staff accounts (Doctor, Receptionist, Administrator) are created only by an administrator, never through public registration. A doctor's login account is created in the same step as the doctor record. | The brief mentions registration for patients only, and administrators manage "system users". Reception staff need to register patients who book by phone or at the desk. | CC-2 A1, CC-4 A5, CC-1 Q5 | CC-2: FR-REG-01, FR-REG-06, FR-USR-01. CC-4: FR-REC-06. CC-6: FR-ADM-04. CC-9: SEC-ID-05 | Open |
| AS-02 | The NIC number (or passport number for non-citizens) identifies a patient for duplicate checks. | The brief requires duplicate *patient* accounts to be prevented, which email alone cannot guarantee. | CC-2 A2 | CC-2: FR-REG-04, FR-DUP-02. CC-5: FR-PPROF-07. CC-9: PRV-02 | Open |
| AS-03 | A patient account belongs to one adult. Booking for children or dependants is not supported in this version. | Keeps duplicate checks and data ownership simple. Family and carers are a stakeholder (CC-8 SH-06, review question 1). | CC-2 A3 | CC-2: FR-REG-01. CC-3: FR-BOOK-01. CC-5: FR-PPROF-01 | Open |
| AS-04 | The doctor and service directory, search and doctor profiles can be used without logging in. Booking needs login. | Lets patients compare doctors before registering. eChannelling and Doc990 have a public doctor search (CC-7 L5). | CC-2 A4, CC-5 A3, CC-1 Q1 | CC-2: FR-LOG-06. CC-5: FR-SRCH-01, FR-DPROF-07. CC-9: SEC-AC-01 | Open |
| AS-05 | Each user has exactly one role. A doctor who is also an administrator uses two accounts. | Keeps role-based access control simple and auditable. | CC-2 A5 | CC-2: FR-RBAC-01, FR-RBAC-02. CC-9: SEC-AC-03 | Open |
| AS-06 | The first administrator account is created when the system is installed. | No one exists to create the first administrator through the system. | CC-2 A6 | CC-2: FR-USR-01, FR-USR-07 | Open |
| AS-07 | One Administrator role manages all clinics. There are no clinic-specific administrators in this version. | Keeps the four roles of CC-2. Clinic owners use the administrator role (CC-8 review question 2). | CC-6 A1 | CC-2: FR-RBAC-01, FR-RBAC-09. CC-6: FR-ADM-01 to FR-ADM-19 | Open |

## 4. Doctors, services, clinics and schedules

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| AS-08 | Doctor, service and clinic information is entered and kept up to date by administrators. | The brief gives this job to clinic administrators. | CC-5 A1 | CC-5: FR-DPROF-01 to FR-DPROF-04. CC-6: FR-ADM-01, FR-ADM-05, FR-ADM-10, FR-ADM-11, FR-ADM-13, FR-ADM-14 | Open |
| AS-09 | Each doctor has a Sri Lanka Medical Council (SLMC) registration number, used to stop the same doctor being added twice. | All practising doctors in Sri Lanka are registered with the SLMC (CC-8 SH-10). | CC-6 A2 | CC-6: FR-ADM-01 | Open |
| AS-10 | A doctor can work at more than one clinic, with separate sessions at each. Every time slot belongs to one clinic. | Common in Sri Lanka; the brief lists clinic as a separate search criterion. | CC-5 A4, CC-6 A4 | CC-2: FR-USR-06. CC-3: FR-AVL-01. CC-5: FR-SRCH-04, FR-DPROF-03. CC-6: FR-ADM-02, FR-ADM-17 | Open |
| AS-11 | Consultation types are a fixed list kept by administrators, for example In-person and Video. | The brief uses "consultation type" but does not list the types. | CC-5 A5 | CC-3: FR-BOOK-02. CC-5: FR-SRCH-06, FR-DPROF-04. CC-6: FR-ADM-03, FR-ADM-09 | Open |
| AS-12 | Free time slots come from the doctors' schedules. | Slots shown in search must really be bookable. | CC-5 A2 | CC-3: FR-AVL-05. CC-5: FR-SRCH-05, FR-SRCH-13, FR-DPROF-05, FR-DPROF-06. CC-6: FR-ADM-18 | Open |
| AS-13 | A doctor can change their own schedule, and administrators can change any doctor's schedule, using the same rules. **Unresolved until CC-4 Q2 is decided at the review on Fri 6 Nov:** whether reception staff can also change the schedules of their clinic. CC-2 FR-RBAC-08, CC-3 A3 and FR-AVL-07, and CC-6 A3 allow it; CC-4 A10 proposes view only. **Affected appointments:** when a schedule change would remove a slot that is already booked, booked appointments are never moved or cancelled silently. A doctor cannot remove or block a booked slot; the system lists the affected appointments and the doctor asks the clinic to handle them (CC-3 FR-AVL-04). The administrator then reassigns or cancels each one, and the schedule change is saved only when none remain (CC-6 FR-ADM-19, using the rules in FR-ADM-08). Reception staff can also move or cancel these appointments for the patient (CC-4 FR-REC-07, FR-REC-08). The patient and the doctor are notified of every change (CC-3 FR-RSC-07). | The brief gives availability to doctors and schedules to administrators. The receptionist point must be decided at the review (CC-4 Q2), and the files that lose must be updated. | CC-3 A3, CC-6 A3, CC-4 A10, CC-1 Q3 | CC-2: FR-RBAC-08, FR-RBAC-10. CC-3: FR-AVL-01 to FR-AVL-07, FR-RSC-07. CC-4: FR-REC-07, FR-REC-08, FR-REC-11. CC-6: FR-ADM-16 to FR-ADM-19 | Open (receptionist part unresolved) |
| AS-14 | When a doctor, service or clinic is deactivated, the administrator first sees its future appointments (Confirmed or Rescheduled, not yet started) and reassigns or cancels each one. An appointment can be reassigned only to an active doctor with the same specialisation who is free at the same time (and, for a clinic, at another active clinic); it keeps its reference number, date and time and becomes Rescheduled. **If it cannot be reassigned**, because no such doctor is free, the administrator cancels it with the reason "Cancelled by clinic", the slot is freed, and the patient is notified and can book again with another doctor or at another time. Deactivation completes only when no affected appointments remain. Appointments are never deleted. | The brief does not say; this protects patients and keeps reports correct. | CC-6 A5, CC-1 Q4 | CC-3: FR-BOOK-08, FR-STAT-03, FR-STAT-04. CC-4: FR-NOT-02 to FR-NOT-04, FR-NOT-08. CC-5: FR-SRCH-12, FR-DPROF-08. CC-6: FR-ADM-07, FR-ADM-08, FR-ADM-12, FR-ADM-15 | Open |
| AS-15 | Doctor, service, clinic and appointment records are deactivated, not deleted, so that history and reports stay correct. The exception is a patient's personal data: when a patient closes their account, their personal data is erased or anonymised (CC-9 PRV-04). Appointment records the clinic still needs for a legal or medical reason are kept for the retention period and are then erased or anonymised. **Retention period:** CC-10 NFR-DATA-02 states that appointment and audit records are kept for at least 7 years, except where a patient's data must be removed or anonymised (CC-9 PRV-04). **The 7 years is the team's proposal, not yet an agreed requirement.** It is confirmed or changed at the review (CC-9 review question 4). | The brief says "deactivate" and reports need the history, but the PDPA requires personal data to be kept no longer than needed (CC-9 PRV-04). The PDPA does not set a number of years, so the team must agree one. | CC-6 A7, CC-9 PRV-04 | CC-2: FR-USR-05. CC-6: FR-ADM-07, FR-ADM-12, FR-ADM-15. CC-9: PRV-04. CC-10: NFR-DATA-02 | Open (7 years proposed) |
| AS-16 | Users can also search for a doctor by name. | Not in the brief, but patients often know the doctor they want. | CC-5 A7 | CC-5: FR-SRCH-08 | Open |

## 5. Appointments

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| AS-17 | Appointments are confirmed immediately when the patient confirms the booking; clinics do not approve each booking by hand. **Pending** is not an approval step. It is a short hold of up to 10 minutes while the patient completes the booking steps (CC-3 FR-STAT-02); if they do not finish, the slot is freed. | The brief lists confirmation with booking. CC-7 L4 found that eChannelling and Doc990 let patients book from the sessions shown, but could not confirm whether bookings are approved by hand, so this is the team's decision. | CC-3 A1 | CC-3: FR-BOOK-04, FR-STAT-02, FR-STAT-03. CC-4: FR-NOT-01. CC-6: FR-RPT-04 | Open |
| AS-18 | Cancellation policy: patients can reschedule or cancel online up to 2 hours before the appointment. Inside the 2-hour limit they phone the clinic, and reception staff can still reschedule or cancel for them. No cancellation fee is charged in this version. | Gives the clinic time to fill the slot. The brief gives no limit or fee. To be confirmed at the review. | CC-3 A2 | CC-3: FR-RSC-04, FR-RSC-06. CC-4: FR-NOT-02, FR-NOT-03, FR-REC-07, FR-REC-08 | Open |
| AS-19 | A patient can reschedule only to another slot with the same doctor. | Keeps rescheduling simple. Changing doctor means cancel and book again. | CC-3 A5 | CC-3: FR-RSC-01 | Open |
| AS-20 | Without online payment, the consultation fee is paid at the clinic. | Online payment is optional in the brief. | CC-3 A4 | CC-3: FR-BOOK-02, FR-BOOK-11 | Open |
| AS-21 | Video consultations use a meeting link added by the clinic. ChronoCare has no video system of its own. | The brief mentions consultation type but no video feature. | CC-3 A6 | CC-3: FR-BOOK-02. CC-4: FR-NOT-01. CC-5: FR-PDASH-08 | Open |
| AS-22 | Reception staff book only for registered patients. A walk-in patient with no account is registered at the desk first by the receptionist (the second way of creating a patient account in AS-01). The patient then receives a one-time email link to set their own password, which also verifies the email address. | Keeps the duplicate-account checks working, and the receptionist never knows the patient's password. | CC-4 A5 | CC-2: FR-DUP-01 to FR-DUP-04. CC-4: FR-REC-03, FR-REC-04, FR-REC-06. CC-9: SEC-ID-01, SEC-ID-05 | Open |

## 6. Notifications and support

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| AS-23 | Notifications are always shown in the system. Email is the main outside channel and is sent to the patient's verified email address; SMS is optional and not in this version. A patient can turn the email copies off (CC-4 FR-NOT-13). | Every patient registers with an email address (CC-2 FR-REG-01), and an unverified patient cannot book (CC-9 SEC-ID-01), so every patient who has appointments has a verified email. This holds for patients registered at the desk too (AS-22). Whether email is built at all is CC-9 review question 5. | CC-4 A3, CC-5 A6 | CC-2: FR-REG-01. CC-4: FR-NOT-09, FR-NOT-11, FR-NOT-13. CC-5: FR-PDASH-06. CC-9: SEC-ID-01. CC-10: NFR-AVL-04 | Open |
| AS-24 | A reminder is sent 24 hours before each appointment. | Common practice; gives time to cancel. Whether to add a second reminder is CC-4 Q3. | CC-4 A4 | CC-4: FR-NOT-05 | Open |
| AS-25 | Reception staff of the related clinic answer support requests; administrators can answer all of them. | The brief does not say who answers. | CC-4 A1 | CC-4: FR-SUP-06, FR-SUP-07, FR-SUP-13 | Open |
| AS-26 | Patients cannot attach files to support requests in this version. Provisional until CC-4 Q8 is confirmed. | Uploads add security risk and storage. | CC-4 A2 | CC-4: FR-SUP-01. CC-9: SEC-IN-01 | Open |
| AS-27 | Only logged-in patients can use the support facility. The help page is public. Provisional until CC-4 Q6 (and Q1 for the help page) is confirmed. | Requests are linked to the patient's account and appointments. | CC-4 A6 | CC-2: FR-LOG-06. CC-4: FR-SUP-01, FR-SUP-12 | Open |

## 7. Reports, quality targets and process

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| AS-28 | Service demand is measured by booked appointments, with completed consultations shown alongside. | Bookings show demand even before the consultation happens. | CC-6 A6 | CC-3: FR-STAT-01. CC-6: FR-RPT-07 | Open |
| AS-29 | Quality targets are tested in the team's test environment using fictional test data only: at least 50 doctors, 5 clinics, 1,000 patients and 10,000 appointments. No real patient, doctor or staff data is used. | No real traffic data is available, and real personal data must not be used for testing (CC-9 PRV-07). | CC-10 A1, CC-9 PRV-07 | CC-9: PRV-07. CC-10: NFR-PERF-01 to NFR-PERF-04, NFR-SCAL-01 | Open |
| AS-30 | 500 users at the same time is enough for the first release. | The test network has about 50 doctors at 5 clinics (AS-29). If each doctor sees up to 30 patients a day, that is about 1,500 appointments a day. Most patients book in the evening, and each one browses doctors and slots for a few minutes, so a few hundred patients can be online at once at the busiest time. About 50 doctors and the reception and admin staff are also logged in. 500 covers this peak with spare room, and NFR-SCAL-01 is tested with a load test of 500 virtual users. To be reviewed if more clinics join. | CC-10 A2 | CC-10: NFR-SCAL-01, NFR-PERF-01 to NFR-PERF-03 | Open |
| AS-31 | The user interface is in English only in this version. | Keeps the scope manageable. oDoc and Doc990 also offer Sinhala and Tamil (CC-7 L10), so this is CC-7 review question 3. | CC-10 A3 | CC-10: NFR-USE-05 | Open |
| AS-32 | The system needs an internet connection; there is no offline mode. | Booking needs live slot data. | CC-10 A4 | CC-3: FR-BOOK-05. CC-10: NFR-AVL-01 | Open |
| AS-33 | Appointments use five statuses: Pending, Confirmed, Rescheduled, Cancelled and Completed. Pending is only the short hold while a patient completes a booking (AS-17); every finished booking is Confirmed straight away. | Proposed at the kickoff so that CC-3, CC-5 and CC-6 use the same names. | CC-1 Q2 | CC-3: FR-STAT-01 to FR-STAT-05. CC-5: FR-PDASH-05. CC-6: FR-RPT-04 | Open |
| AS-34 | Requirements come only from analysing the brief and studying existing systems. No interviews or questionnaires are used. | Decision D8 at the kickoff. | CC-1 D8 | All Sprint 1 requirement files, mainly CC-7 and CC-8 | Agreed |

## 8. Duplicates merged

| Merged into | Same assumption in |
| --- | --- |
| AS-01 | CC-2 A1, CC-1 Q5 |
| AS-04 | CC-2 A4, CC-5 A3, CC-1 Q1 |
| AS-10 | CC-5 A4, CC-6 A4 |
| AS-13 | CC-3 A3, CC-6 A3, CC-4 A10, CC-1 Q3 |
| AS-14 | CC-6 A5, CC-1 Q4 |
| AS-23 | CC-4 A3, CC-5 A6 |

## 9. How to use this list

- When a file changes before the freeze, its owner tells Chamathka, who updates this list.
- If an assumption is changed or dropped, the owner updates every requirement in its "Affected requirements" cell.
- Agreed assumptions are copied into the Software Requirements Specification (Task 2 of the report).
- Assumptions that affect priority (AS-18, AS-20, AS-21, AS-23) are taken into MoSCoW (CC-12).

## 10. Review

| Reviewer | Comments | Date | Result |
| --- | --- | --- | --- |
| Chavinda | Confirm CC-7, CC-8 and CC-9 in the sources table; clarify who registers patients (AS-01, AS-22); clarify Pending against immediate confirmation (AS-17, AS-33); check AS-15 against CC-9; confirm the verified-email point in AS-23; replace the [IDs] placeholders; justify the 500-user target (AS-30); clarify doctor accounts, schedule changes, deactivation and the cancellation policy. All addressed in v2. | 3 Nov 2026 | Changes made |
| Chavinda (2nd round) | AS-15 appears twice; keep AS-13's receptionist point clearly unresolved and say who handles affected appointments; say what happens if an appointment cannot be reassigned (AS-14); make clear that 7 years is a proposal (AS-15). AS-15 appears once in the file (the diff view shows the old and new lines together). The other points are addressed in v3. | 3 Nov 2026 | Changes made |
