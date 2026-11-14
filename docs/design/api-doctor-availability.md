# ChronoCare API Design: Doctor availability (CC-35)

This is the detailed contract for the doctor availability endpoints built in CC-35. The full API list is in [api.md](api.md) (CC-75), section 6.

**Module:** Software Development Practices
**Related work:** CC-35 – Doctor Availability API with Tests
**Status:** API contract documented; service, controller, dependency-injected routes and HTTP-level tests implemented; CC-34 authentication integration pending
**Base path:** `/api`
**Backend:** Node.js, Express 5, Prisma 6
**Database:** MySQL 8
**Timezone:** `Asia/Colombo` for all user-entered and displayed schedule dates and times

---

## 1. Purpose and scope

This document defines the REST API contract for managing doctor availability.

The CC-35 implementation currently provides service-layer operations for:

- Creating and listing individual doctor sessions.
- Creating and listing recurring weekly schedule templates.
- Creating and listing doctor availability blocks.
- Generating time slots for sessions.
- Rejecting overlapping or invalid sessions.
- Preventing availability blocks from deactivating slots with active bookings.
- Deactivating overlapping free time slots when an availability block is created.

The implementation also includes:

- Availability controllers for handling HTTP requests and responses.
- A dependency-injected Express router factory.
- Jest and Supertest tests for the availability endpoints.
- Safe error-detail handling for the recognised booked-slot conflict.

The router requires the project's authentication and authorisation middleware from CC-34 before it can be mounted in the production route index.

**Important implementation distinction:** The availability router and controller have been implemented and tested using injected test middleware. They are not yet integrated with the real CC-34 authentication implementation, and the production endpoints must not be exposed until that integration is completed.

## 2. General conventions

### 2.1 Base URL

All endpoints use the `/api` prefix.

Example:

`/api/doctors/me/sessions`

### 2.2 Content type

Requests containing JSON bodies must use:

`Content-Type: application/json`

### 2.3 Date and time handling

- Date-only values use `YYYY-MM-DD`.
- Time-only values use 24-hour `HH:mm` format.
- Schedule input and output represent `Asia/Colombo` local time.
- Datetimes are stored in UTC in the database.
- The server must not interpret schedule input using its own local timezone.
- Date ranges use inclusive start and end dates unless an endpoint specifies otherwise.

### 2.4 Identifiers

Database identifiers are positive integers.

For the `/doctors/me/` endpoints, the doctor ID is resolved by the controller through an injected doctor-identity resolver. Clients must not supply an arbitrary doctor ID to select another doctor's schedule.

### 2.5 Response conventions

Successful responses use the following envelope:

```json
{
  "success": true,
  "data": {}
}
```

For list responses:

```json
{
  "success": true,
  "data": []
}
```

Errors follow the existing API error format:

```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "The supplied request is invalid."
  }
}
```

Where a recognised client error contains useful and safe structured details, those details may be returned under `error.details`.

The current global error handler exposes structured details specifically for the `BOOKED_SLOTS_AFFECTED` conflict. It does not expose arbitrary error details or internal server-error information.

## 3. Authentication and authorisation

Schedule-changing endpoints must not be exposed without authentication and authorisation.

The intended permissions are:

| Role | View availability | Manage schedules |
|---|---:|---:|
| Doctor | Yes | Own schedule only |
| Administrator | Yes | Any doctor's schedule, subject to the applicable admin API |
| Receptionist | Yes | No |
| Patient | Public availability only, where permitted by the search API | No |

The doctor identity used for `/doctors/me/` endpoints must be resolved from the authenticated user. Clients must not be allowed to supply an arbitrary doctor ID to impersonate another doctor.

The availability router accepts the following dependencies:

- `authenticate`: authentication middleware.
- `authorizeAvailabilityViewer`: middleware that checks permission to view availability.
- `authorizeAvailabilityManager`: middleware that checks permission to manage availability.
- `resolveDoctorId`: function that resolves the authenticated account's doctor profile.
- `service`: availability service dependency, with the production service used by default when no alternative is injected.

Authentication is applied to every route. View permission is applied to GET endpoints, while management permission is applied to POST endpoints.

The current route tests use test-only middleware to verify these boundaries. This does not replace or verify the actual CC-34 authentication implementation.

