
# CC-3 Brief analysis: booking, rescheduling, cancellation and doctor availability

- **Jira ticket:** CC-3 (Sprint 1)
- **Owner:** Chavinda Wijethilake (Back-end and database developer)
- **Builds on:** CC-2 Brief Analysis and CC-9 handover of implicit requirements O1–O3
- **Status:** Draft for requirements review; assumptions require confirmation before approval
- **Output:** `docs/requirements/CC-3-booking-requirements.md`
- **Suggested branch:** `docs/CC-3-booking-requirements`
- **Done when:** Pull request approved and merged into `develop`

## 1. Purpose and scope

This document converts the coursework brief’s statements about appointment management and doctor schedules into uniquely identified, testable functional requirements. It also records cross-cutting business rules, assumptions that require agreement, and questions for the team or stakeholder.

The focus is booking, rescheduling, cancellation, appointment status, doctor availability and the doctor dashboard. Related requirements such as authentication, role-based access control and notifications are included where they affect these workflows.

Requirement wording uses **“shall”** for a proposed mandatory system behaviour. Requirements derived from an implicit rule or an unresolved assumption must be reviewed and approved by the team before the specification is baselined.

## 2. Brief statements and interpretation

| Ref | Relevant brief statement | Requirement interpretation |
|---|---|---|
| B-01 | “Support appointment management, including booking, rescheduling, cancellation, confirmation, and appointment-status tracking.” | The system needs end-to-end appointment lifecycle functions, not booking alone. Each function needs defined validation and status behaviour. |
| B-02 | “Patients should be able to select an available time slot and make an appointment through the system.” | Patients must be able to see valid availability, select a slot and submit a booking. The server must re-check availability when saving. |
| B-03 | “The system should provide appointment confirmations and notifications when an appointment is booked, changed, cancelled, or approaching.” | Booking changes must trigger an appropriate confirmation/notification event. The notification channel and delivery guarantees need agreement. |
| B-04 | “Doctors should have a dashboard showing their daily and upcoming appointments, and should be able to update their availability and manage their appointment schedules.” | Doctors need a protected dashboard and permitted actions for reviewing appointments and maintaining their availability/schedules. |
| B-05 | “A personalised patient dashboard should display upcoming appointments, previous appointments, notifications, and available services.” | Patients need access to their own upcoming and historical appointments, with current status and relevant appointment details. |
| B-06 | “The back-end server application” is responsible for “user authentication and authorisation, patient and doctor records, appointment and schedule management, notifications, support requests, reporting, and persistent data storage.” | Appointment and schedule rules must be enforced on the back end and persisted consistently; front-end validation alone is insufficient. |
| B-07 | “Role-based access control must be enforced.” | Only authorised users may view or change appointments, schedules and consultation information according to their role. |
| B-08 | “The system must ensure data security and privacy protection.” | Appointment and consultation information must be protected from unauthorised access and changes. |
| B-09 | “Clinic administrators should be able to add, update, deactivate, and manage doctors, healthcare services, schedules, and clinic information.” | Administrator schedule changes need validation and must not silently invalidate existing appointments. |

## 3. Functional requirements

Priority is a proposed planning aid, not a priority explicitly assigned by the coursework brief: **Must** means required for a safe, coherent core workflow; **Should** means important supporting behaviour. The team should confirm priorities during requirements review.

### 3.1 Booking and appointment management (FR-BOOK)

