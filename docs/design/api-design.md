# ChronoCare — CC-75 API Design

**Jira ticket:** CC-75 — API Design
**Project:** ChronoCare
**Document:** `docs/design/api-design.md`
**Status:** Complete design candidate — subject to technical review and approval
**Backend:** Node.js and Express.js
**Frontend:** React
**ORM:** Prisma ORM 6.19.3
**Database:** MySQL 8
**API base path:** `/api`
**Application time zone:** `Asia/Colombo`
**Database timestamp convention:** UTC instants
**Requirements baseline:** CC-2 to CC-12, with the requirements review and freeze decisions recorded under CC-16
**Database dependency:** CC-26
**Security dependency:** CC-9 and CC-30
**Booking dependency:** CC-3 and CC-26

---

## 1. Purpose and scope

### 1.1 Purpose

This document defines the REST API contract for ChronoCare. It describes the routes, request and response structures, access permissions, validation rules, business logic, error handling and implementation dependencies required by the React client and the Express backend.

The API provides a consistent interface for patients, doctors, receptionists and administrators to use the system.

The design is based on the functional and non-functional requirements, the agreed requirements-review decisions, and the current Prisma database schema.

### 1.2 In-scope functionality

The API covers:

- User registration, authentication, sessions and account management.
- Email verification and password recovery.
- Public doctor, clinic, specialisation, service and consultation-type discovery.
- Doctor availability, sessions, time slots and blocked periods.
- Appointment booking, temporary booking holds, confirmation, rescheduling and cancellation.
- Patient profiles, preferences and appointment dashboards.
- Doctor profiles, dashboards and appointment management.
- Receptionist appointment and clinic workflows.
- Support requests, replies and feedback.
- In-app notifications and optional email notifications.
- Administrator management of users, doctors, clinics, services and schedules.
- Aggregate administrative reports.
- Read-only audit-log access.
- Server-side validation, role-based access control and security controls.

### 1.3 Out-of-scope functionality

The following are excluded from the current release:

| Feature | Scope decision |
|---|---|
| SMS notifications | Won't have |
| Online consultation payments | Won't have |
| ChronoCare's own video consultation platform | Won't have |
| External calendar integration and `.ics` downloads | Won't have |
| Support-request file attachments | Won't have |
| Pharmacy and laboratory management | Out of scope |
| Offline operation | Out of scope |
| Sinhala and Tamil interfaces | Out of scope for the initial English-only release |

Clinics may use an external video-conferencing service for video consultations. The clinic supplies any meeting information outside the ChronoCare system; the current database and requirements do not establish an API-managed video-link workflow.

### 1.4 Design principles

The API follows these principles:

1. **Server-side enforcement:** all authentication, authorisation, validation and business rules are enforced by the backend.
2. **Least privilege:** each role receives only the access required for its responsibilities.
3. **Data minimisation:** responses contain only the fields needed by the requesting workflow.
4. **Transactional integrity:** booking, rescheduling and cancellation must not leave partially updated records.
5. **Consistent contracts:** successful responses, errors, identifiers and timestamps follow common conventions.
6. **Traceability:** API operations map to requirements and database entities.
7. **No unsupported features:** a route must not imply that a database model or approved workflow exists when it does not.

---

## 2. API architecture and conventions

### 2.1 Architecture

The React application communicates with the Express API over HTTP. The API validates requests, checks authentication and permissions, invokes application services, accesses MySQL through Prisma and returns JSON responses.

The intended request flow is:

1. Receive the HTTP request.
2. Apply request-size limits and security middleware.
3. Apply CORS and CSRF protections where applicable.
4. Authenticate the user when the route is protected.
5. Authorise the user's role and record-level access.
6. Validate request parameters, query strings and body fields.
7. Execute the relevant service and database operation.
8. Record required audit events.
9. Return the standard response or error structure.

Controllers should remain thin. Business rules belong in service functions rather than being duplicated across route handlers.

### 2.2 Base URL

All application API routes use the `/api` base path.

Example:

`GET /api/doctors`

The local development API port is configured through the backend environment. The frontend must use the configured API origin rather than hard-coding different API URLs throughout the application.

### 2.3 HTTP methods

| Method | Intended use |
|---|---|
| `GET` | Retrieve a resource or collection. |
| `POST` | Create a resource or perform an action. |
| `PATCH` | Partially update an existing resource. |
| `PUT` | Replace a resource where full replacement is explicitly required. |
| `DELETE` | Remove a resource or perform an explicitly defined deletion action. |

Deactivation should normally be implemented as a state change rather than physically deleting records that may be referenced by appointments, history or audit records.

### 2.4 JSON conventions

- Request and response bodies use JSON.
- The API uses `Content-Type: application/json` for JSON requests and responses.
- Field names use `camelCase`.
- Enum values use the exact uppercase values defined by the Prisma schema.
- Database `BigInt` identifiers are serialised as JSON strings.
- Decimal values are returned as decimal strings to avoid JavaScript floating-point precision problems.
- Dates and timestamps use ISO 8601 representations.
- Password hashes, raw session tokens and verification tokens are never returned.

Example identifier:

`"id": "125"`

Example decimal:

`"fee": "2500.00"`

### 2.5 Standard success responses

A successful resource response uses:

```json
{
  "data": {
    "id": "125",
    "name": "Example"
  }
}
```

A successful collection response uses:

```json
{
  "data": [
    {
      "id": "125",
      "name": "Example"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3
  }
}
```

A successful operation may include a message:

```json
{
  "data": {
    "reference": "CC-2026-00125",
    "status": "CONFIRMED"
  },
  "message": "Appointment confirmed successfully."
}
```

An operation that succeeds without returning a resource may use `204 No Content`.

### 2.6 Pagination

Collection endpoints that may return large result sets should support:

| Parameter | Meaning | Default |
|---|---|---:|
| `page` | Page number, starting at 1. | 1 |
| `limit` | Number of records per page. | 20 |
| `sortBy` | An explicitly supported sort field. | Endpoint-specific |
| `sortOrder` | `asc` or `desc`. | `asc` |

The API must enforce a maximum page size. Unsupported sort fields and sort directions must be rejected rather than inserted directly into database queries.

### 2.7 Filtering

Filtering is supported only for documented fields. The API must validate filter values and types.

For example:

`GET /api/appointments?status=CONFIRMED&page=1&limit=20`

A client must not be allowed to provide arbitrary Prisma field names, database operators or raw query fragments.

### 2.8 Resource identifiers

The database uses unsigned `BigInt` identifiers for many entities. The API therefore represents these identifiers as strings.

The API must validate identifier formats before querying the database. It must not convert an arbitrary large identifier to a JavaScript `Number`, because that may lose integer precision.

### 2.9 Date and time handling

The database stores moments in UTC. The application converts appointment times to and from `Asia/Colombo`.

- API timestamps representing moments should use ISO 8601 UTC values.
- Date-only values should use `YYYY-MM-DD`.
- Local schedule times should be interpreted using the clinic's agreed `Asia/Colombo` time zone.
- Recurring templates use local clinic wall-clock times.
- Dated sessions and time slots represent UTC instants.
- The frontend displays appointment times using Sri Lankan local time.

The API must not silently interpret a local date-time as UTC.

---

## 3. Authentication and account management

### 3.1 Authentication overview

ChronoCare uses four roles:

- `PATIENT`
- `DOCTOR`
- `RECEPTIONIST`
- `ADMIN`

A user has one role. The role is obtained from the authenticated user's server-side account record, not trusted from the request body.

Public registration creates a Patient account only. Doctor, Receptionist and Administrator accounts are created through authorised administrative workflows.

### 3.2 Authentication routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a patient. |
| `POST` | `/api/auth/login` | Public | Authenticate a user. |
| `POST` | `/api/auth/logout` | Authenticated | End the current session. |
| `GET` | `/api/auth/me` | Authenticated | Retrieve the current user's basic account information. |
| `POST` | `/api/auth/verify-email` | Public, token required | Verify an email address. |
| `POST` | `/api/auth/resend-verification` | Authenticated | Request a new verification email. |
| `POST` | `/api/auth/forgot-password` | Public | Request a password-reset link. |
| `POST` | `/api/auth/reset-password` | Public, token required | Set a new password. |
| `POST` | `/api/auth/change-password` | Authenticated | Change the current user's password. |
| `POST` | `/api/auth/setup-account` | Deferred dependency | Complete staff or walk-in account setup. |
| `POST` | `/api/auth/admin-second-factor/verify` | Deferred dependency | Verify the administrator's additional login factor. |

The last two routes require database and implementation work not currently represented by the CC-26 schema. They are recorded as dependencies in Section 19 and must not be treated as implemented routes.

### 3.3 Patient registration

**Endpoint:** `POST /api/auth/register`

**Access:** Public.

**Purpose:** Create a patient account and its associated patient profile.

Example request:

```json
{
  "email": "patient@example.com",
  "password": "A-long-example-passphrase",
  "fullName": "Alex Perera",
  "mobile": "+94771234567",
  "identityType": "NIC",
  "identityNumber": "200012345678",
  "privacyNoticeVersion": "1.0"
}
```

The identity-document fields must follow the agreed CC-11 AS-02 registration rule. The database fields are nullable, but the registration workflow must apply the agreed requirement consistently.

Processing rules:

1. Validate and normalise the email address.
2. Validate the password against the agreed password policy.
3. Validate the required registration and identity fields.
4. Ensure the privacy notice is presented and the applicable consent record is recorded.
5. Assign the `PATIENT` role on the server.
6. Create the `User` and `Patient` records in a database transaction.
7. Do not accept a role supplied by the public request.
8. Enforce unique email and identity-number constraints.
9. Trigger the email-verification process after the account transaction commits.
10. Do not return the password hash or internal authentication data.

The database's unique constraints are the final protection against duplicate email addresses and duplicate identity numbers. An application-level pre-check alone is insufficient when two registration requests arrive concurrently.

The API must use a privacy-preserving response for duplicate-registration cases. It must not reveal another user's account details or disclose which existing account owns an identity number.

**Successful response:** `201 Created` or the agreed privacy-preserving registration response.

Example:

```json
{
  "data": {
    "message": "If the details can be used, further instructions will be sent."
  }
}
```

### 3.4 Login

**Endpoint:** `POST /api/auth/login`

**Access:** Public.

Example request:

```json
{
  "email": "patient@example.com",
  "password": "A-long-example-passphrase"
}
```

Processing rules:

1. Validate the email and password fields.
2. Find the account using the normalised email.
3. Check whether the account is active.
4. Check whether the account is temporarily locked.
5. Verify the password against the stored password hash.
6. Record the login attempt.
7. Increment the failed-login count for an unsuccessful attempt where applicable.
8. Apply the agreed lockout rule after five consecutive failed attempts, with a 15-minute lock.
9. Reset the failed-login count after a successful login.
10. Record the successful login event.
11. Create a new server-side session.
12. Set the session cookie using the agreed secure cookie configuration.

The user-facing response for an incorrect password, unknown email, deactivated account or locked account must not reveal which condition occurred.