The exact middleware imports, `req.user` structure and role-checking implementation must follow CC-34. They must not be independently recreated in CC-35.

**Production integration remains pending:** The availability router must not be mounted in `server/src/routes/index.js` until the actual CC-34 middleware and doctor-identity resolver are available and integrated.

## 4. Doctor session endpoints

### 4.1 List a doctor's sessions

**Method:** `GET`
**Path:** `/api/doctors/me/sessions`

Returns the authenticated doctor's sessions within a date range.

**Query parameters:**

| Parameter | Required | Description |
|---|---:|---|
| `from` | Yes | Start date, `YYYY-MM-DD` |
| `to` | Yes | End date, `YYYY-MM-DD` |
| `clinicId` | No | Restrict results to a clinic |

**Example request:**

`GET /api/doctors/me/sessions?from=2026-11-01&to=2026-11-30&clinicId=1`

**Expected successful response:** `200 OK`

```json
{
  "success": true,
  "data": [
    {
      "id": 12,
      "doctorId": 3,
      "clinicId": 1,
      "startsAt": "2026-11-11T03:30:00.000Z",
      "endsAt": "2026-11-11T07:30:00.000Z",
      "slotLength": 30,
      "isActive": true,
      "timeSlots": [
        {
          "id": 101,
          "startsAt": "2026-11-11T03:30:00.000Z",
          "endsAt": "2026-11-11T04:00:00.000Z",
          "isActive": true
        }
      ]
    }
  ]
}
```

The datetime values above are illustrative UTC representations, not fixed session data.

The service returns sessions ordered by start time and includes their time slots ordered by start time.

### 4.2 Create a doctor session

**Method:** `POST`
**Path:** `/api/doctors/me/sessions`

Creates an individual session and generates its time slots.

**Request body:**

```json
{
  "clinicId": 1,
  "date": "2026-11-11",
  "startsAt": "09:00",
  "endsAt": "13:00",
  "slotLength": 30
}
```

**Expected successful response:** `201 Created`

The response contains the created session and its generated time slots.

**Validation rules:**

- The clinic must exist and be active.
- The doctor must be active and assigned to the clinic.
- The session must fall within the clinic's opening hours.
- The end time must be after the start time.
- The slot length must satisfy the scheduling rules.
- The session must not overlap another active session for the same doctor, including sessions at other clinics.
- Invalid input must be rejected without creating partial records.

## 5. Recurring schedule template endpoints

### 5.1 List schedule templates

**Method:** `GET`
**Path:** `/api/doctors/me/schedule-templates`

Returns the authenticated doctor's recurring schedule templates.

**Query parameters:**

| Parameter | Required | Description |
|---|---:|---|
| `clinicId` | No | Restrict results to a clinic |
| `includeInactive` | No | Include inactive templates; defaults to `false` |

The `includeInactive` query parameter accepts only the string values `true` and `false`.

**Expected successful response:** `200 OK`

The response contains the matching templates and their generated sessions.

Templates are ordered by weekday and then start time. Generated sessions are ordered by start time.

### 5.2 Create a recurring schedule template

**Method:** `POST`
**Path:** `/api/doctors/me/schedule-templates`

Creates a weekly recurring schedule for a specified date range.

**Request body:**

```json
{
  "clinicId": 1,
  "weekday": 3,
  "startsAt": "09:00",
  "endsAt": "13:00",
  "slotLength": 30,
  "validFrom": "2026-11-01",
  "validUntil": "2026-12-31"
}
```

`weekday` follows JavaScript's weekday numbering:

- Sunday: `0`
- Monday: `1`
- Tuesday: `2`
- Wednesday: `3`
- Thursday: `4`
- Friday: `5`
- Saturday: `6`

**Expected successful response:** `201 Created`

```json
{
  "success": true,
  "data": {
    "template": {},
    "generatedSessionCount": 9,
    "sessions": []
  }
}
```

The example count is illustrative.

**Validation rules:**

- The date range must be valid.
- The weekday must be an integer between `0` and `6`.
- At least one matching weekday must occur within the selected date range.
- Every generated session must satisfy the individual session rules.
- The doctor must be active and assigned to the clinic.
- No generated session may overlap another active session for that doctor.
- The template and generated sessions must be created transactionally. If validation or creation fails, partial schedule records must not remain.

