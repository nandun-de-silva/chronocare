

\# ChronoCare Database Design



\*\*Module:\*\* Software Development Practices  

\*\*Project:\*\* ChronoCare  

\*\*Task:\*\* CC-26 â€“ Database Design: ERD, 3NF and Prisma Schema  

\*\*Database:\*\* MySQL 8  

\*\*ORM:\*\* Prisma 6.19.3  

\*\*Status:\*\* Draft â€“ for team review  

\*\*Schema:\*\* `server/prisma/schema.prisma`



\---



\## 1. Introduction



This document describes the relational database design for ChronoCare, an online clinic appointment management system.



The database provides persistent storage for user accounts, roles, patients, doctors, clinics, services, consultation types, schedules, appointments, notifications, support requests, security sessions, audit records and privacy consent.



The design uses MySQL 8 with Prisma ORM. It aims to support the functional requirements, maintain data integrity, reduce unnecessary duplication and provide suitable indexes for common application queries and reports.



The Prisma schema has been successfully validated using Prisma 6.19.3. A fresh MySQL database migration and the development seed script have both executed successfully. Application-level integration testing and final ERD review remain outstanding.



\## 2. Design objectives



The database design has the following objectives:



1\. Store the information required by the patient, doctor, receptionist and administrator functions.

2\. Support doctors working at multiple clinics.

3\. Represent clinic opening hours, recurring schedule templates, individual sessions and bookable time slots.

4\. Prevent more than one active allocation of a time slot.

5\. Preserve appointment history and booking information when appointments are rescheduled or cancelled.

6\. Support clinic-scoped receptionist assignments.

7\. Support reporting, audit logging, account security and privacy consent.

8\. Use relational constraints, unique constraints and indexes to maintain data integrity and support common queries.

9\. Retain historical records through restricted deletion and deactivation rather than routinely deleting operational records.



\## 3. Database technology



| Component | Selection |

|---|---|

| Relational database | MySQL 8 |

| ORM | Prisma ORM 6.19.3 |

| Schema location | `server/prisma/schema.prisma` |

| Database connection | `DATABASE\_URL` environment variable |

| Date/time storage | UTC |

| Application display/input timezone | Asia/Colombo |

| Currency | LKR |



Date and time values are stored in UTC and converted to the Asia/Colombo timezone at the application boundary. Time-only schedule values use `HH:mm` strings, while actual sessions and bookable slots use date-time values.



\## 4. Entity overview



The design contains 30 models organised into functional areas.



| Functional area | Models |

|---|---|

| Users and roles | Role, User, Patient |

| Doctors and clinics | Doctor, Specialisation, Clinic, DoctorClinic, ReceptionistClinic, ClinicOpeningHour |

| Services | Service, DoctorService, ConsultationType, DoctorConsultationType |

| Scheduling | ScheduleTemplate, Session, TimeSlot, AvailabilityBlock |

| Appointments | Appointment, SlotAllocation, AppointmentStatusHistory, PatientArrival, ConsultationNote |

| Notifications | Notification |

| Support | SupportRequest, SupportReply |

| Account security | UserSession, AccountToken |

| Audit | AuditLog |

| Privacy | PrivacyNotice, PrivacyConsent |



\### 4.1 Users and roles



\- \*\*Role:\*\* Defines the system roles: PATIENT, DOCTOR, RECEPTIONIST and ADMIN.

\- \*\*User:\*\* Stores shared account information, including email, password hash, account status and authentication-related fields.

\- \*\*Patient:\*\* Stores patient-specific information and is linked one-to-one with a User.



A user has one primary role. Patient and doctor profiles are stored separately from shared account information.



\### 4.2 Doctors and clinics



\- \*\*Doctor:\*\* Stores the doctor's professional profile, SLMC number and specialisation.

\- \*\*Specialisation:\*\* Stores medical specialisations.

\- \*\*Clinic:\*\* Stores clinic details and activation status.

\- \*\*DoctorClinic:\*\* Resolves the many-to-many relationship between doctors and clinics.

\- \*\*ReceptionistClinic:\*\* Resolves the many-to-many relationship between receptionist accounts and clinics.

\- \*\*ClinicOpeningHour:\*\* Stores the opening hours for each clinic and weekday.



A doctor may work at multiple clinics, and a clinic may have multiple doctors. Receptionists are assigned to the clinics they are authorised to manage.



