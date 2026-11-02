# CC-11 Assumptions list

- **Jira ticket:** CC-11 (Sprint 1)
- **Owner:** Chamathka
- **Reviewer:** Chavinda
- **Source:** assumptions sections of CC-1 and CC-2 to CC-10 (see section 2)
- **Status:** Draft for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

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

The "Affected requirements" column names the file, the feature area and the requirement IDs that depend
on the assumption. IDs from CC-4 and the IDs of other files quoted in CC-4 are filled in. Where an ID is
still shown as **[IDs]**, the owner of that file adds it from the final file before approval.

## 2. Sources checked

| Ticket | File | Checked | Assumptions taken from it |
| --- | --- | --- | --- |
| CC-1 | Kickoff meeting and role-play brainstorm | Yes | CC-1 Q1 to Q5 and D8 (AS-01, AS-04, AS-13, AS-14, AS-33, AS-34) |
| CC-2 | Registration, login, roles and user management | Yes | AS-01 to AS-06 |
| CC-3 | Booking, rescheduling, cancellation and availability | Yes | AS-13, AS-17 to AS-21 |
| CC-4 | Support facility, notifications and reception | Yes | AS-22 to AS-27, AS-35 to AS-40 (CC-4 A1 to A12) |
| CC-5 | Search, doctor profiles, patient profile and dashboard | Yes | AS-04, AS-08, AS-10 to AS-12, AS-16, AS-23 |
| CC-6 | Admin management and reports | Yes | AS-07, AS-09, AS-10, AS-13 to AS-15, AS-28 |
| CC-7 | Existing systems study | **[confirm]** | **[confirm]** (used as a reason in AS-04, AS-17, AS-31) |
| CC-8 | Stakeholders and their needs | **[confirm]** | **[confirm]** (used as a reason in AS-03, AS-07, AS-09) |
| CC-9 | Hidden, implicit and security requirements | **[confirm]** | **[confirm]** (privacy wording used in AS-15 and AS-29) |
| CC-10 | Non-functional requirements | Yes | AS-29 to AS-32 |

If a file was checked and gave no assumptions, write "None" in the last column so the reviewer can
see it was not skipped. Any new assumption from CC-7, CC-8 or CC-9 is added at the end of section 7.

## 3. Accounts, roles and access

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| AS-01 | Patients register themselves, or are registered at the desk by reception staff when they have no account (AS-22). All staff accounts are created by an administrator. A doctor's login account is created when the administrator adds the doctor. | The brief mentions registration for patients only, and administrators manage "system users". | CC-2 A1, CC-1 Q5 | CC-2: patient registration (FR-REG **[IDs]**), staff account creation (FR-USR-01). CC-4: receptionist accounts and desk registration (FR-REC-01, FR-REC-06). CC-6: adding doctors and staff **[IDs]**. CC-9: access control **[IDs]** | Open |
| AS-02 | The NIC number (or passport number for non-citizens) identifies a patient for duplicate checks. | The brief requires duplicate *patient* accounts to be prevented, which email alone cannot guarantee. | CC-2 A2 | CC-2: duplicate-account check (FR-DUP **[IDs]**). CC-4: patient search and walk-in registration (FR-REC-03, FR-REC-06). CC-9: protection of personal identifiers **[IDs]** | Open |
| AS-03 | A patient account belongs to one adult. Booking for children or dependants is not supported in this version. | Keeps duplicate checks and data ownership simple. Family and carers are a stakeholder (CC-8 SH-06). | CC-2 A3 | CC-2: patient account (FR-REG **[IDs]**). CC-3: booking **[IDs]**. CC-4: booking on behalf of a patient (FR-REC-04) | Open |
| AS-04 | The doctor and service directory, search and doctor profiles can be used without logging in. Booking needs login. | Lets patients compare doctors before registering. To be checked against existing systems (CC-7 L5). | CC-2 A4, CC-5 A3, CC-1 Q1 | CC-2: login and access rules **[IDs]**. CC-4: public help page (FR-SUP-12, Q1). CC-5: search and doctor profiles **[IDs]**. CC-9: public and protected pages **[IDs]** | Open |
| AS-05 | Each user has exactly one role. A doctor who is also an administrator uses two accounts. | Keeps role-based access control simple and auditable. | CC-2 A5 | CC-2: roles (FR-RBAC **[IDs]**). CC-4: receptionist limits (FR-REC-14). CC-9: access control **[IDs]** | Open |
| AS-06 | The first administrator account is created when the system is installed. | No one exists to create the first administrator through the system. | CC-2 A6 | CC-2: administrator setup **[IDs]**. CC-10: installation **[IDs]** | Open |
| AS-07 | One Administrator role manages all clinics. There are no clinic-specific administrators in this version. | Keeps the four roles of CC-2. Clinic owners use the administrator role (CC-8 question 2). | CC-6 A1 | CC-2: roles (FR-RBAC **[IDs]**). CC-4: administrator view of all support requests (FR-SUP-06). CC-6: admin management **[IDs]** | Open |

