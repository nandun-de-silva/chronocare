# 3. Design

| Item | Value |
| --- | --- |
| Jira ticket | CC-47 Write Chapter 3: Design |
| Owner | Ruksha |
| Reviewer | Hiruni |
| Built from | CC-25 architecture, CC-26 database, CC-27 class diagram, CC-13 use case diagram, CC-84 activity diagrams, CC-74, CC-76, CC-28, CC-29 and CC-81 use cases, sequence diagrams and wireframes, CC-30 security design, CC-75 API design, CC-77 style guide, CC-85 component diagram |
| Report template | Group report template, Chapter 3 (sections 3.1 to 3.4) |

Every figure below is a file in the repository (`docs/design/`). Each section names the document it summarises, so a reader can find the full detail there.

---

## 3.1 Introduction

This chapter explains how ChronoCare is designed and why. Chapter 2 set out what the system must do: the functional requirements (CC-2 to CC-6), the non-functional requirements (CC-10), the hidden and security requirements (CC-9) and the assumptions agreed with the team (CC-11). This chapter shows how the design meets them.

The design was produced in Sprints 1 and 2. Each design document was its own Jira ticket with an owner and a reviewer, and was merged into the `develop` branch only after a pull request was approved and the automated checks passed. The design was then used to build the features from Sprint 2 onwards, so it is a working reference for the team and not only a report artefact.

The chapter is in three parts:

- **3.2 Design process:** the architecture, how the components communicate, and the UML models (use case, class, entity relationship, activity and sequence diagrams).
- **3.3 Design techniques:** how the database was normalised, the security measures and disaster recovery.
- **3.4 Wireframes:** the screen designs and the style guide they follow.

Three ideas run through the whole design:

1. **The server decides.** Every rule (who may do what, whether a slot is free) is checked by the API. The browser only shows or hides things (CC-9 SEC-AC-01).
2. **Nothing is half-saved.** A booking, a cancellation or an account change is saved in one database transaction with its history and audit rows, or not at all (CC-10 NFR-AVL-02).
3. **Separation of concerns.** The website, the API and the database are separate, and inside the API each layer has one job (CC-10 NFR-MNT-03).

---

## 3.2 Design Process

### 3.2.1 Architectural Design

*Source: CC-25 `docs/design/architecture.md`; CC-85 `docs/design/component-diagram.md`.*

ChronoCare is a **three-tier web application** (Figure 3.1):

| Tier | Technology | Responsibility |
| --- | --- | --- |
| Presentation | React 19 single-page app, built with Vite and styled with Tailwind | Screens and forms for every actor. It calls the API and holds no business rules and no secrets. |
| Application | Node.js with Express 5, Zod (input validation) and Helmet (security headers) | The REST API under `/api`. It checks who the user is and what they may do, applies every business rule, sends emails and runs scheduled jobs. |
| Data | MySQL 8 through the Prisma ORM | Stores all data in 32 tables, with unique keys and foreign keys. |

![Figure 3.1: ChronoCare three-tier architecture](../design/architecture-overview.png)

*Figure 3.1: Three-tier architecture (CC-25).*

The browser talks to the API over HTTPS with JSON. The user's session is a signed token in an `HttpOnly` cookie, so page scripts cannot read it. The browser never connects to the database. Emails go through an SMTP service; in development every email is caught by Mailpit, so nothing reaches real people.

**Inside the API: layers.** A request passes through six layers, each with one job (Figure 3.2):

| # | Layer | Job |
| --- | --- | --- |
| 1 | App setup | Security headers, CORS, body size limit, rate limits, and the cross-site request forgery (CSRF) check on every request that changes data |
| 2 | Routes | Match the URL and attach the guards |
| 3 | Middleware | `requireAuth` loads the session and the user from the database; `requireRole` checks the role |
| 4 | Controllers | Validate the request with Zod, call one service, send the HTTP answer |
| 5 | Services | The business rules, inside database transactions |
| 6 | Data access | The one Prisma client, which sends every value as a parameter |