\### 4.3 Services and consultation types



\- \*\*Service:\*\* Stores services offered by the system and associates each service with a specialisation.

\- \*\*DoctorService:\*\* Associates doctors with the services they provide.

\- \*\*ConsultationType:\*\* Stores the available consultation types.

\- \*\*DoctorConsultationType:\*\* Associates doctors with the consultation types they support.



The junction tables avoid storing repeating lists of doctors or services inside individual records.



\### 4.4 Scheduling and availability



\- \*\*ScheduleTemplate:\*\* Stores recurring weekly scheduling patterns.

\- \*\*Session:\*\* Represents an actual scheduled consultation period for a doctor at a clinic.

\- \*\*TimeSlot:\*\* Represents an individual bookable period within a session.

\- \*\*AvailabilityBlock:\*\* Records periods during which a doctor is unavailable.



Recurring templates are used to generate actual sessions. Sessions are divided into time slots according to their configured slot length.



\### 4.5 Appointments



\- \*\*Appointment:\*\* Stores the booking, patient, service, consultation type, current status and booking-time snapshots.

\- \*\*SlotAllocation:\*\* Records the active allocation of a time slot to an appointment.

\- \*\*AppointmentStatusHistory:\*\* Records appointment status changes, slot changes, timestamps and the responsible user.

\- \*\*PatientArrival:\*\* Records patient arrival information for an appointment.

\- \*\*ConsultationNote:\*\* Stores consultation notes associated with an appointment and treating doctor.



The separate SlotAllocation model supports a database-level unique constraint on the allocated time slot.



\### 4.6 Notifications, support and security



\- \*\*Notification:\*\* Stores in-application notification records and delivery status.

\- \*\*SupportRequest:\*\* Stores support requests, their requester, optional clinic association and status.

\- \*\*SupportReply:\*\* Stores replies written by users.

\- \*\*UserSession:\*\* Stores hashed session tokens and session expiry/revocation information.

\- \*\*AccountToken:\*\* Stores hashed, single-use account tokens for email verification, password reset and staff account setup.

\- \*\*AuditLog:\*\* Stores security and record-related audit events.



\### 4.7 Privacy



\- \*\*PrivacyNotice:\*\* Stores versioned privacy notice content.

\- \*\*PrivacyConsent:\*\* Records a user's acceptance of a particular notice version.



This design allows the system to identify which privacy notice version a user accepted and when acceptance occurred.



\## 5. Entity relationships



The principal relationships are:



| Relationship | Cardinality | Explanation |

|---|---|---|

| Role â€“ User | 1:M | A role can be assigned to multiple users. |

| User â€“ Patient | 1:0..1 | A user may have one patient profile. |

| User â€“ Doctor | 1:0..1 | A user may have one doctor profile. |

| Doctor â€“ Clinic | M:N | Implemented through DoctorClinic. |

| Receptionist â€“ Clinic | M:N | Implemented through ReceptionistClinic. |

| Clinic â€“ ClinicOpeningHour | 1:M | A clinic has weekday opening-hour records. |

| Doctor â€“ Service | M:N | Implemented through DoctorService. |

| Doctor â€“ ConsultationType | M:N | Implemented through DoctorConsultationType. |

| Doctor â€“ Session | 1:M | A doctor may have multiple sessions. |

| Clinic â€“ Session | 1:M | A clinic may host multiple sessions. |

| Session â€“ TimeSlot | 1:M | A session contains multiple time slots. |

| Patient â€“ Appointment | 1:M | A patient may make multiple appointments. |

| TimeSlot â€“ Appointment | 1:M over history | A time slot can be referenced by historical appointments, but only one active allocation is permitted. |

| Appointment â€“ SlotAllocation | 1:0..1 | An appointment may have one active allocation. |

| Appointment â€“ AppointmentStatusHistory | 1:M | An appointment may have multiple status changes. |

| Appointment â€“ ConsultationNote | 1:0..1 | An appointment may have one consultation note. |

| Appointment â€“ PatientArrival | 1:0..1 | An appointment may have one arrival record. |

| User â€“ Notification | 1:M | A user may receive multiple notifications. |

| SupportRequest â€“ SupportReply | 1:M | A request may contain multiple replies. |

| User â€“ UserSession | 1:M | A user may have multiple recorded sessions. |

| User â€“ AccountToken | 1:M | A user may have multiple account tokens over time. |

