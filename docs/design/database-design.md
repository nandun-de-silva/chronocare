# ChronoCare Database Design

**Module:** Software Development Practices

**Project:** ChronoCare

**Task:** CC-26 – Database Design: ERD, 3NF and Prisma Schema

**Database:** MySQL 8

**ORM:** Prisma 6.19.3

**Status:** Draft – for team review

**Schema:** `server/prisma/schema.prisma`

---

## 1. Introduction

This document describes the relational database design for ChronoCare, an online clinic appointment management system.

The database provides persistent storage for user accounts, roles, patients, doctors, clinics, services, consultation types, schedules, appointments, notifications, support requests, security sessions, audit records and privacy consent.

The design uses MySQL 8 with Prisma ORM. It aims to support the functional requirements, maintain data integrity, reduce unnecessary duplication and provide suitable indexes for common application queries and reports.

The Prisma schema has been successfully validated using Prisma 6.19.3. A fresh MySQL database migration and the development seed script have both executed successfully. Application-level integration testing and final ERD review remain outstanding.

## 2. Design objectives

The database design has the following objectives:

1. Store the information required by the patient, doctor, receptionist and administrator functions.
2. Support doctors working at multiple clinics.
3. Represent clinic opening hours, recurring schedule templates, individual sessions and bookable time slots.
4. Prevent more than one active allocation of a time slot.
5. Preserve appointment history and booking information when appointments are rescheduled or cancelled.
6. Support clinic-scoped receptionist assignments.
7. Support reporting, audit logging, account security and privacy consent.
8. Use relational constraints, unique constraints and indexes to maintain data integrity and support common queries.
9. Retain historical records through restricted deletion and deactivation rather than routinely deleting operational records.

## 3. Database technology

| Component | Selection |
|---|---|
| Relational database | MySQL 8 |
| ORM | Prisma ORM 6.19.3 |
| Schema location | `server/prisma/schema.prisma` |
| Database connection | `DATABASE_URL` environment variable |
| Date/time storage | UTC |
| Application display/input timezone | Asia/Colombo |
| Currency | LKR |

Date and time values are stored in UTC and converted to the Asia/Colombo timezone at the application boundary. Time-only schedule values use `HH:mm` strings, while actual sessions and bookable slots use date-time values.

## 4. Entity overview

The design contains 32 models organised into functional areas.

| Functional area | Models |
|---|---|
| Users and roles | Role, User, Patient |
| Doctors and clinics | Doctor, Specialisation, Clinic, DoctorClinic, ReceptionistClinic, ClinicOpeningHour |
| Services | Service, DoctorService, ConsultationType, DoctorConsultationType |
| Scheduling | ScheduleTemplate, Session, TimeSlot, AvailabilityBlock |
| Appointments | Appointment, SlotAllocation, AppointmentStatusHistory, PatientArrival, ConsultationNote, Feedback |
| Notifications | Notification |
| Support | SupportRequest, SupportReply, FaqEntry |
| Account security | UserSession, AccountToken |
| Audit | AuditLog |
| Privacy | PrivacyNotice, PrivacyConsent |

### 4.1 Users and roles

- **Role:** Defines the system roles: PATIENT, DOCTOR, RECEPTIONIST and ADMIN.
- **User:** Stores shared account information for every role: full name, email, password hash, account status, authentication-related fields and the two optional notification settings (appointment reminders and email copies, CC-4 FR-NOT-11, FR-NOT-13).
- **Patient:** Stores patient-specific information (NIC or passport number, mobile number, date of birth, address) and the optional appointment preferences: preferred clinic, preferred consultation type and preferred contact method (CC-2 FR-REG-05, CC-5 FR-PPROF-04). It is linked one-to-one with a User.