![Figure 3.2: Back-end layers](../design/architecture-layers.png)

*Figure 3.2: Layers inside the API (CC-25).*

A controller never talks to the database, and a service never reads the HTTP request. This is what makes the services easy to test with Jest without starting a server (CC-10 NFR-MNT-02).

**Alternatives compared.** The team compared the options before choosing (CC-25 section 7):

| Decision | Options compared | Choice and main reason |
| --- | --- | --- |
| Overall structure | Modular monolith, microservices, serverless functions | **Modular monolith.** One codebase that every student can run, and a booking stays in one database transaction. Microservices would need distributed transactions to stop double booking, which is far beyond a 5-person, 6-sprint project. |
| Back end | Layered REST API, MVC with server-rendered pages, logic in the routes | **Layered REST API.** It is the only option that meets both parts of NFR-MNT-03 (separate front end, separate layers). |
| Front end | React single-page app, server-rendered pages, Next.js | **React with Vite.** It keeps the website a pure client of the documented API. Next.js's main benefit, search-engine visibility, does not matter for screens that are mostly behind a login. |
| Data | MySQL (relational), MongoDB (document) | **MySQL with Prisma.** Many related records, unique keys and transactions stop double booking, and the design can be normalised to 3NF. |

**Component diagram.** Figure 3.3 shows the same structure as UML components: the website's Pages, Auth context and API client; the API's routes and middleware; one component per feature (Auth, Booking, Availability, Search and profile, Support, Notification, Admin and reports); scheduled jobs; data access; MySQL; and the email service. The interfaces between them are the REST API, Prisma's query API, SQL and SMTP (CC-85).

![Figure 3.3: UML component diagram](../design/component-diagram.png)

*Figure 3.3: Component diagram (CC-85).*

**Deployment.** In development each laptop runs the website on port 5173, the API on port 4000 and MySQL on port 3306 (port 5000 is reserved by Windows on some laptops). GitHub holds the code, and GitHub Actions runs the format, lint, test and build checks on every pull request. The demo version is planned as one server behind HTTPS, which is expected to be enough for 500 users at once (CC-11 AS-30); the Sprint 5 load test will confirm this (Figure 3.4).

![Figure 3.4: Deployment view](../design/architecture-deployment.png)

*Figure 3.4: Deployment (CC-25).*

#### Component Communication and Separation of Concerns

*Sources: CC-75 `docs/design/api.md`; CC-85 component diagram; CC-25 section 4.*

**Separation of concerns** means each part of the system has one job and talks to the others only through a defined interface (Sommerville, 2016). In ChronoCare this is achieved at three levels:

1. **Website and API are separate applications.** The React website talks to the server only through the REST API. It never connects to the database, and it calls the API through one module (`client/src/api/client.js`), which sends the session cookie and the CSRF header.
2. **Layers inside the API.** Routes, middleware, controllers, services and data access each have one job (Figure 3.2). Only services use the Prisma client, and only Prisma talks to MySQL, so no feature writes SQL or opens its own connection.
3. **Feature components.** Each feature (auth, booking, availability, search, support, notifications, admin) has its own route, controller and service files, so a change to one feature does not reach into another.

**The REST API (CC-75).** The API is the contract between the website and the server. It follows REST conventions: resource URLs under `/api` (for example `/api/appointments`, `/api/admin/doctors`), standard HTTP methods (`GET` to read, `POST` to create or run an action, `PATCH` to change part of a record, `PUT` to replace a list), JSON bodies, and standard status codes: `400` for invalid input, `401` when not logged in, `403` for the wrong role, `404` for a record that does not exist or belongs to someone else, `409` for a conflict such as a taken slot, and `429` for too many requests. Every error has the same shape, `{ "error": { "code", "message", "fields" } }`, so the website can show the message under the right field.

**Other communication paths.**

