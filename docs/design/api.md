# ChronoCare — CC-75 API Design

**Jira ticket:** CC-75 — API Design
**Project:** ChronoCare
**Status:** Final candidate — pending technical review and approval
**Backend:** Node.js, Express and Prisma ORM 6.x
**Database:** MySQL 8
**Frontend:** React
**API base path:** `/api`
**Timezone:** `Asia/Colombo` for user input and display; UTC for stored timestamps

---

## 1. Purpose and scope

This document defines the REST API used by the ChronoCare React application to communicate with the Express backend.

It translates the functional requirements in CC-2 to CC-6, non-functional requirements in CC-10, assumptions and decisions in CC-11, MoSCoW priorities in CC-12, database design in CC-26 and security design in CC-30 into a consistent API structure.

The API supports:

- Patient registration, authentication and account management.
- Doctor, service and clinic discovery.
- Doctor availability and appointment booking.
- Appointment rescheduling, cancellation and status management.
- Doctor and receptionist workflows.
- Patient profiles and dashboards.
- Support requests, replies and FAQs.
- In-app notifications.
- Administrator management and reports.
- Security auditing and role-based access control.

Payment processing, video consultations, external route calculation and third-party integrations are outside the current API scope unless separately approved.

### 1.1 Design principles

| Principle | Application |
|---|---|
| RESTful resources | Use resource-based URLs and standard HTTP methods. |
| Deny by default | Every route explicitly declares its access requirements. |
| Server-side authorisation | Check roles, ownership and clinic access on the server. |
| Input validation | Validate request parameters, query strings and bodies. |
| Database consistency | Use Prisma transactions for related database operations. |
| Least privilege | Return only the information needed by the requesting role. |
| Consistent responses | Use common JSON response and error structures. |
| Privacy by design | Restrict consultation notes and sensitive patient information. |
| Traceability | Preserve appointment history and required audit records. |

---

## 2. API conventions

### 2.1 Base URL and versioning

All endpoints use the `/api` prefix.

Example:

`GET /api/appointments`

A separate version prefix is not required for the initial coursework implementation. A future breaking revision may introduce `/api/v2`.

### 2.2 HTTP methods

| Method | Purpose | Example |
|---|---|---|
| GET | Retrieve a resource or collection | `GET /api/doctors` |
| POST | Create a resource or perform an action | `POST /api/appointments` |
| PATCH | Partially update a resource | `PATCH /api/users/me` |
| PUT | Replace a resource or relationship set | `PUT /api/admin/users/:userId/clinics` |
| DELETE | Delete a resource where permitted | Not used for appointment or audit history |

Appointments, appointment history and audit records must not be physically deleted through ordinary API operations.

### 2.3 JSON format and identifiers

Requests and responses use JSON unless a separately approved export feature requires another format.

Property names use camelCase.

Prisma `BigInt` identifiers must be represented as decimal strings in JSON to avoid JavaScript number precision problems.

Money values must be represented as decimal strings rather than floating-point numbers.

Example request:

```json
{
  "timeSlotId": "405",
  "serviceId": "12",
  "consultationTypeId": 1,
  "reason": "Annual vaccination"
}
```

### 2.4 Standard success response

```json
{
  "success": true,
  "data": {
    "id": "123",
    "status": "CONFIRMED"
  }
}
```

Paginated collection responses use:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

### 2.5 Standard error response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please correct the highlighted fields.",
    "fields": {
      "email": "Enter a valid email address."
    }
  }
}
```

The `fields` property is optional.

Responses must not expose stack traces, database errors, internal file paths, passwords, raw tokens or secrets.

### 2.6 HTTP status codes

| Status | Meaning | Typical use |
|---|---|---|
| 200 | OK | Successful retrieval or update |
| 201 | Created | Successful resource creation |
| 204 | No Content | Successful operation without a response body |
| 400 | Bad Request | Invalid request or validation failure |
| 401 | Unauthorized | Missing, invalid or expired authentication |
| 403 | Forbidden | Authenticated user lacks permission |
| 404 | Not Found | Resource does not exist or is outside permitted scope |
| 409 | Conflict | Booking conflict or invalid resource state |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server failure |

Where required by CC-30, resources outside the caller's authorised scope must return `404` rather than reveal their existence through a `403` response.

---

## 3. Authentication and session handling

Authentication endpoints follow the security requirements in CC-30.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a patient account |
| POST | `/api/auth/login` | Public | Authenticate a user |
| POST | `/api/auth/logout` | Authenticated | Revoke the current session |
| GET | `/api/auth/me` | Authenticated | Return current account information |
| POST | `/api/auth/verify-email` | Public, valid token | Verify email address |
| POST | `/api/auth/resend-verification` | Authenticated | Request a verification link |
| POST | `/api/auth/forgot-password` | Public | Request password reset |
| POST | `/api/auth/reset-password` | Public, valid token | Set a new password |
| POST | `/api/auth/setup-account` | Public, valid token | Complete staff or walk-in account setup |
| POST | `/api/auth/change-password` | Authenticated | Change current password |
| POST | `/api/auth/mfa/verify` | Valid MFA challenge | Verify administrator MFA challenge |
| GET | `/api/privacy-notice/current` | Public | Return the current privacy notice (`version`, `content`, `effectiveAt`) shown before registration |

### 3.1 Registration

`POST /api/auth/register`

Public registration creates a Patient account only. The client cannot assign an administrator, doctor or receptionist role.

Example request:

```json
{
  "fullName": "Example Patient",
  "email": "patient@example.com",
  "mobileNumber": "0771234567",
  "nicNumber": "199012345678",
  "password": "a-long-example-passphrase",
  "privacyNoticeVersion": "1.0",
  "privacyConsent": true
}
```

These are the field names used by the implemented schema (`server/src/schemas/register.schema.js`, CC-32):

| Field | Rule |
|---|---|
| `fullName` | Required, 2 to 150 characters |
| `email` | Required, valid email address, stored in lower case |
| `mobileNumber` | Required, Sri Lankan mobile number such as `0771234567` or `+94771234567` |
| `nicNumber` | NIC such as `199012345678` or `901234567V` |
| `passportNumber` | Letters and digits, 6 to 20 characters |
| `password` | Required, 15 to 64 characters, not a known breached password |
| `privacyNoticeVersion` | Required, must match the current notice from `GET /api/privacy-notice/current` |
| `privacyConsent` | Required, must be `true` |
| `preferredContactMethod` | Optional: `EMAIL`, `SMS` or `PHONE` |
| `preferredClinicId`, `preferredConsultationTypeId` | Optional positive whole numbers (the registration screen does not ask for them yet) |

At least one of `nicNumber` or `passportNumber` is required (AS-02: NIC for citizens, passport for non-citizens). Any other field, such as `role`, is refused.

The response is always `202 Accepted` with the same message, whether the account was created or the email, NIC or passport is already registered. If the privacy notice version is out of date, the server returns `409 NOTICE_CHANGED`. Registration is limited to 5 attempts per hour per IP address (`429`).

The server must:

1. Validate and normalise the supplied fields.
2. Validate the email address and mobile number.
3. Check account uniqueness without disclosing whether an email is already registered.
4. Confirm the required privacy notice acknowledgement.
5. Hash the password using the approved password-hashing mechanism.
6. Create the User and Patient records in a database transaction.
7. Record the applicable privacy notice acknowledgement and version.
8. Initiate email verification.
9. Return a safe, generic response.

Duplicate-account handling must not reveal whether an email address belongs to an existing account. Where appropriate, the same response should be returned for existing and newly submitted addresses.

### 3.2 Login and session creation

`POST /api/auth/login`

The server validates credentials, checks account status and creates a server-side session.

The session cookie must use the following settings:

| Setting | Value |
|---|---|
| Name | `cc_session` |
| HttpOnly | Enabled |
| Secure | Enabled in production |
| SameSite | `Lax` |
| Path | `/api` |
| Absolute lifetime | 8 hours |
| Idle timeout | 30 minutes |
| Storage | Server-side session record |

The browser must not store the session token in local storage or URL parameters.

The server must not return the password hash or raw session token in JSON.

A successful login for an administrator subject to MFA must create a restricted pre-authentication challenge. It must not grant normal administrator access until MFA verification succeeds.

### 3.3 Administrator MFA

`POST /api/auth/mfa/verify`

The MFA endpoint accepts a valid, unexpired pre-authentication challenge and the required six-digit verification code.

Example request:

```json
{
  "challengeToken": "example-challenge-token",
  "code": "123456"
}
```

The server must:

- Validate the challenge.
- Validate the verification code.
- Enforce expiry and attempt limits.
- Prevent challenge reuse.
- Complete authentication only after successful verification.
- Create the normal authenticated session after successful verification.
- Return a generic failure response for invalid or expired challenges.

This route is a pre-authentication exception. It must not use ordinary authenticated-session middleware. The verification mechanism must follow the final CC-30 decision and must not be silently replaced with a different MFA mechanism.

### 3.4 Logout

`POST /api/auth/logout`

The server revokes the current server-side session and clears the `cc_session` cookie.

A successful logout returns `204 No Content`.

### 3.5 Current user

`GET /api/auth/me`

Returns only the information required to establish the authenticated account context.

Example:

```json
{
  "success": true,
  "data": {
    "id": "123",
    "fullName": "Example Patient",
    "email": "patient@example.com",
    "role": "PATIENT",
    "emailVerified": true
  }
}
```

The role must be obtained from the current database record, not trusted from a client-supplied value or stale session data.

### 3.6 Authentication and session rules

- Unverified patients cannot create online appointments.
- Staff and walk-in accounts use single-use account setup links.
- Password reset and verification tokens must be single-use and stored securely as hashes.
- Password reset must revoke applicable existing sessions.
- Account deactivation must revoke active sessions.
- Password change must invalidate other sessions according to the security policy.
- Login, MFA and password-reset endpoints must use rate limiting.
- Authentication failure messages must not disclose whether an account exists.
- The server must check session validity and current account status on protected requests.

---

## 4. Doctor, service and clinic discovery

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/doctors` | Public, subject to approved directory access | Search doctors |
| GET | `/api/doctors/:doctorId` | Same as doctor directory | View doctor profile |
| GET | `/api/services` | Public, subject to approved directory access | List services |
| GET | `/api/services/:serviceId` | Same as service directory | View service details |
| GET | `/api/clinics` | Public, subject to approved directory access | List active clinics |
| GET | `/api/doctors/:doctorId/availability` | Directory access rule | View available slots |

