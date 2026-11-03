# CC-11 Assumptions list

- **Jira ticket:** CC-11 (Sprint 1)
- **Owner:** Chamathka
- **Reviewer:** Chavinda
- **Source:** assumptions sections of CC-2, CC-3, CC-4, CC-5, CC-6 and CC-10
- **Status:** Draft for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

## 1. Purpose

The brief leaves some points open. Where a decision was needed to write a requirement, the owner
recorded an assumption. This document collects every assumption from the Sprint 1 files into one
numbered list, removes duplicates, and gives each one a reason and its source.

At the review on Fri 6 Nov the team marks each assumption **Agreed**, **Changed** or **Dropped**.
Agreed assumptions become part of the frozen requirements on Sun 8 Nov. If one is changed or dropped,
the owner of the linked file updates their requirements.

The "From" column uses the file and the local ID in that file, for example CC-2 A4.

## 2. Accounts, roles and access

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| A-01 | A patient account is created in one of two ways: the patient registers online, or Reception staff register a walk-in patient at the desk (see A-22). Both ways collect the same details and use the same duplicate check (A-02). The patient verifies their email and sets their own password. All staff accounts (Doctor, Reception staff, Administrator) are created by an Administrator. A doctor's login account is created when the Administrator adds the doctor. | The brief mentions registration for patients only, and administrators manage "system users". Walk-in patients must be registered at the desk, so patient self-registration cannot be the only way (A-22). | CC-2 A1, CC-1 Q5, CC-4 A5 | CC-2: patient registration, staff account creation **[IDs]**. CC-4: reception registration **[IDs]**. CC-6: adding doctors and staff **[IDs]**. CC-9: access control **[IDs]** | Open |
| A-02 | The NIC number (or passport number for non-citizens) identifies a patient for duplicate checks. | The brief requires duplicate *patient* accounts to be prevented, which email alone cannot guarantee. | CC-2 A2 | CC-2: duplicate-account check **[IDs]**. CC-9: protection of personal identifiers **[IDs]** | Open |
| A-03 | A patient account belongs to one adult. Booking for children or dependants is not supported in this version. | Keeps duplicate checks and data ownership simple. Family and carers are a stakeholder (CC-8 SH-06). | CC-2 A3 | CC-2: patient account **[IDs]**. CC-3: booking **[IDs]** | Open |
| A-04 | The doctor and service directory, search and doctor profiles can be used without logging in. Booking needs login. | Lets patients compare doctors before registering. To be checked against existing systems (CC-7 L5). | CC-2 A4, CC-5 A3, CC-1 Q1 | CC-2: login and access rules **[IDs]**. CC-5: search and doctor profiles **[IDs]**. CC-9: public and protected pages **[IDs]** | Open |
| A-05 | Each user has exactly one role. A doctor who is also an administrator uses two accounts. | Keeps role-based access control simple and auditable. | CC-2 A5 | CC-2: roles **[IDs]**. CC-9: access control **[IDs]** | Open |
| A-06 | The first administrator account is created when the system is installed. | No one exists to create the first administrator through the system. | CC-2 A6 | CC-2: administrator setup **[IDs]**. CC-10: installation **[IDs]** | Open |
| A-07 | One Administrator role manages all clinics. There are no clinic-specific administrators in this version. | Keeps the four roles of CC-2. Clinic owners use the Administrator role (CC-8 question 2). | CC-6 A1 | CC-2: roles **[IDs]**. CC-6: admin management **[IDs]** | Open |