## 4. Doctors, services, clinics and schedules

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| AS-08 | Doctor, service and clinic information is entered and kept up to date by administrators. | The brief gives this job to clinic administrators. | CC-5 A1 | CC-5: doctor profiles **[IDs]**. CC-6: doctor, service and clinic management **[IDs]** | Open |
| AS-09 | Each doctor has a Sri Lanka Medical Council (SLMC) registration number, used to stop the same doctor being added twice. | All practising doctors in Sri Lanka are registered with the SLMC (CC-8 SH-10). | CC-6 A2 | CC-6: adding doctors, duplicate check **[IDs]**. CC-5: doctor profile **[IDs]** | Open |
| AS-10 | A doctor can work at more than one clinic, with separate sessions at each. Every time slot belongs to one clinic. | Common in Sri Lanka; the brief lists clinic as a separate search criterion. | CC-5 A4, CC-6 A4 | CC-3: availability and booking **[IDs]**. CC-4: reception appointment list by doctor and clinic (FR-REC-02). CC-5: search by clinic **[IDs]**. CC-6: schedule management **[IDs]** | Open |
| AS-11 | Consultation types are a fixed list kept by administrators, for example In-person and Video. | The brief uses "consultation type" but does not list the types. | CC-5 A5 | CC-5: search filter **[IDs]**. CC-3: booking **[IDs]**. CC-6: service management **[IDs]** | Open |
| AS-12 | Free time slots come from the doctors' schedules. | Slots shown in search must really be bookable. | CC-5 A2 | CC-3: availability **[IDs]**. CC-5: search results **[IDs]** | Open |
| AS-13 | Both doctors and administrators can change a doctor's schedule, using the same rules. Only the clinic handles slots that are already booked. | The brief gives availability to doctors and schedules to administrators. | CC-3 A3, CC-6 A3, CC-1 Q3 | CC-3: doctor availability **[IDs]**. CC-4: receptionist schedule access (see AS-38; FR-REC-11, FR-REC-16). CC-6: schedule management (FR-ADM-16 to 19). CC-9: audit of schedule changes **[IDs]** | Open |
| AS-14 | When a doctor, service or clinic is deactivated, its future appointments are reassigned or cancelled by the clinic, and the patients are notified. They are never deleted. | The brief does not say; this protects patients and keeps reports correct. | CC-6 A5, CC-1 Q4 | CC-3: cancellation and rescheduling **[IDs]**. CC-4: notifications (FR-NOT-08). CC-6: deactivation (FR-ADM-08), reports **[IDs]** | Open |
| AS-15 | Doctor, service, clinic and appointment records are deactivated, not deleted, so that history and reports stay correct. The exception is personal data: when a user's account is permanently deleted or the user asks for erasure, their personal data is erased or anonymised as required by the CC-9 privacy requirements. Appointment history that must be kept is kept in anonymised form only. | The brief says "deactivate" and reports need the history, but personal data must not be kept longer than needed. Wording to be matched to the CC-9 requirement on erasure and anonymisation of personal data **[confirm the CC-9 ID and wording before approval]**. | CC-6 A7, CC-9 | CC-6: deactivation (FR-ADM-08) and reports **[IDs]**. CC-9: privacy, erasure and anonymisation **[IDs]**. CC-2: user management **[IDs]** | Open |
| AS-16 | Users can also search for a doctor by name. | Not in the brief, but patients often know the doctor they want. | CC-5 A7 | CC-5: search **[IDs]** | Open |