| From | To | How | Rule |
| --- | --- | --- | --- |
| Website | API | HTTPS, JSON, session cookie | Every request that changes data passes the CSRF check |
| Services | MySQL | Prisma query API, parameterised | Changes that belong together run in one transaction |
| Notification service | Email service | SMTP | Only after the database commit; a failure is recorded, never undoes the change |
| Scheduled jobs | Services | Function calls inside the API process | Jobs reuse the feature services, so they follow the same rules as the API |

### 3.2.2 Use Case Diagram

*Source: CC-13 `docs/design/CC-13-use-case-diagram.md`.*

The use case diagram (Figure 3.5) shows what each actor can do. There are six actors:

| Actor | Role in the system |
| --- | --- |
| Visitor | Not logged in: searches doctors and services, views profiles, registers |
| Patient | A specialised Visitor (UML generalisation): books, reschedules and cancels appointments, manages their profile, sends support requests |
| Doctor | Manages their availability and sees their appointments |
| Receptionist | Helps patients at the desk: finds patient records, makes reception bookings, sees the clinic's day schedule |
| Administrator | Manages user accounts, doctors, services, clinics and schedules, and runs reports |
| Email Service | An outside system that delivers email notifications |

![Figure 3.5: ChronoCare use case diagram](../design/use-case-diagram.png)

*Figure 3.5: Use case diagram (CC-13). Close-ups of each area are in `docs/design/use-case-diagram-*.png`.*

The use cases are grouped in six areas: Accounts and security, Search and profiles, Appointments, Support requests, Administration and reports, and Email notifications and reception. The diagram uses three UML relationships:

- **«include»** for behaviour that always happens: booking an appointment includes logging in and checking availability, and rescheduling and reception bookings include checking availability.
- **«extend»** for behaviour that happens only in some cases: sending an email notification extends booking, rescheduling and cancelling.
- **Generalisation** between actors: a Patient can do everything a Visitor can.

Paying online and downloading a calendar file are not on the diagram, because both are "Won't have" in the MoSCoW priorities (CC-12).

Each use case has a written narrative in the CC-77 template: main flow, alternative flows and the requirements it covers. The narratives are in `docs/design/use-cases/` (authentication CC-74, booking CC-76, search CC-28, administration CC-29, support CC-81).

### 3.2.3 Class Diagram

*Source: CC-27 `docs/design/CC-27-class-diagram.md`.*

The class diagram (Figure 3.6) shows the object-oriented structure of ChronoCare.

![Figure 3.6: UML class diagram](../design/class-diagram.jpeg)

*Figure 3.6: Class diagram (CC-27).*

- **User** is an abstract class with the attributes every account shares (name, email, password hash, role, active flag) and the behaviour every user has (log in, log out, update profile). **Patient**, **Doctor**, **Receptionist** and **Administrator** inherit from it.
- **Appointment** is the centre of the model. It belongs to one patient and one time slot, and its status is one of five values from the **AppointmentStatus** enumeration: Pending, Confirmed, Rescheduled, Cancelled, Completed.
- A **Doctor** works in **Sessions**; each session is divided into bookable **TimeSlots**.
- **SlotAllocation** links an appointment to the slot it currently holds. A slot can have at most one active allocation: this is how the model stops double booking.
- **Notification** records the messages an appointment generates.

**Class diagram and database.** The class diagram is a conceptual model; the database (3.2.4) is the physical design. They differ on purpose in a few places, and the CC-27 document lists them:

- Inheritance from User is not a separate table per role. In the database, every account is one `User` row, and patients and doctors have an extra profile row (`Patient`, `Doctor`) linked one-to-one.
- The class `DoctorAvailability` is implemented as weekly `ScheduleTemplate` rows plus `AvailabilityBlock` rows for leave.
- A no-show is not a sixth appointment status; arrival is recorded separately (`PatientArrival`).

### 3.2.4 Entity Relationship Diagram

*Source: CC-26 `docs/design/database-design.md`, `docs/design/erd.png`, `server/prisma/schema.prisma`.*

The entity relationship diagram (Figure 3.7) shows the 32 tables, their keys and how they are related.