Example unsuccessful response:

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Incorrect email or password."
  }
}
```

The agreed rate-limit and lockout values must be enforced server-side.

### 3.5 Session management

The CC-26 schema provides `UserSession` with:

- `id`
- `userId`
- `tokenHash`
- `issuedAt`
- `lastActivityAt`
- `expiresAt`
- `revokedAt`

The session token must be generated securely. The raw token is returned only through the session cookie; the database stores its hash.

The session cookie should use:

| Setting | Required behaviour |
|---|---|
| `httpOnly` | `true` |
| `secure` | `true` in production |
| `sameSite` | Use the approved setting; the CC-30 design proposes `Lax`. |
| `path` | Restrict to the API path where practical. |
| Expiry | Match the server-enforced absolute session limit. |

Agreed session limits:

- 30 minutes of inactivity.
- Eight hours maximum session duration.

The server checks session validity on every protected request. A session must be rejected if it has expired, has been revoked, belongs to a deactivated account or exceeds the inactivity limit.

A successful login creates a new session. Logout revokes the server-side session and clears the cookie.

### 3.6 Current user

**Endpoint:** `GET /api/auth/me`

**Access:** Authenticated.

Example response:

```json
{
  "data": {
    "id": "125",
    "fullName": "Alex Perera",
    "email": "patient@example.com",
    "mobile": "+94771234567",
    "role": "PATIENT",
    "status": "ACTIVE",
    "emailVerified": true
  }
}
```

The response must not contain `passwordHash`, `tokenHash`, reset tokens or other secret fields.

Role-specific profile information may be obtained through the corresponding profile endpoint.

### 3.7 Email verification

**Endpoint:** `POST /api/auth/verify-email`

Example request:

```json
{
  "token": "single-use-verification-token"
}
```

The database provides `EmailVerificationToken` with a unique token hash, expiry, usage timestamp and creation timestamp.

Rules:

- Generate a cryptographically secure random token.
- Store only its hash.
- Apply the agreed 24-hour expiry.
- Reject expired and previously used tokens.
- Set `User.emailVerifiedAt` only after successful verification.
- Mark the token as used.
- Do not return the raw token in an API response.
- Do not allow an unverified patient to book an appointment.

**Endpoint:** `POST /api/auth/resend-verification`

**Access:** Authenticated.

The endpoint requests another verification email for the current user. It must be rate-limited and must not expose internal account information.

### 3.8 Password recovery

**Endpoint:** `POST /api/auth/forgot-password`

Example request:

```json
{
  "email": "patient@example.com"
}
```

The response must be generic, regardless of whether the account exists.

**Endpoint:** `POST /api/auth/reset-password`

Example request:

```json
{
  "token": "single-use-reset-token",
  "newPassword": "A-new-example-passphrase"
}
```

Rules:

- Reset tokens are single-use.
- Reset tokens expire after 30 minutes.
- Only the token hash is stored.
- A successful reset updates the password hash.
- The token is marked as used.
- The failed-login lock is cleared.
- All active sessions belonging to the user are revoked.
- A password-reset audit event is recorded.
- A confirmation email is sent without including the password.

The database provides `PasswordResetToken` for this workflow.

### 3.9 Change password

**Endpoint:** `POST /api/auth/change-password`

**Access:** Authenticated.

Example request:

```json
{
  "currentPassword": "Current-example-passphrase",
  "newPassword": "New-example-passphrase"
}
```

The service verifies the current password before changing it. The password policy is applied to the new password. Other active sessions are revoked in accordance with the agreed security requirements.

### 3.10 Password policy

The agreed baseline is:

- Minimum 15 characters.
- Support passphrases.
- Accept at least 64 characters.
- Allow spaces and printable characters.
- Do not impose arbitrary character-composition rules.
- Reject commonly used or known breached passwords in accordance with the approved security implementation.
- Store only a suitable password hash.

The implementation must handle bcrypt's input-length limitation safely if bcrypt is selected. It must not silently truncate a password before hashing.

### 3.11 Staff and walk-in account setup

Administrators create staff accounts through the administration workflow. The agreed security design requires the new user to set their own password through a one-time setup link.

However, the current Prisma schema has no `AccountSetupToken` model or equivalent account-setup token purpose. The current `User.passwordHash` field is also non-nullable.

The setup flow is therefore a documented implementation dependency, not a claim that the current schema already supports it. See Section 19.

### 3.12 Administrator second factor

The CC-16 review records administrator second-factor authentication as **Should**, using a one-time code sent by email.

The current Prisma schema does not contain a dedicated MFA challenge or verification-code model. The API must not claim that administrator MFA is already implemented. The proposed verification route remains dependent on an approved schema and implementation change.

---

## 4. Doctor, clinic and service discovery

### 4.1 Overview

Public discovery allows users to find doctors, clinics, specialisations, services and consultation types without logging in.

This is consistent with the agreed AS-04 decision. Booking still requires an authenticated patient with a verified email address.

Only public profile fields may be returned. Internal account information, private contact information and security fields must not be exposed.

### 4.2 Discovery routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/specialisations` | Public | List available specialisations. |
| `GET` | `/api/consultation-types` | Public | List active consultation types. |
| `GET` | `/api/services` | Public | List active services. |
| `GET` | `/api/clinics` | Public | List active clinics. |
| `GET` | `/api/clinics/:clinicId` | Public | Retrieve public clinic details. |
| `GET` | `/api/doctors` | Public | Search and filter doctors. |
| `GET` | `/api/doctors/:doctorId` | Public | Retrieve a public doctor profile. |
| `GET` | `/api/doctors/:doctorId/availability` | Public | Retrieve available appointment slots. |

### 4.3 Specialisations

**Endpoint:** `GET /api/specialisations`

Returns the configured specialisation list.

The current `Specialisation` model contains an identifier and unique name. It does not contain an `isActive` field. The API must therefore not filter on a non-existent specialisation status.

Example:

```json
{
  "data": [
    {
      "id": 1,
      "name": "General Practice"
    },
    {
      "id": 2,
      "name": "Cardiology"
    }
  ]
}
```

### 4.4 Consultation types

**Endpoint:** `GET /api/consultation-types`

Returns active consultation types.

The current schema supports the `IN_PERSON` and `VIDEO` consultation modes.

Example:

```json
{
  "data": [
    {
      "id": 1,
      "name": "In-person consultation",
      "mode": "IN_PERSON"
    },
    {
      "id": 2,
      "name": "Video consultation",
      "mode": "VIDEO"
    }
  ]
}
```

The API does not provide an internally hosted video service or a system-managed meeting link in the current release.

### 4.5 Services

**Endpoint:** `GET /api/services`

Supported filters:

- `specialisationId`
- `name`
- `clinicId`, where the service is available through a doctor associated with that clinic
- Pagination parameters.

Only active services should be included in public search results.

Example:

```json
{
  "data": [
    {
      "id": "15",
      "name": "General Consultation",
      "description": "General clinical consultation.",
      "durationMinutes": 30,
      "fee": "2500.00",
      "specialisation": {
        "id": 1,
        "name": "General Practice"
      }
    }
  ]
}
```

The fee is obtained from the `Service` record. The API must not invent a doctor-specific fee field that is absent from the current schema.

### 4.6 Clinics

**Endpoint:** `GET /api/clinics`

Supported filters:

- `city`
- `name`

Only active clinics are returned publicly.

**Endpoint:** `GET /api/clinics/:clinicId`

Returns public clinic information, including its address, city, public contact details and opening hours where configured.

### 4.7 Doctor search

**Endpoint:** `GET /api/doctors`

Supported filters:

| Parameter | Description |
|---|---|
| `name` | Search by doctor's public name. |
| `specialisationId` | Filter by specialisation. |
| `clinicId` | Filter by clinic association. |
| `serviceId` | Filter by service offered. |
| `consultationTypeId` | Filter by consultation type. |
| `page` | Page number. |
| `limit` | Page size. |

Search results should include only doctors whose accounts are active, whose doctor-clinic association is active for the relevant clinic, and whose verification status permits public listing under the agreed rules.

Example response:

```json
{
  "data": [
    {
      "id": "42",
      "fullName": "Dr Example Perera",
      "specialisation": {
        "id": 1,
        "name": "General Practice"
      },
      "verificationStatus": "VERIFIED",
      "publicProfile": "Doctor profile description.",
      "clinics": [
        {
          "id": "10",
          "name": "Central Clinic",
          "city": "Kandy"
        }
      ]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

### 4.8 Doctor profile

**Endpoint:** `GET /api/doctors/:doctorId`

Returns the doctor's public profile, including:

- Public name.
- Specialisation.
- Public profile description.
- Verification status where appropriate for display.
- Associated active clinics.
- Active services offered.
- Supported consultation types.
- Relevant public fee information obtained from services.

The API must not expose the doctor's private account details, password hash, session data or internal administrative information.

---

## 5. Doctor availability and appointment slots

### 5.1 Availability model

The current schema represents availability using:

- `ClinicOpeningHour`
- `DoctorClinic`
- `SessionTemplate`
- `Session`
- `TimeSlot`

A recurring weekly pattern is represented by a `SessionTemplate`. The application generates dated `Session` records and their associated `TimeSlot` records.

Appointments are made against dated time slots, not directly against recurring templates.

### 5.2 Availability routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/doctors/:doctorId/availability` | Public | Retrieve available slots. |
| `GET` | `/api/doctors/me/sessions` | Doctor | View the doctor's own sessions. |
| `POST` | `/api/doctors/me/sessions` | Doctor | Create a dated session. |
| `PATCH` | `/api/doctors/me/sessions/:sessionId` | Doctor | Update an eligible session. |
| `GET` | `/api/doctors/me/session-templates` | Doctor | View recurring templates. |
| `POST` | `/api/doctors/me/session-templates` | Doctor | Create a recurring template. |
| `PATCH` | `/api/doctors/me/session-templates/:templateId` | Doctor | Update a recurring template. |
| `PATCH` | `/api/doctors/me/session-templates/:templateId/deactivate` | Doctor | Deactivate a recurring template. |
| `POST` | `/api/doctors/me/time-slots/block` | Doctor | Block eligible unreserved time slots. |
| `GET` | `/api/doctors/me/calendar` | Doctor | Retrieve the doctor's calendar view. |

Administrator equivalents are provided under the administrative routes in Section 12.

Receptionists may view schedules and free slots for their assigned clinics. They cannot create, update or block doctor schedules.

### 5.3 Retrieve available slots

**Endpoint:** `GET /api/doctors/:doctorId/availability`

Example query:

`GET /api/doctors/42/availability?clinicId=10&from=2026-11-15&to=2026-11-30&consultationTypeId=1`

The API must:

1. Validate the doctor and clinic identifiers.
2. Confirm that the doctor has an active association with the clinic.
3. Confirm that the doctor offers the requested consultation type.
4. Retrieve eligible dated sessions.
5. Retrieve the time slots within the requested date range.
6. Exclude blocked slots.
7. Exclude slots that already have active reservations.
8. Exclude past or already-started slots.
9. Apply service-duration and slot-duration validation.
10. Return times in a format the frontend can display in `Asia/Colombo`.

A slot shown as available is not guaranteed to remain available until booking. The booking service must recheck and reserve it transactionally.

### 5.4 Create a dated session

**Endpoint:** `POST /api/doctors/me/sessions`

Example request:

```json
{
  "clinicId": "10",
  "startsAt": "2026-11-20T03:00:00.000Z",
  "endsAt": "2026-11-20T07:00:00.000Z",
  "slotMinutes": 30
}
```

The service must confirm:

- The authenticated doctor is associated with the clinic.
- The `DoctorClinic` association is active.
- The clinic is active.
- The session is within clinic opening hours.
- The session start is before its end.
- The session does not overlap another session for the same doctor where overlap is prohibited.
- The slot duration is valid.
- The session is not created in the past.

The application generates dated `TimeSlot` records from the session.

### 5.5 Recurring session templates

**Endpoint:** `POST /api/doctors/me/session-templates`

Example request:

```json
{
  "clinicId": "10",
  "weekday": 5,
  "startsAt": "09:00",
  "endsAt": "13:00",
  "slotMinutes": 30,
  "effectiveFrom": "2026-11-20",
  "effectiveTo": "2027-03-20"
}
```

The weekday uses the schema convention:

- 1 = Monday
- 2 = Tuesday
- 3 = Wednesday
- 4 = Thursday
- 5 = Friday
- 6 = Saturday
- 7 = Sunday

The application, not MySQL or Prisma alone, generates the dated sessions from templates.

The generation process must prevent duplicate sessions and slots. It must also account for changes to a template and existing appointments.

### 5.6 Block time slots

**Endpoint:** `POST /api/doctors/me/time-slots/block`

Example request:

```json
{
  "timeSlotIds": ["501", "502"],
  "blockedReason": "Doctor unavailable"
}
```

Only eligible unreserved slots may be blocked.

If a requested slot is already reserved or associated with an appointment, the operation must not silently remove or invalidate the appointment. The API should return the affected records and explain that the clinic must handle the existing appointment through the approved administrative workflow.

The current schema represents blocking through `TimeSlot.status = BLOCKED` and `blockedReason`. It does not define a separate `AvailabilityBlock` model.

### 5.7 Calendar view