**Current implementation limitation:** The service requires `validUntil`, even though the Prisma schema permits a nullable value. This API contract therefore requires a finite end date. Indefinite recurring templates are not included in the current CC-35 scope.

## 6. Availability block endpoints

### 6.1 List availability blocks

**Method:** `GET`
**Path:** `/api/doctors/me/availability-blocks`

Returns the authenticated doctor's availability blocks within a date range.

**Query parameters:**

| Parameter | Required | Description |
|---|---:|---|
| `from` | Yes | Start date, `YYYY-MM-DD` |
| `to` | Yes | End date, `YYYY-MM-DD` |
| `clinicId` | No | Restrict results to a clinic and doctor-wide blocks |

**Example request:**

`GET /api/doctors/me/availability-blocks?from=2026-11-01&to=2026-11-30&clinicId=1`

**Expected successful response:** `200 OK`

The response contains the matching availability blocks in ascending start-time order.

**Clinic filtering behaviour:** When `clinicId` is supplied, the current service includes:

- Blocks belonging to the specified clinic.
- Doctor-wide blocks where `clinicId` is `null`.

This ensures that a clinic calendar does not omit doctor-wide unavailability.

When no clinic ID is supplied, the service returns the doctor's availability blocks across clinics.

### 6.2 Create an availability block

**Method:** `POST`
**Path:** `/api/doctors/me/availability-blocks`

Creates a doctor-wide or clinic-specific block.

If `clinicId` is omitted or `null`, the block applies across the doctor's clinics. If a clinic ID is supplied, the block applies to that clinic.

**Request body – clinic-specific example:**

```json
{
  "clinicId": 1,
  "date": "2026-11-11",
  "startsAt": "10:00",
  "endsAt": "11:00",
  "reason": "Personal commitment"
}
```

**Request body – doctor-wide example:**

```json
{
  "date": "2026-11-11",
  "startsAt": "10:00",
  "endsAt": "11:00",
  "reason": "Personal commitment"
}
```

**Expected successful response:** `201 Created`

```json
{
  "success": true,
  "data": {
    "block": {},
    "deactivatedSlotCount": 2
  }
}
```

The deactivated slot count is illustrative.

**Validation and booking-protection rules:**

- The doctor must exist and be active.
- For a clinic-specific block, the doctor must be assigned to that active clinic.
- The end time must be after the start time.
- The reason is optional and must not exceed 255 characters.
- Only active, overlapping time slots belonging to the relevant doctor and clinic scope are considered.
- If any affected slot has an active allocation, the entire block operation must be rejected.
- No block record or slot deactivation should be written when booked slots are affected.
- When there are no affected bookings, the block is created and overlapping free slots are deactivated.
- Existing appointment records and allocations must not be deleted, silently reassigned or cancelled.

**Booked-slot conflict response:** `409 Conflict`

```json
{
  "error": {
    "code": "BOOKED_SLOTS_AFFECTED",
    "message": "The block cannot be created because one or more affected time slots have active bookings. Contact the clinic administrator to arrange those appointments.",
    "details": {
      "affectedAppointments": [
        {
          "timeSlotId": 101,
          "startsAt": "2026-11-11T03:30:00.000Z",
          "endsAt": "2026-11-11T04:00:00.000Z",
          "appointment": {
            "id": 25,
            "reference": "CC-EXAMPLE",
            "status": "Confirmed"
          }
        }
      ],
      "affectedAppointmentCount": 1
    }
  }
}
```

The example appointment data is illustrative. Actual values must come from the database.

The global error handler currently exposes these structured details for `BOOKED_SLOTS_AFFECTED`. Arbitrary error details and internal server-error information are not included in the response.

## 7. HTTP status codes

| Status | Meaning | Example |
|---|---|---|
| `200 OK` | Request completed successfully | Listing sessions or templates |
| `201 Created` | Resource created successfully | Creating a session, template or block |
| `400 Bad Request` | Invalid input or date range | Invalid weekday or time |
| `401 Unauthorized` | Authentication missing or invalid | Unauthenticated request |
| `403 Forbidden` | Authenticated user lacks permission | Receptionist attempts to change a schedule |
| `404 Not Found` | Requested doctor, clinic or resource does not exist or is unavailable | Inactive doctor |
| `409 Conflict` | Request conflicts with existing schedule or bookings | Overlapping session or booked slot affected |
| `500 Internal Server Error` | Unexpected server error | Unhandled database or application failure |