![Figure 3.7: Entity relationship diagram](../design/erd.png)

*Figure 3.7: Entity relationship diagram (CC-26).*

The tables are grouped by area:

| Area | Tables |
| --- | --- |
| Users and roles | Role, User, Patient |
| Doctors and clinics | Doctor, Specialisation, Clinic, DoctorClinic, ReceptionistClinic, ClinicOpeningHour |
| Services | Service, DoctorService, ConsultationType, DoctorConsultationType |
| Scheduling | ScheduleTemplate, Session, TimeSlot, AvailabilityBlock |
| Appointments | Appointment, SlotAllocation, AppointmentStatusHistory, PatientArrival, ConsultationNote, Feedback |
| Notifications and support | Notification, SupportRequest, SupportReply, FaqEntry |
| Security, audit and privacy | UserSession, AccountToken, AuditLog, PrivacyNotice, PrivacyConsent |

The main relationships are:

- A user has one role; a user has at most one patient profile and at most one doctor profile (1 : 0..1).
- Doctors and clinics, doctors and services, doctors and consultation types, and receptionists and clinics are many-to-many, each through a junction table with a composite unique key.
- A clinic and a doctor have many sessions; a session has many time slots.
- An appointment has at most one active slot allocation, and many status history rows.

How the tables were derived is explained in 3.3.1.

### 3.2.5 Activity Diagram

*Source: CC-84 `docs/design/activity/activity-diagrams.md`.*

Activity diagrams show the order of the steps in a workflow and who does each step. The team modelled the three main appointment workflows: booking, rescheduling and cancelling. Each diagram has three swimlanes: the Patient, the ChronoCare System and the Email Service. Decision diamonds show where the system checks a rule, and fork and join bars show steps that happen at the same time.