**Endpoint:** `GET /api/doctors/me/calendar`

Supported filters:

- `from`
- `to`
- `clinicId`

The response distinguishes:

- Available slots.
- Reserved slots.
- Blocked slots.
- Appointments and their current statuses.

A calendar response must not expose patient details to a doctor who is not authorised to view the relevant appointment.

### 5.8 Schedule changes

A schedule change must not silently delete booked slots or appointments.

When an administrator or doctor attempts a change that affects existing appointments, the service must identify the affected appointments and reject the unsafe change until the approved reassignment or cancellation workflow is completed.

The agreed workflow requires administrators to handle affected appointments when a doctor, clinic or service is deactivated.

---

## 6. Appointment management

### 6.1 Appointment model

An appointment is associated with:

- A patient.
- A service.
- A consultation type.
- A time slot.
- A status.
- An optional visit reason.
- An optional cancellation reason.
- An optional historical fee snapshot.
- Arrival information.
- Appointment status history.
- Optional feedback.

The doctor and clinic are derived through:

`Appointment.timeSlotId → TimeSlot.sessionId → Session.doctorId / clinicId`

The API and implementation must not assume that `Appointment` has direct `doctorId` or `clinicId` fields.

### 6.2 Appointment statuses

The API uses exactly the five statuses defined by the current schema:

| Status | Meaning |
|---|---|
| `PENDING` | Temporary booking hold while the patient completes the booking. |
| `CONFIRMED` | Booking successfully completed. |
| `RESCHEDULED` | Appointment moved to a new slot and remains active. |
| `CANCELLED` | Appointment cancelled. |
| `COMPLETED` | Consultation completed. |

There is no `NO_SHOW` status in the agreed release.

`PENDING` is not a manual clinic approval stage. It is a temporary hold lasting up to 10 minutes.

Arrival is recorded separately and does not create a sixth appointment status.

### 6.3 Appointment routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/appointments/holds` | Verified Patient | Create a temporary booking hold. |
| `POST` | `/api/appointments/holds/:appointmentId/confirm` | Patient who owns hold | Confirm a valid hold. |
| `DELETE` | `/api/appointments/holds/:appointmentId` | Patient who owns hold | Release an unconfirmed hold. |
| `GET` | `/api/appointments` | Role-scoped | Retrieve appointments permitted for the user. |
| `GET` | `/api/appointments/:appointmentId` | Role-scoped | Retrieve appointment details. |
| `GET` | `/api/appointments/reference/:reference` | Role-scoped | Retrieve an appointment using its reference. |
| `GET` | `/api/appointments/:appointmentId/history` | Role-scoped | Retrieve appointment status history. |
| `PATCH` | `/api/appointments/:appointmentId/reschedule` | Patient or authorised Receptionist | Reschedule an appointment. |
| `POST` | `/api/appointments/:appointmentId/cancel` | Patient or authorised Receptionist | Cancel an appointment. |
| `POST` | `/api/appointments/:appointmentId/complete` | Treating Doctor or authorised Receptionist fallback | Mark an appointment completed. |

The route access above is subject to the role and record-scope rules in Sections 9 and 14.

### 6.4 Create a temporary booking hold

**Endpoint:** `POST /api/appointments/holds`

**Access:** Authenticated, verified Patient.

Example request:

```json
{
  "timeSlotId": "501",
  "serviceId": "15",
  "consultationTypeId": 1,
  "visitReason": "Optional reason for the visit."
}
```

The service must:

1. Confirm that the user is an active Patient.
2. Confirm that the patient's email is verified.
3. Validate the selected service and consultation type.
4. Confirm that the service is active.
5. Confirm that the doctor offers the service.
6. Confirm that the doctor offers the consultation type.
7. Confirm that the slot belongs to an active session.
8. Confirm that the session belongs to an active doctor-clinic association.
9. Confirm that the clinic is active.
10. Confirm that the slot is available and has not started.
11. Confirm that the slot is not blocked.
12. Confirm that the service duration is compatible with the slot and session.
13. Check that the patient has no overlapping active appointment.
14. Secure the slot using a database transaction.
15. Create the appointment with `PENDING` status.
16. Create its `SlotReservation` record with `heldUntil` set to the 10-minute expiry.
17. Return the hold details.

The `SlotReservation` model has unique constraints on both `timeSlotId` and `appointmentId`. These constraints must be treated as part of the concurrency-control mechanism.

Example response:

```json
{
  "data": {
    "appointmentId": "9001",
    "reference": "CC-2026-009001",
    "status": "PENDING",
    "heldUntil": "2026-11-20T10:10:00.000Z"
  },
  "message": "The slot is temporarily held. Confirm the booking before the hold expires."
}
```

The example reference and times are illustrative only.

### 6.5 Confirm a booking

**Endpoint:** `POST /api/appointments/holds/:appointmentId/confirm`

**Access:** Patient who owns the hold.

The service must:

- Confirm the appointment belongs to the authenticated patient.
- Confirm that the appointment is still `PENDING`.
- Confirm that the hold has not expired.
- Recheck that the reservation remains valid.
- Confirm that the slot and associated doctor, clinic and service remain eligible.
- Update the appointment to `CONFIRMED`.
- Record the status transition in `AppointmentStatusHistory`.
- Clear the temporary `heldUntil` value or otherwise convert the reservation into a permanent booking according to the implementation.
- Trigger the booking confirmation notification after the transaction commits.

A booking is successful only when the database transaction has committed.

### 6.6 Release an unconfirmed hold

**Endpoint:** `DELETE /api/appointments/holds/:appointmentId`

The patient may release their own unconfirmed hold.

The application must also run an expiry process that releases expired holds. The process must safely handle a hold that expires at the same time another request attempts to confirm it.

The expiry process must not cancel an already confirmed appointment.

### 6.7 Retrieve appointments

**Endpoint:** `GET /api/appointments`

Results are scoped by role:

- Patient: own appointments only.
- Doctor: appointments belonging to the authenticated doctor.
- Receptionist: appointments belonging to assigned clinics only.
- Administrator: appointments within permitted administrative access.

Supported filters may include:

- `status`
- `from`
- `to`
- `clinicId`
- `doctorId`
- `patientId`
- `page`
- `limit`

The service must ignore or reject filters that would expand the user's access beyond their authorised scope.

### 6.8 Appointment details

**Endpoint:** `GET /api/appointments/:appointmentId`

The response may include:

- Appointment identifier and reference.
- Current status.
- Patient information permitted for the requesting role.
- Doctor and clinic information derived through the time slot and session.
- Service and consultation type.
- Start and end time.
- Fee snapshot where available.
- Visit reason where authorised.
- Cancellation reason where appropriate.
- Arrival indicator.
- Status history where authorised.

The endpoint must not return an unrestricted database record.

Consultation notes are not part of the current CC-26 schema and must not be included as though they already exist.

### 6.9 Reschedule an appointment

**Endpoint:** `PATCH /api/appointments/:appointmentId/reschedule`

**Access:** The owning Patient or an authorised Receptionist acting within an assigned clinic.

Example request:

```json
{
  "newTimeSlotId": "620"
}
```

The agreed rescheduling rules are:

- The appointment must be `CONFIRMED` or `RESCHEDULED`.
- The patient may reschedule online up to two hours before the appointment starts.
- The new slot must belong to the same doctor.
- The new slot must be available and valid.
- The new slot must pass all normal booking checks.
- The patient's active appointments must not overlap.
- The existing appointment reference remains unchanged.
- The appointment status becomes `RESCHEDULED`.
- The old slot is released immediately after a successful transaction.
- There is no fixed rescheduling-count limit in this release.

The new slot must be secured before the old reservation is released.

The rescheduling operation must be transactional. If the new slot cannot be secured, the original appointment must remain unchanged.

### 6.10 Cancellation

**Endpoint:** `POST /api/appointments/:appointmentId/cancel`

Example request:

```json
{
  "reason": "Unable to attend."
}
```

Rules:

- The appointment must be in a cancellable state.
- The patient may cancel their own upcoming appointment online up to two hours before its start.
- The API must enforce the two-hour cutoff using the appointment's actual UTC instant.
- The patient must receive a confirmation step in the frontend before the cancellation request is submitted.
- An authorised Receptionist may cancel an appointment on behalf of a patient within the receptionist's clinic scope.
- The appointment is updated to `CANCELLED`.
- The cancellation reason is stored when supplied.
- A status-history record is created.
- The reservation is released transactionally.
- The patient and doctor are notified after the database change commits.

There is no cancellation fee in the agreed release.

The current schema has no `CancellationSource` enum or dedicated cancellation-source field. The actor is represented through `AppointmentStatusHistory.changedById`; a system-generated action may have a null actor. The API must not promise a separate cancellation-source field unless the schema is changed.

### 6.11 Two-hour restriction

If a patient attempts an online reschedule or cancellation within two hours of the appointment start, the API rejects the request with a business-rule error.

The response should explain that online changes are no longer available and direct the patient to contact the clinic. Where the clinic phone number is available, the frontend may display it.

Reception-assisted handling must follow the authorised staff workflow. The API must not silently bypass the restriction for a patient request.

### 6.12 Complete an appointment

**Endpoint:** `POST /api/appointments/:appointmentId/complete`

**Access:** Treating Doctor; Receptionist fallback where the agreed workflow permits it.

Rules:

- The appointment must be eligible for completion.
- The appointment time must have started.
- The doctor must be the doctor associated with the appointment.
- A Receptionist may use the fallback workflow where the doctor has not completed the appointment and the receptionist is authorised for that clinic.
- The status becomes `COMPLETED`.
- A status-history record is created.
- Relevant notification behaviour follows CC-4.

### 6.13 Appointment history

**Endpoint:** `GET /api/appointments/:appointmentId/history`

Returns status changes in chronological order.

The database stores:

- `oldStatus`
- `newStatus`
- `changedById`
- `reason`
- `changedAt`

The API returns actor information only where the requesting role is permitted to see it.

Example:

```json
{
  "data": [
    {
      "oldStatus": null,
      "newStatus": "PENDING",
      "changedById": "125",
      "reason": "Temporary booking hold",
      "changedAt": "2026-11-20T10:00:00.000Z"
    },
    {
      "oldStatus": "PENDING",
      "newStatus": "CONFIRMED",
      "changedById": "125",
      "reason": "Patient confirmed booking",
      "changedAt": "2026-11-20T10:04:00.000Z"
    }
  ]
}
```

---

## 7. Patient profile and dashboard

### 7.1 Overview

The patient API allows a patient to view and update their own profile, manage preferences, retrieve their appointments and access their notification information.

The current schema separates the general `User` account from the `Patient` profile.

### 7.2 Patient routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/patients/me` | Patient | Retrieve own profile. |
| `PATCH` | `/api/patients/me` | Patient | Update permitted profile fields. |
| `GET` | `/api/patients/me/appointments` | Patient | Retrieve own appointments. |
| `GET` | `/api/patients/me/dashboard` | Patient | Retrieve dashboard information. |
| `PATCH` | `/api/patients/me/preferences` | Patient | Update clinic and consultation preferences. |
| `GET` | `/api/patients/me/consents` | Patient | Retrieve own consent records. |
| `POST` | `/api/patients/me/consents` | Patient | Record an applicable consent choice. |
| `POST` | `/api/patients/me/feedback` | Patient | Submit appointment feedback. |

A patient may access only their own patient profile and appointments.

### 7.3 Retrieve profile

**Endpoint:** `GET /api/patients/me`

Example response:

```json
{
  "data": {
    "user": {
      "id": "125",
      "fullName": "Alex Perera",
      "email": "patient@example.com",
      "mobile": "+94771234567",
      "emailVerified": true
    },
    "patient": {
      "id": "220",
      "preferredClinicId": "10",
      "preferredConsultationTypeId": 1
    }
  }
}
```

The endpoint must not expose password hashes or session tokens.

### 7.4 Update profile

**Endpoint:** `PATCH /api/patients/me`

Example request:

```json
{
  "fullName": "Alex Perera",
  "mobile": "+94771234567"
}
```

Only permitted fields may be updated. The patient identifier and role must come from the authenticated account, not from a client-supplied `userId` or `patientId`.