## 5. Appointments

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| AS-17 | Appointments are confirmed immediately when booked; clinics do not approve each booking by hand. | The brief lists confirmation with booking; existing systems confirm instantly (CC-7 L4). | CC-3 A1 | CC-3: booking and confirmation (FR-BOOK-04). CC-4: booking confirmation (FR-NOT-01). CC-6: reports **[IDs]** | Open |
| AS-18 | Patients can reschedule or cancel online up to 2 hours before the appointment. | Gives the clinic time to fill the slot. The brief gives no limit. | CC-3 A2 | CC-3: rescheduling and cancellation (FR-RSC **[IDs]**). CC-4: notifications and reception changes (FR-NOT-02, FR-NOT-03, FR-REC-07, FR-REC-08) | Open |
| AS-19 | A patient can reschedule only to another slot with the same doctor. | Keeps rescheduling simple. Changing doctor means cancel and book again. | CC-3 A5 | CC-3: rescheduling (FR-RSC **[IDs]**). CC-4: reception rescheduling (FR-REC-07) | Open |
| AS-20 | Without online payment, the consultation fee is paid at the clinic. | Online payment is optional in the brief. | CC-3 A4 | CC-3: booking and fees **[IDs]**. CC-4: none found in CC-4; reception handles bookings only (FR-REC-04) | Open |
| AS-21 | Video consultations use a meeting link added by the clinic. ChronoCare has no video system of its own. | The brief mentions consultation type but no video feature. | CC-3 A6 | CC-3: booking **[IDs]**. CC-4: confirmation shows consultation type (FR-NOT-01). CC-5: appointment details **[IDs]** | Open |
| AS-22 | Reception staff book only for registered patients. A new patient is registered at the desk first. | Keeps the duplicate-account checks working. | CC-4 A5 | CC-4: reception booking and walk-in registration (FR-REC-03, FR-REC-04, FR-REC-06). CC-2: patient registration and duplicate checks (FR-REG, FR-DUP **[IDs]**) | Open |

## 6. Notifications, support and reception

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| AS-23 | Notifications are always shown in the system. Email is the main outside channel; SMS is optional. | Every patient has a verified email; the brief makes email and SMS optional. | CC-4 A3, CC-5 A6 | CC-4: notifications (FR-NOT-09, FR-NOT-11, FR-NOT-12). CC-5: dashboard (FR-PDASH-06) | Open |
| AS-24 | A reminder is sent 24 hours before each appointment. | Common practice; gives time to cancel. | CC-4 A4 | CC-4: reminders (FR-NOT-05) | Open |
| AS-25 | Reception staff of the related clinic answer support requests; administrators can answer all of them. | The brief does not say who answers. | CC-4 A1 | CC-4: support facility (FR-SUP-06, FR-SUP-07, FR-REC-12). CC-6: admin management **[IDs]** | Open |
| AS-26 | Patients cannot attach files to support requests in this version. | Uploads add security risk and storage. | CC-4 A2 | CC-4: support requests (FR-SUP-01, FR-SUP-03). CC-9: upload security **[IDs]** | Open |
| AS-27 | Only logged-in patients can use the support facility. | Requests are linked to the patient's account and appointments. | CC-4 A6 | CC-4: support requests and help page (FR-SUP-01, FR-SUP-12, Q6). CC-2: access rules **[IDs]** | Open |
| AS-35 | A patient may reopen a Resolved support request within 7 days. After that it closes automatically. | Gives the patient time to reply without leaving requests open forever. | CC-4 A7 | CC-4: reopening and closing requests (FR-SUP-10) | Open |
| AS-36 | Support requests are about the system and bookings, not medical questions, and the help page says so. | ChronoCare is not a medical advice service. | CC-4 A8 | CC-4: support requests and help page (FR-SUP-01, FR-SUP-12). CC-9: privacy of health information **[IDs]** | Open |
| AS-37 | A receptionist works for one or more clinics and can see all doctors of those clinics. | Matches the clinic-only access rule in CC-2. | CC-4 A9 | CC-2: receptionist accounts and clinic-only access (FR-USR-06, FR-RBAC-08). CC-4: dashboard, appointment list and support requests (FR-REC-01, FR-REC-02, FR-SUP-06) | Open |
| AS-38 | Receptionists can always view the schedules of doctors at their clinic(s). Updating schedules is a proposed *Should* requirement until the review decides (see AS-13). | The brief (S6) gives reception staff clinic schedules but does not say view or update. Open question CC-4 Q2. | CC-4 A10, CC-4 Q2 | CC-4: schedule access and update (FR-REC-11, FR-REC-16). CC-6: schedule rules (FR-ADM-16 to 19). CC-2: receptionist permissions (FR-RBAC-08) | Open |
| AS-39 | Notifications the brief requires cannot be switched off. Patients can switch off only the optional email copy of reminders; the in-app reminder always stays. | The brief names *approaching* as a required event, while email and SMS are optional. Open question CC-4 Q7. | CC-4 A11, CC-4 Q7 | CC-4: reminders and notification choices (FR-NOT-05, FR-NOT-13). CC-5: contact preferences (FR-PPROF-04) | Open |
| AS-40 | An Appointment request is a request for help and never changes an appointment. All booking, rescheduling and cancelling goes through the normal CC-3 functions, including when reception staff act on a request. | Avoids two routes to the same action and keeps the booking rules, double-booking check and notifications in one place. | CC-4 A12 | CC-4: support requests and reception (FR-SUP-01, FR-SUP-09, FR-SUP-16, FR-SUP-17, FR-REC-12). CC-3: booking and rescheduling rules (FR-BOOK, FR-RSC **[IDs]**) | Open |