Public directory access remains subject to the CC-11 AS-04 decision.

### 4.1 Doctor search

`GET /api/doctors`

Supported query parameters (built in CC-42). All are optional and can be combined; a doctor must match every one given:

| Parameter | Type | Purpose |
|---|---|---|
| name | String | Part of the doctor's name, any letter case. A leading "Dr" or "Dr." is ignored |
| specialisationId | Integer | Filter by specialisation |
| serviceId | Integer | Filter by service |
| clinicId | Integer | Filter by clinic |
| consultationTypeId | Integer | Filter by consultation type |
| availableFrom | `YYYY-MM-DD` | Only doctors with a free slot on or after this Sri Lanka date |
| availableTo | `YYYY-MM-DD` | Only doctors with a free slot on or before this date (not before `availableFrom`) |
| page | Integer | Page number, from 1 (default 1) |
| limit | Integer | Results per page, 1 to 100 (default 20) |

Each result has `id`, `name`, `specialisation`, `clinics`, `consultationTypes`, `fee` (decimal text or `null`) and `nextAvailableSlot` (`null` when there is none). A free slot is active, has no slot allocation and starts in the future. A wrong value answers `400 VALIDATION_ERROR` with a message per field.

`GET /api/services` takes `name`, `specialisationId`, `page` and `limit`. `GET /api/specialisations`, `GET /api/clinics` and `GET /api/consultation-types` return the active items for the drop-down lists. All five routes are public.

Only active, verified doctors associated with active clinics may appear in public directory results.

The API must not expose login credentials, security information, identity documents, internal verification notes or patient information.

The optional name filter and combined filters must follow the final CC-5 priority decisions.

### 4.2 Doctor profile

`GET /api/doctors/:doctorId`

A profile may return:

- Public doctor name.
- Profile description.
- Specialisation.
- Active clinic associations.
- Available services.
- Consultation types.
- Consultation fees.
- Relevant future availability.

Private account and security information must not be included.

### 4.3 Availability

`GET /api/doctors/:doctorId/availability`

Optional query parameters:

- `clinicId`
- `serviceId`
- `consultationTypeId`
- `from`
- `to`
- `page`
- `limit`

Only future bookable slots belonging to valid sessions and active doctor-clinic assignments may be returned.

Availability is informational. A slot can become unavailable after it is displayed. The booking service must revalidate availability during the booking transaction.

---

## 5. Appointment management