Identity-document changes require uniqueness validation and must follow the approved identity-handling requirements.

### 7.5 Patient preferences

**Endpoint:** `PATCH /api/patients/me/preferences`

Example request:

```json
{
  "preferredClinicId": "10",
  "preferredConsultationTypeId": 1
}
```

The API validates that the referenced clinic and consultation type exist and are active.

The current schema stores these preferences on `Patient`. It does not provide a general-purpose user preference store.

### 7.6 Patient dashboard

**Endpoint:** `GET /api/patients/me/dashboard`

The dashboard may return:

- Upcoming appointments.
- Appointment history.
- Current appointment statuses.
- Relevant booking references.
- Unread notification count.
- Preferred clinic and consultation type.

The dashboard must not return another patient's records or unrestricted internal information.

### 7.7 Consent records

The database provides `ConsentRecord` with:

- `userId`
- `consentType`
- `noticeVersion`
- `accepted`
- `recordedAt`

The API records consent changes with the relevant notice version and timestamp.

The API must not assume that consent is the lawful basis for every type of processing. The applicable privacy basis and legal handling are defined by the approved privacy policy and requirements.

### 7.8 Account closure and data-subject requests

The requirements require a process for withdrawal, access, correction, erasure and anonymisation requests.

The current schema does not contain an account-closure request model or a dedicated data-subject request workflow. These operations must be handled through a controlled process until the relevant model and workflow are approved.

The API must not expose a simple account deletion endpoint that cascades through appointment history or audit records.

---

## 8. Doctor profile and dashboard

### 8.1 Overview

The doctor API provides access to the authenticated doctor's profile, associated clinics, services, consultation types, availability and appointments.

A doctor must not access another doctor's appointments or patient information merely by changing an identifier in the URL.

### 8.2 Doctor routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/doctors/me` | Doctor | Retrieve own doctor profile. |
| `PATCH` | `/api/doctors/me` | Doctor | Update permitted consultation information. |
| `GET` | `/api/doctors/me/dashboard` | Doctor | Retrieve dashboard information. |
| `GET` | `/api/doctors/me/appointments` | Doctor | Retrieve own appointments. |
| `GET` | `/api/doctors/me/appointments/:appointmentId` | Treating Doctor | Retrieve an authorised appointment. |
| `POST` | `/api/doctors/me/appointments/:appointmentId/complete` | Treating Doctor | Complete an appointment. |
| `GET` | `/api/doctors/me/calendar` | Doctor | View own sessions and appointments. |

Availability routes are defined in Section 5.

### 8.3 Retrieve doctor profile

**Endpoint:** `GET /api/doctors/me`

The response may include:

- Doctor identifier.
- Associated user name and permitted contact details.
- Specialisation.
- SLMC number where appropriate for the authenticated doctor.
- Verification status.
- Public profile description.
- Active clinic associations.
- Services offered.
- Consultation types offered.

### 8.4 Update consultation information

**Endpoint:** `PATCH /api/doctors/me`

Example request:

```json
{
  "publicProfile": "Doctor profile description."
}
```

The doctor may update only the fields permitted by the requirements and administration rules.

Service relationships and consultation-type relationships must be updated through validated operations. The API must confirm that the relevant service and consultation type exist and are active.

### 8.5 Doctor dashboard

**Endpoint:** `GET /api/doctors/me/dashboard`

The dashboard should provide:

- Today's appointments in time order.
- Upcoming appointments.
- Appointment status.
- Patient name.
- Consultation type.
- Clinic.
- Appointment counts for today and the current week.
- Relevant clinic and date filters.

Cancelled appointments must be clearly identified and must not be presented as active bookings.

The doctor must only see appointments linked to that doctor through the time-slot and session relationships.

### 8.6 Appointment details for a doctor

**Endpoint:** `GET /api/doctors/me/appointments/:appointmentId`

The service must verify that the appointment belongs to the authenticated doctor.

Permitted information may include the patient's name, contact number, visit reason and previous appointments with the same doctor, subject to the approved requirements.

The API must not return unrelated patient records.

### 8.7 Consultation notes dependency

CC-3 includes a requirement for doctors to add consultation notes to completed appointments, with access restricted under CC-9.

However, the current CC-26 Prisma schema does not contain a `ConsultationNote` model.

Consequently:

- No consultation-note CRUD route is included as an implemented CC-75 route.
- The API must not place consultation notes in `Appointment.visitReason`.
- The API must not expose consultation notes to receptionists.
- A separate model, access policy and API contract are required before this feature can be implemented.

This is a database dependency, not permission to store clinical notes in an unrelated field.

---

## 9. Receptionist workflows

### 9.1 Overview

Receptionists support clinic operations by viewing appointments, searching for registered patients, booking appointments on behalf of patients, rescheduling and cancelling appointments, recording arrivals and handling clinic support requests.

A receptionist may be assigned to one or more clinics through `ReceptionistClinic`.

Every receptionist operation must be limited to the receptionist's current clinic assignments.

### 9.2 Receptionist routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/reception/dashboard` | Receptionist | Retrieve assigned-clinic dashboard. |
| `GET` | `/api/reception/appointments` | Receptionist | List assigned-clinic appointments. |
| `GET` | `/api/reception/patients` | Receptionist | Search registered patients. |
| `POST` | `/api/reception/patients` | Receptionist | Register a walk-in patient. |
| `POST` | `/api/reception/appointments/holds` | Receptionist | Create a temporary hold for a patient. |
| `POST` | `/api/reception/appointments/:appointmentId/confirm` | Receptionist | Confirm an authorised booking. |
| `PATCH` | `/api/reception/appointments/:appointmentId/reschedule` | Receptionist | Reschedule for a patient. |
| `POST` | `/api/reception/appointments/:appointmentId/cancel` | Receptionist | Cancel for a patient. |
| `POST` | `/api/reception/appointments/:appointmentId/arrival` | Receptionist | Mark a patient as arrived. |
| `DELETE` | `/api/reception/appointments/:appointmentId/arrival` | Receptionist | Undo an arrival mark. |
| `POST` | `/api/reception/appointments/:appointmentId/complete` | Receptionist | Use the authorised completion fallback. |
| `GET` | `/api/reception/schedules` | Receptionist | View assigned-clinic schedules. |
| `GET` | `/api/reception/support-requests` | Receptionist | View assigned-clinic support requests. |

### 9.3 Receptionist dashboard

**Endpoint:** `GET /api/reception/dashboard`

Returns relevant information for the receptionist's assigned clinics:

- Today's appointments.
- Appointment times and statuses.
- Doctor and service information.
- Arrival indicators.
- Open support requests.
- Relevant clinic information.

The service must derive the permitted clinic IDs from `ReceptionistClinic`. It must not trust a client-provided list of clinic IDs.

### 9.4 Appointment listing

**Endpoint:** `GET /api/reception/appointments`

Supported filters:

- `clinicId`
- `doctorId`
- `date`
- `status`
- `page`
- `limit`

A requested clinic must be checked against the authenticated receptionist's current assignments. A receptionist cannot retrieve appointments from another clinic by changing the query parameter.

### 9.5 Patient search

**Endpoint:** `GET /api/reception/patients`

Search may use permitted patient-identification fields such as name, email, mobile number or the agreed identity-document fields.

The response must contain only the information needed for reception operations.

A receptionist must not receive:

- Password hashes.
- Session identifiers or token hashes.
- Unrelated security information.
- Consultation notes.
- Unnecessary sensitive patient data.

### 9.6 Walk-in registration

**Endpoint:** `POST /api/reception/patients`

The agreed workflow allows receptionists to register walk-in patients before making an appointment for them.

The registration service must follow the same duplicate checks and privacy rules as patient registration. The receptionist must not set a password or choose an arbitrary account role.

The current schema does not provide a dedicated account-setup token model and requires a non-null password hash. The account-setup dependency described in Section 3.11 must be resolved before a passwordless walk-in setup workflow can be fully implemented.

### 9.7 Reception-assisted booking

The receptionist uses the same booking service and transactional rules as a patient booking.

The service must:

- Identify the target patient.
- Verify that the patient is eligible to book.
- Validate the selected slot and service.
- Confirm the slot belongs to the selected clinic.
- Check patient overlap.
- Secure the slot transactionally.
- Record the receptionist as the actor in the relevant status history.
- Trigger notifications after the booking commits.

The receptionist must not bypass booking rules or create a reservation directly through unrestricted database access.

### 9.8 Arrival indicator

The current schema stores arrival information directly on `Appointment`:

- `arrivedAt`
- `arrivedByUserId`

**Mark arrival endpoint:** `POST /api/reception/appointments/:appointmentId/arrival`

**Undo arrival endpoint:** `DELETE /api/reception/appointments/:appointmentId/arrival`

Mark-arrival example response:

```json
{
  "data": {
    "appointmentId": "9001",
    "arrivedAt": "2026-11-20T10:00:00.000Z",
    "arrivedByUserId": "300"
  },
  "message": "Arrival recorded."
}
```

Undoing arrival clears the arrival fields, subject to the authorised workflow.

Arrival is not an appointment status. It must not create a `NO_SHOW` or `ARRIVED` appointment status.

### 9.9 Schedule access

Receptionists may view schedules and free slots for assigned clinics.

They cannot create, edit, deactivate or block doctor schedules. The agreed CC-16 decision gives schedule-editing permissions to doctors and administrators only.

### 9.10 Receptionist limitations

Receptionists must not:

- Access administrator-only functions.
- Change user roles.
- Manage doctor verification.
- Edit doctor schedules.
- View consultation notes.
- Access appointments outside their assigned clinics.
- Change a patient's account credentials.
- Bypass the booking and cancellation rules.

---

## 10. Support requests and FAQs

### 10.1 Overview

ChronoCare provides support requests for logged-in patients and authorised staff.

The current database supports support requests and replies. It does not include a dedicated FAQ model.

The public help-page requirement may be implemented as static or separately managed content, but it must not be represented as a database-backed FAQ API unless a corresponding data model is added.

### 10.2 Support routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/support-requests` | Authenticated | Create a support request. |
| `GET` | `/api/support-requests` | Role-scoped | List permitted support requests. |
| `GET` | `/api/support-requests/:requestId` | Role-scoped | Retrieve request details and replies. |
| `POST` | `/api/support-requests/:requestId/replies` | Role-scoped | Add a reply. |
| `PATCH` | `/api/support-requests/:requestId/status` | Authorised Receptionist or Administrator | Update request status. |
| `GET` | `/api/reception/support-requests` | Receptionist | List assigned-clinic requests. |
| `GET` | `/api/admin/support-requests` | Administrator | List permitted administrative requests. |

### 10.3 Create support request

**Endpoint:** `POST /api/support-requests`

Example request:

```json
{
  "type": "INQUIRY",
  "clinicId": "10",
  "subject": "Appointment enquiry",
  "description": "I need assistance with an upcoming appointment."
}
```

Supported request types:

- `INQUIRY`
- `COMPLAINT`
- `FEEDBACK`
- `APPOINTMENT_REQUEST`

The authenticated user's ID is used as `createdByUserId`. The API must not allow a patient to create a request on behalf of an arbitrary user.

A clinic may be supplied where relevant. The API validates that the clinic exists and is active.

Support-request file attachments are excluded from this release.

### 10.4 Retrieve support requests

**Endpoint:** `GET /api/support-requests`

Access rules:

- Patients see their own support requests.
- Receptionists see requests assigned to their clinics.
- Administrators see requests within permitted administrative access.

Supported filters:

- `type`
- `status`
- `clinicId`, subject to role scope
- `from`
- `to`
- `page`
- `limit`

### 10.5 Support request details

**Endpoint:** `GET /api/support-requests/:requestId`

The response includes:

- Reference.
- Type.
- Status.
- Subject.
- Description.
- Creation and update timestamps.
- Clinic where applicable.
- Permitted reply history.

The API must enforce ownership or clinic-level access before returning the record.

### 10.6 Replies

**Endpoint:** `POST /api/support-requests/:requestId/replies`

Example request:

```json
{
  "message": "Thank you for contacting the clinic. We will review your request."
}
```

