# CC-30 Security design: authentication, role matrix and data protection

- **Jira ticket:** CC-30 (Sprint 2)
- **Owner:** Nandun De Silva (Back-end and Security lead)
- **Reviewer:** Chavinda
- **Builds on:** CC-9 security and privacy requirements, CC-2 roles and RBAC, CC-3, CC-4, CC-5, CC-6 functional requirements, CC-11 assumptions, CC-12 priorities (final, agreed at CC-16)
- **Used by:** CC-26 database design (section 9), CC-75 API design (sections 5 and 10), CC-32 registration, CC-33 login, CC-34 role middleware, CC-78 Chapter 3
- **Status:** For approval (revised after the CC-16 requirements review held on 6 Nov 2026). Section 1.2 shows, for every control, whether it is built, in review, planned, a design choice or deferred. The values that CC-16 agreed (lock-out, session limits, 15-character minimum, 7-year retention, administrator second factor as Should, email, reception view only, public search) are no longer marked *proposed*; section 12 lists every decision and where it was made.
- **CC-75 check (follow-up, not part of this review):** the CC-75 API list has not been written yet. When it is, the CC-75 author and the CC-30 owner check every endpoint against the matrix in 5.3 and the list in section 10, and any difference is fixed in a small CC-30 update.

## 1. Purpose and scope

CC-9 says **what** ChronoCare must do to be secure and private (41 requirements). This document says **how** the system will do it: which mechanism, in which part of the system, with which settings, and which ticket builds it.

In scope:

- authentication: registration, email verification, login, sessions, logout, password reset, staff account setup and the administrator second factor
- authorisation: the roles, the full role and permission matrix, and how every API route is protected
- data protection: transport, secrets, passwords, medical data, backups, retention and error handling
- input handling, security headers, CORS, CSRF and rate limits
- the audit log
- what the database (CC-26) and the API (CC-75) need from this design
- traceability of every CC-9 requirement to a design decision

Out of scope: hosting and deployment choices (Sprint 5), and security testing (Sprint 5 security testing task), which tests this design.

### 1.1 Design principles

| # | Principle | Where it shows |
| --- | --- | --- |
| P1 | **Deny by default.** Nothing is allowed unless a rule allows it. | Route rules (section 5.2) |
| P2 | **The server decides.** The browser only shows or hides things; every check runs on the API. | Middleware (section 4) |
| P3 | **Defence in depth.** Each threat is stopped by more than one control. | Section 11 |
| P4 | **Least privilege.** Each role gets only what its tasks need. | Role matrix (section 5.3) |
| P5 | **Secure by default.** Safe settings are the default in code; unsafe ones need a deliberate change. | Config (section 7) |
| P6 | **Nothing secret in Git, nothing sensitive in logs or emails.** | Sections 6 and 8 |

### 1.2 Implementation status (11 Nov 2026, after CC-32 merged)

This document is a design: most of it is not built yet. Every control is in one of five states:

| State | Meaning | Controls |
| --- | --- | --- |
| **Built** | Merged into `develop` | helmet headers including HSTS, CORS limited to `CLIENT_ORIGIN`, 100 kB body limit, `x-powered-by` removed, central error handler, secrets in `server/.env` checked at start-up, Prisma for all database access (CC-31); security fields in the schema (CC-26); patient registration (CC-32, PR #31, merged 11 Nov 2026): Zod `validate` middleware and registration schema, HMAC pepper + bcrypt 12, password rules (name and email check, about 154,000 common and breached passwords: the full NCSC 100k and xato 100k lists, plus the 15 to 64-character entries of the xato 1 million list), NIC **or** passport required with duplicate checks on both (AS-02), registration in one transaction with the Patient role only, privacy notice shown with its version and consent refused for an old version (`409`), `PrivacyConsent` row, same `202` answer for duplicates that does not claim an email was sent, registration rate limit 5 per hour per IP (`429`), `checkOrigin` CSRF check on every `POST`, `PUT`, `PATCH` and `DELETE` with the `X-ChronoCare-Request` header added by `client/src/api/client.js`, `ACCOUNT_CREATED` and `REGISTRATION_DUPLICATE_ID` audit rows |
| **In review** | Code written, pull request open, not merged | None at the time of writing |
| **Planned** | A ticket exists and the design is agreed | CC-33: login, logout, `cc_session` cookie and `UserSession` rows, lock-out, login rate limit. CC-34: `requireAuth`, `requireRole`, route safety test, `react/no-danger` lint rule. Sprint 3: sending email, email verification, password reset, account setup, change password, session clean-up job, admin unlock |
| **Design choice** | Not a CC-16 requirement decision: set by this design and reviewed in the CC-30 pull request. Can be changed later by a change ticket | Decisions 8 and 10 to 14 in section 12, and the values marked *design choice* (rate limits, 72-hour setup link, 30-day clean-up, audit and backup retention) |
| **Deferred** | Designed now, built later | Sprint 4: administrator second factor (4.8), audit log admin view and `system-status`, account closure, notes access with a reason. Sprint 5: HTTPS hosting, backups and restore test, security testing |

The *Built in* column of section 13 gives the same information per requirement.

## 2. Security architecture

Every request goes through the same layers. A request is rejected at the first layer that fails, and only the last layers touch the database.

```mermaid
flowchart LR
  B[Browser<br/>React app] -- HTTPS only --> M
  subgraph API[Express API]
    M[1. helmet headers<br/>2. CORS<br/>3. body size limit<br/>4. cookie parser<br/>5. CSRF origin check<br/>6. rate limit on auth routes] --> A[7. requireAuth<br/>session check]
    A --> R[8. requireRole<br/>route rule]
    R --> V[9. Zod validation]
    V --> C[Controller]
    C --> S[Service<br/>10. ownership check]
    S --> P[Prisma ORM]
  end
  P --> DB[(MySQL 8)]
  S -. security events .-> L[(Audit log)]
```

| Layer | Component | Stops | Status |
| --- | --- | --- | --- |
| 1 | `helmet()` | Clickjacking, MIME sniffing, script injection impact; sends the HSTS header so browsers keep using HTTPS. **HTTPS itself (TLS and the HTTP → HTTPS redirect) is the job of the hosting proxy**, see section 6 and CC-25 | **Built in CC-31** |
| 2 | `cors({ origin: CLIENT_ORIGIN, credentials: true })` | Other websites reading API responses in a browser | **Built in CC-31** |
| 3 | `express.json({ limit: '100kb' })` | Very large request bodies | **Built in CC-31** |
| 4 | `cookie-parser` | — (reads the session cookie) | CC-33 |
| 5 | `checkOrigin` | Cross-site request forgery | CC-32 |
| 6 | `express-rate-limit` | Password guessing across accounts, request floods | CC-33 (login), Sprint 4 hardening (all auth routes) |
| 7 | `requireAuth` | Requests without a valid, active session | CC-34 |
| 8 | `requireRole(...roles)` | A role using another role's functions | CC-34 |
| 9 | `validate(zodSchema)` | Wrong type, length or format; unexpected fields | CC-32 onwards |
| 10 | Ownership check in each service | Reading or changing another user's or clinic's records by changing an ID | Every feature ticket |
| — | `errorHandler` | Stack traces and SQL shown to users | **Built in CC-31** |

**New packages** (added by the ticket that first needs them): `bcrypt`, `jsonwebtoken`, `cookie-parser`, `express-rate-limit`, `nodemailer`.

**New settings** in `server/.env` and `server/.env.example` (CC-33): `JWT_SECRET` (at least 32 random bytes, different on every laptop and server), `PASSWORD_PEPPER` (32 random bytes, 4.1; changing it needs the rotation steps in 4.1, otherwise existing passwords stop working), `MFA_ENCRYPTION_KEY` (32 random bytes, 4.8, Sprint 4), `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. `server/src/config/env.js` checks them at start-up, like the existing settings.

## 3. Session design (decision)

### 3.1 Options considered

The options follow the OWASP Session Management Cheat Sheet (OWASP Foundation, n.d.e).

| Option | How it works | Can a session be ended at once (SEC-SES-03, SEC-AC-04)? | XSS risk | Decision |
| --- | --- | --- | --- | --- |
| A. JWT in `localStorage`, sent in a header | Token holds the user and role; server only checks the signature | **No**: the token stays valid until it expires | High: any injected script can read it | Rejected (breaks SEC-SES-02, SEC-SES-03) |
| B. Stateless JWT in an HttpOnly cookie | Same token, but scripts cannot read it | **No**: same problem as A | Low | Rejected (breaks SEC-SES-03, SEC-AC-04) |
| C. **Signed JWT in an HttpOnly cookie + session table** | Token only holds a session ID; the server checks the session row and the user on every request | **Yes**: revoke the row and the next request fails | Low | **Chosen** |
| D. Opaque random session ID in a cookie + session table | Same as C without the signature | Yes | Low | Equivalent to C; C keeps the JWT library already planned in the stack and adds a signature check before any database read |

### 3.2 Chosen design

- On login the server creates a random 32-byte session token, stores only its SHA-256 hash in a new `UserSession` row (`tokenHash`), and sets **one cookie**, `cc_session`, holding a signed JWT with only: `sid` (the session token), `sub` (user ID), `iat`, `exp`. A copy of the database therefore contains no usable session tokens.
- The JWT does **not** contain the role. The role is read from the database on every request, so a role change or deactivation takes effect on the very next request (SEC-AC-04).
- Cookie settings (SEC-SES-02):

| Setting | Value | Why |
| --- | --- | --- |
| `httpOnly` | `true` | Scripts cannot read the token (stops theft by XSS) |
| `secure` | `true` in production | Only sent over HTTPS. Browsers also accept it on `http://localhost` in development |
| `sameSite` | `'lax'` | Not sent on cross-site form posts or background requests (CSRF), but still sent when the user opens a ChronoCare link from an email |
| `path` | `/api` | Only sent to the API |
| `maxAge` | 8 hours | Matches the absolute session limit |

- Session limits, enforced on the **server** (SEC-SES-01, values agreed at CC-16):
  - **idle limit 30 minutes:** `requireAuth` refuses a session whose `lastActivityAt` is older than 30 minutes, and ends it (sets `revokedAt`)
  - **absolute limit 8 hours:** refused when `expiresAt` (login time + 8 hours) has passed
  - `lastActivityAt` is updated at most once a minute per session, to avoid a database write on every request
- A **new session ID** is created on every successful login and after the administrator's second factor (SEC-SES-04). No session exists before login, so there is nothing to fix in place.
- **Privilege changes always end the user's sessions (SEC-SES-04, SEC-AC-04).** When an administrator changes a user's role, deactivates them, or changes a receptionist's clinic assignments, the same transaction revokes **all** of that user's `UserSession` rows and writes the audit row (`ROLE_CHANGED`, `ACCOUNT_DEACTIVATED`, `CLINIC_ASSIGNMENT_CHANGED`). The user must log in again, and the new session is created with the new role and clinics. A privilege change never takes effect inside an existing session; reading the role from the database on every request (3.3) is an extra safety net, not the mechanism.
- **JWT rules:** signed with **HS256** using `JWT_SECRET`, and verified with the algorithm fixed to `['HS256']` (any other algorithm, including `none`, is refused), issuer `chronocare-api`, audience `chronocare-web`, and `exp` checked. A token with a wrong signature or claim is refused before any database read. **Key rotation:** changing `JWT_SECRET` makes every cookie invalid, so all users simply log in again (sessions last at most 8 hours, and the `UserSession` rows, not the JWT, are the source of truth). The secret is stored like the password pepper (4.1).
- The React app shows a warning 2 minutes before the idle limit and sends the user to the login page when the API answers `401`. This is for convenience only; the server enforces the limit.

### 3.3 What `requireAuth` does on every protected request

```mermaid
flowchart TD
  A[Request with cc_session cookie] --> B{Cookie present and<br/>JWT signature valid?}
  B -- no --> X[401 Not logged in]
  B -- yes --> C{UserSession with this tokenHash<br/>and revokedAt empty?}
  C -- no --> X
  C -- yes --> D{Idle under 30 min and<br/>before expiresAt?}
  D -- no --> E[End session: set revokedAt] --> X
  D -- yes --> F{User isActive?}
  F -- no --> E
  F -- yes --> G[req.user = userId, role, patientId,<br/>doctorId, clinicIds<br/>update lastActivityAt if older than 1 min] --> H[next: requireRole]
```

A `401` response always uses the same generic message, so it does not tell an attacker which check failed.

### 3.4 The logged-in user (`req.user`) and how it maps to CC-26

A user's login is the `User` row, but patients and doctors also have a **separate profile row with its own ID**. Appointments point to the **profile** ID, not the `User` ID, so ownership checks must use the right one. `requireAuth` loads them all in one query and sets:

| Field | Value | Source in CC-26 | Set for |
| --- | --- | --- | --- |
| `req.user.userId` | `User.id` | `UserSession.userId` | Everyone |
| `req.user.role` | `PATIENT`, `DOCTOR`, `RECEPTIONIST` or `ADMIN` | `User.roleId` → `Role.code` | Everyone |
| `req.user.patientId` | `Patient.id` | `Patient.userId = User.id` | Patients (otherwise `null`) |
| `req.user.doctorId` | `Doctor.id` | `Doctor.userId = User.id` | Doctors (otherwise `null`) |
| `req.user.clinicIds` | list of `clinicId` | `ReceptionistClinic` rows with `userId = User.id` and `isActive = true` | Receptionists (otherwise empty) |

**Which ID each table uses:**

| Table and field | Points to |
| --- | --- |
| `Appointment.patientId` | `Patient.id` (use `req.user.patientId`) |
| `Session.doctorId` (an appointment's doctor is `Appointment` → `TimeSlot` → `Session.doctorId`) | `Doctor.id` (use `req.user.doctorId`) |
| `Session.clinicId` | `Clinic.id` (compare with `req.user.clinicIds`) |
| `UserSession.userId`, `AccountToken.userId`, `AuditLog.userId`, `PrivacyConsent.userId`, `Notification.userId`, `ReceptionistClinic.userId` | `User.id` (use `req.user.userId`) |

## 4. Authentication flows

### 4.1 Password rules and storage

| Rule | Design | Requirement |
| --- | --- | --- |
| Length | **15 to 64 characters**, spaces and all printable characters allowed, no composition rules | SEC-PW-01 (15, agreed at CC-16) |
| bcrypt limit | Following the OWASP Password Storage Cheat Sheet (OWASP Foundation, n.d.d): bcrypt only uses the first **72 bytes**, and one character can take up to 4 bytes in UTF-8, so 64 characters can be more than 72 bytes. To accept every allowed password in full and **never truncate silently**, the server first normalises the password (Unicode NFC), then computes **HMAC-SHA-256** of it with a server-side key (`PASSWORD_PEPPER` in `server/.env`), encodes the 32-byte result in Base64 (44 ASCII characters, no zero bytes) and gives *that* to bcrypt. Every character of the password therefore counts. Length is checked in **characters** (15 to 64) before hashing | SEC-PW-01, SEC-PW-03 |
| Common passwords | Rejected if found in a bundled list of breached passwords (file in `server/src/security/`, checked in memory, no outside service). At least **100,000** entries, checked by a test. Sources: the full NCSC 100k most-used passwords (from Have I Been Pwned) and the full xato top 100,000, plus the 15 to 64-character entries of the xato 1 million list: about 154,000 unique entries in lower case | SEC-PW-02 |
| Personal data | Rejected if it contains the user's email name part or full name (case ignored) | SEC-PW-02 |
| Storage | `bcrypt` with **cost factor 12** over the pre-hash above. Only the bcrypt hash is stored in `User.passwordHash`, which is **nullable**: it is `NULL` (never an empty string) until a staff member or walk-in patient completes account setup (4.7) | SEC-PW-03 |
| Pepper safe-keeping and rotation | **Backup and access:** the production pepper (and `JWT_SECRET`, `MFA_ENCRYPTION_KEY`) is kept in the host's secret settings and in one offline copy in a password manager; only the Back-end lead and one named deputy can read it. Development laptops each use their own random value. **Version:** today's hashes are pepper version 1. When a new pepper is introduced, new hashes get a prefix (`p2$` + bcrypt hash) and `PASSWORD_PEPPER_V1` stays configured, so the server knows which pepper to use; no database change is needed. **Planned rotation:** each user's hash is re-made with the new pepper at their next successful login (the password is known at that moment); after a set period, users still on the old version must reset their password, and the old pepper is removed. **Pepper leaked** (database still safe): rotate as above, which is low urgency because the pepper alone reveals no password. **Pepper and database both leaked, or pepper lost:** all users must set a new password through *Forgot password*; sessions are revoked and users are emailed | SEC-PW-03, SEC-DATA-02 |
| Never readable | Passwords are never logged, never returned by the API, never emailed. Zod schemas strip them from anything that is logged | SEC-PW-03, SEC-LOG-03 |
| Shown to user | A strength hint while typing and the rules in plain words; the server makes the decision | SEC-PW-01 |

### 4.2 Registration (CC-32)

1. The visitor fills in the form: email, password, full name, mobile number, NIC or passport (AS-02, agreed at CC-16), optional preferences, and ticks the **unticked privacy notice box** (PRV-01). **What this box means:** the person confirms they have been shown the privacy notice (its version is recorded in `PrivacyConsent`). It is an **acknowledgement**, not blanket consent to all processing of their health data. The lawful basis for processing appointment and health data (for example providing the requested healthcare service) is stated in the privacy notice and is confirmed by the module tutor or a legal reviewer, not by this checkbox. **Optional preferences** are separate switches that are off or on by choice and can be changed later (reminders `remindersEnabled`, email copies `emailCopyEnabled`, preferred clinic and contact method). There is no marketing processing in this version.
2. `POST /api/auth/register` runs through rate limit → Zod validation (SEC-IN-01).
3. The service normalises the email (trim, lower case) and checks the password rules (4.1).
4. Inside **one database transaction**, it creates the `User` with the **Patient** role (FR-REG-06; the role is never taken from the request), `isActive = true`, `emailVerifiedAt = null`, the `Patient` profile, and a `PrivacyConsent` row recording the patient's **acknowledgement** of the current `PrivacyNotice` version, with the date (PRV-01). The table keeps its CC-26 name, but the row records an acknowledgement that the notice was shown, not consent as the lawful basis for processing (see step 1). The database's **unique indexes** on email (and NIC/passport) make duplicates impossible even when two requests arrive at the same moment (FR-DUP-03).
5. **One answer for every case.** The screen and the API always return the **same** `202` and the same message: "If this email can be used, we have sent you a link. Check your inbox." Only the emails differ, and each email goes **only to an address the person already controls**:

| Case | Screen and API | Email to the address entered in the form | Existing account | Audit |
| --- | --- | --- | --- | --- |
| New email, new or no NIC/passport | Same `202` | Verification link (4.3) | Account created | `ACCOUNT_CREATED` |
| Email already registered (whatever the NIC/passport) | Same `202` | This is the existing owner's own address, so the owner gets a **neutral notice** with no link and no token: "Someone tried to create a ChronoCare account with this email address. You already have an account. If this was you, log in, or use *Forgot password*. If it was not you, you can ignore this email." | Not changed. A registration attempt never starts a password reset; a reset only starts when the user asks (4.6) | None (the owner is told directly) |
| New email, but the NIC/passport is on another account | Same `202` | "We could not create a ChronoCare account with the details you entered. Please contact the clinic for help." It does **not** say which field matched, and never shows the other account's name or email | Not changed, and its owner is **not** emailed, because the attempt came from an address that is not theirs | `REGISTRATION_DUPLICATE_ID`, so reception or an administrator can help if the person contacts the clinic |

   **Why this meets SEC-PW-04, FR-DUP-04 and PRV-02:** the screen never reveals whether an email or NIC/passport is registered, and no email ever goes to an address that did not ask for it.

   **Remaining risk (stated openly):** in the third case, a person who enters **their own** email can tell, because no verification link arrives, that the NIC/passport is already used. This cannot be removed completely while registration must refuse a duplicate NIC/passport (FR-DUP-03), because any refusal is visible to the person who asked. It is limited by: the message never names the field or the other account; registration is rate limited (5 per hour per IP, section 7); every attempt is audited with `REGISTRATION_DUPLICATE_ID`, so repeated probing shows up; and NIC/passport is only collected if AS-02 is agreed (decision 9). If CC-16 finds this risk too high, the alternative is to stop using NIC/passport as a uniqueness check and let reception merge duplicate patients.
6. `ACCOUNT_CREATED` is audited inside the same transaction. **Emails are sent only after the transaction has committed:** the service saves a `Notification` row (status `PENDING`) in the transaction and sends it afterwards, so an email is never sent for an account that was rolled back, and a slow or failing mail server never holds the database transaction open (FR-NOT-10). The verification link is in that email (4.3). **The link's token is never stored in the `Notification` row:** the row holds only the type, the user and the status, and the raw token exists only in the API's memory between the commit and the send (decision 5 says what happens when a send fails).

A receptionist registering a walk-in patient (FR-REC-06) uses the same service, without a password: the patient receives a one-time setup link instead (4.7).

### 4.3 Email verification (CC-38)

- The link contains a **random 32-byte token** (`crypto.randomBytes`).
- Only the **SHA-256 hash** of the token is stored in `AccountToken`, with purpose `EMAIL_VERIFICATION`, `expiresAt` = 24 hours, `usedAt` (SEC-ID-02). A stolen database does not reveal working links.
- **Keeping the token out of logs, history and the Referer header.** A token in a normal query string (`?token=...`) would be written to the proxy and server request logs, kept in browser history and could be sent to other sites in the `Referer` header. So:
  - the token is in the **fragment** of the link, after `#`: `https://<site>/verify-email#token=...`. Browsers never send the fragment to any server, so it is not in request logs and not in the `Referer` header
  - the React page reads the token and **removes it from the address bar** at once (`history.replaceState`), so the history entry no longer holds it
  - the page sends the token in the **body** of `POST /api/auth/verify-email`. No API route accepts a token in its URL, and the request log records method, path and status only, never request bodies (SEC-LOG-03)
  - the `Referrer-Policy: no-referrer` header (helmet default, built in CC-31) is sent, and these pages load no third-party scripts, images or fonts
  - the page shows a **Confirm my email** button instead of submitting by itself, so an email security scanner that opens the link does not use up the token
  - the same rules apply to password reset links (4.6) and setup links (4.7)
- Using the link sets `User.emailVerifiedAt` and consumes the token **atomically** in the same transaction (section 6, *Link and code tokens*). A used or expired token gives the same message: "This link is no longer valid", with a button to send a new one.
- **Booking requires a verified email** (SEC-ID-01, FR-BOOK-01): the booking service refuses with `403 EMAIL_NOT_VERIFIED`. Logging in is allowed before verification, so the patient can see a "verify your email" banner and resend the link.

### 4.4 Login and lock-out (CC-33)

Generic messages, lock-out and rate limits follow the OWASP Authentication Cheat Sheet (OWASP Foundation, n.d.a) and NIST SP 800-63B-4 (Temoshok et al., 2025).

```mermaid
sequenceDiagram
  actor U as User
  participant W as React app
  participant A as API /api/auth/login
  participant D as MySQL
  U->>W: email + password
  W->>A: POST (Origin checked, rate limited)
  A->>D: find user by email
  alt no user, wrong password, deactivated or locked
    A->>D: if the user exists and is NOT locked: failedLoginCount + 1 (atomic), lock at 5
    A->>D: audit LOGIN_FAILED / ACCOUNT_LOCKED
    A-->>W: 401 "Incorrect email or password"
  else password correct, user without MFA
    A->>D: one transaction: reset failedLoginCount, create session row, audit LOGIN_SUCCESS
    A-->>W: 200 + Set-Cookie cc_session, { role }
    W->>U: role dashboard (FR-LOG-04)
  else password correct, administrator with MFA set up (4.8)
    A->>D: create MFA challenge only, audit MFA_CHALLENGE_CREATED (no session, no counter reset)
    A-->>W: 200 + Set-Cookie cc_mfa, { mfaRequired: true }
    W->>U: "Enter the code from your authenticator app"
  end
```

**A session is created only when the whole login has succeeded:** after the password for users without MFA, and only after the second factor for administrators with MFA (4.8). `LOGIN_SUCCESS` is written at that moment and never for the password step alone.

| Rule | Design | Requirement |
| --- | --- | --- |
| Generic message | Wrong email, wrong password, deactivated account and locked account all return **the same `401` and message**, "Incorrect email or password". A locked account owner is told by email, not on screen | SEC-PW-04, FR-LOG-02, FR-LOG-03 |
| Same timing | When the email does not exist, the server still runs one bcrypt compare against a dummy hash, so response time does not reveal registered emails | SEC-PW-04 |
| Lock-out | `User.failedLoginCount` + 1 per failed password. At **5** in a row `User.lockedUntil` = now + **15 minutes** (both agreed at CC-16) and the owner gets an email. The count is reset **only when the whole login succeeds** (for an administrator with MFA: after the second factor, 4.8). **Atomic under parallel requests:** the increment and the lock are one SQL statement, written with Prisma's parameterised `$executeRaw`, so two wrong passwords at the same moment both count: `UPDATE User SET failedLoginCount = CASE WHEN lockedUntil <= :now THEN 1 ELSE failedLoginCount + 1 END, lockedUntil = CASE WHEN failedLoginCount >= 5 THEN :now + 15 min ELSE NULL END WHERE id = :id AND (lockedUntil IS NULL OR lockedUntil <= :now)`. MySQL applies the `SET` parts **left to right**, so the `lockedUntil` part already sees the new count (writing `failedLoginCount + 1` there would lock one attempt early). A lock that has ended starts the count again at 1. The times are passed in from the API, not `NOW()`, so they are in UTC like the rest of Prisma's dates (CC-33, checked on MySQL) | SEC-PW-05 |
| Lock is temporary | Password attempts are refused until `lockedUntil`. Attempts during a lock are not counted and **do not extend** the lock (the server still runs the dummy bcrypt compare and returns the same `401`). When the lock ends the count starts again at 0 | SEC-PW-05 |
| Lock-out abuse | Anyone who knows a patient's email could type 5 wrong passwords to lock them out. **This design reduces the harm but does not fully prevent it.** What it does: the lock lasts only 15 minutes and is never made longer; it only blocks **password login** and does not end sessions that are already open; *Forgot password* keeps working during a lock (below); the lock-out email is sent **at most once per hour** per account, so the attack cannot flood the inbox. **Remaining risk:** the per-IP limit slows one address but does not stop an attacker who spreads requests over many IP addresses, or who targets accounts that already have several failures, so a determined attacker could keep re-locking an account every 15 minutes. **Detection:** every lock is audited (`ACCOUNT_LOCKED`); the administrator audit view (Sprint 4) flags any account locked **3 or more times in 24 hours** (*design choice*), and an administrator investigates using the audit rows (time, IP address). **Considered for later:** progressive delays before the lock and a CAPTCHA or other risk-based challenge after repeated failures; not in this version because they need extra services and the risk is accepted for a clinic system of this size (decision 2) | SEC-PW-05, SEC-LOG-01 |
| Getting back in | A legitimate user has three ways back: (1) **wait 15 minutes**: the lock ends by itself; (2) use **Forgot password**, which works during a lock, and a successful reset clears the lock and the count (4.6); (3) **contact the clinic**: an administrator can unlock the account after checking who the person is, audited as `ACCOUNT_UNLOCKED` (Sprint 3 user management). The lock-out email lists these three options | SEC-PW-05 |
| Per-IP limit | At most **10 login requests per 15 minutes per IP** (*design choice*, decision 10), then `429 Too many requests` | SEC-PW-06 |
| New session | A new session row and cookie on every login | SEC-SES-04 |
| Administrators | Step 4.8 runs before the session is created | SEC-AC-05 |

### 4.5 Logout (CC-33)

`POST /api/auth/logout` ends the session on the server (sets `UserSession.revokedAt`), clears the cookie and writes `LOGOUT`. The old token is useless even if it was copied, because `requireAuth` refuses a revoked session (SEC-SES-03, FR-LOG-05). Ended sessions are removed later by the clean-up job (4.9).

### 4.6 Forgotten password (Sprint 3)

1. `POST /api/auth/forgot-password` with an email. The answer is **always** "If an account exists, we have sent a link" (SEC-PW-04). Rate limited per IP and per email (SEC-PW-06).
2. If the account exists and is active: a random token, stored hashed in `AccountToken` with purpose `PASSWORD_RESET`, valid **30 minutes**, single use (SEC-ID-03). Earlier unused reset tokens for that user are cancelled.
3. The link carries the token in its fragment, as in 4.3. The reset page sends `POST /api/auth/reset-password` with the token and the new password in the body. The password rules (4.1) are checked first.
4. Then everything happens in **one database transaction**, in this order:
   1. **Consume the token** with one conditional update: set `usedAt = now` only where `tokenHash` matches, `purpose = PASSWORD_RESET`, `usedAt` is empty and `expiresAt` is in the future (in Prisma, `updateMany` and check that the count is 1). If 0 rows were updated, the transaction stops and the user sees "This link is no longer valid".
   2. Save the new password hash.
   3. Clear the lock-out (`failedLoginCount = 0`, `lockedUntil = null`).
   4. **Revoke all sessions** of the user (SEC-ID-04) and cancel any other unused reset tokens.
   5. Write the `PASSWORD_RESET` audit row.

   **Why two requests cannot both use one link:** step 1 is a single update and the database checks `usedAt` while it holds a lock on that row. If two requests arrive at the same moment, the second waits, then finds `usedAt` already set and updates 0 rows, so it fails. If any later step fails, the whole transaction is rolled back, including `usedAt`, so the link still works for a retry.
5. After the commit, the confirmation email is sent (as in 4.2): "Your password was changed. If this was not you, contact the clinic."

Changing the password while logged in (`POST /api/auth/change-password`, current password required) revokes all **other** sessions and keeps the current one (SEC-ID-04). It also cancels unused reset links. A wrong current password counts as a failed login and answers `400`, because `401` would mean the session has ended (CC-95).

### 4.7 Staff and walk-in account setup (Sprint 3)

- An administrator creates a Doctor, Receptionist or Administrator account with name, email, role and clinic(s) (FR-USR-01, FR-USR-06). **No password field exists** on that form (SEC-ID-05).
- The new user receives a **setup link**: `AccountToken` purpose `ACCOUNT_SETUP`, hashed, single use, valid **72 hours** (*design choice*), to choose their own password. The token is carried and consumed exactly like a reset token (4.3 fragment rules, 4.6 step 4 atomic update). The same flow is used for walk-in patients registered at reception (FR-REC-06, AS-22).
- Administrators can resend a setup link but can never see or set a password.

### 4.8 Administrator second factor (Should, built in CC-91)

SEC-AC-05 was agreed as **Should** at CC-16 (CC-9 Q1, D-18). CC-16 left the method open (D-19), because CC-12 said a one-time code by email and this design said an authenticator app. **CC-87 (16 Nov 2026) decided: authenticator app (TOTP) with recovery codes** (decision 15 in section 12). The comparison behind the decision:

| | One-time code by email | Authenticator app (TOTP) |
| --- | --- | --- |
| Security | The code goes to the mailbox. Anyone who gets into the mailbox (often protected by the same or a reused password) gets the code as well. NIST SP 800-63B-4 (Temoshok et al., 2025) does not accept email as an out-of-band authenticator | The secret stays on the administrator's phone, independent of the password and the mailbox. Accepted by NIST SP 800-63B-4 as a one-time-password authenticator |
| Cost to run | Free (Nodemailer from CC-38), but every administrator login sends an email and depends on the mail server | Free apps (Google or Microsoft Authenticator); nothing is sent, and it works offline |
| What we must build | Smaller: reuses `account-token.js` and the mailer from CC-38 | Larger: QR set-up, encrypted secret, recovery codes and replay check (the bullets below), one library and one small migration |
| How we test it | Read the code in Mailpit | Tests work out the expected code from a known test secret and a fixed time, so no phone is needed |
| If something goes wrong | Mail server down: no administrator can log in | Phone lost: a single-use recovery code, then set up again |

**Reason:** administrators can see and change everything, so they are the most valuable target (CC-9 D2), and an email code does not add a factor that is really separate from the password. The extra build work is acceptable because SEC-AC-05 is a Should for Sprint 4 and the design below is complete.

- **Method: an authenticator app (TOTP, RFC 6238; M'Raihi et al., 2011)**, for example Google or Microsoft Authenticator. Email codes are **not** used (see the comparison above).
- **Set-up:** the administrator scans a QR code once and confirms with one code. The TOTP secret is stored **encrypted** (AES-256-GCM, key `MFA_ENCRYPTION_KEY` in `server/.env`), never in plain text. 10 single-use **recovery codes** are shown once and stored hashed.
- **Login, step 1 (password):** for an administrator with MFA set up, a correct password does **not** create a session. Instead the server creates a **pre-authentication challenge**: a random 32-byte value, stored only as a SHA-256 hash in `AccountToken` with purpose `MFA_CHALLENGE`, valid **5 minutes**, single use, and sends it in a separate cookie `cc_mfa` (HttpOnly, Secure, SameSite=Strict, path `/api/auth/mfa`). This challenge gives access to nothing except `POST /api/auth/mfa/verify`. `requireAuth` ignores it. **How the verify route is protected:** the administrator has no session yet, so this route cannot use `requireAuth`. It is the only **pre-authentication** route (5.2) and is guarded by its own middleware, `requireMfaChallenge`, which refuses with the generic `401` unless the `cc_mfa` cookie matches an `AccountToken` with purpose `MFA_CHALLENGE` that is unused and not expired, and the user it belongs to is active, has the `ADMIN` role and has MFA enabled. Only then is the code checked. It has its own rate limit (section 7), and a session is created only on success (below).
- **TOTP settings** (the same on the server and in the app): **6 digits**, **30-second** time step, **HMAC-SHA-1** (the RFC 6238 default (M'Raihi et al., 2011) that every common authenticator app supports), issuer **ChronoCare**, account label = the administrator's email. A code is accepted for its own step or one step either side (clock drift).
- **Login, step 2 (code):** `POST /api/auth/mfa/verify` looks up the challenge, checks it is unused and not expired, then checks the 6-digit code.
- **Replay protection:** the server stores the number of the last accepted time step in `User.mfaLastUsedStep`. A code is accepted only if its step is **greater** than that number, so the same code (or an earlier one) can never be used twice.
- **Wrong codes have their own counter:** each wrong code adds 1 to a **separate** `User.mfaFailedCount` (atomic increment, as in 4.4). At **5** the account is locked for 15 minutes and the challenge is cancelled. A correct **password** never resets this counter, so starting a new password login does not give fresh code attempts. Both counters (`failedLoginCount`, `mfaFailedCount`) are reset only when the second factor succeeds.
- **Success is one transaction:** consume the challenge (conditional update: unused and not expired), move `mfaLastUsedStep` forward (conditional update: only if the new step is greater), reset both counters, create the **new** session row (SEC-SES-04) and write `MFA_SUCCESS` and `LOGIN_SUCCESS`. If either conditional update changes 0 rows, the whole transaction is rolled back and the request fails, so two requests with the same challenge or code at the same moment cannot both log in. Only after the commit is the `cc_mfa` cookie cleared and `cc_session` set.
- **Ending the challenge:** it ends when used, when it expires, after 5 wrong codes, or when a new password login starts a new challenge (the old one is cancelled, see 6 *Cancelling tokens*). Audit events: `MFA_CHALLENGE_CREATED`, `MFA_SUCCESS`, `MFA_FAILED`.
- **Recovery code** instead of the app code: same step 2, each recovery code works once (`usedAt`), audit `MFA_RECOVERY_CODE_USED`.
- **Database change when this is scheduled** (one small migration): `User.mfaSecretEncrypted`, `User.mfaEnabledAt`, `User.mfaLastUsedStep`, `User.mfaFailedCount`; a new `AccountTokenPurpose` value `MFA_CHALLENGE`; and a `MfaRecoveryCode` table (`userId`, `codeHash`, `usedAt`). No short codes are stored, so they cannot be guessed from a stolen database (see 6, *Link and code tokens*).
- **Built in CC-91.** An administrator who has not turned it on still uses the password, lock-out and session rules. After a lost phone, the administrator signs in with a recovery code, confirms the password on the **Sign-in security** page (`POST /api/auth/mfa/reset`, audit `MFA_RESET`) and sets up the app again.

### 4.9 Session and token clean-up and retention (Sprint 3)

- Rows are never needed after a session or link has ended: `requireAuth` already refuses expired and revoked sessions, and used or expired tokens are refused by the atomic update. The rows are only kept for a short time to help investigate a recent problem.
- A **clean-up job** runs once a day inside the API (Sprint 3) and deletes:
  - `UserSession` rows whose `revokedAt` or `expiresAt` is more than **30 days** ago (*design choice*, decision 11)
  - `AccountToken` rows that were used, cancelled or expired more than **30 days** ago
  - IP addresses in `PrivacyConsent` rows older than **12 months** (set to `NULL`, decision 12)
- **Audit-log retention is a separate job**, because the API's database account may only `INSERT` and `SELECT` audit rows (section 8). A small script, `npm run job:audit-retention -w server`, runs once a day from the server's scheduler (cron or Windows Task Scheduler in production, Sprint 5), **outside the API process**, with its own database account `chronocare_retention`. That account has only `SELECT` on `AuditLog`, `UPDATE` on the **`ipAddress` column only** (MySQL column-level grant) and `DELETE` on `AuditLog`. The script runs exactly two statements: set `ipAddress = NULL` on rows older than **12 months**, and delete rows older than **2 years** (decision 12). It cannot change any other column, so it cannot rewrite who did what. Its password is kept like the other secrets (4.1) and is not in the API's `.env`. Each run writes one audit row, `AUDIT_RETENTION_RUN`, with the number of rows cleared and deleted (no other details). In development everyone uses one local MySQL account, so these grants apply from deployment (Sprint 5)
- **Why 30 days and not longer:** session rows hold the IP address and browser of the user, which is personal data (PRV-02). The long-term record of who logged in and out is the audit log (section 8), not the session table. The existing `expiresAt` indexes in CC-26 keep the job fast.
- Sessions are also ended **at once**, without waiting for the job, on logout, password reset or change, role change, deactivation (revoked) and account closure (deleted, section 6).
- A user may have more than one active session (for example phone and laptop). Each one follows the 30-minute idle and 8-hour limits (3.2).
- **Built in CC-57:** the daily clean-up inside the API and `npm run job:audit-retention -w server`. The scheduler and the `chronocare_retention` account are set up in CC-96 (`docs/deployment.md` section 7).

## 5. Authorisation (RBAC)

### 5.1 Roles

Deny by default, server-side checks and ownership checks follow the OWASP Authorization Cheat Sheet (OWASP Foundation, n.d.b).

| Role | Code | How the account is created | Source |
| --- | --- | --- | --- |
| Visitor | (none) | Not logged in | CC-13 actor, AS-04 |
| Patient | `PATIENT` | Registers online, or registered at reception | AS-01, AS-22 |
| Doctor | `DOCTOR` | Created by an administrator | FR-USR-01 |
| Receptionist | `RECEPTIONIST` | Created by an administrator, assigned to one or more clinics | FR-USR-06 |
| Administrator | `ADMIN` | Created by an administrator; the first one by the seed script at installation | AS-06 |

Each user has **exactly one role** (FR-RBAC-02, AS-05). One administrator role covers all clinics (AS-07).

### 5.2 How every route is protected

Every route file declares its rule next to the route. A route with no `requireAuth` and no explicit `public()` marker is a bug (SEC-AC-01).

```js
// Example from a future appointments.routes.js (illustration only)
router.get('/', requireAuth, requireRole('PATIENT', 'DOCTOR', 'RECEPTIONIST', 'ADMIN'), list);
router.post('/', requireAuth, requireRole('PATIENT', 'RECEPTIONIST', 'ADMIN'), validate(bookSchema), book);
router.post('/:id/arrived', requireAuth, requireRole('RECEPTIONIST'), markArrived);
```

1. **`requireAuth`** (section 3.3): valid session, active user. Otherwise `401`.
2. **`requireRole(...roles)`**: the user's role is in the list. Otherwise `403 Access denied`, nothing is changed, and an `ACCESS_DENIED` audit entry is written (FR-RBAC-04, SEC-LOG-01).
3. **Ownership check in the service** (SEC-AC-02): the service always filters by the user, never trusting an ID from the URL alone.

| Scope in the matrix | Service rule |
| --- | --- |
| **Own** (Patient) | `where: { patientId: req.user.patientId }` (never `req.user.userId`, see 3.4) |
| **Own** (Doctor) | `where: { lastTimeSlot: { session: { doctorId: req.user.doctorId } } }` (CC-26 relation names) |
| **Clinic** (Receptionist) | `where: { clinicId: { in: req.user.clinicIds } }` |
| **All** (Administrator) | no filter, but every read of a patient record is audited (SEC-LOG-02) |

A record that exists but belongs to someone else returns **`404 Not found`**, not `403`, so IDs cannot be used to discover which records exist.

4. **Protected by structure, then tested (CC-34).** Routes are mounted on two routers: a small `publicRouter` holding only the public list below, and a `protectedRouter` mounted as `app.use('/api', requireAuth, protectedRouter)`. **Built in CC-34:** both are built from two tables in `server/src/routes/index.js`, and the safety test is `server/tests/route-safety.test.js`. Express 5 does not keep a router's mount path, so the test reads the tables rather than the app, and a route file may not nest another router (the test fails if it does). An unknown `/api` address also answers `401` without a login, so routes cannot be discovered. Every route on the protected router, including routes in nested routers, therefore inherits `requireAuth` from its parent, so forgetting it on one route is not possible. The safety test does not inspect handler code: it (a) checks that `publicRouter` contains exactly the public list, and (b) calls every route registered on the protected router (walking nested routers) **without a cookie** and expects `401`. CI blocks a merge that breaks either check (SEC-AC-01).

**Pre-authentication route** (a valid MFA challenge, no session yet): only `POST /api/auth/mfa/verify`, guarded by `requireMfaChallenge` (4.8). It is mounted on its own small `mfaRouter`, not on the public or protected router. The safety test checks that `mfaRouter` holds exactly this one route and that calling it without a valid `cc_mfa` cookie returns `401`.

**Public routes** (no login): `GET /api/health`, `GET /api/privacy-notice/current` (CC-32: the notice shown before registering; CC-132: the seeded version 1.0 is a short form of the Privacy policy page `/privacy`, which the Register page links to, so the two never say different things; a change to one is a new notice version and a change to the other), `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/verify-email`, `POST /api/auth/setup-account`, and, if AS-04 is agreed, `GET` routes for the doctor and service directory, doctor profiles, free slots and the help page (FR-LOG-06, FR-SUP-12).

### 5.3 Role and permission matrix

This replaces the draft matrix in CC-2 section 6 and adds the Visitor, the rows from CC-3 to CC-6, and the open decisions. It will be checked line by line against the CC-75 API list when CC-75 is written (see the header).

**Key:** **Y** = allowed (all records) · **Own** = only the user's own records · **Clinic** = only the receptionist's assigned clinic(s) · **View** = read only · **—** = denied · **?** = open decision (section 12)

#### Account and profile

| Function | Visitor | Patient | Doctor | Receptionist | Admin | Requirements |
| --- | --- | --- | --- | --- | --- | --- |
| Register as a patient | Y | — | — | — | — | FR-REG-01, FR-REG-06 |
| Verify email, reset password, set up account (with a valid link) | Y | Y | Y | Y | Y | SEC-ID-01 to 05 |
| Log in | Y | — | — | — | — | FR-LOG-01 |
| Log out, change own password | — | Own | Own | Own | Own | FR-LOG-05, SEC-ID-04 |
| View and edit own profile and preferences | — | Own | Own | Own | Own | FR-PPROF, PRV-03 |
| Request account closure and erasure of personal data | — | Own | — | — | — | PRV-04 |
| Carry out an account closure (erase or anonymise) | — | — | — | — | Y | PRV-04, AS-15 |
| View and manage notifications | — | Own | Own | Own | Own | FR-NOT-09, FR-NOT-13 |

#### Doctors, services and search

| Function | Visitor | Patient | Doctor | Receptionist | Admin | Requirements |
| --- | --- | --- | --- | --- | --- | --- |
| Search doctors and services, view doctor profiles and free slots | Y, read only (agreed at CC-16, decision 7) | Y | Y | Y | Y | FR-SRCH, FR-DPROF, AS-04 |
| View the help page and FAQ | Y | Y | Y | Y | Y | FR-SUP-12 |
| Update own consultation information (description, types, fee) | — | — | Own | — | Y | FR-DOC-06 |
| Manage own sessions and availability, block time | — | — | Own | View only (agreed at CC-16, decision 6) | Y | FR-AVL-01 to 07, FR-REC-11, AS-13 |
| View doctors' schedules and free slots | — | — | Own | Clinic | Y | FR-REC-11 |

#### Appointments

| Function | Visitor | Patient | Doctor | Receptionist | Admin | Requirements |
| --- | --- | --- | --- | --- | --- | --- |
| Book an appointment | — | Own (verified email) | — | Clinic (registered patients, including walk-in patients whose email is not verified yet: the receptionist has checked the person at the desk) | Y (same exception as reception) | FR-BOOK-01, FR-REC-04, FR-REC-06, SEC-ID-01 |
| Reschedule or cancel | — | Own (up to 2 h before) | — (*design choice*, decision 8) | Clinic | Y | FR-RSC-01 to 06, FR-REC-07, FR-REC-08, AS-18 |
| View appointments | — | Own | Own | Clinic | Y | FR-RBAC-06 to 08, FR-DOC-01, FR-REC-02 |
| Mark a patient as arrived | — | — | — | Clinic | — | FR-REC-09 |
| Mark an appointment Completed | — | — | Own | Clinic | — | FR-DOC-04, FR-REC-10 |
| Write consultation notes | — | — | Own (Completed appointments) | — | — | FR-DOC-05 |
| Read consultation notes | — | Own (not audited: own data) | Own patients only (audited `NOTE_VIEWED:TREATING`) | **—** (never; the endpoint returns `404`) | Only with a stated reason (see below), audited | SEC-DATA-03, SEC-LOG-02 |

**Administrator access to consultation notes ("where needed", SEC-DATA-03).** Administrators manage the clinic, they do not treat patients, so notes never appear in admin lists, searches or reports. An administrator can open one note only through a separate *View consultation note* action that asks for a reason from a fixed list: **patient complaint**, **patient's own data request**, or **legal request**. The reason is part of the audit action (for example `NOTE_VIEWED:COMPLAINT`), so every access shows who read which note, when and why (SEC-LOG-02, SEC-LOG-03).

**Receptionist patient search (FR-REC-03).** A receptionist must be able to find a registered patient **before** that patient has any appointment at their clinic (for example a phone booking, or a walk-in who registered online), so search is not limited to the receptionist's clinics. To keep that safe it is limited in other ways: the search needs at least 3 characters of a name, or a full mobile number or NIC/passport; it returns at most 20 matches; each match shows only the name, the last 3 digits of the mobile number and the year of birth, enough to pick the right person; and every search writes a `PATIENT_SEARCH` audit row (who searched and how many results, never the search text, SEC-LOG-03). The full reception fields (name, contact details, appointment time, arrival) are shown only for patients with an appointment at one of the receptionist's clinics, as in the ownership rules below, or while the receptionist is creating that first booking. *Design choice*, to be confirmed when the reception tickets are built.

**How "Own" is decided (ownership rules).**

- **Doctor → patient:** a doctor may see a patient's details only if there is a **Confirmed, Rescheduled or Completed** appointment between that patient and that doctor. Pending holds and Cancelled appointments give no access, because the patient was never seen or the visit did not happen. **Consultation notes** exist only for **Completed** appointments (FR-DOC-05), so a doctor can read a note for a patient they have actually seen. The check is on `Appointment` → `TimeSlot` → `Session.doctorId` (FR-RBAC-07). ChronoCare has no separate "no-show" status (CC-3 FR-STAT-01), so there is no rule for it.
- **Receptionist → patient:** only through an appointment at a clinic the receptionist is actively assigned to (`Session.clinicId` in an active `ReceptionistClinic` row), and only reception fields: name, contact details, appointment time and arrival (FR-RBAC-08, FR-REC-14).
- **Patient:** only rows whose `patientId` is their own (FR-RBAC-06).
- Anything else returns `404`, so IDs of other people's records are not confirmed.

#### Patient records

| Function | Visitor | Patient | Doctor | Receptionist | Admin | Requirements |
| --- | --- | --- | --- | --- | --- | --- |
| View a patient's details | — | Own | Own patients only (name, contact, reason, history with this doctor) | Clinic (reception fields only) | Y (audited) | FR-RBAC-07, FR-DOC-03, FR-REC-14, SEC-LOG-02 |
| Search registered patients | — | — | — | Y, limited (see below the table) | Y | FR-REC-03 |
| Register a walk-in patient | — | — | — | Y | Y | FR-REC-06, AS-22 |

#### Support requests

| Function | Visitor | Patient | Doctor | Receptionist | Admin | Requirements |
| --- | --- | --- | --- | --- | --- | --- |
| Submit a request, view own requests, reply, reopen | — | Own | — | — | — | FR-SUP-01, 05, 08, 10, AS-27 |
| View, reply to and change the status of requests | — | — | — | Clinic | Y | FR-SUP-06, FR-SUP-07, FR-REC-12, AS-25 |
| Escalate a request to administrators | — | — | — | Clinic | — | FR-SUP-13 |
| Manage FAQ entries | — | — | — | — | Y | FR-SUP-14 |

#### Administration

| Function | Visitor | Patient | Doctor | Receptionist | Admin | Requirements |
| --- | --- | --- | --- | --- | --- | --- |
| Create staff accounts, change roles, deactivate and reactivate users, assign clinics, unlock a locked account | — | — | — | — | Y | FR-USR-01 to 07, SEC-ID-05, SEC-PW-05 |
| Add, update and deactivate doctors, services and clinics; manage clinic schedules | — | — | — | — | Y | FR-ADM, FR-RBAC-09 |
| Generate reports (totals and trends only) | — | — | — | — | Y | FR-RPT, PRV-05 |
| View the audit log | — | — | — | — | Y (read only) | SEC-LOG-04 |

**Rules that apply to every row:**

- An administrator cannot deactivate or remove the role of the **last active administrator** (FR-USR-07).
- Self-registration can only create a Patient (FR-REG-06). No API accepts a `role` field from a non-administrator.
- The React app hides menus and pages the role cannot use (FR-RBAC-05). This is for usability only; the API still enforces every row above (FR-RBAC-03).

## 6. Data protection

| Area | Design | Requirement |
| --- | --- | --- |
| **Transport** | HTTPS with TLS 1.2 or higher in production, HTTP redirected to HTTPS, HSTS header from helmet. Express runs behind the host's HTTPS proxy, so `app.set('trust proxy', 1)` is set in production to read the real client IP for rate limits and the audit log. **Built in CC-96:** the demo laptop has no proxy, so the API serves HTTPS itself and `TRUST_PROXY` is `0` (`docs/deployment.md` section 4) | SEC-DATA-01 |
| **Secrets** | Database URL, `JWT_SECRET` and SMTP password only in `server/.env` (ignored by Git) or the host's settings. `.env.example` holds placeholders only. Checked at start-up by `config/env.js`. CI needs no secrets | SEC-DATA-02 (**built in CC-31**) |
| **Passwords** | bcrypt cost 12 (section 4.1) | SEC-PW-03 |
| **Link and code tokens** | Emailed links use a random **32-byte** token; only its SHA-256 hash is stored. With 256 bits of randomness the hash cannot be reversed by guessing, so a plain hash is enough. **Short codes are never stored as plain hashes:** TOTP secrets are encrypted and recovery codes are long random values (4.8). If a short code is ever needed, it is stored as a keyed HMAC-SHA-256 with a server-side key. **Single use is atomic:** a token is consumed with one conditional update (`usedAt` set only where `usedAt` is empty and `expiresAt` is in the future) inside the same transaction as the change; if no row was updated, the request fails. Two requests with the same link at the same moment cannot both succeed. **Cancelling tokens:** CC-26 has no `cancelledAt` field, so a token is cancelled by setting its `expiresAt` to the current time; it then fails the "not expired" check like any old link. **Issuing a new token of a purpose cancels the user's earlier unused tokens of the same purpose, in the same transaction:** a new reset link cancels older reset links, a resent setup link cancels the older setup link, a resent verification link cancels the older one, and a new MFA challenge cancels the older challenge. Used and cancelled tokens are deleted by the clean-up job (4.9) | SEC-ID-02, 03, 05 |
| **Medical details** | Consultation notes are a separate table, returned only by endpoints for the treating doctor, the patient and administrators. Receptionist endpoints never select them (Prisma `select` lists fields explicitly). Every administrator read is audited | SEC-DATA-03 |
| **Data minimisation** | Only the fields in CC-2 FR-REG are collected. NIC/passport only if AS-02 is agreed. API responses use explicit `select`, never "return the whole row", so `passwordHash` and similar fields can never leak | PRV-02 |
| **Emails** | Only date, time, clinic, doctor and reference number; never consultation notes, reason for visit or other medical details | PRV-06, FR-NOT-12 |
| **Reports** | Aggregated counts and trends; no patient names or contact details | PRV-05 |
| **Account closure** | On a patient's request to close their account and erase their personal data (a data-subject request, not a "withdrawal of consent" to all processing, see 4.2) an administrator closes the account. **Straight away:** name, email, mobile, NIC/passport, date of birth, address and preferences are erased or replaced (`Closed account #id`); free text that could identify the patient is cleared (reason for visit, support request text and replies, feedback comments); notifications, sessions and tokens are deleted. **Kept for the retention period** (7 years, decision 4, agreed at CC-16 as a team decision only; the legal basis, for example medical-record rules and the Sri Lanka PDPA (Parliament of the Democratic Socialist Republic of Sri Lanka, 2022, 2025), must be confirmed before account closure is built): the appointment rows the clinic needs (date, doctor, clinic, service, status) and consultation notes. These are still linked to the closed patient record by ID, so they are **pseudonymised, not yet anonymous**, and stay access-controlled. **After the retention period:** the notes are deleted and the appointment rows are unlinked from the patient, so only anonymous counts remain for reports. **Audit log after closure:** audit rows are never edited (SEC-LOG-04) and hold only IDs and IP addresses, no names or emails (SEC-LOG-03). After closure their `userId` points to the anonymised account, so the rows still show *that* an account did something but no longer *who* the person was. **Retention has three separate bases, all proposals until confirmed (decisions 4, 12, 13):** (1) **appointment records and consultation notes**: kept because a clinic may need the record of care later; the period (7 years, a team decision agreed at CC-16) must be confirmed by the module tutor or a legal reviewer against medical-record rules and the PDPA, and **is not a confirmed legal requirement**; (2) **audit rows**: kept for **2 years** (*design choice*) as evidence of who accessed or changed records, which is long enough to answer a complaint or investigation; (3) **IP addresses** in `AuditLog` and `PrivacyConsent`: needed only to investigate attacks such as lock-out abuse, so they are cleared (set to `NULL`) after **12 months** (*design choice*) by the daily clean-up job (4.9), while the rest of the audit row stays. **Backups:** a closed account's data also exists in backups made before the closure; backups expire after 30 days (*design choice*, see *Backups*), so it is gone from backups within 30 days. If a backup is ever restored, the closures done after that backup are applied again from the `ACCOUNT_CLOSED` audit rows before the system is reopened | PRV-04, AS-15, NFR-DATA-02, SEC-LOG-04 |
| **Deactivation, not deletion** | Doctors, services, clinics and staff accounts are deactivated, keeping history and the audit trail | FR-USR-05, AS-15 |
| **Backups** | Daily `mysqldump` of the production database (**built in CC-96**, `npm run job:backup -w server` and `job:restore-test`, `docs/deployment.md` sections 5 and 6). **Encryption:** each file is encrypted (AES-256, for example with `age` or `gpg`) before it leaves the server; the key is not stored with the backups and is kept like the other secrets (4.1). **Access:** only the Back-end lead and one named deputy can read the backup store. **Retention:** daily backups kept **30 days** (*design choice*, decision 13), then deleted automatically. **Manifest:** the backup script writes a small manifest with every backup: backup time, Prisma migration version, row count per table, highest `AuditLog.id`, and the SHA-256 of the encrypted file. It is stored with the backup and copied to the team's restore log. **Restore testing:** before release and then **monthly** (*design choice*) into a separate test database. A restore passes only if the file's SHA-256 matches the manifest, the migration version and row counts of the restored database match **the manifest** (not the live database, which has changed since), the app starts against it, and the Jest smoke tests (log in, list appointments) pass. Each test is recorded with its date and result. **Real restore and audit history:** a restore puts the database back to the backup time, so audit rows written after it would be lost. Before restoring, if the live database can still be read, the audit rows with an `id` greater than the manifest's highest `AuditLog.id` are exported (`mysqldump --where`) and re-imported into the restored database with their original IDs and times, so the history up to the failure is kept. If the live database cannot be read, those rows are lost, and the gap (from the backup time to the failure) is written in the incident record. Then closures done after the backup are applied again (see *Account closure*) before the system is reopened | SEC-DATA-04, SEC-LOG-04 |
| **Errors** | The central error handler returns a code and a safe message; stack traces and SQL go only to the server log | SEC-DATA-05 (**built in CC-31**) |
| **Test data** | The CC-26 seed script creates fictional data only (50 doctors, 5 clinics, 1,000 patients, AS-29). Real patient data is never loaded into any environment used for testing | PRV-07 |

## 7. Input handling and browser protections

| Threat | Design | Requirement |
| --- | --- | --- |
| Bad or malicious input | Every route with a body, query or URL parameter has a **Zod schema** (type, length, format). Unknown fields are stripped. Validation errors return `400` with the field name, never internal details | SEC-IN-01 |
| SQL injection | All database access through **Prisma**. Raw SQL is not used; if ever needed, only `$queryRaw` with tagged template parameters, never `$queryRawUnsafe` | SEC-IN-02 |
| Cross-site scripting | React escapes all text by default. `dangerouslySetInnerHTML` is **not allowed**: CC-34 adds the ESLint rule `react/no-danger` to `client/eslint.config.js`, so CI blocks it. Free text such as support messages is stored as plain text and shown as text | SEC-IN-03 |
| Script injection impact, clickjacking | helmet headers: Content-Security-Policy, `X-Content-Type-Options: nosniff`, frame protection, HSTS. The built React site is served with the same headers in production | SEC-IN-04 (**built in CC-31**) |
| Other websites calling the API | CORS allows only `CLIENT_ORIGIN`. CORS is **not** access control: every protected route still needs `requireAuth`, `requireRole` and the ownership check | SEC-IN-04 (**built in CC-31**) |
| Allowed-origin policy | There is **exactly one allowed origin** in each environment, `CLIENT_ORIGIN`: `http://localhost:5173` in development and the public site address in production, where the proxy serves the React app and `/api` from the same origin (CC-25). It is compared **exactly** (scheme, host and port): no wildcards, no subdomains, and the server never copies the request's own `Origin` back as allowed. CORS and `checkOrigin` read the same `CLIENT_ORIGIN` setting, so they can never disagree. `config/env.js` refuses to start if it is missing | SEC-IN-04, SEC-IN-05 |
| Cross-site request forgery | Based on the OWASP Cross-Site Request Forgery Prevention Cheat Sheet (OWASP Foundation, n.d.c). Three layers, and **no `Referer` fallback**. ChronoCare sends `Referrer-Policy: no-referrer` (4.3) to keep emailed tokens private, so the `Referer` header cannot be relied on and is not used. Every `POST`, `PUT`, `PATCH` and `DELETE` must pass **both** checks in `checkOrigin` (`GET` routes never change data, so they are not checked): **(a) custom header:** the request must carry `X-ChronoCare-Request: 1`. The React app's API module (`client/src/api/`) adds it to every call. A browser will not send a custom header to another site's API without a CORS preflight, and CORS allows only `CLIENT_ORIGIN`, so a forged form or link from another website cannot include it. This works even when a browser leaves out `Origin`. **(b) Origin:** if `Origin` is present it must equal `CLIENT_ORIGIN` exactly; a different origin or the value `null` (sandboxed pages, some redirects) is refused. If `Origin` is missing, check (a) still applies. **(c)** the `SameSite=Lax` cookie. A refused request gets `403` "Request refused" and a warning line in the server log (method, path, IP, origin received; no cookies). Non-browser clients (Supertest, Postman) must send the header; the test helper sets it. In development, if the React app calls the API on another port, the CORS settings list `X-ChronoCare-Request` in `allowedHeaders`. These rules are checked with the real Helmet settings in the CC-32 tests (`server/tests/check-origin.test.js`) and once in Chrome, Edge and Firefox | SEC-IN-05 |
| Password guessing, floods | `express-rate-limit` on every authentication endpoint (table below, all values are a *design choice*, decision 10). Body size limit 100 kB | SEC-PW-06 |

**Rate limits on authentication endpoints** (returns `429 Too many requests`)

| Endpoint | Per IP | Per account or token | Why |
| --- | --- | --- | --- |
| `POST /api/auth/login` | 10 per 15 min | Lock-out after 5 failures (4.4) | Password guessing |
| `POST /api/auth/mfa/verify` | 10 per 15 min | 5 wrong codes per challenge, then lock (4.8) | Code guessing |
| `POST /api/auth/register` | 5 per hour | — | Fake accounts, probing (4.2) |
| `POST /api/auth/forgot-password` | 5 per hour | 3 per hour per email | Email flooding |
| `POST /api/auth/resend-verification` | 5 per hour | 3 per hour per account | Email flooding |
| `POST /api/auth/verify-email`, `reset-password`, `setup-account` | 10 per 15 min | Single-use token (6) | Token guessing, server load |
| `POST /api/auth/change-password` | 10 per 15 min | 5 wrong current passwords count as login failures | Password guessing from a stolen session |
| Admin: resend setup link, unlock account | 10 per hour | 3 per hour per target user | Email flooding |

**Store:** in development and with one API process (CC-25) the default in-memory store is used. It is **not** a shared limit across processes, so before ChronoCare runs more than one API process, the limiter must move to a shared store (a MySQL table or Redis); this is a condition of scaling, listed in decision 10.
| Large or harmful uploads | No file uploads in this version (AS-26) | AS-26 |

## 8. Audit log

What is logged, and what is never logged, follows the OWASP Logging Cheat Sheet (OWASP Foundation, n.d.f).

| Item | Design | Requirement |
| --- | --- | --- |
| Events | `LOGIN_SUCCESS`, `LOGIN_FAILED`, `ACCOUNT_LOCKED`, `ACCOUNT_UNLOCKED`, `LOGOUT`, `PASSWORD_RESET`, `PASSWORD_CHANGED`, `ACCOUNT_CREATED`, `EMAIL_VERIFIED`, `ROLE_CHANGED`, `ACCOUNT_DEACTIVATED`, `ACCOUNT_REACTIVATED`, `ACCOUNT_CLOSED`, `ACCESS_DENIED`, `PATIENT_RECORD_VIEWED`, `PATIENT_RECORD_CHANGED`, `NOTE_VIEWED:COMPLAINT`, `NOTE_VIEWED:DATA_REQUEST`, `NOTE_VIEWED:LEGAL`, `NOTE_VIEWED:TREATING`, `CLINIC_ASSIGNMENT_CHANGED`, `MFA_CHALLENGE_CREATED`, `MFA_SUCCESS`, `MFA_FAILED`, `MFA_RECOVERY_CODE_USED`, `REGISTRATION_DUPLICATE_ID`, `PATIENT_SEARCH` (5.3), `AUDIT_RETENTION_RUN` (4.9) | SEC-LOG-01, SEC-LOG-02 |
| Consultation-note access | Recorded as **actor** = `userId` of the administrator, **action** = `NOTE_VIEWED:<reason>`, **record** = `recordType` `ConsultationNote` + `recordId` (the note's ID), **time** = `createdAt`, plus `ipAddress`. The note's text is **never** copied into the audit log (SEC-LOG-03). **Who is audited:** (1) **administrators**: every read, with the reason (`NOTE_VIEWED:COMPLAINT`, `:DATA_REQUEST`, `:LEGAL`); (2) **doctors**: every read of a patient's note is a staff access to a patient record, so it is audited as `NOTE_VIEWED:TREATING` with the same fields (SEC-LOG-02); (3) **patients** reading their own notes are not audited, because it is their own data; (4) **receptionists** cannot read notes at all: their endpoints never select them, and a direct request returns `404` and writes `ACCESS_DENIED` | SEC-DATA-03, SEC-LOG-02 |
| Reception actions | Bookings, changes, cancellations and arrival marks by receptionists are recorded on the appointment history (CC-3 FR-STAT-06, CC-4 FR-REC-15) and as audit entries | FR-REC-15 |
| Fields (`AuditLog` in CC-26) | `id`, `userId` (empty for failed logins with an unknown email), `action`, `recordType`, `recordId`, `ipAddress`, `createdAt`. The outcome is part of the action name (`LOGIN_SUCCESS` / `LOGIN_FAILED`) | SEC-LOG-03 |
| Never stored | Passwords, password hashes, cookies, session IDs, tokens, links, codes, consultation notes, reason for visit. Records are referred to by ID only | SEC-LOG-03 |
| Writing | One `audit.record(action, ...)` service function used everywhere, so the rules above are in one place. **What happens if the audit write fails depends on the event:** **(a) security-critical changes** (role change, account creation, deactivation and reactivation, account closure, password reset, MFA changes) and **staff viewing or changing a patient record** (SEC-LOG-02) write the audit row **in the same database transaction** as the action, so if the audit row cannot be written the action is rolled back and the user gets an error (*fail closed*). **(b) Ordinary events** (successful login, logout, failed login, access denied) are written best-effort: they do not block the user, because blocking logins would not protect anything (*fail open*). **How a best-effort failure is noticed:** the server writes an error-level line `AUDIT_WRITE_FAILED` with the event name and time (never passwords or tokens), and keeps a count of failures since start-up, shown only to administrators by `GET /api/admin/system-status` as `auditFailures` (the public `GET /api/health` never shows it). Any count above 0 is investigated. The count is kept in memory and resets when the server restarts, so it is only a quick indicator: the **persistent record** is the `AUDIT_WRITE_FAILED` log line, and in production the hosting log alert is set on it (Sprint 5), so failures are not lost after a restart | SEC-LOG-01, SEC-LOG-02 |
| Protection | No API route updates or deletes audit entries. Only `ADMIN` can read them (`GET /api/admin/audit-log`, filters by user, action and date). In production the database user of the app has only `INSERT` and `SELECT` rights on the audit table. The only other account that can touch it is the retention job's account (4.9), which can clear the `ipAddress` column and delete rows past the retention period, nothing else | SEC-LOG-04 |
| Use | FR-RPT-08 user activity report reads counts from this table | FR-RPT-08 |

## 9. How CC-26 (database design) implements this design

The security fields agreed with Chavinda are in `server/prisma/schema.prisma` (CC-26). This table maps the design above to the actual models, so code in CC-32 to CC-34 uses the right names.

| Model (CC-26) | Security fields | Used for |
| --- | --- | --- |
| `User` | `email` (**unique**, stored lower case by the app), `passwordHash` (**nullable**, `NULL` until setup; never an empty string), `roleId` → `Role` (`PATIENT`, `DOCTOR`, `RECEPTIONIST`, `ADMIN`), `isActive`, `emailVerifiedAt`, `failedLoginCount` (default 0), `lockedUntil`, `lastLoginAt` | Login, lock-out, role check on every request (3.3, 4.4, 5) |
| `Patient` | `nicNumber`, `passportNumber` (both **unique**, nullable) | Duplicate checks FR-DUP-01 to 03 in the database itself |
| `UserSession` | `userId`, `tokenHash` (**unique**), `ipAddress`, `userAgent`, `lastActivityAt`, `expiresAt`, `revokedAt` | Sessions (3.2, 3.3, 4.5); index on `userId` so all sessions of a user can be revoked at once |
| `AccountToken` | `userId`, `purpose` (`EMAIL_VERIFICATION`, `PASSWORD_RESET`, `ACCOUNT_SETUP`), `tokenHash` (**unique**), `expiresAt`, `usedAt` | Every emailed link (4.3, 4.6, 4.7). Admin MFA (4.8) adds the purpose `MFA_CHALLENGE` and three `User` fields in Sprint 4 |
| `ReceptionistClinic`, `DoctorClinic` | `userId` / `doctorId`, `clinicId` | The **Clinic** and **Own** scopes (5.2) |
| `AuditLog` | as in section 8 | Indexes on `createdAt`, `userId`, `action` |
| `PrivacyNotice`, `PrivacyConsent` | notice `version`; acknowledgement `userId`, `privacyNoticeId`, `acceptedAt` | PRV-01: which notice version each user **acknowledged** having been shown, and when. Despite the CC-26 table name, it is an acknowledgement, not consent as the lawful basis (4.2 step 1, decision 14) |
| `ConsultationNote` | separate from `Appointment` | Reception queries cannot select notes by accident (SEC-DATA-03) |

**Account closure (PRV-04, Sprint 4):** CC-26 has no separate "closed" status. Closing an account sets `isActive = false` and erases or anonymises the personal fields, so it cannot be reactivated by mistake. **Built in CC-93:** `User.closureRequestedAt` records the patient's request and `User.closedAt` the closure. The administrator closes the account from **Account closure requests**; the API refuses while the patient has upcoming appointments (UC-49 5a). The 7-year job that deletes notes and unlinks appointment rows is not built yet.

**Accounts without a password:** login treats a `NULL` `passwordHash` exactly like a wrong password: same `401` message, same failed-login count, and the server still runs one bcrypt comparison against a fixed dummy hash so the response time does not reveal that the account has no password yet (SEC-PW-04). Such an account can only be completed through its setup link (4.7).

**Seed accounts (development and test only):** the CC-26 seed currently leaves every `passwordHash` empty. CC-32 adds bcrypt and changes the seed so that:

- it **refuses to run when `NODE_ENV=production`**, so seed accounts can never be created in production by mistake;
- it creates one development administrator with `SEED_ADMIN_PASSWORD` and test users with a **separate** `SEED_TEST_PASSWORD`, both from `server/.env`, never written in code; all names, emails (`@example.com`) and details are fictional (PRV-07);
- these are development-only credentials on each laptop; they are never reused anywhere else.

**First production administrator (AS-06):** created by a one-off command (`npm run create-admin -- --email <address>`) that creates the account **without a password** and sends the normal one-time setup link (4.7) by email. There is no default production password, and no production accounts share a password.

## 10. Authentication API (for CC-75)

| Method and path | Who | Purpose | Ticket |
| --- | --- | --- | --- |
| `POST /api/auth/register` | Public | Patient registration | CC-32 |
| `POST /api/auth/login` | Public | Log in, sets `cc_session` | CC-33 |
| `POST /api/auth/logout` | Logged in | Ends the session | CC-33 |
| `GET /api/auth/me` | Logged in | Current user: id, name, role, verified flag | CC-33 |
| `POST /api/auth/verify-email` | Public (token) | Confirm the email address | Sprint 3 |
| `POST /api/auth/resend-verification` | Logged in | New verification link | Sprint 3 |
| `POST /api/auth/forgot-password` | Public | Send a reset link | Sprint 3 |
| `POST /api/auth/reset-password` | Public (token) | Set a new password | Sprint 3 |
| `POST /api/auth/setup-account` | Public (token) | Staff or walk-in patient chooses a password | Sprint 3 |
| `POST /api/auth/change-password` | Logged in | Change own password | **Built (CC-95)** |
| `POST /api/auth/mfa/verify` | Pre-authentication: valid `cc_mfa` challenge (`requireMfaChallenge`, not `requireAuth`, 4.8 and 5.2) | Second factor code | Sprint 4 (if Should is kept) |
| `POST /api/auth/mfa/setup`, `POST /api/auth/mfa/setup/confirm` | Admin | Scan the QR code and confirm the first code | Sprint 4 (if Should is kept) |
| `POST /api/auth/mfa/recovery-codes` | Admin (logged in, MFA done) | Replace the 10 recovery codes | Sprint 4 (if Should is kept) |
| `POST /api/admin/users/:id/unlock` | Admin | Unlock a locked account (4.4) | Sprint 3 user management |
| `POST /api/admin/users/:id/resend-setup` | Admin | Send a new setup link, cancelling the old one (4.7, 6) | Sprint 3 user management |
| `GET /api/admin/audit-log` | Admin | Read the audit log | Sprint 4 |
| `GET /api/admin/system-status` | Admin | Audit-write failure count and other health details not shown publicly | Sprint 4 |

Standard responses: `400` validation error with field names, `401` not logged in (generic), `403` access denied, `404` not found (also used for records the user may not see), `429` too many requests, `500` safe generic error.

## 11. Threats and controls (OWASP Top 10, 2021)

The risk categories are from the OWASP Top 10 (OWASP Foundation, 2021).

| OWASP risk | ChronoCare example | Controls (defence in depth) |
| --- | --- | --- |
| A01 Broken access control | Patient changes `/appointments/42` to `/43` | `requireAuth` + `requireRole` + ownership filter + `404` for other users' records + route safety test in CI + `ACCESS_DENIED` audit |
| A02 Cryptographic failures | Passwords read from a stolen database | bcrypt cost 12, hashed tokens, HTTPS + HSTS, secrets outside Git |
| A03 Injection | SQL in a search box, script in a complaint | Zod validation, Prisma only, React escaping, `react/no-danger`, CSP |
| A04 Insecure design | Reset link that never expires | Short-lived single-use tokens, generic messages, temporary lock-out designed against lock-out abuse |
| A05 Security misconfiguration | Stack trace shown to a user | Central error handler, helmet, strict CORS, safe defaults checked at start-up |
| A06 Vulnerable components | Old package with a known flaw | `package-lock.json` + `npm ci` in CI; `npm audit` reviewed each sprint (not `--force`) |
| A07 Identification and authentication failures | Password guessing, stolen session | 15-character rule, breached-password list, lock-out, rate limits, HttpOnly cookie, idle and absolute timeouts, new session at login, admin second factor |
| A08 Software and data integrity failures | Unreviewed code reaching `develop` | Protected branch: PR + approval + required CI, no bypass, no force push |
| A09 Logging and monitoring failures | Attack not noticed | Audit log of security events, read-only, admin view, user activity report |
| A10 Server-side request forgery | — | The API makes no requests to user-supplied addresses in this version |

## 12. Decisions

Decisions 1 to 7 and 9 were agreed at the CC-16 requirements review on 6 Nov 2026 (`docs/meetings/2026-11-06-requirements-review.md`). Decisions 8 and 10 to 14 were not CC-16 questions: they are design choices made in this document and reviewed in the CC-30 pull request. Decision 15 settles the question CC-16 left open (D-19) and was agreed through the CC-87 pull request. Any later change goes through a change ticket.

| # | Decision | Outcome | Affects |
| --- | --- | --- | --- |
| 1 | Administrator second factor: Must or Should (SEC-AC-05, CC-9 Q1) | **Agreed at CC-16:** Should. Method: see decision 15 | 4.8, 10 |
| 2 | Lock-out 5 attempts / 15 minutes; session 30 min idle / 8 h total (CC-9 Q2) | **Agreed at CC-16** | 3.2, 4.4 |
| 3 | 15-character minimum password, passphrases allowed, one rule for every account (CC-9 Q3) | **Agreed at CC-16** | 4.1 |
| 4 | Retention period for appointment records and consultation notes after account closure (CC-9 Q4, NFR-DATA-02) | **Agreed at CC-16:** 7 years as a **team decision**. It is **not a confirmed legal requirement:** the basis must be confirmed by the module tutor or a legal reviewer before account closure is built | 6 |
| 5 | Email sending is needed for verification, reset, setup and lock-out (CC-9 Q5) | **Agreed at CC-16:** email is built. Design: Nodemailer, sent **after** the database transaction through a `Notification` row (outbox), so no transaction waits for the mail server. **In development, emails go to Mailpit**, a local email-capture tool (SMTP on `localhost:1025`, inbox at `http://localhost:8025`), so developers can click test links **without tokens ever being printed to the server console or log**; the server only logs "email queued for user #id". Development uses fictional accounts only. A failed email marks the notification `FAILED`; it never repeats or undoes the completed action. **Recovery of queued emails that fail to send:** (a) **emails without a link** (lock-out notice, "password changed", appointment emails) keep their text in the `Notification` row and are sent by a job that runs every minute; a send that fails stays `PENDING` and is tried again on later runs, and a row still unsent after **24 hours** is marked `FAILED`; (b) **emails with a link** (verification, reset, setup) are sent once, straight after the commit, because only the token's hash is stored: if that send fails, or the server stops before sending, the row becomes `FAILED` (the job marks a link row still `PENDING` after 15 minutes as `FAILED`), and the user uses **Send a new link**, or an administrator uses *Resend setup link*, which also cancels the old token. `FAILED` rows are counted in `GET /api/admin/system-status` (`emailFailures`) and logged as `EMAIL_SEND_FAILED` (notification ID and type only), so an administrator can spot a mail-server problem. Nothing is ever resent automatically with an old token | 4.2 to 4.8 |
| 6 | Can receptionists change doctors' sessions? CC-3 FR-AVL-07 says yes, CC-4 FR-REC-11 says view only (AS-13) | **Agreed at CC-16:** view only (least privilege, SEC-AC-03; CC-16 item 4.1, AS-13 changed) | 5.3 |
| 7 | Public doctor search without login (AS-04) | **Agreed at CC-16:** public, read only | 5.2, 5.3 |
| 8 | Can a doctor cancel an appointment? CC-4 FR-NOT-03 lists a doctor among those who *may* cancel, but it is a notification requirement and does not itself grant the right; no FR-RSC or FR-DOC requirement gives doctors this permission | *Design choice:* **denied**, shown the same way in the 5.3 matrix; a doctor blocks the time (FR-AVL-03) and reception or an administrator cancels and notifies the patient. If a change ticket allows it later, only the matrix cell and one route change | 5.3 |
| 9 | NIC/passport as second duplicate check (AS-02) | **Agreed at CC-16:** yes (CC-2 Q1). Unique nullable field | 4.2, 9 |
| 10 | Rate-limit numbers and store | *Design choice:* the table in section 7; in-memory store until more than one API process is used, then a shared store | 7 |
| 11 | How long ended sessions and used or expired tokens are kept | *Design choice:* 30 days, then deleted by a daily job | 4.9 |
| 12 | Audit-log retention and IP addresses | *Design choice:* audit rows 2 years; IP addresses in `AuditLog` and `PrivacyConsent` cleared after 12 months | 6, 8 |
| 13 | Backup retention and restore testing | *Design choice:* daily encrypted backups kept 30 days; restore tested before release and then monthly | 6 |
| 14 | Lawful basis stated in the privacy notice, and the meaning of the registration checkbox | *Design choice:* checkbox = acknowledgement of the notice version; lawful basis for health data stated in the notice and confirmed by the tutor or a legal reviewer | 4.2, 6 |
| 15 | Administrator second-factor method: email code or authenticator app (SEC-AC-05, CC-16 D-19) | **Decided in CC-87 (16 Nov 2026):** authenticator app (TOTP) with single-use recovery codes; email codes are not used. Reason and comparison in 4.8. CC-9 and CC-12 wording updated to match. Built in Sprint 4 | 4.8, 10 |

## 13. Traceability: every CC-9 requirement

Priority is from CC-12, as agreed at the CC-16 requirements review (6 Nov 2026). **Built** = already in `develop`.

| ID | Requirement (short) | Priority | Design decision | Section | Built in |
| --- | --- | --- | --- | --- | --- |
| SEC-ID-01 | Verify email before booking | Must | Hashed 24 h link; booking service refuses unverified patients | 4.3 | CC-38 (link, verify, resend); the booking check is CC-41 |
| SEC-ID-02 | Verification link single use, 24 h | Must | `AccountToken` with `expiresAt`, `usedAt` | 4.3 | CC-38 |
| SEC-ID-03 | Reset link single use, 30 min | Must | `PASSWORD_RESET` token, earlier tokens cancelled | 4.6 | Sprint 3 password reset |
| SEC-ID-04 | End other sessions after reset or change | Should | Revoke the user's `UserSession` rows | 4.6 | Sprint 3 password reset |
| SEC-ID-05 | Staff choose own password via setup link | Must | `ACCOUNT_SETUP` token; no password field for admins | 4.7 | Sprint 3 user management |
| SEC-PW-01 | 15+ characters, passphrases, no composition rules | Must | 15–64 characters, HMAC pre-hash so the 72-byte bcrypt limit never truncates | 4.1 | CC-32 |
| SEC-PW-02 | Reject common, breached and personal passwords | Should | Bundled breached-password list (NCSC 100k + xato 100k, about 154,000 entries) + name/email check | 4.1 | CC-32 |
| SEC-PW-03 | bcrypt cost 12+, never readable | Must | bcrypt 12, explicit `select`, never logged | 4.1, 6 | CC-32 |
| SEC-PW-04 | Generic login and registration messages | Must | Same response for every failure, dummy hash timing | 4.2, 4.4 | CC-32, CC-33 |
| SEC-PW-05 | Temporary lock after 5 failures, email owner | Must | `failedLoginCount`, `lockedUntil`, reset still allowed | 4.4 | CC-33 |
| SEC-PW-06 | Per-IP limits on login, register, reset | Should | `express-rate-limit` | 4.4, 7 | CC-32, CC-33, CC-38 to CC-40, CC-57 (admin unlock and resend) |
| SEC-SES-01 | 30 min idle, 8 h total, on the server | Must | `lastActivityAt`, `expiresAt` checked in `requireAuth` | 3.2, 3.3 | CC-33, CC-34 |
| SEC-SES-02 | HttpOnly, Secure, SameSite cookie | Must | `cc_session` settings | 3.2 | CC-33 |
| SEC-SES-03 | Server-side revocation | Must | `UserSession` rows revoked on logout, reset, role change, deactivation | 3.1, 4.5 | CC-33, CC-34 |
| SEC-SES-04 | New session ID at login and privilege change | Should | New session row per login and after MFA | 3.2, 4.8 | CC-33 |
| SEC-AC-01 | Deny by default, every route has a rule | Must | `requireAuth` + `requireRole`; CI route safety test | 5.2 | CC-34 |
| SEC-AC-02 | Ownership check on every record | Must | Own / Clinic filters in services, `404` for others | 5.2 | CC-34 pattern, every feature ticket |
| SEC-AC-03 | Least privilege | Must | Role matrix | 5.3 | CC-34, every feature ticket |
| SEC-AC-04 | Role change or deactivation takes effect at once | Must | Role read from DB per request; sessions revoked | 3.2 | CC-34, Sprint 3 user management |
| SEC-AC-05 | Administrator second factor | Should | Authenticator app (TOTP) after password, encrypted secret, recovery codes, new session after code | 4.8 | Sprint 4 hardening |
| SEC-DATA-01 | HTTPS, TLS 1.2+ | Must | HTTPS proxy, redirect, HSTS, `trust proxy` | 6 | Deployment (Sprint 5); HSTS **built (CC-31)** |
| SEC-DATA-02 | Secrets outside code and Git | Must | `server/.env`, checked at start-up | 6 | **Built (CC-31)** |
| SEC-DATA-03 | Medical details need-to-know | Must | Separate notes table, explicit `select`, admin reads only with a stated reason, audited | 5.3, 6, 9 | Sprint 4 doctor dashboard / notes |
| SEC-DATA-04 | Daily backup, restore tested | Must | `mysqldump` daily, restore test | 6 | Sprint 5 |
| SEC-DATA-05 | No technical details in errors | Should | Central error handler | 6 | **Built (CC-31)** |
| SEC-IN-01 | Server-side validation | Must | Zod schema on every route | 7 | CC-32 onwards |
| SEC-IN-02 | Parameterised queries or ORM | Must | Prisma only, no unsafe raw SQL | 7 | **Built (CC-31 pattern)**, every ticket |
| SEC-IN-03 | Encode user text | Must | React escaping, `react/no-danger` lint rule | 7 | CC-34 (lint rule), every UI ticket |
| SEC-IN-04 | Security headers, strict CORS | Should | helmet, CORS to `CLIENT_ORIGIN` | 7 | **Built (CC-31)** |
| SEC-IN-05 | CSRF protection | Must | `SameSite=Lax` + `checkOrigin` (required `X-ChronoCare-Request` header, exact `Origin` when present, `null` or wrong origin refused, no `Referer` fallback); security tests for each case | 7 | CC-32 (`checkOrigin`), CC-33 (`SameSite` cookie) |
| SEC-LOG-01 | Audit security events | Must | Event list, `audit.record()` | 8 | CC-33 (login events), CC-57 (admin view) |
| SEC-LOG-02 | Audit staff access to patient records | Must | `PATIENT_RECORD_VIEWED/CHANGED` | 8 | Sprint 3–4 feature tickets |
| SEC-LOG-03 | Audit fields, no secrets | Must | Field list and never-stored list | 8 | **Built (CC-57 view shows only these fields)** |
| SEC-LOG-04 | Audit log read-only, admin only | Should | No update/delete routes, INSERT/SELECT grant | 8 | **Routes built (CC-57)**; database grant with deployment (Sprint 5) |
| PRV-01 | Privacy notice and recorded consent | Must | Notice shown on the registration page with its version, unticked box that records an **acknowledgement** of that version (not consent as the lawful basis, decision 14), an acknowledgement of an old version refused, `PrivacyConsent` row | 4.2 | CC-32 |
| PRV-02 | Collect only needed data | Must | CC-2 fields only, explicit `select` | 6 | CC-32, every ticket |
| PRV-03 | View and correct own data | Must | Own profile routes | 5.3 | Sprint 4 patient profile |
| PRV-04 | Withdraw consent, erase or anonymise | Must | Handled as a data-subject request to close the account and erase personal data (not a withdrawal of the acknowledgement, 6 *Account closure*). Admin-run closure: erase now, pseudonymise during retention, anonymise after | 6 | Sprint 4 |
| PRV-05 | Reports show totals only | Must | Aggregated queries | 6 | Sprint 4 reports |
| PRV-06 | No medical details in emails | Must | Email content rule | 6 | Every notification ticket |
| PRV-07 | Fictional test data only | Must | CC-26 seed script | 6 | CC-26 |

**Result:** all **34 SEC** and **7 PRV** requirements (41) have a design decision. **4 are already built** in CC-31 (SEC-DATA-02, SEC-DATA-05, SEC-IN-02 pattern, SEC-IN-04) and **1 partly** (the HSTS header for SEC-DATA-01; HTTPS itself comes with deployment). Every other requirement is assigned to a ticket or sprint.

## 14. How this design will be tested

| Test | Where | Sprint |
| --- | --- | --- |
| Registration rejects duplicates, weak passwords, a missing privacy acknowledgement or an old notice version; never returns `passwordHash` | Jest + Supertest | CC-32 |
| Login generic message, lock-out after 5, attempts during a lock do not extend it, unlock after 15 min, rate limit `429` | Jest + Supertest (fake timers) | CC-33 |
| `checkOrigin`: header and correct Origin allowed; header with no Origin allowed; missing header, wrong Origin and `null` all `403`; checked with the real Helmet settings | Jest + Supertest | CC-32 |
| Administrator with MFA: password step creates no session and no `cc_session` cookie; two parallel verify requests with the same code, only one succeeds; a new password login does not reset `mfaFailedCount` | Jest + Supertest | Sprint 4 |
| Parallel wrong passwords all counted; account locks at exactly 5 | Jest + Supertest (`Promise.all`) | CC-33 |
| Role change, deactivation and clinic change revoke the user's sessions (old cookie gets `401`) | Jest + Supertest | CC-34, Sprint 3 |
| Rate limits return `429` on every endpoint in the section 7 table | Jest + Supertest | CC-33, Sprint 3 |
| Ownership uses `patientId` / `doctorId`, not `userId`: a patient whose `User.id` equals another patient's `Patient.id` cannot see that patient's appointments | Jest + Supertest | CC-34 |
| No token appears in the server log during registration, reset or setup (log output captured in the test) | Jest | Sprint 3 |
| One reset or setup link used by two requests at once: exactly one succeeds | Jest + Supertest (`Promise.all`) | Sprint 3 |
| Patient blocked from an admin route (`403`); expired or revoked session (`401`); other patient's record (`404`) | Jest + Supertest | CC-34 |
| Audit retention job: clears `ipAddress` only on rows older than 12 months, deletes only rows older than 2 years, writes `AUDIT_RETENTION_RUN`; the API's own account cannot `UPDATE` or `DELETE` audit rows | Jest against a test database, grants checked on the server | Sprint 5 |
| A link email's token is never stored in the `Notification` row; a failed link email is marked `FAILED` and never resent with the old token | Jest | Sprint 3 |
| Every non-public route has `requireAuth`; the pre-authentication router holds only `POST /api/auth/mfa/verify`, which answers `401` without a valid `cc_mfa` challenge | Route safety test in CI | CC-34 (MFA part in Sprint 4) |
| Injection, XSS, broken access control and brute force | Security testing task | Sprint 5 |

## 15. References

Harvard style, in alphabetical order. Where one author has several undated pages, they are labelled n.d.a, n.d.b and so on, and the same labels are used in the text.

- Data Protection Authority of Sri Lanka (n.d.) *Notices and commencement information*. Available at: https://dpa.gov.lk/notice.php (Accessed: 10 November 2026).
- Government of the Democratic Socialist Republic of Sri Lanka (2026) *Gazette Extraordinary No. 2498/16 of 22 July 2026* (commencement order under the Personal Data Protection Act). Available at: https://documents.gov.lk/view/egz/2026/7/2498-16_E.pdf (Accessed: 10 November 2026).
- M'Raihi, D., Machani, S., Pei, M. and Rydell, J. (2011) *TOTP: Time-Based One-Time Password Algorithm*. RFC 6238. Internet Engineering Task Force. Available at: https://www.rfc-editor.org/rfc/rfc6238 (Accessed: 10 November 2026).
- OWASP Foundation (2021) *OWASP Top 10: 2021*. Available at: https://owasp.org/Top10/ (Accessed: 10 November 2026).
- OWASP Foundation (n.d.a) *Authentication Cheat Sheet*. Available at: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html (Accessed: 10 November 2026).
- OWASP Foundation (n.d.b) *Authorization Cheat Sheet*. Available at: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html (Accessed: 10 November 2026).
- OWASP Foundation (n.d.c) *Cross-Site Request Forgery Prevention Cheat Sheet*. Available at: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html (Accessed: 10 November 2026).
- OWASP Foundation (n.d.d) *Password Storage Cheat Sheet*. Available at: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html (Accessed: 10 November 2026).
- OWASP Foundation (n.d.e) *Session Management Cheat Sheet*. Available at: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html (Accessed: 10 November 2026).
- OWASP Foundation (n.d.f) *Logging Cheat Sheet*. Available at: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html (Accessed: 10 November 2026).
- Parliament of the Democratic Socialist Republic of Sri Lanka (2022) *Personal Data Protection Act, No. 9 of 2022*. Colombo: Government Publications Bureau.
- Parliament of the Democratic Socialist Republic of Sri Lanka (2025) *Personal Data Protection (Amendment) Act, No. 22 of 2025*. Colombo: Government Publications Bureau.
- Temoshok, D. et al. (2025) *Digital Identity Guidelines: Authentication and Authenticator Management*. NIST Special Publication 800-63B-4. Gaithersburg, MD: National Institute of Standards and Technology. Available at: https://pages.nist.gov/800-63-4/sp800-63b.html (Accessed: 10 November 2026).

**Legal status at the date of this document (10 Nov 2026):** according to the Data Protection Authority (Data Protection Authority of Sri Lanka, n.d.), Gazette No. 2498/16 (Government of the Democratic Socialist Republic of Sri Lanka, 2026) appoints **1 January 2027** as the date on which key provisions of the PDPA come into operation; some other parts wait for a later order. This was checked from the Authority's announcement and news reports, and the exact provisions should be confirmed against the official gazette text before ChronoCare goes live. This design follows the PDPA's principles now, but **it does not claim legal compliance**, and the retention and closure rules in section 6 are proposals, not legal requirements. OWASP and NIST are **technical guidance**; following them does not by itself make the system compliant with Sri Lankan law.