| ID | Priority | Functional requirement | Acceptance check |
|---|---|---|---|
| FR-BOOK-001 | Must | The system shall allow a patient to view available appointment slots for a selected doctor or healthcare service, with the relevant clinic, consultation type, date and time displayed. | Given a doctor/service and date range, when the patient opens availability, only slots that satisfy the approved availability and booking rules are offered. |
| FR-BOOK-002 | Must | The system shall allow an authenticated patient to select an available slot and submit an appointment booking with the required appointment details. | When a valid slot is submitted and remains available, the system creates one appointment linked to the correct patient, doctor/service and slot. |
| FR-BOOK-003 | Must | The system shall revalidate slot availability on the server when a booking is committed and shall reject a booking if the slot has already been taken. | When two booking requests attempt to claim the same doctor and time concurrently, no more than one booking is committed. |
| FR-BOOK-004 | Must | The system shall prevent patients from booking appointments whose start time is in the past, using the system’s configured time zone. | A booking request for a past time is rejected and no appointment is created. |
| FR-BOOK-005 | Must | The system shall prevent a patient from holding overlapping appointments, unless an explicitly approved business rule permits the overlap. | When a patient attempts to book a time that overlaps an existing active appointment, the system rejects the request and explains the conflict. |
| FR-BOOK-006 | Must | The system shall record and display an appointment status from the approved status set, including at least booked, confirmed, completed, cancelled and no-show where those states are applicable. | For each appointment, the status is stored and displayed consistently; only approved status transitions are accepted. |
| FR-BOOK-007 | Must | The system shall provide a booking confirmation to the patient after a booking has been successfully recorded. | A successful booking produces a confirmation containing the appointment reference and essential appointment details; a failed booking is not presented as successful. |
| FR-BOOK-008 | Must | The system shall notify the patient when an appointment is booked, changed, cancelled or approaching, using the notification method(s) approved for the project. | Each relevant event creates the agreed notification or notification record, with the correct appointment details. |
| FR-BOOK-009 | Must | The system shall allow a patient to view their own upcoming and previous appointments, including appointment date/time and current status. | A patient can view their own records; attempts to access another patient’s records are denied. |
| FR-BOOK-010 | Must | The system shall allow a patient to request rescheduling of an eligible appointment to another available slot. | When the target slot is valid and available, the appointment is moved according to the approved rescheduling policy; otherwise the change is rejected without corrupting the original booking. |
| FR-BOOK-011 | Must | When a rescheduling request succeeds, the system shall release the original slot and reserve the new slot as one consistent operation. | After successful rescheduling, the original slot is available to eligible users and the new slot is no longer available to other bookings. |
| FR-BOOK-012 | Must | The system shall allow a patient to cancel an eligible appointment in accordance with the approved cancellation policy. | A valid cancellation changes the appointment to the approved cancelled state and displays the result to the patient. |
| FR-BOOK-013 | Must | When a cancellation succeeds, the system shall release the appointment slot for future eligible bookings. | After cancellation is committed, the slot is available again unless a schedule or availability rule independently makes it unavailable. |
| FR-BOOK-014 | Must | The system shall validate booking, rescheduling and cancellation requests and shall return a clear outcome when a request is invalid, no longer available or not permitted. | Invalid requests do not create partial or inconsistent changes; the user receives a suitable message. |
| FR-BOOK-015 | Should | The system should retain an appointment reference and relevant change history for each appointment, including status changes and rescheduling/cancellation events. | An authorised reviewer can identify the current appointment state and review the recorded status changes without relying on overwritten display data. |
| FR-BOOK-016 | Must | The system shall require authentication before a patient can create, reschedule or cancel an appointment, and shall authorise access to the patient’s own appointment records. | Unauthenticated requests are rejected; authenticated patients cannot modify another patient’s appointment. |

### 3.2 Doctor availability and schedules (FR-AVL)

| ID | Priority | Functional requirement | Acceptance check |
|---|---|---|---|
| FR-AVL-001 | Must | The system shall calculate and display bookable slots from the doctor’s approved availability, existing appointments, applicable clinic/service rules and any configured unavailability. | A slot is displayed as bookable only when it satisfies all applicable rules. |
| FR-AVL-002 | Must | The system shall allow an authorised doctor to create, view and update their availability, subject to validation. | A doctor can save valid availability changes; invalid time ranges or conflicting entries are rejected with an explanation. |
| FR-AVL-003 | Must | The system shall allow an authorised doctor to manage their appointment schedule within the permissions defined for the doctor role. | The doctor can view their schedule and perform only the schedule actions permitted by the agreed role policy. |
| FR-AVL-004 | Must | The system shall prevent new bookings outside a doctor’s available working periods or during blocked/unavailable periods. | A booking request for a time outside approved availability is rejected even if a client displays the slot incorrectly. |
| FR-AVL-005 | Must | Before an availability or schedule change is saved, the system shall check whether the change conflicts with existing appointments. | The system identifies affected appointments and follows an approved resolution process; it does not silently delete or move appointments. |
| FR-AVL-006 | Should | The system should present doctors with a clear view of their current availability and any schedule conflicts that require action. | The doctor can identify the relevant date/time and affected appointment(s) before confirming a permitted change. |
| FR-AVL-007 | Must | The system shall prevent unauthorised users from creating or changing doctor availability and schedules. | A patient or other unauthorised role cannot save changes to a doctor’s schedule. |

### 3.3 Doctor dashboard (FR-DOC)