The sender ID is taken from the authenticated session.

Replies are stored using `SupportReply`. The API must not accept a client-supplied `senderUserId` as authoritative.

### 10.7 Support statuses

The current schema supports:

- `OPEN`
- `IN_PROGRESS`
- `RESOLVED`
- `CLOSED`

Status changes must follow an authorised workflow.

The proposed seven-day reopening rule must not be implemented as a confirmed rule unless it is explicitly included in the final approved support requirements. The current database stores `closedAt`, but it does not independently enforce a seven-day reopening window.

### 10.8 Public help content

The current schema does not contain an FAQ or help-content model.

A static public help page may be served by the frontend or another approved content mechanism. The API must not expose invented FAQ records or claim that administrators can manage FAQ entries through the current schema.

### 10.9 Support content restrictions

Support requests are not intended to collect medical questions or consultation notes. The interface should direct clinical questions to the clinic and warn users not to submit unnecessary medical information.

---

## 11. Notifications

### 11.1 Overview

ChronoCare uses in-app notifications as the primary channel and email as the main external channel.

SMS notifications are excluded from the current release.

Notification delivery must not prevent a booking, cancellation, rescheduling or other core database operation from completing.

### 11.2 Notification routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/notifications` | Authenticated | Retrieve the user's notifications. |
| `GET` | `/api/notifications/unread-count` | Authenticated | Retrieve unread count. |
| `PATCH` | `/api/notifications/:notificationId/read` | Owner | Mark a notification as read. |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all permitted notifications as read. |
| `DELETE` | `/api/notifications/:notificationId` | Owner, if deletion is approved | Remove or hide a notification from the user's view. |

A user can access only their own notifications.

### 11.3 Notification channels

The database supports:

- `IN_APP`
- `EMAIL`

It does not support SMS in the current release.

### 11.4 Notification statuses

The exact Prisma enum values are:

- `QUEUED`
- `SENT`
- `FAILED`
- `READ`

The API must use these values consistently. It must not substitute `PENDING` for `QUEUED`.

### 11.5 Notification creation

Notifications are triggered by relevant events, including:

- Appointment booking confirmation.
- Appointment rescheduling.
- Appointment cancellation.
- Appointment reminders.
- Relevant support-request updates.
- Required security emails, including verification and password recovery.

The application creates the relevant notification record and processes external email delivery outside the core booking transaction.

A notification failure must not roll back an already committed booking or cancellation.

### 11.6 Notification content

Notifications must not contain consultation notes, medical details or unnecessary sensitive information.

Appointment notifications may include permitted information such as:

- Appointment reference.
- Date and time.
- Doctor.
- Clinic.
- Relevant status change.

Email notification preferences must not disable security-critical emails such as email verification and password-reset messages.

### 11.7 Reminder schedule

The agreed reminder schedule is one reminder approximately 24 hours before an appointment.

The application requires scheduled background processing to identify eligible appointments and create/send reminders. The database stores notification state but does not itself run a scheduler.

The reminder process must avoid sending duplicate reminders for the same event.

### 11.8 Notification delivery and retries

The notification worker should:

1. Retrieve eligible queued notifications.
2. Attempt delivery.
3. Record the delivery result.
4. Set `sentAt` on successful delivery.
5. Set `failureInfo` safely on failure.
6. Apply a controlled retry policy.
7. Avoid duplicate delivery where the processing operation is retried.

The implementation must not store secrets, raw tokens or medical information in `failureInfo`.

---

## 12. Administration

### 12.1 Overview

The administration API supports authorised management of users, doctors, clinics, services, specialisations, consultation types and schedules.

Administrator permissions are broad but not unlimited. Each route must enforce its documented purpose and the approved workflow.

### 12.2 Administration routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | Administrator | Retrieve administrative overview. |
| `GET` | `/api/admin/users` | Administrator | List users. |
| `GET` | `/api/admin/users/:userId` | Administrator | Retrieve permitted user details. |
| `POST` | `/api/admin/users` | Administrator | Create an authorised staff account. |
| `PATCH` | `/api/admin/users/:userId` | Administrator | Update permitted account details. |
| `PATCH` | `/api/admin/users/:userId/deactivate` | Administrator | Deactivate an account. |
| `PATCH` | `/api/admin/users/:userId/reactivate` | Administrator | Reactivate an account. |
| `PATCH` | `/api/admin/users/:userId/role` | Administrator | Change a user's role where permitted. |
| `GET` | `/api/admin/doctors` | Administrator | List doctors. |
| `POST` | `/api/admin/doctors` | Administrator | Create a doctor and associated account. |
| `GET` | `/api/admin/doctors/:doctorId` | Administrator | Retrieve doctor details. |
| `PATCH` | `/api/admin/doctors/:doctorId` | Administrator | Update doctor details. |
| `PATCH` | `/api/admin/doctors/:doctorId/verify` | Administrator | Update verification status. |
| `PATCH` | `/api/admin/doctors/:doctorId/deactivate` | Administrator | Deactivate a doctor through the approved workflow. |
| `PATCH` | `/api/admin/doctors/:doctorId/reactivate` | Administrator | Reactivate a doctor. |
| `GET` | `/api/admin/clinics` | Administrator | List clinics. |
| `POST` | `/api/admin/clinics` | Administrator | Create a clinic. |
| `PATCH` | `/api/admin/clinics/:clinicId` | Administrator | Update a clinic. |
| `PATCH` | `/api/admin/clinics/:clinicId/deactivate` | Administrator | Deactivate a clinic. |
| `PATCH` | `/api/admin/clinics/:clinicId/reactivate` | Administrator | Reactivate a clinic. |
| `GET` | `/api/admin/services` | Administrator | List services. |
| `POST` | `/api/admin/services` | Administrator | Create a service. |
| `PATCH` | `/api/admin/services/:serviceId` | Administrator | Update a service. |
| `PATCH` | `/api/admin/services/:serviceId/deactivate` | Administrator | Deactivate a service. |
| `PATCH` | `/api/admin/services/:serviceId/reactivate` | Administrator | Reactivate a service. |
| `GET` | `/api/admin/specialisations` | Administrator | List specialisations. |
| `POST` | `/api/admin/specialisations` | Administrator | Create a specialisation. |
| `PATCH` | `/api/admin/specialisations/:specialisationId` | Administrator | Update a specialisation. |
| `GET` | `/api/admin/consultation-types` | Administrator | List consultation types. |
| `POST` | `/api/admin/consultation-types` | Administrator | Create a consultation type. |
| `PATCH` | `/api/admin/consultation-types/:consultationTypeId` | Administrator | Update a consultation type. |
| `PATCH` | `/api/admin/consultation-types/:consultationTypeId/deactivate` | Administrator | Deactivate a consultation type. |
| `PATCH` | `/api/admin/consultation-types/:consultationTypeId/reactivate` | Administrator | Reactivate a consultation type. |

### 12.3 User management

The `User` model stores the general account information and role relationship.

Administrator user-management operations must:

- Validate the target user.
- Validate role changes.
- Prevent unauthorised privilege escalation.
- Record relevant audit events.
- Revoke sessions when required by a role change or deactivation.
- Prevent deactivation of the last active Administrator.
- Avoid returning password hashes and authentication tokens.

The API must not allow public registration to create a Doctor, Receptionist or Administrator account.

### 12.4 Doctor management

The `Doctor` model includes:

- `userId`
- `specialisationId`
- `slmcNumber`
- `verificationStatus`
- `verifiedAt`
- `publicProfile`

The doctor-management service must validate the related user and specialisation.

Verification statuses are:

- `PENDING`
- `VERIFIED`
- `REJECTED`

The API must not claim to verify a doctor's SLMC registration automatically through an external service. The current database records the verification status but does not connect to an external SLMC verification service.

### 12.5 Doctor deactivation

**Endpoint:** `PATCH /api/admin/doctors/:doctorId/deactivate`

Before deactivation, the service must identify future appointments affected by the doctor becoming unavailable.

The agreed AS-14 workflow requires affected appointments to be reassigned or cancelled through the authorised process, with the relevant users notified.

The service must not silently delete sessions, time slots or appointments.

Doctor deactivation must update the relevant account and doctor state consistently and revoke access where required.

### 12.6 Clinic management

The `Clinic` model includes:

- Name.
- Address.
- City.
- Phone.
- Email.
- Active status.
- Opening hours.

The API validates clinic information and prevents invalid or duplicate clinic records.

Clinic deactivation must identify affected doctors, sessions and future appointments before the clinic is made unavailable.

### 12.7 Service management

The `Service` model includes:

- Specialisation.
- Name.
- Description.
- Duration.
- Fee.
- Active status.

The API validates service duration and fee values.

A service that is deactivated must not appear in new public booking options. Existing appointments must retain their historical booking details and must be handled through the approved affected-appointment workflow.

### 12.8 Specialisation management

The `Specialisation` model contains a unique name and its relationships with doctors and services.

The current schema has no specialisation `isActive` field. The API must not implement activation/deactivation routes by assuming such a field exists.

Any requirement for a specialisation lifecycle needs an approved schema change.

### 12.9 Consultation-type management

The `ConsultationType` model supports:

- Name.
- Mode.
- Description.
- Active status.

The consultation modes are `IN_PERSON` and `VIDEO`.

The API validates consultation-type changes against existing doctor and appointment relationships.

### 12.10 Schedule administration

Administrators may manage doctor schedules.

Receptionists remain view-only for schedules.

Administrator schedule operations must use the same validation rules as doctor schedule operations. The service must check clinic opening hours, doctor-clinic associations, session overlaps and existing appointments.

### 12.11 Receptionist clinic assignments

The `ReceptionistClinic` model defines the clinics a receptionist may access.

An administrator may manage assignments through dedicated operations or the relevant user-management workflow. Any assignment change must take effect immediately for subsequent authorisation checks.

The API must not rely on a stale client-side clinic list.

### 12.12 Last active Administrator protection

The API must prevent an Administrator from deactivating or removing the administrative role from the last active Administrator account.

This check must be concurrency-safe. Two simultaneous administrative requests must not leave the system without an active Administrator.

---

## 13. Reports and audit logs

### 13.1 Reporting overview

The reporting API provides aggregate operational information to authorised administrators.

Reports must not expose identifiable patient information. Report results should use totals, grouped counts and trends.

The initial reporting scope includes:

1. Appointment activity.
2. Cancellation activity.
3. Clinic activity.
4. Service demand.
5. User activity.

The requirements prioritisation distinguishes Must, Should and Could report functions. The API must not treat every optional chart or export as a Must-have feature.