| User â€“ PrivacyConsent | 1:M | A user may accept multiple notice versions. |

| PrivacyNotice â€“ PrivacyConsent | 1:M | A notice version may be accepted by multiple users. |



The detailed entity attributes, primary keys, foreign keys and relationship cardinalities are shown in the ERD below.

![ChronoCare Entity Relationship Diagram](erd.png)



\## 6. Normalisation



The database design follows the principles of First Normal Form (1NF), Second Normal Form (2NF) and Third Normal Form (3NF).



\### 6.1 First Normal Form (1NF)



A relation satisfies 1NF when each field contains a single value and repeating groups are not stored inside individual fields.



The design applies this principle by storing individual records separately.



For example, a doctor who works at three clinics is not stored with three clinic names in one field. Instead, each doctor-clinic association is stored as a separate record in DoctorClinic.



Similarly:



\- Multiple appointment status changes are stored in AppointmentStatusHistory.

\- Multiple support replies are stored in SupportReply.

\- Multiple doctor services are stored in DoctorService.

\- Multiple consultation types supported by a doctor are stored in DoctorConsultationType.



This avoids repeating groups and makes the data easier to query and maintain.



\### 6.2 Second Normal Form (2NF)



A relation satisfies 2NF when it is in 1NF and every non-key attribute depends on the whole candidate key rather than only part of a composite key.



The design uses separate junction models for many-to-many relationships.



For example, DoctorService contains:



\- Its own primary key.

\- A doctorId foreign key.

\- A serviceId foreign key.

\- A creation timestamp.



A unique constraint on doctorId and serviceId prevents duplicate associations.



The association is represented independently instead of storing doctor-specific service lists or service-specific doctor lists in another table.



Similar junction models are used for DoctorClinic, DoctorConsultationType and ReceptionistClinic.



\### 6.3 Third Normal Form (3NF)



A relation satisfies 3NF when it is in 2NF and non-key attributes do not depend transitively on other non-key attributes.



The design separates information according to its main entity.



Examples:



1\. Role names are stored in Role rather than repeated as descriptive text in every User record. User references Role through roleId.

2\. Specialisation information is stored in Specialisation. Doctor references it through specialisationId.

3\. Clinic details are stored in Clinic rather than repeated in each doctor's profile.

4\. Service information is stored in Service, with its specialisation represented through a foreign key.

5\. Consultation types are stored independently and associated with doctors through DoctorConsultationType.



Some appointment information is deliberately duplicated as a historical snapshot. Appointment.serviceNameSnapshot and Appointment.feeSnapshot preserve the service name and fee applicable when the booking was made. These are intentional historical values, not accidental duplication: later changes to the service must not rewrite the details of an earlier booking.



\### 6.4 Normalisation conclusion



The design uses separate entities and junction tables to reduce unnecessary duplication and transitive dependencies. Historical snapshots are retained where required to preserve the meaning of past transactions.



The design is intended to achieve 3NF for its operational relational data, subject to implementation review and the application-level rules described below.



\## 7. Primary keys, foreign keys and constraints



\### 7.1 Primary keys



Each model has a primary key.



Most models use an auto-incrementing integer ID. AuditLog uses a BigInt ID to allow a larger number of audit records.



\### 7.2 Unique constraints



The schema defines unique constraints for important identifiers, including:



\- User.email

\- Patient.nicNumber

\- Patient.passportNumber

\- Doctor.slmcNumber

\- Appointment.reference

\- Role.code

\- Clinic.name

\- DoctorClinic (doctorId, clinicId)

\- ReceptionistClinic (userId, clinicId)

\- DoctorService (doctorId, serviceId)

\- DoctorConsultationType (doctorId, consultationTypeId)

\- TimeSlot (sessionId, startsAt)

\- SlotAllocation.timeSlotId

\- SlotAllocation.appointmentId

\- Appointment-to-ConsultationNote relationship

\- Appointment-to-PatientArrival relationship

\- PrivacyConsent (userId, privacyNoticeId)



MySQL permits multiple NULL values in a nullable unique column. Therefore, patients can have no NIC or passport value without preventing other patients from leaving the same optional field blank.



Email and identity-number normalisation should be handled by the application before saving records. The database collation and application validation must be considered when implementing case-insensitive comparisons.



\### 7.3 Foreign keys