Appointments are the core ChronoCare resource. All operations must follow CC-3, CC-11, CC-26 and CC-30.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/appointments` | Patient, Receptionist, Admin | Create an appointment (a patient's booking starts as a 10-minute Pending hold, section 14.5) |
| POST | `/api/appointments/:appointmentId/confirm` | Patient owner | Confirm a Pending hold before it ends (Pending → Confirmed) |
| GET | `/api/appointments` | Patient, Doctor, Receptionist, Admin | List permitted appointments |
| GET | `/api/appointments/:appointmentId` | Patient owner, treating Doctor, assigned Receptionist, Admin | View appointment |
| PATCH | `/api/appointments/:appointmentId/reschedule` | Patient, Receptionist, Admin | Reschedule appointment |
| POST | `/api/appointments/:appointmentId/cancel` | Patient, Receptionist, Admin | Cancel appointment |
| POST | `/api/appointments/:appointmentId/arrived` | Receptionist | Record patient arrival |
| POST | `/api/appointments/:appointmentId/complete` | Treating Doctor (built in CC-62). Reception has its own route (FR-REC-10) | Complete appointment |
| GET | `/api/appointments/:appointmentId/history` | Patient owner, treating Doctor, assigned Receptionist, Admin | View permitted history |

Reception-specific appointment operations use the same underlying appointment service and authorisation rules. They must not be implemented as duplicate business operations.

### 5.1 Create an appointment

`POST /api/appointments`

Example patient request:

```json
{
  "timeSlotId": "405",
  "serviceId": "12",
  "consultationTypeId": 1,
  "reason": "Annual vaccination"
}
```

The authenticated patient identity must be derived from the server-side session. A Patient must not be able to create an appointment for another patient by supplying a different patient ID.

A receptionist may book for a registered patient within the receptionist's assigned clinic scope. The patient identifier is then accepted only after server-side permission and ownership checks.

The server must:

1. Validate the request.
2. Resolve the authenticated actor and permitted patient.
3. Confirm booking eligibility.
4. Confirm the service and consultation type are active.
5. Confirm that the selected service and consultation type are offered by the relevant doctor.
6. Confirm that the slot belongs to a valid session.
7. Resolve the doctor and clinic through the database relationships.
8. Confirm that the doctor-clinic assignment is active.
9. Confirm that the slot is in the future.
10. Check that the slot is not already allocated.
11. Check that the patient has no overlapping active appointment.
12. Create the appointment and slot allocation transactionally.
13. Record the appointment status history.
14. Queue relevant notifications after successful transaction commit.

The database relationship used to derive the appointment's doctor and clinic is:

`Appointment → TimeSlot → Session → DoctorClinic`

The client must not be trusted to supply independent doctor or clinic identifiers when these can be derived from the selected slot.

For a patient's own booking, the appointment is first saved as `PENDING` with its slot allocation (a ten-minute hold, CC-11 AS-17 and AS-33) and the server returns `201 Created`. A second patient choosing the same slot gets `409 SLOT_TAKEN`. The patient then confirms with `POST /api/appointments/:appointmentId/confirm` (section 5.1.1). The full design is in CC-76 (`docs/design/use-cases/booking.md`, UC-12, and `booking-sequence.png`) and section 14.5.

#### 5.1.1 Confirm a pending appointment

`POST /api/appointments/:appointmentId/confirm`

Example request (the reason is optional):

```json
{
  "reason": "Annual vaccination"
}
```

The server changes the appointment to `CONFIRMED` only if all of these are true, in one conditional update:

- the appointment belongs to the patient in the session;
- its status is still `PENDING`;
- it was created less than 10 minutes ago (`createdAt + 10 minutes`).

If the update succeeds, the server records the status history and the notification rows in the same transaction, sends the confirmation emails after the commit, and returns `200 OK` with the confirmed appointment and its reference. If the hold has already ended, it returns `409 HOLD_EXPIRED` and the patient chooses another time. Another patient's appointment returns `404`.

### 5.2 List appointments

`GET /api/appointments`

Supported filters:

- `status`
- `from`
- `to`
- `clinicId`
- `doctorId`
- `patientId`
- `page`
- `limit`

The server must enforce role-specific data scopes:

- Patient: own appointments only.
- Doctor: appointments associated with the authenticated doctor's permitted scope.
- Receptionist: appointments within assigned clinics.
- Administrator: permitted system-wide appointments.

Client-supplied filters must never widen the caller's actual access scope.

### 5.3 Reschedule an appointment

`PATCH /api/appointments/:appointmentId/reschedule`

Example:

```json
{
  "newTimeSlotId": "512",
  "reason": "Patient requested a different time"
}
```

The server must:

1. Retrieve the appointment within the caller's permitted scope.
2. Confirm that its current status allows rescheduling.
3. Enforce the confirmed rescheduling policy.
4. Validate the replacement slot and its doctor-clinic assignment.
5. Check doctor and patient conflicts.
6. Replace the active slot allocation transactionally.
7. Preserve the existing appointment identity.
8. Record the relevant status/history change.
9. Queue notifications after commit.

The replacement slot determines the current doctor and clinic through its session relationship.

As built (CC-48): the two-hour limit (AS-18) applies to patients: inside it the API answers `409 TOO_LATE_TO_CHANGE` with the clinic's phone number in the message. Only Confirmed or Rescheduled appointments that have not started can change (`409 APPOINTMENT_NOT_CHANGEABLE`, `409 APPOINTMENT_STARTED`). The new slot must belong to the same doctor (`409 DIFFERENT_DOCTOR`). The slot allocation row is moved to the new slot in one `UPDATE`, so the unique `timeSlotId` index refuses a slot taken at the same moment (`409 SLOT_TAKEN`) and the appointment keeps its original slot. Another patient's appointment answers `404`. The response is `{ id, reference, status: "Rescheduled", startsAt, endsAt }`.

### 5.4 Cancel an appointment

`POST /api/appointments/:appointmentId/cancel`

Example:

```json
{
  "reason": "Patient requested cancellation"
}
```

The server must:

- Check ownership and role permissions.
- Enforce the confirmed cancellation policy.
- Change the appointment status to `CANCELLED`.
- Record the actor, time and reason in history.
- Release the applicable active slot allocation.
- Queue notifications after the transaction commits.

The appointment and its history must remain available for permitted historical access.

As built (CC-48): the reason is optional for a patient (chosen from a short list, FR-RSC-04) and required for staff (FR-REC-08). The same two-hour, status and ownership rules as 5.3 apply. The response is `{ id, reference, status: "Cancelled" }`. Notifications say who cancelled but never include the reason.

### 5.5 Arrival and completion

`POST /api/appointments/:appointmentId/arrived`

Records the arrival indicator. Arrival is not a separate appointment status.

`POST /api/appointments/:appointmentId/complete`

Changes an eligible appointment to `COMPLETED` and records the actor and timestamp. The treating doctor is the normal actor. Receptionist completion is permitted only if the final requirements and permissions explicitly allow it.

### 5.6 Appointment statuses

The API must use the actual Prisma enum values defined in CC-26.

The current documented workflow includes:

| Status | Meaning |
|---|---|
| PENDING | Ten-minute hold while the patient completes the booking (section 14.5) |
| CONFIRMED | Appointment confirmed |
| RESCHEDULED | Appointment has been rescheduled, if retained as a historical/current enum state |
| CANCELLED | Appointment cancelled |
| COMPLETED | Appointment completed |

The exact allowed status transitions must be enforced by the appointment service. Arrival must remain a separate indicator and must not be introduced as a new appointment status.

The implementation must verify the actual Prisma enum before coding. This table must not be treated as authority to add an enum value that is absent from the approved schema.

### 5.7 Appointment history

Every significant appointment state change must create a history record.

History should identify:

- Appointment.
- Previous status, where applicable.
- New status.
- Actor.
- Timestamp.
- Reason, where supplied and permitted.
- Relevant change description.

History must be append-only through ordinary API operations.

---

## 6. Doctor availability and schedules

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/doctors/me/sessions` | Doctor | View own sessions (built in CC-35) |
| POST | `/api/doctors/me/sessions` | Doctor | Create own session (built in CC-35; since CC-107 it uses the administrator's session rules and returns the same session view) |
| GET | `/api/doctors/me/schedule` | Doctor | Own calendar: sessions, slots marked free, booked or blocked, and blocked times; no patient details (built in CC-107) |
| PATCH | `/api/doctors/me/sessions/:sessionId` | Doctor | Update own session (built in CC-62) |
| GET | `/api/doctors/me/schedule-templates` | Doctor | View recurring patterns (built in CC-35) |
| POST | `/api/doctors/me/schedule-templates` | Doctor | Create recurring patterns (built in CC-35) |
| PATCH | `/api/doctors/me/schedule-templates/:templateId` | Doctor | Update recurring patterns (planned) |
| GET | `/api/doctors/me/availability-blocks` | Doctor | View own blocked periods (built in CC-35) |
| POST | `/api/doctors/me/availability-blocks` | Doctor | Block a date/time range, for example leave (built in CC-35) |
| GET | `/api/clinics/:clinicId/sessions` | Receptionist, Admin; Doctor within own scope | View clinic schedules |
| GET | `/api/admin/doctors/:doctorId/sessions` | Admin | View a doctor's sessions, with booked counts and the doctor's active clinics (built in CC-55) |
| POST | `/api/admin/sessions` | Admin | Create a session for a doctor (built in CC-55) |
| PATCH | `/api/admin/sessions/:sessionId` | Admin | Update a session (built in CC-55) |
| POST | `/api/admin/sessions/:sessionId/remove` | Admin | End a session; nothing is deleted (built in CC-55) |
| GET | `/api/admin/sessions/:sessionId/affected-appointments` | Admin | Future appointments in the session, optionally only `?appointmentIds=` (built in CC-55) |

The endpoints marked "built in CC-35" are in `server/src/routes/availability.routes.js`, mounted behind `requireAuth` and `requireRole('DOCTOR')` (CC-34). The doctor ID always comes from the session, never from the request. Request and response details, error codes such as `BOOKED_SLOTS_AFFECTED` and the scheduling rules are in [api-doctor-availability.md](api-doctor-availability.md).

### 6.1 Schedule validation

The API must reject:

- Sessions outside clinic opening hours.
- Conflicting sessions for the same doctor.
- Sessions for inactive doctor-clinic assignments.
- Invalid start and end times.
- Invalid slot generation.
- Schedule changes that silently remove existing bookings.

A schedule change affecting booked appointments must require an approved reassignment or cancellation process before the change is committed.

The administrator routes (CC-55) use the same rules as the doctor's own sessions (`utils/availability-rules.js`). A change or removal that would take away a booked slot answers `409 BOOKED_SLOTS_AFFECTED` with the appointments in `error.details`; the administrator reassigns or cancels them (UC-40) and saves again. A slot held by a patient who is still booking answers `409 SLOT_BEING_BOOKED`. If the clinic and slot length stay the same, the session keeps its ID and the slots that stay keep their bookings; otherwise the old session ends and a new one is created. Slots inside a blocked period are created as not bookable.

Receptionists are view-only for doctor schedules. They may book appointments using available slots but cannot create, edit or block doctor sessions.

---

## 7. Patient profiles and dashboards

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/users/me` | Authenticated | View own profile |
| PATCH | `/api/users/me` | Authenticated | Update permitted profile fields |
| GET | `/api/users/me/close-account` | Patient | Has a closure request been sent (CC-93) |
| POST | `/api/users/me/close-account` | Patient | Submit account closure request, subject to approved policy |
| GET | `/api/patients/me/dashboard` | Patient | Retrieve patient dashboard |
| GET | `/api/patients/me/appointments` | Patient | Retrieve own appointments |
| GET | `/api/patients/me/feedback` | Patient | View own feedback |
| POST | `/api/appointments/:appointmentId/feedback` | Patient who owns eligible completed appointment | Submit feedback |
| GET | `/api/doctors/me/dashboard` | Doctor | View doctor dashboard |
| GET | `/api/reception/dashboard` | Receptionist | View assigned clinic dashboard |
| GET | `/api/admin/dashboard` | Admin | View administrative summary |

### 7.1 Profile updates

Only approved profile fields may be updated through `/api/users/me`.

Users must not be allowed to change their own:

- Role.
- Account activation status.
- Email verification status.
- Internal security fields.
- Another user's profile.

Identity-document fields must follow the final CC-5 and CC-11 decisions.

### 7.2 Patient dashboard

`GET /api/patients/me/dashboard`

The endpoint returns a limited summary for the authenticated patient, such as:

- Upcoming appointments.
- Recent appointment statuses.
- Unread notification count.
- Relevant support request summary.

It must not return another patient's data or expose consultation-note contents through a dashboard response.

### 7.3 Doctor dashboard

`GET /api/doctors/me/dashboard`

The endpoint returns permitted information such as:

- Today's appointments.
- Upcoming appointments.
- Appointment counts by relevant status.
- Clinic/session information within the doctor's scope.

Patient information must be restricted to the treating doctor's authorised workflow.

### 7.4 Consultation information and notes

General appointment and dashboard endpoints must not return consultation-note contents.

The following restricted endpoints define the consultation-note resource:

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/appointments/:appointmentId/consultation-notes` | Treating Doctor; Patient owner for permitted released information; Admin where justified and audited | Retrieve permitted consultation information |
| POST | `/api/appointments/:appointmentId/consultation-notes` | Treating Doctor | Create consultation note |
| PATCH | `/api/appointments/:appointmentId/consultation-notes/:noteId` | Authorised treating Doctor, subject to amendment policy | Amend permitted note fields |

The server must verify the doctor's relationship to the appointment and must not rely on a doctor ID supplied by the client.

Receptionists must never access consultation notes.

Patient access to notes must follow the approved privacy and clinical-information policy. If patient access or note amendment is not part of the approved scope, the corresponding operation must remain disabled.

---

## 8. Reception workflows

Receptionist operations use the same underlying appointment service and transaction rules as general appointment operations.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/reception/appointments` | Receptionist | List assigned clinic appointments |
| GET | `/api/reception/patients` | Receptionist | Search permitted patient information |
| POST | `/api/reception/patients/walk-in` | Receptionist | Register a walk-in patient |
| GET | `/api/reception/schedules` | Receptionist | View assigned clinic schedules and available slots |
| GET | `/api/reception/support/requests` | Receptionist | View assigned clinic support requests |

Receptionists create, reschedule, cancel and update appointment arrival using the general `/api/appointments` resource endpoints. They must not be given duplicate appointment business routes.

### 8.1 Clinic scope

Permitted clinic IDs must be derived from the authenticated receptionist's current database assignments.

A caller must not gain access to another clinic by changing a query parameter or route identifier.

### 8.2 Patient search

Receptionist patient search must return only the information necessary to identify a patient and complete reception work.

Consultation notes, passwords, identity documents and unnecessary medical information must not be returned.

### 8.3 Walk-in registration

Walk-in registration must use the same validation and duplicate-account protections as normal registration.

The server must:

- Validate patient details.
- Check for an existing account without exposing account existence unnecessarily.
- Create permitted patient records transactionally.
- Initiate the approved account setup process.
- Record the receptionist actor and clinic context.

### 8.4 As built (CC-54)

All `/api/reception/...` routes are for receptionists only (administrators get `403`, FR-REC-14). The clinic scope is `req.user.clinicIds`; another clinic's appointment answers `404`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/reception/day?date=&clinicId=&doctorId=&status=` | Day view: confirmed appointments at my clinics, arrival indicator, counts, open support requests (FR-REC-01, 02) |
| GET | `/api/reception/schedules?date=` | Sessions and slots, free or booked, view only (FR-REC-11) |
| GET | `/api/reception/patients?q=` | Search by name, phone, reference, NIC or passport; NIC masked (FR-REC-03) |
| POST | `/api/reception/patients/walk-in` | Register a walk-in: same formats and duplicate checks as registration, no password, one-time setup link (FR-REC-06). A duplicate answers `409 PATIENT_EXISTS` (staff only, so not an enumeration risk) |
| GET | `/api/reception/doctors` | Doctors at my clinics with services and consultation types, for the booking form |
| POST | `/api/reception/appointments` | Book for a patient with the booking service; Confirmed at once, no hold (FR-REC-04, 05) |
| GET | `/api/reception/appointments/:id` | One appointment |
| POST, DELETE | `/api/reception/appointments/:id/arrival` | Mark or undo arrival, on the appointment day (FR-REC-09) |
| POST | `/api/reception/appointments/:id/complete` | Completed after the start time, if the doctor has not (FR-REC-10) |

Reschedule and cancel use the general `PATCH /api/appointments/:id/reschedule` and `POST /api/appointments/:id/cancel` (CC-48), which accept receptionists for their clinics. Reception is not bound by the patients' 2-hour limit and must give a reason to cancel (FR-REC-07, 08). Every action writes an audit row (FR-REC-15).

---

## 9. Support requests, replies and FAQs

### 9.1 Support request endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/support/requests` | Patient | Submit support request |
| GET | `/api/support/requests` | Patient, Receptionist, Admin | List permitted requests |
| GET | `/api/support/requests/:requestId` | Request owner, assigned clinic staff, Admin | View permitted request |
| POST | `/api/support/requests/:requestId/replies` | Request owner, assigned clinic staff, Admin | Add reply |
| PATCH | `/api/support/requests/:requestId/status` | Assigned clinic staff, Admin | Update status |
| POST | `/api/support/requests/:requestId/reopen` | Request owner, if eligible | Reopen resolved request |
| POST | `/api/support/requests/:requestId/escalate` | Assigned clinic staff | Escalate request |
| GET | `/api/support/appointment-options` | Patient | The patient's own appointments for the support form (CC-44) |

Example:

```json
{
  "type": "INQUIRY",
  "subject": "Appointment enquiry",
  "description": "I would like to ask about my appointment."
}
```

The server generates the support reference and initial status. The subject is 1 to 200 characters and the description 1 to 2000 characters (a design choice, because CC-4 gives no number). CC-44 builds the patient routes (submit, list, view). Staff routes are CC-52.

Patients may access only their own requests. Receptionists are restricted to assigned clinics. Administrators may access permitted system-wide requests.

An optional appointment link must be validated against the requesting patient's ownership.

### 9.2 Support statuses

| Status | Meaning |
|---|---|
| OPEN | Newly submitted |
| IN_PROGRESS | Being handled |
| RESOLVED | Considered resolved |
| CLOSED | Conversation closed |

The permitted transitions must be validated by the server.

Patients may reply while a request is eligible for replies. Reopening a resolved request follows the confirmed CC-4 policy. A seven-day reopening period must remain provisional unless confirmed.

### 9.3 FAQ endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/faqs` | Public, subject to approved help-page access | List active FAQs |
| POST | `/api/admin/faqs` | Admin | Create FAQ |
| PATCH | `/api/admin/faqs/:faqId` | Admin | Update FAQ |
| DELETE | `/api/admin/faqs/:faqId` | Admin | Deactivate FAQ |

FAQ deletion should use deactivation where historical traceability is required.

### 9.4 As built (CC-52)

- Staff use `GET /api/support/staff/requests?status=&type=&escalated=&page=` and `GET /api/support/staff/requests/:requestId` (receptionists: their clinics, from the session; administrators: all). Patients keep the CC-44 routes. A request outside the caller's scope answers `404`.
- `POST .../replies` (patient, receptionist, administrator; not when Closed, `409 REQUEST_CLOSED`). A staff reply to an Open request moves it to In Progress.
- `PATCH .../status` (staff). Allowed: Open to In Progress, Resolved or Closed; In Progress to Resolved or Closed; Resolved to In Progress or Closed; Closed is final (`409 INVALID_STATUS_CHANGE`).
- `POST .../reopen` (the patient, within 7 days of Resolved, `409 REOPEN_WINDOW_PASSED`). An hourly job closes requests Resolved more than 7 days ago.
- `POST .../escalate` (receptionist, Could, FR-SUP-13); administrators filter with `escalated=true`.
- Every reply and status change writes its audit row and the patient's notification in the same transaction. Notifications never quote the message.
- `GET /api/faqs` is public and returns the active FAQs and each active clinic's address, phone, email and opening hours. FAQ editing by administrators (FR-SUP-14, Could) is not built.

---

## 10. Notifications

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/notifications` | Authenticated | View own notifications |
| GET | `/api/notifications/unread-count` | Authenticated | Retrieve unread count |
| PATCH | `/api/notifications/:notificationId/read` | Notification owner | Mark notification as read |
| POST | `/api/notifications/read-all` | Authenticated | Mark own notifications as read |
| PATCH | `/api/notifications/preferences` | Authenticated, if implemented | Update notification preferences |

Notifications may be generated for:

- Appointment booking.
- Appointment rescheduling.
- Appointment cancellation.
- Appointment reminders.
- Support replies and status changes.
- Relevant doctor, service or clinic deactivation events.

The API must verify notification ownership before allowing access or updates.

### 10.1 Delivery

The application or a background process handles email delivery.

A failed email or other external notification must not roll back a successfully committed appointment or support operation.

Notification jobs must be retryable and designed to avoid duplicate delivery where possible.

Email and SMS content must not expose unnecessary medical details. Content must follow the applicable privacy requirements.

### 10.2 As built (CC-53)

- `GET /api/notifications?page=1` returns `{ items, total, unread, page, pageSize }`, 20 per page, newest first. Only the caller's own in-app rows (`userId` from the session, `channel = IN_APP`); another user's notification answers `404` on `PATCH .../read`.
- `GET /api/notifications/unread-count` returns `{ unread }`. `POST /api/notifications/read-all` returns `{ updated }`.
- Preferences are not a separate endpoint: patients set "reminders" and "email copies" on their profile (CC-50, `PATCH /api/users/me`). The notification service honours both.
- One shared function, `notify(tx, ...)` in `server/src/services/notification.service.js`, writes the in-app row and, if email copies are on, a `PENDING` email row inside the change's transaction. After the commit `deliverSoon()` sends the email rows and marks each `SENT` or `FAILED`; the API also runs the sender every minute. Each row is claimed with a conditional update before it is sent, so it is emailed once even if two runs overlap.
- The reminder job runs every 5 minutes and adds one reminder for each Confirmed or Rescheduled appointment that starts in the next 24 hours. The appointment row is locked while checking, so the reminder is made once.
- Messages contain only the reference, date, time, clinic, doctor and (for the patient's confirmation) the consultation type. Never the reason for visit, the service or notes (FR-NOT-12).

---

## 11. Administrator endpoints

Administrator routes require an authenticated user with the `ADMIN` role. Administrative changes must be audited.

### 11.1 User and staff management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/admin/users` | List and filter users |
| POST | `/api/admin/users` | Create staff account |
| GET | `/api/admin/users/:userId` | View user |
| PATCH | `/api/admin/users/:userId` | Update permitted details |
| PATCH | `/api/admin/users/:userId/role` | Change role |
| POST | `/api/admin/users/:userId/deactivate` | Deactivate account |
| POST | `/api/admin/users/:userId/reactivate` | Reactivate account |
| PUT | `/api/admin/users/:userId/clinics` | Replace receptionist clinic assignments |

The API must prevent deactivation of the last active administrator.

Staff account creation must use the account setup process. Administrators must never set or view another user's plaintext password.

Role changes and clinic assignment changes must be validated and audited.

### 11.2 Doctor management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/admin/doctors` | List and search doctors |
| POST | `/api/admin/doctors` | Create doctor and associated account |
| GET | `/api/admin/doctors/:doctorId` | View doctor |
| PATCH | `/api/admin/doctors/:doctorId` | Update doctor details |
| PUT | `/api/admin/doctors/:doctorId/clinics` | Replace clinic assignments |
| PUT | `/api/admin/doctors/:doctorId/services` | Replace service assignments |
| PUT | `/api/admin/doctors/:doctorId/consultation-types` | Replace consultation-type assignments |
| POST | `/api/admin/doctors/:doctorId/deactivate` | Deactivate doctor |
| POST | `/api/admin/doctors/:doctorId/reactivate` | Reactivate doctor |

Doctor deactivation must account for future appointments. A doctor must not be deactivated in a way that silently removes or invalidates confirmed bookings.

### 11.3 Service management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/admin/services` | List services |
| POST | `/api/admin/services` | Add service |
| PATCH | `/api/admin/services/:serviceId` | Update service |
| POST | `/api/admin/services/:serviceId/deactivate` | Deactivate service |
| POST | `/api/admin/services/:serviceId/reactivate` | Reactivate service |

### 11.4 Clinic management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/admin/clinics` | List clinics |
| POST | `/api/admin/clinics` | Add clinic |
| GET | `/api/admin/clinics/:clinicId` | View clinic |
| PATCH | `/api/admin/clinics/:clinicId` | Update clinic |
| POST | `/api/admin/clinics/:clinicId/deactivate` | Deactivate clinic |
| POST | `/api/admin/clinics/:clinicId/reactivate` | Reactivate clinic |
| GET | `/api/admin/clinics/:clinicId/affected-appointments` | Future appointments at the clinic (UC-40) |

Clinic deactivation must account for future appointments and associated schedules.

Built in CC-55. `GET /api/admin/clinics` takes `?status=ACTIVE|DEACTIVATED` and `?search=` (name or city); the user form asks for `?status=ACTIVE`. Opening hours are sent as seven days (`weekday` 0 = Sunday to 6), each `{ isClosed }` or `{ opensAt, closesAt }` in 24-hour Sri Lanka time. Deactivation answers `409 FUTURE_APPOINTMENTS` until every future appointment is reassigned (only to another clinic: `excludeClinicId` on `reassign-options` and `reassign`) or cancelled; then the clinic's future sessions and slots end in the same transaction. Reactivation does not bring ended sessions back.

### 11.5 Lookup and catalogue management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/admin/specialisations` | List specialisations |
| POST | `/api/admin/specialisations` | Add specialisation |
| PATCH | `/api/admin/specialisations/:id` | Update specialisation |
| GET | `/api/admin/consultation-types` | List consultation types |
| POST | `/api/admin/consultation-types` | Add consultation type |
| PATCH | `/api/admin/consultation-types/:id` | Update consultation type |

These endpoints depend on the final CC-12 priority decisions. Seeded lookup values may be sufficient for the initial implementation.

---

## 12. Reports and audit log

### 12.1 Reports

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/admin/reports` | Admin | List available report types |
| GET | `/api/admin/reports/appointments` | Admin | Appointment activity |
| GET | `/api/admin/reports/cancellations` | Admin | Cancellation totals and rate |
| GET | `/api/admin/reports/clinics` | Admin | Clinic activity |
| GET | `/api/admin/reports/services` | Admin | Service demand |
| GET | `/api/admin/reports/users` | Admin | User activity |

Common query parameters:

- `from`
- `to`
- `clinicId`
- `doctorId` (not built in CC-56; the appointment activity report shows a by-doctor breakdown instead)
- `groupBy`, where supported (`day`, `week`, `month`)

The default reporting period is the last 30 days.

Reports should return aggregate totals and trends rather than identifiable patient details unless an explicitly approved report requires otherwise.

The cancellation-rate formula must be defined once and applied consistently.

Built in CC-56 (`services/admin-reports.service.js`). The definitions, used by every report:

- **Period:** the appointment date (its time slot's start, Sri Lanka time), from `from` to `to` inclusive. `to` before `from` answers `400 VALIDATION_ERROR`; the longest period is one year. Unknown query parameters are refused.
- **Booked:** the appointment reached Confirmed (`confirmedAt` is set), whatever its status is now. Pending holds that expired are not counted. A rescheduled appointment keeps its row, so it counts once.
- **Cancellation rate:** cancelled ÷ booked × 100, to one decimal place (`null` when nothing was booked). *By patient* is `cancellationSource = PATIENT`; *by clinic* is DOCTOR, RECEPTIONIST or ADMIN.
- **Week:** starts on Monday; the trend lists every day, week or month in the period, with 0 where there is nothing.
- **Privacy (FR-RPT-09, PRV-05):** every figure comes from a `COUNT(*) ... GROUP BY` query; no patient field is selected. Doctor, clinic and service names are shown because they are public.
- **User activity:** new patient registrations, `LOGIN_SUCCESS` and `LOGIN_FAILED` audit rows in the period, and accounts active today by role. Accounts are not tied to one clinic, so `clinicId` does not apply (`clinicFilterApplies: false`).

Every answer has `type`, `name`, `from`, `to`, `clinicId`, `groupBy`, `generatedAt`, `empty` (true when there is nothing to show, FR-RPT-10), `totals` and `trend` (`[{ label, value }]`, or one count per measure for user activity), plus `byClinic` and `byDoctor` (appointments), `clinics` (clinic activity), or `services` and `specialisations` (service demand). The page shows each chart with the same figures in a table (FR-RPT-11) and can download them as CSV.

### 12.2 Audit log

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/admin/audit-log` | Admin | View audit events |

The audit endpoint is read-only. Query parameters: `search` (user name or email, or an exact record ID), `action`, `from` and `to` (`YYYY-MM-DD`, Sri Lanka days) and `page`. Each page has 20 entries, newest first.

Audit events may include:

- Actor user ID.
- Action.
- Entity type and entity ID.
- Timestamp.
- Relevant request metadata.
- Outcome.

Audit records must not contain passwords, raw tokens, reset links or consultation-note contents.

Staff access to patient records must generate required audit events.

Ordinary API operations must not provide editing or deletion of audit records.

---

## 13. Authorisation and access-control rules

Every route must explicitly declare its access requirements. Express authentication middleware and service-level ownership checks must enforce the rules.

### 13.1 Roles

| Role | Code | General access |
|---|---|---|
| Visitor | Unauthenticated | Explicitly public endpoints |
| Patient | PATIENT | Own profile, appointments, support requests and notifications |
| Doctor | DOCTOR | Own sessions, appointments and permitted patient information |
| Receptionist | RECEPTIONIST | Assigned clinic workflows and limited patient information |
| Administrator | ADMIN | Permitted administrative functions |

Each authenticated user has one active application role unless the approved security design specifies otherwise.

### 13.2 Permission summary

| Resource/action | Patient | Doctor | Receptionist | Admin |
|---|---|---|---|---|
| Own profile | Own | Own | Own | Own |
| Other patient profiles | Denied | Permitted treating patients | Limited fields within assigned clinic | Permitted, audited |
| Appointments | Own | Own doctor scope | Assigned clinics | Permitted system-wide |
| Booking | Own | Denied | Assigned clinics | Permitted |
| Reschedule/cancel | Own, subject to policy | Denied unless explicitly approved | Assigned clinics | Permitted |
| Doctor schedules | Public availability only | Own | View assigned clinics | All permitted |
| Consultation notes | Permitted released information only | Treating doctor | Denied | Only where justified and audited |
| Support requests | Own | Denied unless explicitly approved | Assigned clinics | Permitted |
| Notifications | Own | Own | Own | Own |
| User management | Denied | Denied | Denied | Admin |
| Reports | Denied | Denied | Denied | Admin |
| Audit log | Denied | Denied | Denied | Read only |

This table is a summary. CC-30 remains the controlling security reference. Unresolved permissions must remain provisional until confirmed.

### 13.3 Ownership and clinic-scope checks

The API must not trust resource identifiers supplied by the browser.

- Patient queries must be filtered using the authenticated patient's database relationship.
- Doctor queries must be restricted to the authenticated doctor's permitted scope.
- Receptionist queries must be restricted to current clinic assignments.
- Administrator access must follow the approved permission matrix.

Where required, inaccessible resources must return `404 Not Found`.

### 13.4 Route protection

Every route must explicitly declare:

- Public access.
- Authenticated access.
- One or more permitted roles.
- Additional ownership or clinic-scope restrictions.

Frontend menu visibility is not an access-control mechanism.

The MFA verification endpoint is a specific pre-authentication exception and must validate a restricted challenge rather than an ordinary authenticated session.

### 13.5 CSRF protection

Because authentication uses a cookie-based session, the API must implement CSRF protection for state-changing requests.

For every state-changing method (POST, PUT, PATCH and DELETE), including public ones such as registration and login, the server must:

1. Require the custom header `X-ChronoCare-Request: 1`. Another website cannot add this header without a CORS preflight, and CORS only allows the ChronoCare client origin.
2. If the browser sends an `Origin` header, accept it only when it exactly matches the approved client origin (`CLIENT_ORIGIN`). A different origin, or the value `null`, is refused.
3. Not fall back to `Referer`, because ChronoCare sends `Referrer-Policy: no-referrer`.
4. Apply the agreed SameSite cookie behaviour (`Lax`, section 3.2).
5. Avoid treating CORS configuration as a replacement for CSRF protection.

A refused request returns `403` with the code `REQUEST_REFUSED`. This is implemented by the `checkOrigin` middleware (`server/src/middleware/checkOrigin.js`, CC-32). The React client adds the header to every request through `apiFetch` (`client/src/api/client.js`).

The implementation must follow the detailed CC-30 security rules (CC-30 section 7).

---

## 14. Validation, consistency and operational rules

### 14.1 Server-side validation

All route parameters, query strings and request bodies must be validated on the server using Zod or the approved validation layer.

Validation must cover:

- Required fields and permitted lengths.
- Email format and normalisation.
- Valid enum values.
- Identifier formats.
- Date and time ranges.
- Active resource status.
- Relationships between patients, doctors, clinics, services and slots.
- User permissions and ownership.
- Feedback rating range of 1 to 5.
- Money values and non-negative fees.

Invalid input must be rejected before database changes are made.

### 14.2 Database transactions

Prisma transactions must be used where related database operations must succeed or fail together, including:

- Creating a user and associated Patient or Doctor profile.
- Creating an appointment and its slot allocation.
- Rescheduling and replacing an appointment's slot allocation.
- Cancelling an appointment and releasing its allocation.
- Updating appointment status and history.
- Administrative changes affecting related records.

Transactions must not be considered successful until all required database operations have committed.

External email or notification delivery must not be performed as a dependency inside the main database transaction.

### 14.3 Slot allocation and booking concurrency

The API must not rely solely on an earlier availability query.

The CC-26 database design uses the `SlotAllocation` entity and its unique `timeSlotId` constraint to prevent multiple active allocations of the same slot, subject to the actual schema constraint.

If another request has already allocated the slot, return:

- HTTP status: `409 Conflict`
- Error code: `SLOT_UNAVAILABLE`
- Message: "This appointment slot is no longer available. Please select another slot."

The implementation must use a transaction and handle unique-constraint conflicts safely.

### 14.4 Patient overlapping appointments

A unique slot allocation does not prevent a patient from booking two different slots that overlap.

The booking service must check the patient's existing active appointments against the selected slot's time interval.

The check must account for concurrent booking requests. A simple read-before-write check without suitable transaction isolation or database-level protection is insufficient.

The implementation must use an appropriate transaction/locking strategy or another database-enforced approach that prevents simultaneous overlapping bookings.

The exact strategy must be compatible with the approved CC-26 schema.

### 14.5 Temporary booking holds

The ten-minute pending hold follows CC-11 AS-17 and AS-33 and the CC-76 booking design (UC-12 and the booking sequence diagram):

- `POST /api/appointments` saves a `PENDING` appointment and its slot allocation. The UNIQUE `SlotAllocation.timeSlotId` stops a second patient taking the same slot (`409 SLOT_TAKEN`).
- The hold ends at `createdAt + 10 minutes`. The CC-26 `Appointment` table has no expiry field, and none is added.
- `POST /api/appointments/:appointmentId/confirm` changes `PENDING` to `CONFIRMED` only while the hold is still open (section 5.1.1).
- A hold expiry job runs every minute through the booking service (`expireHolds()`), never straight to the database. It changes `PENDING` appointments older than 10 minutes to `CANCELLED` with cancellation source `SYSTEM` and deletes their slot allocation.
- Confirm and expiry are both conditional updates on `status = PENDING`, so only one can succeed. The other updates 0 rows and stops without writing history, sending notifications or releasing the slot. A late confirm gets `409 HOLD_EXPIRED`.
- Cleanup must not release a confirmed or otherwise valid allocation, and the job must be safe to retry.

CC-3 FR-BOOK-04 now describes the Pending-to-Confirmed transition used by this booking flow.

### 14.6 Timezone handling

- Instants are represented using ISO 8601 with an explicit timezone.
- Timestamps are stored in UTC.
- User-facing date and time input is interpreted using `Asia/Colombo`.
- The frontend converts UTC timestamps for display.
- Date-only values must not be accidentally shifted by timezone conversion.
- The agreed display format is DD/MM/YYYY and 12-hour time.

Example:

`2026-11-10T09:30:00.000Z`

### 14.7 Pagination and filtering

Collection endpoints should support:

- `page`, starting at 1.
- `limit`, with a default of 20.
- A maximum limit of 100.
- Relevant resource filters.
- A consistent pagination response.

Filtering must be applied within the caller's authorised data scope.

### 14.8 Notifications and background processing

Notification delivery, appointment reminders and expired-hold cleanup may use background processing.

Jobs must:

- Be safe to retry.
- Avoid duplicate notifications where possible.
- Avoid releasing valid allocations.
- Log failures without exposing sensitive information.
- Remain independent of the successful completion of the original booking transaction.

### 14.9 Performance

The API should support the applicable CC-10 targets:

- Doctor search: within 2 seconds for 95% of searches.
- Booking, rescheduling and cancellation: within 3 seconds for 95% of operations.
- Reports: follow their applicable performance target.
- Frontend page usability: within 3 seconds on 4G, subject to frontend and deployment factors.

These are testing targets, not guarantees established by the API design alone.

---

## 15. Error handling

The API should use consistent error codes.

| Error code | HTTP status | Meaning |
|---|---:|---|
| VALIDATION_ERROR | 400 | Request failed validation |
| INVALID_CREDENTIALS | 401 | Login credentials invalid |
| UNAUTHENTICATED | 401 | Valid session required |
| MFA_REQUIRED | 401 | Additional verification required |
| ACCESS_DENIED | 403 | Role or action not permitted |
| NOT_FOUND | 404 | Resource not found or not visible |
| SLOT_UNAVAILABLE | 409 | Slot no longer available |
| APPOINTMENT_CONFLICT | 409 | Appointment overlaps another booking |
| INVALID_APPOINTMENT_STATE | 409 | Action invalid for current status |
| RATE_LIMIT_EXCEEDED | 429 | Too many requests |
| INTERNAL_ERROR | 500 | Unexpected server error |

Authentication and registration responses must not disclose whether an account exists.

The central Express error handler must convert known validation and application errors into this format. Unexpected errors must be logged safely and returned as generic internal errors.

---

## 16. Requirement traceability

| Requirement source | API sections |
|---|---|
| CC-2 — Registration, login and RBAC | 3, 7, 13 |
| CC-3 — Booking, rescheduling, cancellation and availability | 4, 5, 6, 14 |
| CC-4 — Support, notifications and reception | 8, 9, 10 |
| CC-5 — Search, profiles and dashboards | 4, 7 |
| CC-6 — Administration and reports | 11, 12 |
| CC-9 — Security and privacy requirements | 3, 7, 8, 10, 12, 13, 14, 15 |
| CC-10 — Non-functional requirements | 2, 14, 15 |
| CC-11 — Assumptions and decisions | 4, 5, 6, 9, 14, 17 |
| CC-12 — MoSCoW prioritisation | All endpoint groups |
| CC-26 — Database design | 2, 5, 6, 9, 10, 11, 12, 14 |
| CC-30 — Security design | 3, 8, 10, 12, 13, 15 |

Endpoint implementation priority must follow the approved CC-12 priority allocation. This document does not independently change requirement priorities.

---

## 17. Open decisions and implementation dependencies

The following items must be confirmed against the approved requirements and security decisions before the API contract is frozen.

| Item | Current position | Dependency |
|---|---|---|
| Public doctor and service directory | Conditional public access | CC-11 AS-04, CC-30 |
| Ten-minute temporary booking hold | Designed in CC-76 (`createdAt + 10 minutes`); FR-BOOK-04 wording aligned with the Pending-to-Confirmed flow | CC-3, CC-11 AS-17/AS-33, CC-16 |
| Two-hour cancellation/rescheduling restriction | Proposed policy | CC-3, CC-11 AS-18 |
| Receptionist schedule permissions | View-only | CC-4, CC-11 AS-13, CC-30 |
| Doctor cancellation permissions | Not included unless approved | CC-30 |
| Walk-in account setup | Single-use setup link | CC-4, CC-30 |
| Administrator MFA | Six-digit authenticator-app (TOTP) code, or a single-use recovery code | CC-30 SEC-AC-05, 4.8 |
| NIC/passport fields | Subject to collection decision | CC-5, CC-11 AS-02 |
| Email notifications | Application/background delivery | CC-4, CC-9, CC-11 AS-23 |
| Support request reopening | Seven-day period remains provisional | CC-4 FR-SUP-10 |
| Reports and exports | Aggregate reports first; export subject to priority | CC-6, CC-12 |
| Consultation notes | Restricted feature | CC-3, CC-30 SEC-DATA-03 |
| Account closure | Endpoint contract provided; retention/deletion policy requires confirmation | CC-9, CC-11, CC-30 |
| Patient overlapping bookings | Must be prevented | CC-3, CC-26 |

An unresolved decision must not become a mandatory implementation rule solely because it appears in this API design.

---

## 18. Implementation and testing handover

Implementation should follow this order:

1. Authentication, session and MFA middleware.
2. Role, ownership and clinic-scope middleware.
3. Shared validation and error handling.
4. Doctor, service, clinic and availability queries.
5. Transactional appointment booking and slot allocation.
6. Appointment rescheduling, cancellation and status history.
7. Doctor schedule management.
8. Reception workflows.
9. Patient profiles and dashboards.
10. Support requests and replies.
11. Notifications and background processing.
12. Administrator management and reports.
13. Audit logging.
14. Integration and access-control testing.

### 18.1 Minimum API test coverage

The implementation must test that:

- Public routes do not expose protected information.
- Unauthenticated users cannot access protected routes.
- A Patient cannot access another patient's appointments or support requests.
- A Doctor cannot access appointments outside the permitted doctor scope.
- A Receptionist cannot access another clinic's records.
- Receptionists cannot access consultation notes.
- Non-administrators cannot access administrator endpoints.
- Public registration cannot assign staff or administrator roles.
- Duplicate registration does not disclose whether an account exists.
- MFA challenges cannot be reused or accessed after expiry.
- Two concurrent booking requests cannot successfully allocate the same slot.
- A patient cannot create overlapping active appointments.
- Cancellation releases the active slot allocation without deleting appointment history.
- Rescheduling preserves the appointment identity and records history.
- Invalid or expired tokens cannot verify an account or reset a password.
- Deactivated users and revoked sessions cannot access protected routes.
- CSRF and Origin validation reject untrusted state-changing requests.
- Notification delivery failure does not roll back a successful appointment.
- API errors do not expose stack traces, secrets or sensitive patient information.

### 18.2 Completion criteria

CC-75 is ready for technical approval when:

1. All endpoint definitions are consistent with the approved requirements.
2. Database entity names and relationships match CC-26.
3. Authentication and authorisation rules match the approved CC-30 design.
4. Unresolved decisions are clearly recorded and not presented as approved requirements.
5. The endpoint inventory has been checked against CC-12 priorities.
6. Request validation, error handling and concurrency behaviour are documented.
7. The API implementation and testing teams can use this document without relying on contradictory endpoint definitions.

---

**End of CC-75 API Design.**