### 13.2 Report routes

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/admin/reports/appointments` | Administrator | Appointment activity by status, clinic and doctor. |
| `GET` | `/api/admin/reports/cancellations` | Administrator | Cancellation totals and rates. |
| `GET` | `/api/admin/reports/clinics` | Administrator | Clinic activity. |
| `GET` | `/api/admin/reports/service-demand` | Administrator | Service demand based on booked appointments. |
| `GET` | `/api/admin/reports/user-activity` | Administrator | Aggregate registrations, logins and failed-login activity. |

### 13.3 Report filters

Supported filters may include:

- `from`
- `to`
- `clinicId`
- `doctorId`
- `serviceId`
- `groupBy`, where supported.

The default reporting range is the last 30 days where applicable.

The API validates date ranges and permitted filters. An administrator must not be able to inject arbitrary query expressions through report parameters.

### 13.4 Appointment activity report

**Endpoint:** `GET /api/admin/reports/appointments`

Returns aggregate appointment counts by:

- Status.
- Clinic.
- Doctor.
- Selected date range.

The response must not include patient names, email addresses, mobile numbers or visit reasons.

### 13.5 Cancellation report

**Endpoint:** `GET /api/admin/reports/cancellations`

Returns cancellation totals and rates using a documented calculation.

The report may distinguish the actor responsible for the cancellation where the actor can be reliably derived from status history and user role.

The current schema does not provide a dedicated cancellation-source field. The API must not invent a cancellation-source enum or claim that a direct database column exists.

### 13.6 Clinic activity report

**Endpoint:** `GET /api/admin/reports/clinics`

Returns aggregate activity for selected clinics, such as appointment totals over the selected reporting period.

### 13.7 Service-demand report

**Endpoint:** `GET /api/admin/reports/service-demand`

Service demand is calculated from booked appointments, in line with AS-28.

The report should identify service usage and trends without exposing patient-identifiable information.

### 13.8 User activity report

**Endpoint:** `GET /api/admin/reports/user-activity`

Returns aggregate account and authentication activity.

The API may use `User.createdAt` and `LoginAttempt` records, with appropriate audit information where relevant.

The report must not return passwords, raw tokens or unnecessary personal data.

### 13.9 Report exports

PDF and CSV exports are Could-have functionality. They are not required for the core reporting API.

If implemented, exports must apply the same authorisation and privacy restrictions as on-screen reports.

### 13.10 Audit-log model

The current `AuditLog` model contains:

- `id`
- `actorUserId`
- `action`
- `entityType`
- `entityId`
- `ipAddress`
- `details`
- `createdAt`

The `AuditAction` enum supports:

- `CREATE`
- `UPDATE`
- `DEACTIVATE`
- `REACTIVATE`
- `LOGIN_SUCCESS`
- `LOGIN_FAILURE`
- `LOGOUT`
- `PASSWORD_RESET`
- `ACCESS_DENIED`
- `RECORD_VIEW`
- `OTHER`

The `details` field is limited to 1,000 characters and must not contain passwords, password hashes, raw tokens, session identifiers, reset links, consultation notes or unnecessary medical details.

### 13.11 Audit-log route

**Endpoint:** `GET /api/admin/audit-logs`

**Access:** Administrator, read-only.

Supported filters may include:

- `actorUserId`
- `action`
- `entityType`
- `entityId`
- `from`
- `to`
- `page`
- `limit`

Example response:

```json
{
  "data": [
    {
      "id": "501",
      "actorUserId": "125",
      "action": "RECORD_VIEW",
      "entityType": "Appointment",
      "entityId": "9001",
      "ipAddress": "192.0.2.10",
      "details": "Appointment record viewed.",
      "createdAt": "2026-11-20T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

Both `id` and `entityId` are represented as strings where applicable.

The audit API is read-only. No API route may update or delete audit records.

The application must use a central audit service to record relevant events. Audit writes must not include sensitive request bodies or secrets.

---

## 14. Role-based access control

### 14.1 Roles

ChronoCare uses the following roles:

| Role | Description |
|---|---|
| `PATIENT` | A registered patient managing their own appointments and profile. |
| `DOCTOR` | A doctor managing their own availability and appointments. |
| `RECEPTIONIST` | A clinic staff member handling authorised reception workflows. |
| `ADMIN` | An administrator managing permitted system and clinic operations. |

A user has one role. Role names must be loaded from the server-side account record.

### 14.2 Access-control principles

- Deny access by default.
- Require authentication for protected routes.
- Check the role on the server.
- Check record ownership or clinic scope in the service layer.
- Do not trust user IDs, doctor IDs, patient IDs or clinic IDs supplied by the client without validating the relationship.
- Return `404 RESOURCE_NOT_FOUND` for records that exist but are not visible to the user where this prevents record enumeration.
- Recheck permissions after account deactivation or role changes.
- Revoke affected sessions immediately when required.

### 14.3 Permission matrix

| Function | Visitor | Patient | Doctor | Receptionist | Administrator |
|---|---|---|---|---|---|
| Register a patient | Yes | No | No | No | No |
| Log in | Yes | Yes | Yes | Yes | Yes |
| View public doctor directory | Yes | Yes | Yes | Yes | Yes |
| View public clinic and service information | Yes | Yes | Yes | Yes | Yes |
| Book an appointment | No | Own | No | Assigned clinic | Permitted administrative workflow |
| View own appointments | No | Own | Own doctor appointments | Assigned clinics | Permitted administrative access |
| Reschedule an appointment | No | Own | No | Assigned clinics | Permitted administrative workflow |
| Cancel an appointment | No | Own | No | Assigned clinics | Permitted administrative workflow |
| Mark appointment completed | No | No | Own doctor appointments | Assigned clinic fallback | Permitted administrative workflow |
| View doctor schedules | Public availability only | Public availability | Own | Assigned clinics | All permitted |
| Edit doctor schedules | No | No | Own | No | All permitted |
| Update own profile | No | Own | Own | Own | Own |
| Manage doctor records | No | No | No | No | Yes |
| Manage clinics and services | No | No | No | No | Yes |
| Manage user roles | No | No | No | No | Yes |
| View consultation notes | No | Not supported by current schema | Not supported by current schema | No | Not supported by current schema |
| Manage support requests | No | Own requests | Permitted workflow only | Assigned clinics | Permitted administrative access |
| View own notifications | No | Own | Own | Own | Own |
| View audit logs | No | No | No | No | Read only |
| View aggregate reports | No | No | No | No | Yes |

The consultation-note row is deliberately marked as unsupported because the current database schema has no consultation-note model.

### 14.4 Patient ownership

Patient services must scope appointment and profile queries using the authenticated user's patient relationship.

The service must not rely on a client-provided `patientId` as proof of ownership.

### 14.5 Doctor ownership

Doctor services must scope appointment and schedule queries to the authenticated doctor's own `Doctor` record.

The service derives the doctor and clinic relationships through the appointment's time slot and session.

### 14.6 Receptionist clinic scope

Receptionist services must load the receptionist's current `ReceptionistClinic` assignments.

All appointment, patient-search and support-request operations must be restricted to the assigned clinic or clinics.

A client-supplied `clinicId` is a filter request, not proof of permission.

### 14.7 Administrator access

Administrators may perform the administrative operations explicitly defined in this document and the approved requirements.

Administrator access does not remove the need for validation, audit logging, data minimisation or workflow restrictions.

---

## 15. Validation and business rules

### 15.1 General validation

All request data must be validated on the server.

Validation must cover:

- Required fields.
- Data types.
- String lengths.
- Email format.
- Identifier format.
- Enum membership.
- Date and time validity.
- Numeric ranges.
- Related-record existence.
- User permissions.
- Business-state transitions.

The frontend may perform additional validation for usability, but it is not a substitute for server-side validation.

### 15.2 Database relationships

The API must respect the relationships defined in the Prisma schema.

Examples:

- A patient profile belongs to one user.
- A doctor profile belongs to one user.
- A doctor can be associated with multiple clinics through `DoctorClinic`.
- A receptionist can be associated with multiple clinics through `ReceptionistClinic`.
- A service belongs to a specialisation.
- A doctor offers services through `DoctorService`.
- A doctor offers consultation types through `DoctorConsultationType`.
- A session belongs to a doctor-clinic association.
- A time slot belongs to a session.
- An appointment belongs to a patient, service, consultation type and time slot.
- A slot reservation links a time slot to an appointment.

### 15.3 Booking integrity

Booking must be implemented as a transaction.

The service must recheck availability at the point of reservation. It must not rely on an earlier search response.

The unique constraints on `SlotReservation.timeSlotId` and `SlotReservation.appointmentId` must be handled safely.

If two patients attempt to reserve the same slot concurrently:

- Only one transaction may successfully secure the slot.
- The other request must receive a conflict response.
- No duplicate appointment reservation may remain.
- No partially created appointment may remain.

### 15.4 Patient overlap prevention

The current schema does not have a database unique constraint that prevents a patient from having two overlapping active appointments.

The application must therefore enforce this rule transactionally.

The check must consider the actual start and end times of the relevant slots, not merely whether two appointments use the same `timeSlotId`.

### 15.5 Booking eligibility

A booking is accepted only when:

- The patient is authenticated and active.
- The patient's email is verified.
- The slot is available.
- The slot has not started.
- The slot is not blocked.
- The session is active.
- The doctor-clinic association is active.
- The doctor account is eligible.
- The clinic is active.
- The service is active.
- The doctor offers the service.
- The doctor offers the consultation type.
- The selected slot belongs to the selected session.
- The service duration is compatible with the available slot and session.
- The patient has no overlapping active appointment.

### 15.6 Appointment status transitions

The API must enforce valid status transitions.

| Current status | Allowed next state | Notes |
|---|---|---|
| `PENDING` | `CONFIRMED` | Valid hold confirmed before expiry. |
| `PENDING` | `CANCELLED` | Hold released or abandoned, with the appropriate history handling. |
| `CONFIRMED` | `RESCHEDULED` | New slot secured successfully. |
| `CONFIRMED` | `CANCELLED` | Valid cancellation. |
| `CONFIRMED` | `COMPLETED` | Consultation completed after its start time. |
| `RESCHEDULED` | `RESCHEDULED` | Appointment moved again. |
| `RESCHEDULED` | `CANCELLED` | Valid cancellation. |
| `RESCHEDULED` | `COMPLETED` | Consultation completed after its start time. |
| `CANCELLED` | None | Terminal state. |
| `COMPLETED` | None | Terminal state for the current release. |

Every status change must be recorded in `AppointmentStatusHistory`.

### 15.7 Rescheduling integrity

Rescheduling must secure the new slot before releasing the old slot.

The appointment reference remains unchanged.

If the new slot is unavailable or any validation fails, the original appointment and reservation must remain intact.

### 15.8 Cancellation integrity

Cancellation must update the appointment, status history and reservation consistently.

The old slot becomes available only after the cancellation transaction commits.

A notification failure must not reverse a successful cancellation.

### 15.9 Hold expiry

The agreed hold period is 10 minutes.

The application must enforce expiry even if a background cleanup process has not yet removed the expired reservation.

A late confirmation request must not succeed simply because an expiry job has not run.

### 15.10 Schedule integrity

The API must validate:

- Session start before session end.
- Valid slot duration.
- No prohibited doctor-session overlap.
- Clinic opening-hour boundaries.
- Active doctor-clinic association.
- No silent removal of booked slots.
- Valid recurring-template date ranges.
- Correct local-time interpretation for recurring schedules.

### 15.11 Deactivation integrity

Doctor, clinic, service and user deactivation must preserve historical appointment data.

Before deactivating an entity that affects future appointments, the service must identify and handle affected appointments through the approved workflow.

### 15.12 Support integrity

Support-request types and statuses must use the schema enums.

The API must enforce request ownership and clinic scope.

### 15.13 Feedback integrity

The current `Feedback` model supports one feedback record per appointment through a unique `appointmentId`.

The API must validate:

- The appointment belongs to the authenticated patient.
- The appointment is completed.
- No feedback record already exists.
- Rating is within the accepted 1–5 range.
- Comment length does not exceed 1,000 characters.

### 15.14 BigInt and decimal handling

All `BigInt` identifiers are serialised as strings.

Decimal fees are returned as decimal strings. Calculations must not rely on JavaScript floating-point arithmetic where exact currency values are required.

### 15.15 Transaction boundaries

The following operations require transactional handling:

- Patient registration and profile creation.
- Booking hold creation and slot reservation.
- Hold confirmation.
- Hold expiry and release.
- Rescheduling.
- Cancellation.
- Appointment status changes and history creation.
- Deactivation workflows affecting related records.
- Role changes and session revocation.
- Operations that must preserve the last active Administrator.

External email delivery should happen after the relevant database transaction commits.

---

## 16. Error handling

### 16.1 Standard error response

All API errors use a consistent envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid information.",
    "details": [
      {
        "field": "email",
        "message": "Enter a valid email address."
      }
    ]
  }
}
```

The `details` property is optional.

Error responses must not expose:

- Stack traces.
- Database credentials.
- SQL queries.
- Prisma internal error details.
- Password hashes.
- Session tokens.
- Verification tokens.
- Reset tokens.
- Unnecessary personal or medical information.

### 16.2 HTTP status codes

| Status | Meaning | Example |
|---|---|---|
| `200 OK` | Successful retrieval or update. | Profile retrieved. |
| `201 Created` | Resource created successfully. | Support request created. |
| `204 No Content` | Successful operation without response body. | Session ended. |
| `400 Bad Request` | Malformed or invalid request. | Invalid query parameter. |
| `401 Unauthorized` | Authentication missing or invalid. | Session expired. |
| `403 Forbidden` | Authenticated user lacks permission for the operation. | Patient attempts an administrator route. |
| `404 Not Found` | Resource does not exist or is not visible to the user. | Another patient's appointment. |
| `409 Conflict` | Current resource state conflicts with the request. | Slot already reserved. |
| `422 Unprocessable Entity` | Request is structurally valid but violates a business rule. | Attempt to complete an appointment before it starts. |
| `429 Too Many Requests` | Rate limit exceeded. | Repeated login attempts. |
| `500 Internal Server Error` | Unexpected server failure. | Unhandled application error. |

### 16.3 Standard error codes

| Error code | Meaning | Typical HTTP status |
|---|---|---:|
| `VALIDATION_ERROR` | Invalid request fields. | 400 |
| `UNAUTHENTICATED` | User is not authenticated. | 401 |
| `INVALID_CREDENTIALS` | Login details are invalid. | 401 |
| `ACCOUNT_INACTIVE` | Account cannot be used. | 403 or generic authentication response |
| `ACCESS_DENIED` | User lacks permission. | 403 |
| `RESOURCE_NOT_FOUND` | Resource is missing or not visible. | 404 |
| `EMAIL_NOT_VERIFIED` | Email verification is required. | 403 |
| `SLOT_UNAVAILABLE` | Requested slot cannot be reserved. | 409 |
| `PATIENT_APPOINTMENT_OVERLAP` | Patient already has an overlapping active appointment. | 409 |
| `RESOURCE_CONFLICT` | Resource state conflicts with the requested change. | 409 |
| `INVALID_APPOINTMENT_STATE` | Appointment cannot perform the requested transition. | 422 |
| `HOLD_EXPIRED` | Temporary booking hold has expired. | 409 |
| `CANCELLATION_WINDOW_CLOSED` | Online cancellation or rescheduling is no longer allowed. | 422 |
| `RATE_LIMIT_EXCEEDED` | Request limit exceeded. | 429 |
| `INTERNAL_SERVER_ERROR` | Unexpected server failure. | 500 |

The implementation should use these codes consistently. Additional codes require a documented reason and must not duplicate an existing meaning.

### 16.4 Validation errors

Validation errors should identify the relevant field without returning internal validation-library output.

Example:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid information.",
    "details": [
      {
        "field": "slotMinutes",
        "message": "Slot duration must be a valid positive value."
      }
    ]
  }
}
```

### 16.5 Conflict errors

A slot conflict should be explicit and safe for the frontend to handle.

Example:

```json
{
  "error": {
    "code": "SLOT_UNAVAILABLE",
    "message": "This appointment slot is no longer available."
  }
}
```

The API must not return internal database constraint names or SQL details.

### 16.6 Central error handling

Express should use a central error-handling middleware.

The middleware should:

1. Identify known validation errors.
2. Identify known authentication and authorisation errors.
3. Translate known database conflicts into safe API errors.
4. Log unexpected errors securely.
5. Return the standard error envelope.
6. Avoid exposing internal stack traces to the client.

---

## 17. Non-functional and security considerations

### 17.1 Performance

The API should be designed to meet the agreed performance targets:

| Operation | Target |
|---|---:|
| Doctor search | p95 within 2 seconds |
| Booking, rescheduling and cancellation | p95 within 3 seconds |

Measurements must use agreed test conditions and realistic data volumes.

Performance targets are not guaranteed merely by defining the endpoint. They require implementation, indexing, profiling and testing.

### 17.2 Concurrency and scalability

The agreed initial concurrency target is 500 simultaneous users.

Booking operations require particular attention because concurrent requests may attempt to reserve the same slot or create overlapping appointments for one patient.

The implementation should use:

- Database transactions.
- Unique constraints.
- Appropriate transaction isolation and locking.
- Application-level overlap checks.
- Controlled retry behaviour for transient conflicts.
- Background processing for notifications and reminders.

### 17.3 Availability and recovery

The agreed target is 99.5% availability.

The project also identifies:

- Daily database backups.
- Restoration testing before release.
- A four-hour recovery target.
- A maximum one-day data-loss window.

These targets require operational implementation and evidence. They are not achieved by the API route design alone.

### 17.4 Security controls

The API must follow the agreed CC-9 requirements and the relevant CC-30 security design.

Controls include:

- HTTPS with TLS 1.2 or later in production.
- Secrets stored outside source code.
- Secure password hashing.
- Server-side input validation.
- Parameterised database access through Prisma.
- Output encoding in the frontend.
- Appropriate security headers.
- Restrictive CORS configuration.
- CSRF protection for cookie-authenticated state-changing requests.
- Login and recovery rate limiting.
- Server-side session expiry and revocation.
- Role and ownership checks.
- Audit logging of relevant events.
- Safe error messages.

### 17.5 Password and authentication security

The API must apply the agreed password policy consistently to all account types.

Password values must never be logged, returned in responses or included in email messages.

The API must avoid account enumeration through login, registration and password-recovery responses.

### 17.6 Session security

The API must enforce the agreed 30-minute inactivity and eight-hour maximum session limits.

Sessions must be revocable server-side. Account deactivation, role changes and password recovery must revoke affected sessions in accordance with the security requirements.

### 17.7 Authorisation

Every protected route must have an explicit access rule.

The service layer must enforce ownership and clinic scope. Frontend menu visibility is not an authorisation mechanism.

### 17.8 Privacy

The API must:

- Collect only the information needed for the relevant workflow.
- Restrict patient information to authorised users.
- Avoid exposing consultation notes through receptionist endpoints.
- Exclude identifiable patient information from aggregate reports.
- Avoid medical details in notifications.
- Record relevant consent information.
- Preserve historical records where required.
- Support a controlled process for data-subject requests.

### 17.9 Audit logging

Relevant security and administrative actions must be recorded.

Audit entries must not include passwords, password hashes, raw session tokens, verification tokens, reset links or unnecessary medical details.

The API provides read-only access to audit records for authorised administrators.

### 17.10 Input and output protection

The API validates all input server-side.

Prisma must be used through safe query patterns. Raw SQL, where unavoidable, must use parameterised queries.

User-generated text must be safely encoded when displayed by the frontend.

The API must not accept arbitrary field names, query operators or sort expressions from the client.

### 17.11 Notification resilience

A failure to send an email must not prevent a successful appointment operation.

Notification processing must be asynchronous or otherwise separated from the core transaction.

The API and notification worker must handle retries without creating duplicate notifications or changing an already committed appointment.

### 17.12 Accessibility and compatibility

The frontend and API should support the agreed browser and responsive requirements.

The API should return clear validation errors and predictable response structures so the frontend can provide accessible feedback.

The initial interface language is English.

---

## 18. Requirement traceability

### 18.1 Purpose

This section maps API areas to the requirements and supporting design work. It is intended to help reviewers and implementers trace each route group to its source.

### 18.2 Functional traceability

| API area | Requirement sources | Main implementation dependency |
|---|---|---|
| Registration and login | CC-2 registration and login requirements | User, Role, Patient, UserSession |
| Email verification and password recovery | CC-9 identity and password requirements | EmailVerificationToken, PasswordResetToken |
| Role-based access | CC-2 RBAC; CC-9 access-control requirements | User, Role, ReceptionistClinic |
| Doctor and service discovery | CC-5 search and profile requirements | Doctor, Specialisation, Service, DoctorService |
| Clinic discovery | CC-5 and CC-6 clinic requirements | Clinic, ClinicOpeningHour |
| Doctor availability | CC-3 availability requirements | DoctorClinic, SessionTemplate, Session, TimeSlot |
| Booking and temporary holds | CC-3 booking and status requirements | Appointment, SlotReservation |
| Rescheduling and cancellation | CC-3 rescheduling and cancellation requirements | Appointment, SlotReservation, AppointmentStatusHistory |
| Patient dashboard | CC-5 patient profile and dashboard requirements | User, Patient, Appointment |
| Doctor dashboard | CC-3 doctor dashboard requirements | Doctor, Appointment, TimeSlot, Session |
| Reception workflows | CC-4 reception requirements | ReceptionistClinic, Appointment |
| Support requests | CC-4 support requirements | SupportRequest, SupportReply |
| Notifications | CC-4 notification requirements | Notification |
| Feedback | CC-5 feedback requirements | Feedback, Appointment |
| Administration | CC-6 administration requirements | User, Doctor, Clinic, Service, schedule models |
| Reports | CC-6 report requirements | Appointment, AuditLog and related entities |
| Audit logs | CC-9 logging requirements | AuditLog |
| Privacy and consent | CC-9 privacy requirements | ConsentRecord |
| Performance and availability | CC-10 non-functional requirements | API, database, infrastructure and tests |
| Database integrity | CC-26 | Current Prisma schema |
| Security implementation | CC-30 | Authentication, middleware, authorisation and data protection |

### 18.3 Booking traceability

| Requirement | API design coverage |
|---|---|
| `FR-BOOK-01` | Patient booking from a doctor's available slot. |
| `FR-BOOK-02` | Booking summary and confirmation before final booking. |
| `FR-BOOK-03` | Optional visit reason, maximum 500 characters. |
| `FR-BOOK-04` | Confirmed appointment and unique reference. |
| `FR-BOOK-05` | Transactional protection against double booking. |
| `FR-BOOK-06` | Reject past or already-started slots. |
| `FR-BOOK-07` | Reject overlapping active patient appointments. |
| `FR-BOOK-08` | Reject inactive doctor, service or clinic. |
| `FR-BOOK-09` | Trigger confirmation notification after commit. |
| `FR-BOOK-10` | Excluded: external calendar integration. |
| `FR-BOOK-11` | Excluded: online payments. |
| `FR-BOOK-12` | Validate session, slot and blocked status server-side. |
| `FR-BOOK-13` | Transactional changes and standard error responses. |
| `FR-STAT-01` | Five appointment statuses only. |
| `FR-STAT-02` | Ten-minute temporary Pending hold. |
| `FR-STAT-03` | Confirmed and Rescheduled status meanings. |
| `FR-STAT-04` | Cancellation and reason handling. |
| `FR-STAT-05` | Doctor or authorised receptionist completion. |
| `FR-STAT-06` | Appointment status history. |
| `FR-STAT-07` | Patient dashboard status display. |
| `FR-RSC-01` | Patient rescheduling to another slot with the same doctor. |
| `FR-RSC-02` | Secure new slot before releasing old slot. |
| `FR-RSC-03` | Release old slot and retain appointment reference. |
| `FR-RSC-04` | Patient cancellation within the agreed window. |
| `FR-RSC-05` | Release cancelled appointment slot. |
| `FR-RSC-06` | Enforce two-hour online change cutoff. |
| `FR-RSC-07` | Notify patient and doctor after successful changes. |
| `FR-AVL-01` to `FR-AVL-07` | Doctor and administrator schedule management, with receptionist view-only access. |
| `FR-DOC-01` to `FR-DOC-08` | Doctor dashboard, appointment details, completion and consultation information. |

### 18.4 Security traceability

| Security area | API control |
|---|---|
| Identity verification | Email verification before booking. |
| Password security | Agreed password length, secure hashing and generic responses. |
| Session security | Server-side expiry, revocation and secure cookies. |
| Access control | Default-deny route protection and role checks. |
| Ownership | Patient and doctor ownership enforcement. |
| Reception access | Clinic-scoped permissions through `ReceptionistClinic`. |
| Data protection | Explicit response selection and restricted sensitive data. |
| Audit | Read-only audit-log API and central audit service. |
| Input security | Server-side validation and safe Prisma queries. |
| Privacy | Consent records, minimised responses and aggregate reports. |
| Notifications | No medical details in external notification content. |
| Administrator second factor | Should requirement; schema and implementation dependency. |

### 18.5 Non-functional traceability

| Requirement area | API design consideration |
|---|---|
| Performance | p95 search and booking-operation targets. |
| Scalability | Initial 500-user concurrency target. |
| Availability | 99.5% availability target. |
| Recovery | Daily backups and restoration testing. |
| Usability | Predictable responses and field-level validation errors. |
| Responsiveness | Frontend compatibility with the documented viewport range. |
| Accessibility | API errors structured to support accessible frontend feedback. |
| Maintainability | Layered backend, documented routes and automated tests. |
| Data handling | UTC storage and `Asia/Colombo` display/input. |

---

## 19. Open decisions, schema gaps and implementation dependencies

### 19.1 Purpose

This section distinguishes confirmed requirements, existing database support and features that need further implementation work.

An API route or design description must not be interpreted as proof that the feature has already been implemented.

### 19.2 Confirmed requirements-review decisions

The CC-16 review records the following decisions:

| Item | Decision |
|---|---|
| Public doctor search | Public, read-only discovery is permitted. |
| Booking authentication | Booking requires login and verified email. |
| Appointment statuses | Five statuses: Pending, Confirmed, Rescheduled, Cancelled and Completed. |
| Pending status | Temporary 10-minute booking hold, not a clinic approval stage. |
| Rescheduling/cancellation | Two-hour online change limit. |
| Rescheduling target | Same doctor only. |
| Rescheduling count | No fixed limit in this release. |
| Receptionist schedule access | View only. |
| Schedule editing | Doctors and administrators. |
| Doctor deactivation | Handle affected appointments through reassignment or cancellation and notify affected users. |
| Consultation types | In-person and Video. |
| Video meeting links | Clinic supplies them outside the system; no new API-managed field is required. |
| Online payment | Won't have. |
| Calendar integration | Won't have. |
| Email | Built for security emails and optional notification copies. |
| Notification channels | In-app and email; no SMS. |
| Reminder | One reminder 24 hours before. |
| Support attachments | Won't have. |
| Retention | Seven years is a team decision, not a claim that the law prescribes that period. |
| Password minimum | 15 characters, passphrases allowed. |
| Login lockout | Five failed attempts and a 15-minute lock. |
| Session expiry | 30 minutes idle and eight hours maximum. |
| Administrator second factor | Should, using a one-time email code. |
| Initial concurrency | 500 users. |
| Availability | 99.5% target. |
| Recovery | Four-hour recovery target and daily backups. |
| Interface language | English initially. |

### 19.3 Current schema support

| Feature | Current schema support | API implication |
|---|---|---|
| User and role management | Supported | Use `User` and `Role`. |
| Patient profile | Supported | Use `Patient`. |
| Doctor profile | Supported | Use `Doctor`. |
| Doctor-clinic association | Supported | Use `DoctorClinic`. |
| Receptionist-clinic assignment | Supported | Use `ReceptionistClinic`. |
| Services and specialisations | Supported | Use `Service` and `Specialisation`. |
| Consultation types | Supported | Use `ConsultationType`. |
| Recurring availability | Supported | Use `SessionTemplate`. |
| Dated sessions | Supported | Use `Session`. |
| Time slots | Supported | Use `TimeSlot`. |
| Temporary slot reservation | Supported | Use `SlotReservation.heldUntil`. |
| Appointment status history | Supported | Use `AppointmentStatusHistory`. |
| Arrival indicator | Supported | Use `Appointment.arrivedAt` and `arrivedByUserId`. |
| Notifications | Supported | Use `Notification` and its actual enum values. |
| Support requests and replies | Supported | Use `SupportRequest` and `SupportReply`. |
| Feedback | Supported | Use `Feedback`. |
| Audit logging | Supported | Use `AuditLog`, including its limited `details` field. |
| Consent records | Supported | Use `ConsentRecord`. |
| Sessions | Supported | Use `UserSession`. |
| Email verification | Supported | Use `EmailVerificationToken`. |
| Password reset | Supported | Use `PasswordResetToken`. |
| Login attempts | Supported | Use `LoginAttempt`. |

### 19.4 Schema gaps requiring resolution

| Feature or requirement | Current limitation | Required action |
|---|---|---|
| Staff and walk-in account setup links | No account-setup token model or token purpose exists. `User.passwordHash` is non-nullable. | Add an approved account-setup token model or equivalent and resolve password-hash creation before implementing the setup flow. |
| Administrator email second factor | No dedicated MFA challenge/code model exists. | Add approved storage and expiry/replay controls before implementing the second-factor verification route. |
| Consultation notes | No `ConsultationNote` model exists. | Define a separate clinical-note model, ownership rules, retention and API contract before implementation. |
| Account-closure requests | No dedicated request model exists. | Define a controlled data-subject request workflow and its storage requirements. |
| FAQ content | No FAQ model exists. | Use approved static content or introduce a model if administrator-managed FAQ content is required. |
| Specialisation activation | No `isActive` field exists on `Specialisation`. | Do not implement activation/deactivation without a schema change. |
| Cancellation source | No dedicated cancellation-source enum or field exists. | Use status-history actor information where sufficient, or propose a schema change if a separate source value is required. |
| Separate arrival entity | No separate arrival model exists. | Use the existing appointment arrival fields. |
| Dedicated availability-block entity | No `AvailabilityBlock` model exists. | Use `TimeSlot.status` and `blockedReason` for the current design. |

### 19.5 Booking implementation dependencies

The following must be implemented and tested:

1. A transactional slot reservation service.
2. Safe handling of unique-constraint conflicts.
3. Patient overlap prevention.
4. Ten-minute hold expiry.
5. Transactional confirmation.
6. Transactional rescheduling.
7. Transactional cancellation and reservation release.
8. Appointment status-history creation.
9. Notification creation after successful database commits.
10. A reliable background process for hold expiry and reminders.

### 19.6 Security implementation dependencies

The following require implementation evidence:

- Secure session-cookie configuration.
- Server-side session expiry and revocation.
- Password hashing and the agreed password policy.
- Login rate limiting and lockout.
- Email verification and password reset.
- CSRF protection for cookie-authenticated state-changing routes.
- Administrator second-factor workflow.
- Audit logging and access restrictions.
- Role and clinic-scope middleware.
- Safe error handling.
- Privacy and retention processes.

The CC-30 document is a draft design dependency. Its proposed details must not be treated as proof that the corresponding controls are already implemented.

### 19.7 Retention and privacy

The agreed seven-year retention period is a team decision for the project.

It must not be described as a statutory retention period unless supported by an appropriate legal source.

Account closure, anonymisation and deletion must preserve records that are required for the agreed retention and operational purposes. The API must not perform uncontrolled cascading deletion.

### 19.8 Change control

The requirements baseline was frozen on 8 November 2026.

Any subsequent change to a frozen requirement should be recorded through the agreed Jira change-request process, including:

- Requirement ID.
- Requested change.
- Reason.
- Affected API routes.
- Affected database entities.
- Security and privacy implications.
- Tests and documentation affected.
- Approval decision.

---

## 20. Implementation and testing handover

### 20.1 Backend implementation structure

The API should use a layered structure similar to:

```text
server/
└── src/
    ├── config/
    ├── middleware/
    ├── routes/
    ├── controllers/
    ├── services/
    ├── validators/
    ├── security/
    ├── utils/
    └── app.js
```

The precise repository structure may follow the team's existing conventions, but responsibilities should remain separated.

| Layer | Responsibility |
|---|---|
| Routes | Define HTTP methods, paths and middleware. |
| Middleware | Authentication, role checks, validation and common request processing. |
| Controllers | Translate HTTP requests into service calls and responses. |
| Services | Implement business rules and transaction boundaries. |
| Validators | Validate request bodies, query strings and route parameters. |
| Security | Password, session, token, audit and access-control functions. |
| Utilities | Shared formatting, pagination, time and response helpers. |

### 20.2 Prisma implementation

The API must use the current Prisma schema and generated Prisma Client.

Implementation must:

- Use the actual model and field names.
- Avoid querying fields that do not exist.
- Use explicit `select` and `include` structures.
- Avoid returning complete user records.
- Convert `BigInt` values safely before JSON serialisation.
- Preserve Decimal precision.
- Use transactions for multi-record operations.
- Handle unique-constraint conflicts safely.
- Avoid physical deletion of referenced historical records.

### 20.3 API testing

The following test areas are required.

| Test area | Expected evidence |
|---|---|
| Registration | Valid patient registration creates the correct user and patient records. |
| Duplicate registration | Duplicate email and identity-number cases do not disclose another account's information. |
| Password validation | Minimum length, maximum accepted length and permitted characters are enforced. |
| Login | Valid login creates a session; invalid credentials return a generic error. |
| Lockout | Five failed attempts trigger the agreed 15-minute lock. |
| Session expiry | Idle and absolute expiry are enforced server-side. |
| Logout | Revoked sessions cannot be reused. |
| Email verification | Expired and used tokens are rejected. |
| Password reset | Reset token is single-use; successful reset revokes active sessions. |
| Role access | A patient cannot access administrator routes. |
| Patient ownership | A patient cannot retrieve or modify another patient's appointment. |
| Doctor ownership | A doctor cannot retrieve another doctor's appointment. |
| Reception clinic scope | A receptionist cannot access an unassigned clinic. |
| Public discovery | Public search returns only approved public information. |
| Booking | A valid free slot can be held and confirmed. |
| Double booking | Concurrent attempts to reserve one slot result in one successful reservation only. |
| Patient overlap | An overlapping active appointment is rejected. |
| Past booking | A past or already-started slot is rejected. |
| Hold expiry | An expired hold cannot be confirmed. |
| Rescheduling | The new slot is secured before the old reservation is released. |
| Failed rescheduling | Failure preserves the original appointment and reservation. |
| Cancellation | Cancellation updates status history and releases the slot. |
| Cancellation cutoff | Online changes inside the two-hour window are rejected. |
| Completion | An appointment cannot be completed before its start time. |
| Arrival | Arrival can be recorded and undone without changing appointment status. |
| Schedule changes | Booked slots cannot be silently removed. |
| Doctor deactivation | Affected appointments are handled before deactivation completes. |
| Support | Users can access only their permitted requests and replies. |
| Feedback | Only eligible completed appointments can receive one feedback record. |
| Notifications | Delivery failure does not roll back the underlying operation. |
| Notification privacy | External notification content contains no medical details. |
| Audit | Relevant events are recorded; audit routes cannot update or delete entries. |
| Reports | Aggregate reports do not expose identifiable patient information. |
| BigInt serialisation | Large identifiers are returned as strings without precision loss. |
| Decimal serialisation | Fees retain exact decimal values. |
| CSRF | Unauthorised cross-site state-changing requests are rejected. |
| Error handling | Internal stack traces and database details are not returned. |

### 20.4 Automated testing

The project should use the agreed automated testing tools and conventions.

Core booking and security tests should be prioritised. The agreed back-end coverage target is 70%, subject to the team's measurement approach.

Tests must use fictional patient and staff data. Real patient records must not be used in development or testing.

### 20.5 Integration testing

Integration tests should verify complete workflows rather than isolated route responses.

Priority workflows include:

1. Patient registration, email verification and login.
2. Doctor search and availability retrieval.
3. Temporary booking hold and confirmation.
4. Concurrent booking attempts.
5. Patient appointment overlap rejection.
6. Rescheduling and release of the previous slot.
7. Cancellation and rebooking of the released slot.
8. Reception-assisted booking and clinic-scope enforcement.
9. Doctor completion of an appointment.
10. Notification generation and delivery failure handling.
11. Administrator doctor deactivation and affected-appointment handling.
12. Support request creation, reply and status update.
13. Audit-log recording and read-only retrieval.

### 20.6 API documentation maintenance

The API design must be updated when an approved change affects:

- Route paths or HTTP methods.
- Request or response structures.
- Role permissions.
- Database relationships.
- Business rules.
- Error codes.
- Security controls.
- Requirement traceability.

Implementation must not silently introduce routes that conflict with this document.

### 20.7 Definition of completion

CC-75 is ready for technical review when:

- The API architecture and conventions are documented.
- All in-scope API areas have route definitions.
- Request and response conventions are consistent.
- Role and ownership restrictions are explicit.
- Booking, rescheduling and cancellation rules match the agreed requirements.
- The route design matches the actual CC-26 Prisma schema.
- Unsupported features and schema dependencies are clearly identified.
- Security and privacy requirements are represented accurately.
- Error handling and validation rules are documented.
- Requirement traceability is provided.
- Implementation and testing handover requirements are clear.
- The document has been checked for contradictory routes, enum values, field names and status definitions.

**End of CC-75 API Design**