Foreign keys connect related records and prevent references to non-existent parent records.



The schema generally uses `onDelete: Restrict` to prevent accidental deletion of records that are still referenced by operational or historical data.



Deactivation is preferred for doctors, clinics, services and other records that must remain available for historical reporting.



\## 8. Appointment booking and slot allocation



Appointment booking requires particular care because two users may attempt to book the same slot at nearly the same time.



The design separates the appointment record from the active slot allocation.



SlotAllocation has:



\- A unique appointmentId.

\- A unique timeSlotId.

\- An allocatedAt timestamp.



The unique timeSlotId constraint prevents two active allocations from referencing the same slot at the database level.



The application must perform booking and allocation changes within a database transaction. A transaction should:



1\. Check that the patient, doctor, clinic, service and consultation type are active and eligible.

2\. Check that the slot is active, in the future and belongs to a valid session.

3\. Check for overlapping appointments belonging to the patient.

4\. Create or update the appointment.

5\. Create the SlotAllocation record.

6\. Record the corresponding appointment status history.

7\. Commit the transaction only if all required operations succeed.



If an operation fails, the transaction must roll back.



A unique-constraint conflict must be treated as a failed booking attempt and communicated appropriately to the user.



\### 8.1 Temporary Pending holds



Pending represents a temporary booking hold lasting up to ten minutes while the patient completes the booking process.



It is not a clinic approval stage. A successfully completed booking becomes Confirmed.



If the temporary hold expires, the application must:



\- Mark the appointment Cancelled.

\- Record the system-generated reason, such as "Booking hold expired".

\- Remove its active SlotAllocation.

\- Preserve the appointment and status history.

\- Leave confirmedAt null.



Expired holds are excluded from booked-appointment reporting.



\### 8.2 Rescheduling



A reschedule should secure the new slot before releasing the original allocation.



The application must update the appointment's current/last timeSlotId, update its active allocation and create an appropriate status-history record within one transaction.



If the new slot cannot be secured, the original appointment and allocation must remain unchanged.



The appointment reference is retained during rescheduling.



\### 8.3 Cancellation



When an appointment is cancelled, the application records:



\- Cancellation timestamp.

\- Cancellation source.

\- User responsible, where applicable.

\- Optional cancellation reason.

\- Status history.



The active SlotAllocation is removed to release the slot.



The appointment's timeSlotId is retained as its last scheduled slot. This allows historical reports to identify the clinic, doctor and appointment date even after cancellation.



\## 9. Appointment reporting



The schema supports appointment activity, clinic activity, cancellation reporting and service-demand reporting.



The confirmedAt field provides an important distinction between appointments that were genuinely booked and temporary Pending holds.



For reporting purposes, an appointment is considered booked if it reached Confirmed at least once.



The reporting logic should therefore include appointments with a non-null confirmedAt, including appointments whose current status is Rescheduled, Cancelled or Completed.



Expired Pending holds have no confirmedAt value and must be excluded.



Rescheduling retains the appointment reference, so a rescheduled appointment is counted once rather than as a new booking.



\### 9.1 Cancellation source



CancellationSource distinguishes:



\- PATIENT: cancellation initiated by the patient.

\- CLINIC: cancellation initiated by clinic staff, an administrator or a clinic-related operational action.



cancelledByUserId records the actual user responsible when there is one. System-generated expiry events may have no user actor.



\### 9.2 Historical booking information



Appointment.serviceNameSnapshot and feeSnapshot preserve booking-time details.



The lastTimeSlot relationship preserves the last scheduled time slot for reporting, even after cancellation.



These fields support historical reporting without requiring old service prices or names to be reconstructed from current records.



\## 10. Indexing strategy



Indexes are provided for frequently used search, relationship and reporting fields.



| Model | Indexed fields | Purpose |

|---|---|---|

| User | roleId, isActive | Filter users by role and activation status. |

| User | isActive, createdAt | User activity and registration reporting. |

| Patient | fullName, mobileNumber | Patient search. |

| Doctor | fullName | Doctor name search. |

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

| SupportRequest | clinicId, status | Clinic support queues. |

| SupportRequest | status, createdAt | Support dashboard queries. |

| UserSession | userId, revokedAt, expiresAt | Active session checks. |

| AuditLog | action, createdAt | Security event reporting. |

| AuditLog | recordType, recordId | Record-related audit searches. |