A user has one primary role. The full name is stored once in User because every role has a name (for example, the administrator's user list in CC-2 FR-USR-02 shows receptionists and administrators too). Patient and doctor profiles hold only the details that belong to that role. Whether an account is active is stored only in User, so there is one source of truth.

### 4.2 Doctors and clinics

- **Doctor:** Stores the doctor's professional profile, SLMC number and specialisation.
- **Specialisation:** Stores medical specialisations.
- **Clinic:** Stores clinic details and activation status.
- **DoctorClinic:** Resolves the many-to-many relationship between doctors and clinics.
- **ReceptionistClinic:** Resolves the many-to-many relationship between receptionist accounts and clinics.
- **ClinicOpeningHour:** Stores the opening hours for each clinic and weekday.

A doctor may work at multiple clinics, and a clinic may have multiple doctors. Receptionists are assigned to the clinics they are authorised to manage.

### 4.3 Services and consultation types

- **Service:** Stores services offered by the system and associates each service with a specialisation.
- **DoctorService:** Associates doctors with the services they provide.
- **ConsultationType:** Stores the available consultation types.
- **DoctorConsultationType:** Associates doctors with the consultation types they support.

The junction tables avoid storing repeating lists of doctors or services inside individual records.

### 4.4 Scheduling and availability

- **ScheduleTemplate:** Stores recurring weekly scheduling patterns.
- **Session:** Represents an actual scheduled consultation period for a doctor at a clinic.
- **TimeSlot:** Represents an individual bookable period within a session.
- **AvailabilityBlock:** Records periods during which a doctor is unavailable.

Recurring templates are used to generate actual sessions. Sessions are divided into time slots according to their configured slot length.

### 4.5 Appointments

- **Appointment:** Stores the booking, patient, service, consultation type, current status and booking-time snapshots.
- **SlotAllocation:** Records the active allocation of a time slot to an appointment.
- **AppointmentStatusHistory:** Records appointment status changes, slot changes, timestamps and the responsible user.
- **PatientArrival:** Records patient arrival information for an appointment.
- **ConsultationNote:** Stores consultation notes associated with an appointment and treating doctor.
- **Feedback:** Stores the patient's rating (1 to 5) and optional comment after a Completed appointment, at most one per appointment (CC-4 FR-SUP-11).

The separate SlotAllocation model supports a database-level unique constraint on the allocated time slot.

### 4.6 Notifications, support and security

- **Notification:** Stores notification records, the channel (in-app list or email copy), delivery status, read time and, where relevant, the related appointment (CC-4 FR-NOT-09 to FR-NOT-11).
- **SupportRequest:** Stores support requests with a unique reference number, type (Inquiry, Complaint, Feedback or Appointment request), requester, optional clinic and appointment, status, and the resolved and escalated times (CC-4 FR-SUP-01 to FR-SUP-10, FR-SUP-13).
- **SupportReply:** Stores replies written by users.
- **FaqEntry:** Stores the questions and answers shown on the public help page, maintained by administrators (CC-4 FR-SUP-12, FR-SUP-14).
- **UserSession:** Stores hashed session tokens and session expiry/revocation information.
- **AccountToken:** Stores hashed, single-use account tokens for email verification, password reset and account setup. Account setup is used for staff accounts created by an administrator and for walk-in patients registered at reception (CC-9 SEC-ID-05, CC-4 FR-REC-06).
- **AuditLog:** Stores security and record-related audit events.

### 4.7 Privacy

- **PrivacyNotice:** Stores versioned privacy notice content.
- **PrivacyConsent:** Records a user's acceptance of a particular notice version.

This design allows the system to identify which privacy notice version a user accepted and when acceptance occurred.

## 5. Entity relationships

The principal relationships are:

| Relationship | Cardinality | Explanation |
|---|---|---|
| Role – User | 1:M | A role can be assigned to multiple users. |
| User – Patient | 1:0..1 | A user may have one patient profile. |
| User – Doctor | 1:0..1 | A user may have one doctor profile. |
| Doctor – Clinic | M:N | Implemented through DoctorClinic. |
| Receptionist – Clinic | M:N | Implemented through ReceptionistClinic. |
| Clinic – ClinicOpeningHour | 1:M | A clinic has weekday opening-hour records. |
| Doctor – Service | M:N | Implemented through DoctorService. |
| Doctor – ConsultationType | M:N | Implemented through DoctorConsultationType. |
| Doctor – Session | 1:M | A doctor may have multiple sessions. |
| Clinic – Session | 1:M | A clinic may host multiple sessions. |
| Session – TimeSlot | 1:M | A session contains multiple time slots. |
| Patient – Appointment | 1:M | A patient may make multiple appointments. |
| TimeSlot – Appointment | 1:M over history | A time slot can be referenced by historical appointments, but only one active allocation is permitted. |
| Appointment – SlotAllocation | 1:0..1 | An appointment may have one active allocation. |
| Appointment – AppointmentStatusHistory | 1:M | An appointment may have multiple status changes. |
| Appointment – ConsultationNote | 1:0..1 | An appointment may have one consultation note. |
| Appointment – PatientArrival | 1:0..1 | An appointment may have one arrival record. |
| Appointment – Feedback | 1:0..1 | A Completed appointment may receive one rating. |
| Patient – Clinic (preferred) | M:0..1 | A patient may choose one preferred clinic. |
| Patient – ConsultationType (preferred) | M:0..1 | A patient may choose one preferred consultation type. |
| User – Notification | 1:M | A user may receive multiple notifications. |
| Appointment – Notification | 0..1:M | A notification may relate to one appointment. |
| SupportRequest – SupportReply | 1:M | A request may contain multiple replies. |
| Appointment – SupportRequest | 0..1:M | A support request may be linked to one of the patient's appointments. |
| User – UserSession | 1:M | A user may have multiple recorded sessions. |
| User – AccountToken | 1:M | A user may have multiple account tokens over time. |
| User – PrivacyConsent | 1:M | A user may accept multiple notice versions. |
| PrivacyNotice – PrivacyConsent | 1:M | A notice version may be accepted by multiple users. |

The detailed entity attributes, primary keys, foreign keys and relationship cardinalities are shown in the ERD below.

![ChronoCare Entity Relationship Diagram](erd.png)

## 6. Normalisation

This section shows how the tables were derived. It starts from one wide, unnormalised booking record, the way a clinic might keep bookings in a spreadsheet, and applies First, Second and Third Normal Form (1NF, 2NF, 3NF) step by step. Primary keys are shown in **bold**. Natural keys are used here to make the dependencies clear; section 6.5 explains how they map to the surrogate `id` keys in the schema.

### 6.1 Starting point: unnormalised form (UNF)

One record per appointment, with everything about it in one place:

**BOOKING_RECORD** (**appointmentRef**, patientEmail, patientName, patientMobile, doctorSlmc, doctorName, specialisationName, specialisationDescription, doctorClinics, clinicName, clinicCity, clinicPhone, slotStart, slotEnd, serviceName, serviceDuration, consultationType, fee, status, statusChanges)

Example rows (fictional):

| appointmentRef | patientEmail | patientName | doctorSlmc | doctorName | specialisationName | doctorClinics | clinicName | clinicCity | slotStart | serviceName | fee | status | statusChanges |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CC-2026-000001 | amara@example.test | Amara Perera | SLMC-101 | Kasun Silva | Cardiology | Colombo Central, Kandy | Colombo Central | Colombo | 03/08/2026 9:00 am | Heart Assessment | 2,500.00 | Completed | Confirmed 20/07; Completed 03/08 |
| CC-2026-000002 | amara@example.test | Amara Perera | SLMC-101 | Kasun Silva | Cardiology | Colombo Central, Kandy | Kandy | Kandy | 10/08/2026 9:30 am | ECG Consultation | 2,500.00 | Cancelled | Confirmed 27/07; Cancelled 08/08 |

Problems with this table:

- **Repeating groups:** `doctorClinics` and `statusChanges` hold lists in one field.
- **Update anomaly:** if Amara changes her mobile number, every one of her bookings must be changed.
- **Insert anomaly:** a new doctor or clinic cannot be stored until someone books an appointment with them.
- **Delete anomaly:** deleting a doctor's only booking also loses the doctor's SLMC number and specialisation.

### 6.2 First Normal Form (1NF)

**Rule:** every field holds one value and there are no repeating groups.

The two repeating groups are moved into their own tables, one row per value:

- **BOOKING** (**appointmentRef**, patientEmail, patientName, patientMobile, doctorSlmc, doctorName, specialisationName, specialisationDescription, clinicName, clinicCity, clinicPhone, slotStart, slotEnd, serviceName, serviceDuration, consultationType, fee, status)
- **DOCTOR_CLINIC** (**doctorSlmc, clinicName**, doctorName, clinicCity, clinicPhone)
- **STATUS_CHANGE** (**appointmentRef, changedAt**, newStatus)

Every field is now atomic. The anomalies above still exist, because one table still describes several things.

### 6.3 Second Normal Form (2NF)

**Rule:** 1NF, and every non-key field depends on the whole primary key, not just part of a composite key.

- **BOOKING** and its single-field key `appointmentRef` cannot have a partial dependency, so it is already in 2NF.
- **STATUS_CHANGE:** `newStatus` depends on the whole key (which appointment, at what time), so it is in 2NF.
- **DOCTOR_CLINIC** has partial dependencies:
  - `doctorSlmc → doctorName` (depends on only part of the key)
  - `clinicName → clinicCity, clinicPhone` (depends on only the other part)

DOCTOR_CLINIC is split so that each fact depends on its whole key:

- **DOCTOR** (**doctorSlmc**, doctorName, specialisationName, specialisationDescription)
- **CLINIC** (**clinicName**, clinicCity, clinicPhone)
- **DOCTOR_CLINIC** (**doctorSlmc, clinicName**): only the link remains

### 6.4 Third Normal Form (3NF)

**Rule:** 2NF, and no non-key field depends on another non-key field (no transitive dependencies).

BOOKING still contains facts that depend on the appointment only *through* another field:

| Transitive dependency | Moved to |
|---|---|
| appointmentRef → patientEmail → patientName, patientMobile | **PATIENT** (**patientEmail**, patientName, patientMobile) |
| appointmentRef → doctorSlmc → doctorName, specialisationName | DOCTOR (already created in 2NF) |
| appointmentRef → clinicName → clinicCity, clinicPhone | CLINIC (already created in 2NF) |
| appointmentRef → (doctorSlmc, clinicName, slotStart) → slotEnd | **TIME_SLOT** (**doctorSlmc, clinicName, slotStart**, slotEnd) |
| appointmentRef → serviceName → serviceDuration | **SERVICE** (**serviceName**, serviceDuration, specialisationName) |
| doctorSlmc → specialisationName → specialisationDescription (inside DOCTOR) | **SPECIALISATION** (**specialisationName**, specialisationDescription) |
| appointmentRef → consultationType | **CONSULTATION_TYPE** (**consultationTypeName**), so the type names are kept once and can be deactivated |

What is left in the booking depends on the appointment key only:

- **APPOINTMENT** (**appointmentRef**, patientEmail → PATIENT, slot → TIME_SLOT, serviceName → SERVICE, consultationTypeName → CONSULTATION_TYPE, status, fee)

The full 3NF result is:

PATIENT, DOCTOR, SPECIALISATION, CLINIC, DOCTOR_CLINIC, SERVICE, CONSULTATION_TYPE, TIME_SLOT, APPOINTMENT and STATUS_CHANGE.

Each of the three anomalies is now gone: a patient's mobile number is stored once, a doctor or clinic can exist with no bookings, and cancelling or deleting a booking does not lose any doctor or clinic data.

**The deliberate exception: fee.** Strictly, `fee` depends on the service or doctor, not on the appointment. It is still kept on the appointment as `feeSnapshot` (and the service name as `serviceNameSnapshot`), because the price at the time of booking is a historical fact. If the doctor's fee changes later, past appointments must still show what the patient was told. This is a recorded design decision, not accidental duplication.

### 6.5 From the 3NF tables to the Prisma schema

The schema implements the 3NF result with these practical additions:

| 3NF table | Prisma model(s) | Notes |
|---|---|---|
| PATIENT | User + Patient | Login details and the full name are shared by all roles, so they live in User. Patient holds only patient fields. |
| DOCTOR | User + Doctor | Same split as Patient. |
| SPECIALISATION, CLINIC, SERVICE, CONSULTATION_TYPE | Specialisation, Clinic, Service, ConsultationType | One table each. |
| DOCTOR_CLINIC | DoctorClinic | Junction table for the many-to-many link. DoctorService and DoctorConsultationType follow the same pattern. |
| TIME_SLOT | ScheduleTemplate, Session, TimeSlot | A slot belongs to a session; the session holds the doctor and clinic, so they are not repeated on every slot. |
| APPOINTMENT | Appointment + SlotAllocation | SlotAllocation enforces "one active booking per slot" with a unique key (section 8). |
| STATUS_CHANGE | AppointmentStatusHistory | One row per change. |

**Surrogate keys.** Every model uses an auto-increment `id` as its primary key instead of the natural keys above. Natural keys can change (a patient changes email) and are long to repeat in foreign keys. The natural keys are still protected with unique constraints: `User.email`, `Doctor.slmcNumber`, `Patient.nicNumber`, `Patient.passportNumber`, `Appointment.reference`, `Clinic.name`, `Service.name`, and composite unique keys on the junction tables. The functional dependencies, and therefore the normal form, are unchanged.

The other tables in the schema (sessions and tokens, notifications, support, feedback, FAQ, audit log and privacy consent) are each about one subject, use single-field keys and contain no repeating groups or transitive dependencies, so they are also in 3NF.

## 7. Primary keys, foreign keys and constraints

### 7.1 Primary keys

Each model has a primary key.

Most models use an auto-incrementing integer ID. AuditLog uses a BigInt ID to allow a larger number of audit records.

### 7.2 Unique constraints

The schema defines unique constraints for important identifiers, including:

- User.email
- Patient.nicNumber
- Patient.passportNumber
- Doctor.slmcNumber
- Appointment.reference
- Role.code
- Clinic.name
- DoctorClinic (doctorId, clinicId)
- ReceptionistClinic (userId, clinicId)
- DoctorService (doctorId, serviceId)
- DoctorConsultationType (doctorId, consultationTypeId)
- TimeSlot (sessionId, startsAt)
- SlotAllocation.timeSlotId
- SlotAllocation.appointmentId
- Appointment-to-ConsultationNote relationship
- Appointment-to-PatientArrival relationship
- PrivacyConsent (userId, privacyNoticeId)
- SupportRequest.reference
- Feedback.appointmentId (one rating per appointment)

MySQL permits multiple NULL values in a nullable unique column. Therefore, patients can have no NIC or passport value without preventing other patients from leaving the same optional field blank.

Email and identity-number normalisation should be handled by the application before saving records. The database collation and application validation must be considered when implementing case-insensitive comparisons.

### 7.3 Foreign keys

Foreign keys connect related records and prevent references to non-existent parent records.

The schema generally uses `onDelete: Restrict` to prevent accidental deletion of records that are still referenced by operational or historical data.

Deactivation is preferred for doctors, clinics, services and other records that must remain available for historical reporting.

## 8. Appointment booking and slot allocation

Appointment booking requires particular care because two users may attempt to book the same slot at nearly the same time.

The design separates the appointment record from the active slot allocation.

SlotAllocation has:

- A unique appointmentId.
- A unique timeSlotId.
- An allocatedAt timestamp.

The unique timeSlotId constraint prevents two active allocations from referencing the same slot at the database level.

The application must perform booking and allocation changes within a database transaction. A transaction should:

1. Check that the patient, doctor, clinic, service and consultation type are active and eligible.
2. Check that the slot is active, in the future and belongs to a valid session.
3. Check for overlapping appointments belonging to the patient.
4. Create or update the appointment.
5. Create the SlotAllocation record.
6. Record the corresponding appointment status history.
7. Commit the transaction only if all required operations succeed.

If an operation fails, the transaction must roll back.

A unique-constraint conflict must be treated as a failed booking attempt and communicated appropriately to the user.

### 8.1 Temporary Pending holds

Pending represents a temporary booking hold lasting up to ten minutes while the patient completes the booking process.

It is not a clinic approval stage. A successfully completed booking becomes Confirmed.

If the temporary hold expires, the application must:

- Mark the appointment Cancelled.
- Record the system-generated reason, such as "Booking hold expired".
- Remove its active SlotAllocation.
- Preserve the appointment and status history.
- Leave confirmedAt null.

Expired holds are excluded from booked-appointment reporting.

### 8.2 Rescheduling

A reschedule should secure the new slot before releasing the original allocation.

The application must update the appointment's current/last timeSlotId, update its active allocation and create an appropriate status-history record within one transaction.

If the new slot cannot be secured, the original appointment and allocation must remain unchanged.

The appointment reference is retained during rescheduling.

### 8.3 Cancellation

When an appointment is cancelled, the application records:

- Cancellation timestamp.
- Cancellation source.
- User responsible, where applicable.
- Optional cancellation reason.
- Status history.

The active SlotAllocation is removed to release the slot.

The appointment's timeSlotId is retained as its last scheduled slot. This allows historical reports to identify the clinic, doctor and appointment date even after cancellation.

## 9. Appointment reporting

The schema supports appointment activity, clinic activity, cancellation reporting and service-demand reporting.

The confirmedAt field provides an important distinction between appointments that were genuinely booked and temporary Pending holds.

For reporting purposes, an appointment is considered booked if it reached Confirmed at least once.

The reporting logic should therefore include appointments with a non-null confirmedAt, including appointments whose current status is Rescheduled, Cancelled or Completed.

Expired Pending holds have no confirmedAt value and must be excluded.

Rescheduling retains the appointment reference, so a rescheduled appointment is counted once rather than as a new booking.

### 9.1 Cancellation source

CancellationSource records who cancelled, as required by CC-3 FR-STAT-04:

- PATIENT: the patient cancelled their own appointment.
- DOCTOR: the doctor cancelled.
- RECEPTIONIST: reception staff cancelled, for example for a walk-in or by phone.
- ADMIN: an administrator cancelled, for example after deactivating a doctor, service or clinic.
- SYSTEM: the application cancelled automatically, for example an expired Pending hold (section 8.1).

cancelledByUserId records the actual user responsible when there is one. SYSTEM cancellations have no user. The source is stored separately from the user because a user's role can change later, while the report must still show who cancelled at the time.

### 9.2 Historical booking information

Appointment.serviceNameSnapshot and feeSnapshot preserve booking-time details.

The lastTimeSlot relationship preserves the last scheduled time slot for reporting, even after cancellation.

These fields support historical reporting without requiring old service prices or names to be reconstructed from current records.

## 10. Indexing strategy

Indexes are provided for frequently used search, relationship and reporting fields.

| Model | Indexed fields | Purpose |
|---|---|---|
| User | roleId, isActive | Filter users by role and activation status. |
| User | isActive, createdAt | User activity and registration reporting. |
| User | fullName | Patient search by name (reception) and doctor search by name. |
| Patient | mobileNumber | Patient search by mobile number. |
| Doctor | specialisationId, isActive | Active doctor filtering by specialisation. |
| Clinic | city, isActive | Clinic search by city and status. |
| Service | specialisationId, isActive | Active service filtering by specialisation. |
| Session | doctorId, startsAt, endsAt | Doctor schedule and overlap queries. |
| Session | clinicId, startsAt | Clinic schedule queries. |
| TimeSlot | startsAt, endsAt, isActive | Time-slot availability searches. |
| Appointment | patientId, createdAt | Patient appointment history. |
| Appointment | status, createdAt | Appointment status reporting. |
| Appointment | status, cancelledAt | Cancellation reporting. |
| Appointment | serviceId, createdAt | Service activity reporting. |
| Appointment | confirmedAt | Identifying appointments that reached confirmation. |
| SupportRequest | clinicId, status, type | Clinic support queues filtered by status and type (CC-4 FR-SUP-06). |
| SupportRequest | escalatedAt | Administrators' escalated list (CC-4 FR-SUP-13). |
| Notification | userId, channel, readAt | Unread count in the in-app list (CC-4 FR-NOT-09). |
| SupportRequest | status, createdAt | Support dashboard queries. |
| UserSession | userId, revokedAt, expiresAt | Active session checks. |
| AuditLog | action, createdAt | Security event reporting. |
| AuditLog | recordType, recordId | Record-related audit searches. |

Indexes should be reviewed against actual query patterns and execution plans. Additional indexes should only be introduced when they provide a measurable benefit, as indexes also increase storage and write overhead.

## 11. Security and privacy considerations

The database design supports several security and privacy requirements.

### 11.1 Account security

- Passwords are represented by passwordHash, not plaintext password fields.
- AccountToken stores token hashes rather than raw verification or reset tokens.
- UserSession stores hashed session tokens and supports expiry and revocation.
- User contains failed-login and temporary-lockout fields.
- Role is stored separately and linked to each user.

Password hashing, token generation, token expiry enforcement, rate limiting and session rotation must be implemented by the application.

### 11.2 Access control

The application must enforce role-based access control and record ownership checks.

ReceptionistClinic provides the database relationship used to determine which clinics a receptionist is assigned to.

A receptionist must not access another clinic's schedules or support queue solely by changing a request identifier.

The application must verify the user's role and active clinic assignment on every relevant operation.

### 11.3 Medical information

ConsultationNote stores clinical information separately from ordinary appointment and support information.

Access must be restricted to authorised users according to the requirements. Receptionists must not receive access to consultation notes merely because they are assigned to a clinic.

Notifications must not contain sensitive medical details.

### 11.4 Audit logging

AuditLog supports recording relevant account and record events, including successful and failed login attempts.

Audit records should include the actor where available, action, record type, record identifier, IP address where appropriate and timestamp.

Passwords, raw tokens and medical-note contents must not be written into audit logs.

The application should not provide ordinary users with the ability to modify or delete audit records.

### 11.5 Privacy consent and retention

PrivacyNotice stores notice versions, while PrivacyConsent records user acceptance.

The proposed seven-year retention period in the non-functional requirements is a project assumption, not a statement that every record is legally required to be retained for seven years.

Retention, anonymisation and erasure must follow the approved project policy and applicable legal requirements.

## 12. Application-level integrity rules

Not every business rule can be enforced through ordinary Prisma relations, unique constraints or foreign keys.

The following rules require application-level validation and, where necessary, transactional database operations.

| Rule | Required application behaviour |
|---|---|
| Receptionist role | Verify that a ReceptionistClinic assignment belongs to a user whose role is RECEPTIONIST. |
| Clinic authorisation | Verify an active receptionist assignment before permitting clinic-specific operations. |
| Doctor-clinic eligibility | Verify that a doctor is assigned to the clinic before creating a session there. |
| Schedule overlap | Prevent overlapping sessions for the same doctor across clinics. |
| Opening hours | Ensure sessions fall within the clinic's opening hours. |
| Slot generation | Generate valid time slots within session boundaries. |
| Availability blocks | Prevent booking slots that overlap an active availability block. |
| Patient overlap | Prevent overlapping patient appointments across different doctors and clinics. |
| Booking eligibility | Reject past slots and inactive or ineligible services, doctors and clinics. |
| Appointment status | Enforce valid state transitions using the five defined statuses. |
| Hold expiry | Expire Pending holds and release their allocations after ten minutes. |
| Rescheduling | Secure the new slot before releasing the original slot. |
| Cancellation | Preserve historical appointment data and release its active allocation. |
| Consultation notes | Verify that the note's doctor is the treating doctor for the appointment. |
| Patient arrival | Verify that the recorded patient matches the appointment's patient. |
| Account access | Enforce role, ownership, activation and session checks. |
| Privacy | Restrict access to personal and clinical information according to the user's permissions. |

These rules must be covered by service-level tests and integration tests.

## 13. Design assumptions and limitations

The design reflects the current requirements supplied for the ChronoCare project. Some business decisions remain subject to team approval.

1. Each user has one primary role.
2. Doctors may work at multiple clinics.
3. Receptionists may be assigned to multiple clinics.
4. Pending is a temporary booking hold, not an approval workflow.
5. A completed booking becomes Confirmed immediately.
6. Patients may reschedule with the same doctor, subject to the agreed booking rules.
7. Online payment is outside the current scope.
8. Video consultation meeting links are managed by the clinic.
9. Historical appointment records are retained rather than deleted.
10. The proposed seven-year retention period remains subject to approval.
11. The application stores timestamps in UTC and displays them using Asia/Colombo.
12. The database does not independently enforce every cross-record business rule. Application validation and transactions are required.

The Prisma schema has passed validation, and Prisma Client has been generated successfully. A fresh MySQL database migration and the development seed script have both executed successfully. The ERD file has also been generated and is awaiting visual review. Application-level workflows and performance targets have not yet been verified through integration testing.

## 14. Testing and verification plan

The following table records database verification already completed and additional tests that remain necessary.

| Test | Status | Result or required action |
|---|---|---|
| Prisma schema validation | Completed | Schema passed `prisma validate`. |
| Prisma Client generation | Completed | Client generated successfully. |
| Fresh database migration | Completed | Migration successfully created the schema on a newly recreated database. |
| Seed script execution | Completed | Development seed script executed successfully. |
| Required seed dataset | Completed | 5 clinics, 50 doctors, 1,000 patients and 10,000 appointments created. |
| Unique email constraint | Not independently tested | Verify duplicate email insertion is rejected. |
| Patient identifier constraints | Not independently tested | Verify duplicate non-null NIC and passport values are rejected. |
| Unique SLMC number | Not independently tested | Verify duplicate SLMC numbers are rejected. |
| Slot allocation | Not independently tested | Verify two active allocations cannot use the same time slot. |
| Booking transaction | Pending | Verify failed booking operations do not leave partial allocations. |
| Rescheduling | Pending | Verify failed rescheduling leaves the original allocation unchanged. |
| Cancellation | Pending | Verify cancellation releases the active allocation but preserves appointment history. |
| Pending expiry | Pending | Verify expired holds are released and excluded from booked reports. |
| Reporting | Pending | Verify confirmed, rescheduled, cancelled and completed bookings follow the agreed reporting rules. |
| Access control | Pending | Verify receptionists cannot access unassigned clinics or clinical notes. |

The seed dataset was created for development and verification purposes. Successful seeding confirms that the test records were inserted; it does not independently verify application workflows or business rules.

## 15. Conclusion

The ChronoCare database design separates core business entities, uses junction tables for many-to-many relationships, and applies primary keys, foreign keys, unique constraints and indexes.

The design supports the main scheduling, booking, reporting, support, security and privacy requirements. It also identifies business rules that must be enforced through application logic and database transactions rather than relying on the schema alone.

The Prisma schema has been validated, Prisma Client generated, a fresh database migration successfully applied and the development seed script successfully executed. The ERD file has been generated and awaits visual review. Remaining activities include final documentation review, feature-owner confirmation and application-level integration testing against the agreed requirements.

---

## References

### Project requirements

The database design is based on the ChronoCare project requirements and decisions maintained by the project team:

- CC-2 – User and role requirements.
- CC-3 – Booking, rescheduling, cancellation and doctor availability.
- CC-4 – Support requests, notifications and reception.
- CC-5 – Doctor search, doctor profiles and patient profiles.
- CC-6 – Administration and reporting requirements.
- CC-9 – Security and privacy requirements.
- CC-10 – Non-functional requirements.
- CC-11 – Assumptions and clarification decisions.

### Technical documentation

- Prisma. *Prisma Schema Reference*. https://www.prisma.io/docs/orm/reference/prisma-schema-reference
- Prisma. *Database Migrations*. https://www.prisma.io/docs/orm/prisma-migrate
- MySQL. *MySQL 8.0 Reference Manual*. https://dev.mysql.com/doc/refman/8.0/en/