## 8. Business rules and requirement traceability

| Requirement | API behaviour |
|---|---|
| FR-AVL-01 | Doctors can create and view their own individual sessions. |
| FR-AVL-02 | Doctors can create and view recurring weekly schedule templates for a finite date range. |
| FR-AVL-03 | Doctors can create availability blocks; overlapping free slots are deactivated. |
| FR-AVL-04 | A block affecting an actively booked slot is rejected with affected appointment details. |
| FR-AVL-05 | Availability changes must be reflected in the availability data used by search and profile features. |
| FR-AVL-06 | Session and slot data provides the basis for a calendar showing available and unavailable periods. |
| CC-16 permission decision | Receptionists have view-only access to doctor availability. |
| NFR-DATA-01 | Schedule input and display use `Asia/Colombo`; stored datetimes use UTC. |

## 9. Implementation dependencies and limitations

1. **CC-34 authentication:** The availability router accepts injected authentication, authorisation and doctor-identity dependencies. The actual CC-34 middleware and authenticated-user structure are not yet integrated. The router must not be mounted in the production route index until that integration is completed. Test-only middleware does not establish production authentication.

2. **Error details:** The global error handler now safely returns structured details for the recognised `BOOKED_SLOTS_AFFECTED` conflict. It does not expose arbitrary error details, stack traces, SQL information or internal file paths in server-error responses.

3. **Service and API tests:** Service, scheduling-rule, timezone, availability-block and HTTP route tests are implemented. Supertest exercises the six availability routes using injected test dependencies. These tests verify route behaviour and test-only permission boundaries; they do not verify the real CC-34 integration or a complete production HTTP deployment.

4. **Update operations:** The current availability service does not export session-update or schedule-template-update functions. PATCH endpoints are therefore not included in this contract.

5. **Concurrency:** Transactional validation prevents partial writes in the tested execution path. However, concurrent booking and availability-block operations still require appropriate database-level protection before full concurrency safety can be claimed.

6. **Availability search integration:** Search and profile endpoints must use the active slot state so that deactivated free slots are no longer presented as bookable. This integration must be verified separately; passing the CC-35 tests does not establish that all search and profile endpoints already honour this rule.

7. **Production route mounting:** The router is implemented as a dependency-injected factory and tested independently. It is not yet mounted in `server/src/routes/index.js`, because the real CC-34 authentication integration remains pending.

8. **Update and cancellation scope:** The current API contract covers creation and listing operations. It does not provide PATCH or DELETE operations for sessions, templates or availability blocks.

## 10. Current CC-35 completion status

| Area | Status |
|---|---|
| Session creation and listing service | Implemented |
| Recurring template creation and listing service | Implemented |
| Availability block creation and listing service | Implemented |
| Timezone and scheduling-rule tests | Implemented |
| Booked-slot protection tests | Implemented |
| Error response details for `BOOKED_SLOTS_AFFECTED` | Implemented and tested |
| Availability controllers | Implemented and linted |
| Express availability router factory | Implemented and exercised by route tests |
| Supertest availability endpoint tests | Implemented and passing with test-only dependencies |
| API documentation | Updated to reflect current implementation |
| CC-34 authentication integration | Blocked by CC-34 dependency |
| Production route mounting | Pending CC-34 integration |
| Real authentication and authorisation verification | Pending CC-34 integration |
| Availability search/profile integration | Requires separate verification |
| Database-level concurrency protection | Not established |
| Final full test and lint verification | Passed for the current implementation |

**Latest verification results:**

```text
Test Suites: 8 passed, 8 total
Tests:       94 passed, 94 total
Snapshots:   0 total
```

ESLint also completed successfully with no reported errors.

These results confirm the current automated test and lint status. They do not establish real CC-34 authentication integration, production route availability, search/profile integration or database-level concurrency safety.

**Completion criterion:** CC-35 should only be considered fully integrated when the real CC-34 authentication and authorisation middleware is connected, the protected router is mounted in the production route index, the integrated HTTP behaviour is verified, the relevant availability requirements are confirmed, and the documented API behaviour matches the resulting implementation.