| ID | Priority | Functional requirement | Acceptance check |
|---|---|---|---|
| FR-DOC-001 | Must | The system shall provide an authenticated doctor with a dashboard listing that doctor’s appointments for the current day. | The dashboard shows the doctor’s appointments for the configured local day, ordered by start time. |
| FR-DOC-002 | Must | The system shall allow a doctor to view their upcoming appointments for a defined future period. | The dashboard lists upcoming appointments with sufficient information to identify the appointment and its time. |
| FR-DOC-003 | Must | The system shall display appointment status on the doctor dashboard and keep it consistent with the appointment record. | A status change is reflected wherever the appointment is displayed after the system confirms the change. |
| FR-DOC-004 | Must | The system shall allow an authorised doctor to view the consultation information required for their appointments, subject to the agreed data-access policy. | The assigned doctor can access permitted consultation information for their own appointments; unrelated users are denied. |
| FR-DOC-005 | Must | The system shall enforce role-based access control for doctor dashboards, appointment information and schedule-management actions. | A user can access only the screens and actions permitted for their assigned role. |
| FR-DOC-006 | Should | The system should let the doctor identify appointments that have been cancelled or otherwise changed, where this information is relevant to managing the schedule. | Relevant changes are visible without presenting cancelled appointments as active bookings. |

## 4. Cross-cutting business rules and implicit requirements

| Rule ID | Rule | Required interpretation |
|---|---|---|
| BR-01 / O1 | No double booking | The same doctor/time slot must not be allocated to more than one active appointment, including when booking requests arrive at the same time. Enforce this on the server and at the data/persistence layer, not only in the user interface. |
| BR-02 / O2 | No past bookings | A new appointment must not start in the past, assessed using the configured clinic/system time zone. |
| BR-03 / O2 | No overlapping patient appointments | A patient must not have two active appointments whose time intervals overlap, subject to any exception explicitly approved by the team. |
| BR-04 / O3 | Rescheduling releases the old slot | A successful reschedule must reserve the new slot and release the old slot consistently. If the new booking fails, the original appointment must remain intact. |
| BR-05 / O3 | Cancellation releases the slot | A successful cancellation must release the slot, unless a separate schedule rule means it is no longer bookable. |
| BR-06 | Authorisation | Only permitted roles may view or change appointment, consultation and schedule information. |
| BR-07 | Consistent state | The system must not report success if the database change fails. Related changes must not leave duplicate, missing or contradictory appointment records. |
| BR-08 | Schedule-change safety | Changes to doctor availability must identify affected existing appointments and follow an agreed resolution process. |
| BR-09 | Auditability | Appointment changes should be traceable to the event and authorised actor where appropriate, while protecting sensitive information. |

## 5. Assumptions requiring confirmation

The brief does not define every policy detail below. These are proposed assumptions for discussion, not confirmed facts. Record the team’s decision before implementing the related behaviour.

| ID | Topic | Proposed assumption / decision needed |
|---|---|---|
| A-01 | Initial status | A successful booking begins as “booked” and may later become “confirmed”. Confirm whether confirmation is automatic or requires clinic/reception action. |
| A-02 | Status transitions | Define permitted transitions between booked, confirmed, completed, cancelled and no-show, including who may perform each transition. |
| A-03 | Cancellation/rescheduling cut-off | No cut-off period is specified. Agree whether patients can change an appointment at any time or only before a configured deadline. |
| A-04 | Appointment duration | Confirm whether duration is fixed by service/doctor or selected from configured values, and how buffer time is handled. |
| A-05 | Time zone | Use the clinic’s configured local time zone for display, validation and daily dashboards; confirm the project’s exact time-zone policy. |
| A-06 | Overlap definition | Treat appointments as intervals, not just matching start times. Confirm whether back-to-back appointments are allowed and whether buffer periods apply. |
| A-07 | Doctor leave and blocked periods | Confirm how leave, breaks, clinic closures and other unavailable periods are represented. |
| A-08 | Existing appointments affected by schedule edits | Proposed approach: warn the doctor/administrator and require an explicit resolution rather than silently cancelling or moving patient appointments. |
| A-09 | Concurrent rescheduling | Confirm that the new slot must be secured before the original slot is released; if the target slot cannot be secured, preserve the original booking. |
| A-10 | Notifications | The brief requires notifications but does not mandate a delivery channel. Agree whether in-app notifications alone are sufficient for the prototype or whether email/SMS is in scope. |
| A-11 | No-show status | Confirm who can mark an appointment as no-show and when this status becomes available. |
| A-12 | Consultation information | Define the minimum information the doctor needs to see and which roles may access it. Do not expose more patient information than necessary. |
| A-13 | Reception/admin permissions | Confirm whether reception staff may book, reschedule or cancel appointments on a patient’s behalf, and how that action is recorded. |
| A-14 | Appointment history | Confirm which historical details and audit events must be retained for the coursework implementation. |
| A-15 | Slot hold/expiry | Confirm whether selecting a slot temporarily reserves it while a patient completes the booking, or whether the slot is only reserved when booking is committed. |