## 3. Doctors, services, clinics and schedules

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| A-08 | Doctor, service and clinic information is entered and kept up to date by Administrators. | The brief gives this job to clinic administrators. | CC-5 A1 | CC-5: doctor profiles **[IDs]**. CC-6: doctor, service and clinic management **[IDs]** | Open |
| A-09 | Each doctor has a Sri Lanka Medical Council (SLMC) registration number, used to stop the same doctor being added twice. | All practising doctors in Sri Lanka are registered with the SLMC (CC-8 SH-10). | CC-6 A2 | CC-6: adding doctors, duplicate check **[IDs]**. CC-5: doctor profile **[IDs]** | Open |
| A-10 | A doctor can work at more than one clinic, with separate sessions at each. Every time slot belongs to one clinic. | Common in Sri Lanka; the brief lists clinic as a separate search criterion. | CC-5 A4, CC-6 A4 | CC-3: availability and booking **[IDs]**. CC-5: search by clinic **[IDs]**. CC-6: schedule management **[IDs]** | Open |
| A-11 | Consultation types are a fixed list kept by Administrators, for example In-person and Video. | The brief uses "consultation type" but does not list the types. | CC-5 A5 | CC-5: search filter **[IDs]**. CC-3: booking **[IDs]**. CC-6: service management **[IDs]** | Open |
| A-12 | Free time slots come from the doctors' schedules. | Slots shown in search must really be bookable. | CC-5 A2 | CC-3: availability **[IDs]**. CC-5: search results **[IDs]** | Open |
| A-13 | Both Doctors and Administrators can change a doctor's schedule, using the same rules. A slot that is already booked cannot be changed by a Doctor directly. Reception staff of that clinic (or an Administrator) move or cancel the appointments in it, and the system notifies the patients (A-14). | The brief gives availability to doctors and schedules to administrators. Changing a booked slot affects a patient, so it needs a role that deals with patients. | CC-3 A3, CC-6 A3, CC-1 Q3 | CC-3: doctor availability **[IDs]**. CC-4: reception **[IDs]**. CC-6: schedule management **[IDs]**. CC-9: audit of schedule changes **[IDs]** | Open |
| A-14 | When an Administrator deactivates a doctor, service or clinic, its future appointments are reassigned or cancelled by Reception staff of the affected clinic (or by an Administrator), and the system notifies the patients. Appointments are never deleted. | The brief does not say; this protects patients and keeps reports correct. | CC-6 A5, CC-1 Q4 | CC-3: cancellation and rescheduling **[IDs]**. CC-4: notifications **[IDs]**. CC-6: deactivation, reports **[IDs]** | Open |
| A-15 | Doctor, service, clinic and appointment records are deactivated, not deleted, so that history and reports stay correct. The exception is personal data: when a user's account is permanently deleted or the user asks for erasure, their personal data is erased or anonymised as required by the CC-9 privacy requirements. Appointment history that must be kept is kept in anonymised form only. | The brief says "deactivate" and reports need the history, but personal data must not be kept longer than needed. Wording aligned with CC-9 **[confirm the exact CC-9 ID and wording]**. | CC-6 A7, CC-9 | CC-6: deactivation and reports **[IDs]**. CC-9: privacy, erasure and anonymisation **[IDs]**. CC-2: user management **[IDs]** | Open |
| A-16 | Users can also search for a doctor by name. | Not in the brief, but patients often know the doctor they want. | CC-5 A7 | CC-5: search **[IDs]** | Open |

## 4. Appointments

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| A-17 | The system confirms an appointment immediately when it is booked. No Reception staff member or Administrator has to approve each booking by hand. | The brief lists confirmation with booking; existing systems confirm instantly (CC-7 L4). | CC-3 A1 | CC-3: booking and confirmation **[IDs]**. CC-4: notifications **[IDs]**. CC-6: reports **[IDs]** | Open |
| A-18 | Patients can reschedule or cancel online up to 2 hours before the appointment. In the last 2 hours only Reception staff can change or cancel it, on the patient's request. | Gives Reception staff time to offer the freed slot to another patient. The brief gives no limit. The 2-hour limit is shorter than the 24-hour reminder (A-24), so a patient who gets the reminder still has about 22 hours to cancel online. | CC-3 A2 | CC-3: rescheduling and cancellation **[IDs]**. CC-4: notifications, reception **[IDs]** | Open |
| A-19 | A patient can reschedule only to another slot with the same doctor. | Keeps rescheduling simple. Changing doctor means cancel and book again. | CC-3 A5 | CC-3: rescheduling **[IDs]** | Open |
| A-20 | Without online payment, the consultation fee is paid in person at the clinic's reception desk. ChronoCare does not process this payment. | Online payment is optional in the brief. | CC-3 A4 | CC-3: booking and fees **[IDs]**. CC-4: reception **[IDs]** | Open |
| A-21 | Video consultations use a meeting link added to the session by the Doctor or an Administrator when they manage the schedule (A-13). ChronoCare has no video system of its own. | The brief mentions consultation type but no video feature. Linking the meeting link to the session keeps it with the people who manage the schedule. | CC-3 A6 | CC-3: booking **[IDs]**. CC-4: notifications **[IDs]**. CC-5: appointment details **[IDs]** | Open |
| A-22 | Reception staff book only for registered patients. A new walk-in patient is registered at the desk first by Reception staff, as described in A-01. | Keeps the duplicate-account checks working. | CC-4 A5 | CC-4: reception booking **[IDs]**. CC-2: patient registration **[IDs]** | Open |ew patient is registered at the desk first. | Keeps the duplicate-account checks working. | CC-4 A5 | Open |