## 7. Reports, quality targets and process

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| AS-28 | Service demand is measured by booked appointments, with completed consultations shown alongside. | Bookings show demand even before the consultation happens. | CC-6 A6 | CC-6: reports **[IDs]**. CC-3: appointment statuses **[IDs]** | Open |
| AS-29 | Quality targets are tested in the team's test environment using fictional test data only (invented names, NIC numbers, emails and phone numbers). No real patient, doctor or staff data is used or copied into the test environment. | No real traffic data is available, and real personal data must not be used for testing. Wording to be matched to the CC-9 and CC-10 test-data requirement **[confirm IDs]**. | CC-10 A1, CC-9 | CC-10: performance and testing requirements **[IDs]**. CC-9: privacy and test data **[IDs]** | Open |
| AS-30 | 500 users at the same time is enough for the first release. | A network of a few clinics with about 50 doctors. | CC-10 A2 | CC-10: performance and capacity **[IDs]** | Open |
| AS-31 | The user interface is in English only in this version. | Keeps the scope manageable (CC-7 L10). | CC-10 A3 | CC-10: usability and language **[IDs]**. CC-5: pages and profiles **[IDs]** | Open |
| AS-32 | The system needs an internet connection; there is no offline mode. | Booking needs live slot data. | CC-10 A4 | CC-10: availability **[IDs]**. CC-3: booking **[IDs]** | Open |
| AS-33 | Appointments use five statuses: Pending, Confirmed, Rescheduled, Cancelled and Completed. | Proposed at the kickoff so that CC-3, CC-5 and CC-6 use the same names. | CC-1 Q2 | CC-3: appointment statuses (FR-STAT-01, FR-STAT-02). CC-4: reference lists (section 6). CC-5: dashboard **[IDs]**. CC-6: reports **[IDs]** | Open |
| AS-34 | Requirements come only from analysing the brief and studying existing systems. No interviews or questionnaires are used. | Decision D8 at the kickoff. | CC-1 D8 | All Sprint 1 requirement files, mainly CC-7 and CC-8 | Agreed |

## 8. Duplicates merged

| Merged into | Same assumption in |
| --- | --- |
| AS-01 | CC-2 A1, CC-1 Q5 |
| AS-04 | CC-2 A4, CC-5 A3, CC-1 Q1 |
| AS-10 | CC-5 A4, CC-6 A4 |
| AS-13 | CC-3 A3, CC-6 A3, CC-1 Q3 |
| AS-14 | CC-6 A5, CC-1 Q4 |
| AS-23 | CC-4 A3, CC-5 A6 |

## 9. How to use this list

- When a file changes before the freeze, its owner tells Chamathka, who updates this list.
- If an assumption is changed or dropped, the owner updates every requirement in its "Affected requirements" cell.
- Agreed assumptions are copied into the Software Requirements Specification (Task 2 of the report).
- Assumptions that affect priority (AS-18, AS-20, AS-21, AS-23, AS-38, AS-39) are taken into MoSCoW (CC-12).
