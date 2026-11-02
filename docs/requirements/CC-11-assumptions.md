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

| ID | Assumption | Reason | From | Decision |
| --- | --- | --- | --- | --- |
| AS-01 | Only patients register themselves. All staff accounts are created by an administrator. | The brief mentions registration for patients only, and administrators manage "system users". | CC-2 A1 | Open |
| AS-02 | The NIC number (or passport number for non-citizens) identifies a patient for duplicate checks. | The brief requires duplicate *patient* accounts to be prevented, which email alone cannot guarantee. | CC-2 A2 | Open |
| AS-03 | A patient account belongs to one adult. Booking for children or dependants is not supported in this version. | Keeps duplicate checks and data ownership simple. Family and carers are a stakeholder (CC-8 SH-06). | CC-2 A3 | Open |
| AS-04 | The doctor and service directory, search and doctor profiles can be used without logging in. Booking needs login. | Lets patients compare doctors before registering. To be checked against existing systems (CC-7 L5). | CC-2 A4, CC-5 A3 | Open |
| AS-05 | Each user has exactly one role. A doctor who is also an administrator uses two accounts. | Keeps role-based access control simple and auditable. | CC-2 A5 | Open |
| AS-06 | The first administrator account is created when the system is installed. | No one exists to create the first administrator through the system. | CC-2 A6 | Open |
| AS-07 | One Administrator role manages all clinics. There are no clinic-specific administrators in this version. | Keeps the four roles of CC-2. Clinic owners use the administrator role (CC-8 question 2). | CC-6 A1 | Open |

## 3. Doctors, services, clinics and schedules

| ID | Assumption | Reason | From | Decision |
| --- | --- | --- | --- | --- |
| AS-08 | Doctor, service and clinic information is entered and kept up to date by administrators. | The brief gives this job to clinic administrators. | CC-5 A1 | Open |
| AS-09 | Each doctor has a Sri Lanka Medical Council (SLMC) registration number, used to stop the same doctor being added twice. | All practising doctors in Sri Lanka are registered with the SLMC (CC-8 SH-10). | CC-6 A2 | Open |
| AS-10 | A doctor can work at more than one clinic, with separate sessions at each. Every time slot belongs to one clinic. | Common in Sri Lanka; the brief lists clinic as a separate search criterion. | CC-5 A4, CC-6 A4 | Open |
| AS-11 | Consultation types are a fixed list kept by administrators, for example In-person and Video. | The brief uses "consultation type" but does not list the types. | CC-5 A5 | Open |
| AS-12 | Free time slots come from the doctors' schedules. | Slots shown in search must really be bookable. | CC-5 A2 | Open |
| AS-13 | Both doctors and administrators can change a doctor's schedule, using the same rules. Only the clinic handles slots that are already booked. | The brief gives availability to doctors and schedules to administrators. | CC-3 A3, CC-6 A3 | Open |
| AS-14 | When a doctor, service or clinic is deactivated, its future appointments are reassigned or cancelled by the clinic, and the patients are notified. They are never deleted. | The brief does not say; this protects patients and keeps reports correct. | CC-6 A5 | Open |
| AS-15 | Records are never deleted, only deactivated. | The brief says "deactivate", and reports need the history. | CC-6 A7 | Open |
| AS-16 | Users can also search for a doctor by name. | Not in the brief, but patients often know the doctor they want. | CC-5 A7 | Open |

## 4. Appointments

| ID | Assumption | Reason | From | Decision |
| --- | --- | --- | --- | --- |
| AS-17 | Appointments are confirmed immediately when booked; clinics do not approve each booking by hand. | The brief lists confirmation with booking; existing systems confirm instantly (CC-7 L4). | CC-3 A1 | Open |
| AS-18 | Patients can reschedule or cancel online up to 2 hours before the appointment. | Gives the clinic time to fill the slot. The brief gives no limit. | CC-3 A2 | Open |
| AS-19 | A patient can reschedule only to another slot with the same doctor. | Keeps rescheduling simple. Changing doctor means cancel and book again. | CC-3 A5 | Open |
| AS-20 | Without online payment, the consultation fee is paid at the clinic. | Online payment is optional in the brief. | CC-3 A4 | Open |
| AS-21 | Video consultations use a meeting link added by the clinic. ChronoCare has no video system of its own. | The brief mentions consultation type but no video feature. | CC-3 A6 | Open |
| AS-22 | Reception staff book only for registered patients. A new patient is registered at the desk first. | Keeps the duplicate-account checks working. | CC-4 A5 | Open |

## 5. Notifications and support

| ID | Assumption | Reason | From | Decision |
| --- | --- | --- | --- | --- |
| AS-23 | Notifications are always shown in the system. Email is the main outside channel; SMS is optional. | Every patient has a verified email; the brief makes email and SMS optional. | CC-4 A3, CC-5 A6 | Open |
| AS-24 | A reminder is sent 24 hours before each appointment. | Common practice; gives time to cancel. | CC-4 A4 | Open |
| AS-25 | Reception staff of the related clinic answer support requests; administrators can answer all of them. | The brief does not say who answers. | CC-4 A1 | Open |
| AS-26 | Patients cannot attach files to support requests in this version. | Uploads add security risk and storage. | CC-4 A2 | Open |
| AS-27 | Only logged-in patients can use the support facility. | Requests are linked to the patient's account and appointments. | CC-4 A6 | Open |

## 6. Reports and quality targets

| ID | Assumption | Reason | From | Decision |
| --- | --- | --- | --- | --- |
| AS-28 | Service demand is measured by booked appointments, with completed consultations shown alongside. | Bookings show demand even before the consultation happens. | CC-6 A6 | Open |
| AS-29 | Quality targets are tested in the team's test environment with realistic test data, not a real clinic network. | No real traffic data is available. | CC-10 A1 | Open |
| AS-30 | 500 users at the same time is enough for the first release. | A network of a few clinics with about 50 doctors. | CC-10 A2 | Open |
| AS-31 | The user interface is in English only in this version. | Keeps the scope manageable (CC-7 L10). | CC-10 A3 | Open |
| AS-32 | The system needs an internet connection; there is no offline mode. | Booking needs live slot data. | CC-10 A4 | Open |

## 7. Duplicates merged

| Merged into | Same assumption in |
| --- | --- |
| AS-04 | CC-2 A4, CC-5 A3 |
| AS-10 | CC-5 A4, CC-6 A4 |
| AS-13 | CC-3 A3, CC-6 A3 |
| AS-23 | CC-4 A3, CC-5 A6 |

## 8. How to use this list

- When a file changes before the freeze, its owner tells Chamathka, who updates this list.
- Agreed assumptions are copied into the Software Requirements Specification (Task 2 of the report).
- Assumptions that affect priority (AS-18, AS-20, AS-21, AS-23) are taken into MoSCoW (CC-12).