## 5. Notifications and support

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| A-23 | Notifications are always shown in the system. Email is the main outside channel; SMS is optional. | Every patient has a verified email; the brief makes email and SMS optional. | CC-4 A3, CC-5 A6 | CC-4: notifications **[IDs]**. CC-5: dashboard **[IDs]** | Open |
| A-24 | The system sends a reminder 24 hours before each appointment. | One reminder a day before gives the patient time to plan travel or arrange leave, and time to cancel online before the 2-hour limit in A-18, so the slot can be offered to someone else. A reminder much earlier is easy to forget, and one much later leaves too little time to cancel. The value is a default that the team can change at the review; only the CC-4 reminder requirements depend on it. | CC-4 A4 | CC-4: reminders **[IDs]** | Open |
| A-25 | Reception staff of the related clinic answer support requests; Administrators can answer all of them. | The brief does not say who answers. | CC-4 A1 | CC-4: support facility **[IDs]**. CC-6: admin management **[IDs]** | Open |
| A-26 | Patients cannot attach files to support requests in this version. | Uploads add security risk and storage. | CC-4 A2 | CC-4: support facility **[IDs]**. CC-9: upload security **[IDs]** | Open |
| A-27 | Only logged-in patients can use the support facility. | Requests are linked to the patient's account and appointments. | CC-4 A6 | CC-4: support facility **[IDs]**. CC-2: access rules **[IDs]** | Open |

## 6. Reports and quality targets

| ID | Assumption | Reason | From | Affected requirements | Decision |
| --- | --- | --- | --- | --- | --- |
| A-28 | Service demand is measured by booked appointments, with completed consultations shown alongside. | Bookings show demand even before the consultation happens. | CC-6 A6 | CC-6: reports **[IDs]**. CC-3: appointment statuses **[IDs]** | Open |
| A-29 | Quality targets are tested in the team's test environment using fictional test data only. No real patient, doctor or staff data is used. | No real traffic data is available, and real personal data must not be used for testing. | CC-10 A1, CC-9 | CC-10: performance and testing requirements **[IDs]**. CC-9: privacy and test data **[IDs]** | Open |
| A-30 | The system supports 500 users at the same time in the first release. | The system is for a network of a few clinics with about 50 doctors. That is 10 users at the same time for each doctor. If a booking session lasts about 5 minutes, 500 users at the same time means about 6,000 sessions an hour, which is far more than a network of this size should see, so the target leaves room for busy periods (for example when new slots open) and for growth. These figures are working estimates, because no real traffic data exists (A-29), and the team confirms them at the review. | CC-10 A2 | CC-10: performance and capacity **[IDs]** | Open |
| A-31 | The user interface is in English only in this version. | Keeps the scope manageable (CC-7 L10). | CC-10 A3 | CC-10: usability and language **[IDs]**. CC-5: pages and profiles **[IDs]** | Open |
| A-32 | The system needs an internet connection; there is no offline mode. | Booking needs live slot data. | CC-10 A4 | CC-10: availability **[IDs]**. CC-3: booking **[IDs]** | Open |
| A-33 | Appointments use five statuses: Pending, Confirmed, Rescheduled, Cancelled and Completed. | Proposed at the kickoff so that CC-3, CC-5 and CC-6 use the same names. | CC-1 Q2 | CC-3: booking, rescheduling, cancellation **[IDs]**. CC-5: dashboard **[IDs]**. CC-6: reports **[IDs]** | Open |
| A-34 | Requirements come only from analysing the brief and studying existing systems. No interviews or questionnaires are used. | Decision D8 at the kickoff. | CC-1 D8 | All Sprint 1 requirement files, mainly CC-7 and CC-8 | Agreed |

## 7. Duplicates merged

| Merged into | Same assumption in |
| --- | --- |
| A-01 | CC-2 A1, CC-1 Q5 (CC-4 A5 was added to A-01 to remove the clash with A-22) |
| A-04 | CC-2 A4, CC-5 A3, CC-1 Q1 |
| A-10 | CC-5 A4, CC-6 A4 |
| A-13 | CC-3 A3, CC-6 A3, CC-1 Q3 |
| A-14 | CC-6 A5, CC-1 Q4 |
| A-23 | CC-4 A3, CC-5 A6 |


## 8. How to use this list

- When a file changes before the freeze, its owner tells Chamathka, who updates this list.
- Agreed assumptions are copied into the Software Requirements Specification (Task 2 of the report).
- Assumptions that affect priority (AS-18, AS-20, AS-21, AS-23) are taken into MoSCoW (CC-12).