**Book an appointment (Figure 3.8).** The patient searches for a doctor and chooses a free slot. The system checks that the patient is logged in with a verified email address; if not, the patient logs in or registers first. The system holds the slot for 10 minutes with the status Pending and shows a booking summary. When the patient confirms, the system checks that the hold has not expired and that the booking is still allowed (slot free, not in the past, no overlapping booking, doctor, service and clinic active, inside the doctor's sessions). If a check fails, the reason is shown and nothing is saved. If it passes, the appointment becomes Confirmed with a unique reference number, and in parallel the patient sees the confirmation, the patient and doctor get in-app notifications, and the patient gets an email without medical details.

![Figure 3.8: Activity diagram, book an appointment](../design/activity/book-appointment.png)

*Figure 3.8: Book an appointment (CC-84).*

**Reschedule an appointment (Figure 3.9).** Online changes are allowed only more than 2 hours before the start; inside that time the patient is shown the clinic's phone number. The patient chooses a new free slot with the same doctor. The system secures the new slot first and only then releases the old one, so a failure leaves the original appointment unchanged. The appointment keeps its reference number and its status becomes Rescheduled.

![Figure 3.9: Activity diagram, reschedule an appointment](../design/activity/reschedule-appointment.png)

*Figure 3.9: Reschedule an appointment (CC-84).*

**Cancel an appointment (Figure 3.10).** The same 2-hour limit applies. The system asks the patient to confirm and offers a short list of reasons. The status becomes Cancelled, the system records who cancelled and why, and the slot is freed straight away so someone else can book it.

![Figure 3.10: Activity diagram, cancel an appointment](../design/activity/cancel-appointment.png)

*Figure 3.10: Cancel an appointment (CC-84).*

Every branch in the three diagrams is traced to a requirement in the CC-84 document (for example the double-booking check to CC-3 FR-BOOK-05).

Three design assumptions from CC-84 are still to be confirmed by the team: the 10-minute hold starts when the booking summary is shown, a patient who logs in or verifies their email returns to the same slot, and the patient's confirmation in the cancel diagram is a separate step from the 2-hour check.

### 3.2.6 Sequence Diagram

*Sources: CC-74 `use-cases/auth.md`, CC-76 `use-cases/booking.md`, CC-28 `use-cases/search.md`, CC-29 `use-cases/admin.md`, CC-81 `use-cases/support.md`.*

Sequence diagrams show which part of the system talks to which, and in what order, for one scenario. One was drawn for each feature area. All five follow the same layers as the architecture (route and middleware, controller, service, Prisma, MySQL), so they also show that the layering in 3.2.1 is used consistently.

**Log in with lock-out (Figure 3.11).** The first steps are the same for every login: the password is checked against its bcrypt hash. On a wrong password the failed-login counter goes up, and after 5 failures the account is locked for 15 minutes. On success a new session row is created and the cookie is set. The last frame shows how every later request is checked against that session row.

![Figure 3.11: Sequence diagram, log in](../design/use-cases/login-sequence.png)

*Figure 3.11: Log in with session issue and failed-login lock-out (CC-74).*

**Book an appointment (Figure 3.12).** The hold and the confirmation are each one transaction. The unique key on the slot allocation means that if two patients choose the same slot at the same moment, only one hold is saved and the other patient is told the slot is taken. The confirmation email is sent after the commit, so a failed email never undoes a booking.

![Figure 3.12: Sequence diagram, booking](../design/use-cases/booking-sequence.png)

*Figure 3.12: Booking (CC-76).*

**Search with filters and choose a free slot (Figure 3.13).** A visitor searches doctors by name, specialisation, clinic, service, consultation type and date range, opens a profile with its free slots, and is handed over to booking.

![Figure 3.13: Sequence diagram, search](../design/use-cases/search-sequence.png)

*Figure 3.13: Search with filters and choose a free slot (CC-28).*

**Deactivate a doctor with future appointments (Figure 3.14).** Before a doctor is deactivated, every future appointment is reassigned to a free doctor with the same specialisation or cancelled, each as its own transaction with its history, audit and notification rows. The deactivation itself locks the doctor's row (`FOR UPDATE`) and checks again. The shared locks prevent a booking or confirmation transaction from overlapping a deactivation. If a booking obtains its locks first, it can save a pending hold before the deactivation proceeds. However, that hold cannot be confirmed after the doctor, clinic or service has been deactivated. If deactivation obtains its lock first, a new booking waits and is refused after the inactive status is detected (CC-92). The doctor's open sessions end in the same transaction.

![Figure 3.14: Sequence diagram, deactivate a doctor](../design/use-cases/admin-deactivate-doctor-sequence.png)

*Figure 3.14: Deactivate a doctor with future appointments (CC-29).*

**Support request, staff reply and notification (Figure 3.15).** The request and the reply are each saved with an audit row in one transaction. A receptionist sees only requests for their own clinics: a request from another clinic answers "not found", so its existence is not revealed.

![Figure 3.15: Sequence diagram, support request](../design/use-cases/support-sequence.png)

*Figure 3.15: Support request, staff reply and notification (CC-81).*

---

## 3.3 Design Techniques

### 3.3.1 Database Design

*Source: CC-26 `docs/design/database-design.md` sections 6 to 10.*

**Normalisation.** The tables were derived by normalisation (Connolly and Begg, 2015). The starting point was one wide booking record, the way a clinic might keep bookings in a spreadsheet: appointment reference, patient details, doctor details with a list of the doctor's clinics, clinic, slot, service, consultation type, fee, status and a list of status changes. This record has the three classic anomalies:

- **Update:** if a patient changes their mobile number, every one of their bookings must be changed.
- **Insert:** a new doctor cannot be stored until someone books with them.
- **Delete:** deleting a doctor's only booking loses the doctor's details.

| Step | Rule | What was done |
| --- | --- | --- |
| 1NF | One value per field, no repeating groups | The list of the doctor's clinics and the list of status changes were moved into their own tables (DOCTOR_CLINIC, STATUS_CHANGE). |
| 2NF | Every non-key field depends on the whole key | In DOCTOR_CLINIC the doctor's name depended on the doctor only and the clinic's city on the clinic only, so DOCTOR and CLINIC became tables and DOCTOR_CLINIC kept only the link. |
| 3NF | No non-key field depends on another non-key field | Facts that depended on the booking only through another field were moved out: PATIENT, TIME_SLOT, SERVICE, SPECIALISATION and CONSULTATION_TYPE. |

The result is in 3NF, and each anomaly is gone: a patient's mobile number is stored once, a doctor can exist with no bookings, and cancelling a booking loses no doctor data.

**One deliberate exception.** Each appointment keeps a copy of the service name and fee at the time of booking (`serviceNameSnapshot`, `feeSnapshot`). Strictly, the fee depends on the service, not the appointment, but the price the patient was told is a historical fact: if the service is renamed or its fee changes later, past appointments and reports must not change. This is a recorded design decision, not accidental duplication.

**From 3NF to the schema.** Every table uses a surrogate auto-increment `id` as its primary key, because natural keys can change (a patient changes their email) and are long to repeat in foreign keys. The natural keys are still protected by unique constraints, for example `User.email`, `Doctor.slmcNumber`, `Patient.nicNumber`, `Appointment.reference` and `Service.name`.

**Integrity rules in the database.**

- **No double booking.** `SlotAllocation.timeSlotId` is unique, so two active bookings of the same slot are impossible even when two requests arrive at the same moment (CC-3 FR-BOOK-05). This was proven against a real MySQL database by an automated integration test in CI (CC-88).
- **Nothing important is deleted.** Foreign keys use `onDelete: Restrict`, and doctors, clinics and services are **deactivated** instead of deleted, so history and reports stay complete.
- **Indexes** support the common queries: active doctors by specialisation, time slots by start time, appointments by status and date for reports, and active sessions by user (CC-26 section 10).

### 3.3.2 Security Measures

*Source: CC-30 `docs/design/security-design.md`.*

The security design follows six principles: deny by default, the server decides, defence in depth, least privilege, secure by default, and nothing secret in Git or sensitive in logs. The main measures are:

| Area | Measure | Requirement |
| --- | --- | --- |
| Passwords | At least 15 characters, no composition rules, and a check against a list of over 100,000 breached passwords, as recommended by NIST SP 800-63B-4 (Temoshok et al., 2025). Stored only as a bcrypt hash with cost 12 (OWASP Foundation, n.d.d). | SEC-PW-01 to 03 |
| Login | 5 wrong passwords in a row lock the account for 15 minutes and the owner is emailed; login is rate-limited per IP address; a wrong email, a wrong password and a locked account all get the same answer, with the same response time | SEC-PW-04 to 06 |
| Sessions | At login the server creates a random session token and stores only its SHA-256 hash in a `UserSession` row. The `HttpOnly`, `SameSite=Lax` cookie holds a signed token with the session ID only (no role), and the row is checked on every request: idle for 30 minutes or older than 8 hours ends it. Logging out, a password reset, a role change or a deactivation revokes the row at once (OWASP Foundation, n.d.e). | SEC-SES-01 to 04, SEC-AC-04 |
| Access control | Every protected route uses `requireAuth` and `requireRole`; services filter every query by the user's own patient, doctor or clinic IDs; another person's record answers "not found". An automated test fails the build if any route is left unprotected (OWASP Foundation, n.d.b). | SEC-AC-01 to 03 |
| Links in emails | Verification, password-reset and account-setup links are random, single use, short-lived (24 hours, 30 minutes, 72 hours) and stored only as a SHA-256 hash | SEC-ID-01 to 05 |
| Input and browser | Zod validates every request body; Prisma sends values as parameters (no SQL injection); React escapes output; Helmet sets security headers; CORS allows only the ChronoCare website; a CSRF origin check runs on every request that changes data | SEC-IN-01 to 05 |
| Audit log | Logins, failures, lock-outs, role changes and administrative changes are written to an append-only audit log in the same transaction as the change; passwords, tokens and medical details are never logged | SEC-LOG-01 to 04 |
| Administrator second factor | An authenticator app (TOTP, RFC 6238) with single-use recovery codes, chosen over email codes because a code sent to the mailbox is not independent of the password (M'Raihi et al., 2011; Temoshok et al., 2025). Planned for Sprint 4. | SEC-AC-05 |

The design was checked against the OWASP Top 10 (OWASP Foundation, 2021): each risk category is matched to the controls that answer it, usually more than one (defence in depth), and server-side request forgery (A10) does not apply because the API makes no requests to user-supplied addresses (CC-30 section 11). For example, broken access control (A01) is answered by `requireAuth`, `requireRole`, the ownership filter, "not found" for other users' records, the route safety test in CI and an audit entry for every refused request.

### 3.3.3 Disaster Recovery Mechanism

*Sources: CC-10 NFR-AVL-01 to 04; CC-30 section 6; CC-25 section 6.*

The recovery targets come from the non-functional requirements: the database is backed up **daily**, and after a failure the system is restored from the latest backup **within 4 hours**, losing at most one day's data (NFR-AVL-03).

| Measure | Design |
| --- | --- |
| Backups | A daily `mysqldump` of the production database, encrypted (AES-256) before it leaves the server. The key is not stored with the backups. Only the back-end lead and one named deputy can read the backup store. |
| Retention | Daily backups are kept for 30 days and then deleted automatically. |
| Manifest | Each backup has a manifest: backup time, database migration version, row count per table and a SHA-256 checksum of the encrypted file. |
| Restore testing | Before release and then monthly, a backup is restored into a separate test database. The test passes only if the checksum and row counts match the manifest, the app starts and the smoke tests (log in, list appointments) pass. Each test is recorded with its date and result. |
| Keeping the audit history | Before a restore, audit rows written after the backup are exported if the live database can still be read, and imported again afterwards, so the history up to the failure is kept. |
| No half-finished changes | Every booking, reschedule and cancellation is one transaction, so a crash mid-way leaves either the whole change or nothing (NFR-AVL-02). |
| Email failure | If the email service is down, bookings still work: emails are sent after the commit and a failed one is recorded as Failed (NFR-AVL-04, CC-4 FR-NOT-10). |
| Secrets | Secrets are kept outside Git (in `server/.env` in development and in the host's secret settings in production), with one offline copy, so a lost server does not mean lost keys. |

Backups and the restore test are built with the production hosting in Sprint 5.

---

## 3.4 Wireframes

*Sources: CC-77 `docs/design/style-guide.md`; wireframes in `docs/design/wireframes/`.*

**Style guide.** Every screen uses the same layout, colours, buttons and wording for the same actions (CC-10 NFR-USE-04). The CC-77 style guide is the single source for these rules:

- **Colours:** the brand colour `#0F6E8C` for the header, primary buttons and links, dark slate text on a light background, and red only for errors and the danger button. Every text and background pair was checked for a contrast ratio of at least 4.5:1 (NFR-ACC-03).
- **Components:** primary, secondary and danger buttons; form fields with a visible label, a "(required)" marker and the error message under the field; success, error and warning messages; and coloured badges for the five appointment statuses (CC-3 FR-STAT-01).
- **Wording:** short, plain sentences and the same words for the same action everywhere (NFR-USE-05).
- **Accessibility:** every field has a label, everything can be used with the keyboard, and colour is never the only signal (NFR-ACC-01 to 03).
- **Screen sizes:** every screen is designed for a phone (360 px) and a desktop (1280 px); the tablet size is checked when the screen is built (NFR-RESP-01).

**Three fidelity levels.** Every screen was drawn at three levels with the same layout, using one shared draw.io template:

| Level | Purpose | Look |
| --- | --- | --- |
| Low | Agree the layout and the flow between screens | Black-and-white sketch style |
| Mid | Agree the content: labels, fields, buttons and messages | Grey boxes with real words and example data |
| High | Show the final look before coding | Real colours, fonts, badges and messages from the style guide |

**Screens.**

| Area | Screens | Folder |
| --- | --- | --- |
| Accounts (CC-74) | Register, Check your email, Email verified, Log in, Forgot password, New password, Set up account, User accounts, Edit user, Audit log, Close account | `wireframes/auth/` |
| Booking (CC-76) | Availability calendar, Booking summary, Booking confirmation, Reschedule, Cancel, Doctor dashboard | `wireframes/booking/` |
| Search and profiles (CC-28) | Find a doctor, Search results, No results, Doctor profile, Patient dashboard, My profile | `wireframes/search/` |
| Support and reception (CC-81) | Support request form, Support requests, Notifications, Reception day view | `wireframes/support/` |

Figures 3.16 to 3.19 show one screen from each area at all three levels.

![Figure 3.16: Log in wireframe](../design/wireframes/auth/log-in.png)

*Figure 3.16: Log in, low, mid and high fidelity, mobile and desktop (CC-74).*

![Figure 3.17: Booking summary wireframe](../design/wireframes/booking/booking-summary.png)

*Figure 3.17: Booking summary (CC-76).*

![Figure 3.18: Doctor profile wireframe](../design/wireframes/search/doctor-profile.png)

*Figure 3.18: Doctor profile with free slots (CC-28).*

![Figure 3.19: Support request form wireframe](../design/wireframes/support/support-request-form.png)

*Figure 3.19: Support request form (CC-81).*

**From wireframe to screen.** The wireframes were used directly when the screens were built. For example, the User accounts screen shows a table on a desktop and one card per user on a phone, exactly as in the wireframe (CC-40), and the Set up account screen shows the name, role and email read-only before the new user chooses a password (CC-74 `set-up-account.png`).

**Chapter summary.** The design meets the requirements in Chapter 2 in a way the team can build and test in six sprints. A three-tier, layered architecture keeps the website, the API and the database separate (NFR-MNT-03). The UML models describe the system from the user's view (use cases and activities), the structure (classes and tables) and the behaviour over time (sequences). The database is normalised to 3NF, with one recorded exception, and its unique keys and transactions make double booking and half-finished changes impossible. The security design applies recognised guidance (NIST and OWASP) and is checked on the server for every request. The wireframes and the style guide give every screen the same look and behaviour. Chapter 4 describes how this design was implemented.

---

## References

Harvard style, in alphabetical order.

- Connolly, T. and Begg, C. (2015) *Database Systems: A Practical Approach to Design, Implementation, and Management*. 6th edn. Harlow: Pearson.
- M'Raihi, D., Machani, S., Pei, M. and Rydell, J. (2011) *TOTP: Time-Based One-Time Password Algorithm*. RFC 6238. Internet Engineering Task Force. Available at: https://www.rfc-editor.org/rfc/rfc6238 (Accessed: 10 November 2026).
- OWASP Foundation (2021) *OWASP Top 10: 2021*. Available at: https://owasp.org/Top10/ (Accessed: 10 November 2026).
- OWASP Foundation (n.d.b) *Authorization Cheat Sheet*. Available at: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html (Accessed: 10 November 2026).
- OWASP Foundation (n.d.d) *Password Storage Cheat Sheet*. Available at: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html (Accessed: 10 November 2026).
- OWASP Foundation (n.d.e) *Session Management Cheat Sheet*. Available at: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html (Accessed: 10 November 2026).
- Sommerville, I. (2016) *Software Engineering*. 10th edn. Boston: Pearson.
- Temoshok, D. et al. (2025) *Digital Identity Guidelines: Authentication and Authenticator Management*. NIST Special Publication 800-63B-4. Gaithersburg, MD: National Institute of Standards and Technology. Available at: https://pages.nist.gov/800-63-4/sp800-63b.html (Accessed: 10 November 2026).

The OWASP cheat sheet labels (n.d.b, n.d.d, n.d.e) are the same as in the CC-30 security design, so the two documents can share one reference list in the final report.