Indexes should be reviewed against actual query patterns and execution plans. Additional indexes should only be introduced when they provide a measurable benefit, as indexes also increase storage and write overhead.



\## 11. Security and privacy considerations



The database design supports several security and privacy requirements.



\### 11.1 Account security



\- Passwords are represented by passwordHash, not plaintext password fields.

\- AccountToken stores token hashes rather than raw verification or reset tokens.

\- UserSession stores hashed session tokens and supports expiry and revocation.

\- User contains failed-login and temporary-lockout fields.

\- Role is stored separately and linked to each user.



Password hashing, token generation, token expiry enforcement, rate limiting and session rotation must be implemented by the application.



\### 11.2 Access control



The application must enforce role-based access control and record ownership checks.



ReceptionistClinic provides the database relationship used to determine which clinics a receptionist is assigned to.



A receptionist must not access another clinic's schedules or support queue solely by changing a request identifier.



The application must verify the user's role and active clinic assignment on every relevant operation.



\### 11.3 Medical information



ConsultationNote stores clinical information separately from ordinary appointment and support information.



Access must be restricted to authorised users according to the requirements. Receptionists must not receive access to consultation notes merely because they are assigned to a clinic.



Notifications must not contain sensitive medical details.



\### 11.4 Audit logging



AuditLog supports recording relevant account and record events, including successful and failed login attempts.



Audit records should include the actor where available, action, record type, record identifier, IP address where appropriate and timestamp.



Passwords, raw tokens and medical-note contents must not be written into audit logs.



The application should not provide ordinary users with the ability to modify or delete audit records.



\### 11.5 Privacy consent and retention



PrivacyNotice stores notice versions, while PrivacyConsent records user acceptance.



The proposed seven-year retention period in the non-functional requirements is a project assumption, not a statement that every record is legally required to be retained for seven years.



Retention, anonymisation and erasure must follow the approved project policy and applicable legal requirements.



\## 12. Application-level integrity rules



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



\## 13. Design assumptions and limitations



The design reflects the current requirements supplied for the ChronoCare project. Some business decisions remain subject to team approval.



1\. Each user has one primary role.

2\. Doctors may work at multiple clinics.

3\. Receptionists may be assigned to multiple clinics.

4\. Pending is a temporary booking hold, not an approval workflow.

5\. A completed booking becomes Confirmed immediately.

6\. Patients may reschedule with the same doctor, subject to the agreed booking rules.

7\. Online payment is outside the current scope.

8\. Video consultation meeting links are managed by the clinic.

9\. Historical appointment records are retained rather than deleted.

10\. The proposed seven-year retention period remains subject to approval.

11\. The application stores timestamps in UTC and displays them using Asia/Colombo.

12\. The database does not independently enforce every cross-record business rule. Application validation and transactions are required.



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

The seed dataset was created for development and verification purposes. Successful seeding confirms that the test records were inserted; it does not independently verify application workflows or business rules.\## 15. Conclusion



The ChronoCare database design separates core business entities, uses junction tables for many-to-many relationships, and applies primary keys, foreign keys, unique constraints and indexes.



The design supports the main scheduling, booking, reporting, support, security and privacy requirements. It also identifies business rules that must be enforced through application logic and database transactions rather than relying on the schema alone.



The Prisma schema has been validated, Prisma Client generated, a fresh database migration successfully applied and the development seed script successfully executed. The ERD file has been generated and awaits visual review. Remaining activities include final documentation review, feature-owner confirmation and application-level integration testing against the agreed requirements.



\---



\## References



\### Project requirements



The database design is based on the ChronoCare project requirements and decisions maintained by the project team:



\- CC-2 â€“ User and role requirements.

\- CC-3 â€“ Booking, rescheduling, cancellation and doctor availability.

\- CC-6 â€“ Administration and reporting requirements.

\- CC-9 â€“ Security and privacy requirements.

\- CC-10 â€“ Non-functional requirements.

\- CC-11 â€“ Assumptions and clarification decisions.



\### Technical documentation



\- Prisma. \*Prisma Schema Reference\*. https://www.prisma.io/docs/orm/reference/prisma-schema-reference

\- Prisma. \*Database Migrations\*. https://www.prisma.io/docs/orm/prisma-migrate

\- MySQL. \*MySQL 8.0 Reference Manual\*. https://dev.mysql.com/doc/refman/8.0/en/