## 6. Review questions for the team or stakeholder

| Question ID | Question |
|---|---|
| RQ-01 | Is a booking confirmed automatically, or does a clinic/reception user need to confirm it? |
| RQ-02 | What are the allowed appointment status transitions, and which roles may perform each transition? |
| RQ-03 | Is there a deadline for patient cancellation or rescheduling? What should happen when it has passed? |
| RQ-04 | How are appointment duration, buffer time and back-to-back appointments determined? |
| RQ-05 | Can a patient have appointments with different doctors at overlapping times, or must all patient overlaps be prevented? |
| RQ-06 | What should happen when a doctor changes availability after appointments have already been booked? |
| RQ-07 | Which notification channels will be implemented, and what does the system do if delivery fails? |
| RQ-08 | Can reception staff create or change appointments on behalf of patients? How is the actor recorded? |
| RQ-09 | Who can mark an appointment as completed or no-show, and under what conditions? |
| RQ-10 | Which consultation details are required on the doctor dashboard, and which roles are allowed to see them? |
| RQ-11 | Should appointment slots be temporarily held during booking, and if so, for how long? |
| RQ-12 | Which clinic time zone and date/time format should the system use? |

## 7. Traceability and testing guide

| Test area | Related requirements | Example acceptance evidence |
|---|---|---|
| Booking a slot | FR-BOOK-001, FR-BOOK-002, FR-BOOK-003, FR-AVL-001, FR-AVL-004 | Valid booking succeeds; unavailable slot is rejected; concurrent requests cannot claim the same slot. |
| Past-time validation | FR-BOOK-004 | Booking in the past is rejected; a valid future slot is accepted. |
| Patient overlap | FR-BOOK-005 | Overlapping active appointment is rejected; non-overlapping appointment follows normal validation. |
| Status and confirmation | FR-BOOK-006, FR-BOOK-007, FR-BOOK-008 | Status follows approved transitions; confirmation/notification event is created only for a committed change. |
| Patient appointment history | FR-BOOK-009, FR-BOOK-016 | Patient sees own records; unauthorised access to another patient’s records is denied. |
| Rescheduling | FR-BOOK-010, FR-BOOK-011 | Successful change reserves the new slot and releases the old one; failed change preserves the original booking. |
| Cancellation | FR-BOOK-012, FR-BOOK-013 | Successful cancellation updates status and releases the slot; invalid cancellation is rejected. |
| Doctor availability update | FR-AVL-002, FR-AVL-003, FR-AVL-005, FR-AVL-007 | Valid change saves; invalid/conflicting change is handled explicitly; unauthorised change is denied. |
| Doctor dashboard | FR-DOC-001, FR-DOC-002, FR-DOC-003, FR-DOC-004, FR-DOC-005 | Dashboard shows correct daily/upcoming appointments, statuses and permitted consultation information. |
| Consistency/security | FR-BOOK-003, FR-BOOK-014, FR-AVL-005, FR-DOC-005; BR-06–BR-09 | Failed operations do not leave partial updates; access checks are enforced on the server. |

## 8. Completion checklist

- [ ] All requirements have unique IDs and use testable “shall” statements.
- [ ] Every relevant brief statement has been mapped to one or more requirements.
- [ ] Booking, rescheduling, cancellation, status tracking, confirmations/notifications, doctor availability and doctor dashboard behaviour are covered.
- [ ] Double-booking, past bookings, overlapping patient appointments and slot release are explicitly addressed.
- [ ] Assumptions and unresolved policy decisions have been reviewed with the team.
- [ ] Requirements have been checked against the wider SRS for duplicated or conflicting rules.
- [ ] Acceptance checks have been converted into planned tests or test cases.
- [ ] Changes are committed on the agreed branch, reviewed in a pull request and merged into `develop` after approval.

## 9. Version and implementation note

**Version 1.0** – structured requirements draft prepared for team review. This document is not evidence that the requirements have been approved, implemented or tested. The team should resolve the review questions, update the requirements and acceptance checks, and record approval through the project’s normal review process.

**Implementation note:** Prevent double booking and inconsistent rescheduling/cancellation with server-side validation and an atomic/transaction-safe persistence strategy. Client-side checks improve usability but cannot guarantee correctness when requests are concurrent.
