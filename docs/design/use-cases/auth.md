# Authentication and account management: use case narratives (CC-74)

| Item | Value |
| --- | --- |
| Jira ticket | CC-74 Use case narratives and login sequence diagram (authentication) |
| Owner | Nandun |
| Reviewer | Ruksha |
| Use cases | UC-01 Register account, UC-02 Verify email, UC-03 Log in, UC-04 Log out, UC-05 Reset password, UC-06 Manage user accounts, UC-07 View audit log, UC-48 Set up account, UC-49 Close account (CC-13 use case diagram, "Accounts" page) |
| Requirements | CC-2 FR-REG, FR-DUP, FR-LOG, FR-RBAC, FR-USR; CC-9 SEC-ID, SEC-PW, SEC-SES, SEC-AC, SEC-LOG, PRV |
| Design | CC-30 security design (`docs/design/security-design.md`), CC-26 database (`User`, `UserSession`, `AccountToken`, `AuditLog`, `PrivacyConsent`) |
| Template | `docs/design/templates/use-case-narrative-template.md` (CC-77) |
| Wireframes | `docs/design/wireframes/auth/` (Low, Mid and High fidelity, mobile and desktop) |
| Sequence diagram | `login-sequence.png` (source `login-sequence.drawio`), section 10 |

The lock-out (5 failed logins, 15 minutes), the session limits (30 minutes idle, 8 hours in total) and the 15-character password minimum were agreed at the requirements review on 6 Nov 2026 (CC-16). Values marked *design choice* (rate limits, 72-hour setup link) are set in the CC-30 security design, not by a requirement, and can change by a change ticket. All error messages follow CC-9 SEC-PW-04: they never reveal whether an email address is registered.

---

## 1. UC-01 Register account

| Field | Value |
| --- | --- |
| ID | UC-01 |
| Name | Register account |
| Primary actor | Visitor |
| Other actors | Email service |
| Description | A visitor creates a patient account with their details, a password and consent to the privacy notice. |
| Trigger | The visitor selects **Register**, or is sent to registration when trying to book (CC-5 FR-DPROF-07). |
| Preconditions | 1. The visitor is not logged in. |
| Postconditions | 1. A `User` with the **Patient** role and a `Patient` profile exist, with `isActive = true` and `emailVerifiedAt` empty. <br> 2. A `PrivacyConsent` row records the notice version and date (PRV-01). <br> 3. A verification email has been sent (UC-02). <br> 4. An audit entry `ACCOUNT_CREATED` exists. |
| Includes / extends | Includes UC-02 Verify email (the verification link is sent). |
| Related requirements | CC-2 FR-REG-01 to 07, FR-DUP-01 to 04; CC-9 SEC-ID-01, SEC-PW-01 to 04, SEC-PW-06, PRV-01, PRV-02 |
| Related wireframes | `register.png`, `check-email.png` |

**Main flow**

1. Visitor opens **Register**.
2. System shows the registration form: full name, email address, mobile number, NIC or passport number (only if AS-02 is agreed), password, optional appointment preferences, and an **unticked** privacy-notice box (PRV-01).
3. Visitor fills in the form, ticks the privacy-notice box and selects **Create account**.
4. System checks the request rate (SEC-PW-06) and validates every field: email format, mobile format, password length 15 to 64 characters, password not on the common-password list and not containing the name or email (FR-REG-02 to 04, SEC-PW-01, SEC-PW-02).
5. System creates, in **one transaction**, the `User` with the Patient role (the role is never taken from the request, FR-REG-06), the `Patient` profile, the `PrivacyConsent` row and the audit entry. The password is stored only as a bcrypt hash of its HMAC pre-hash (SEC-PW-03).
6. After the transaction commits, system sends the verification email (UC-02).
7. System shows **Check your email**: "If this email can be used, we have sent you a link. Check your inbox." (FR-REG-07).
8. Use case ends.

**Alternative flows**

- **4a. A field is missing or wrongly formatted**
  1. System shows a message under each wrong field saying how to fix it (FR-REG-02, NFR-USE-02) and creates nothing.
  2. Return to step 3.
- **4b. The privacy-notice box is not ticked**
  1. System explains that consent is needed to create an account and creates nothing (PRV-01).
  2. Return to step 3.
- **5a. The email address is already registered** (compared ignoring case and spaces, FR-DUP-01)
  1. System creates nothing (FR-DUP-04) and continues at step 7 with **the same message**, so the screen does not reveal who is registered (SEC-PW-04).
  2. System sends the owner of the existing account a neutral notice with no link or token, suggesting **Log in** or **Forgot password** (CC-30 4.2).
  3. Use case ends.
- **5b. The email is new but the NIC/passport number belongs to another account** (only if AS-02 is agreed, FR-DUP-02)
  1. System creates nothing and continues at step 7 with the same message.
  2. The entered address receives "We could not create a ChronoCare account with the details you entered. Please contact the clinic for help." Nothing is sent to the other account owner; audit entry `REGISTRATION_DUPLICATE_ID` (CC-30 4.2).
  3. Use case ends.
- **5c. Two registrations with the same email arrive at the same moment**
  1. The unique index on `User.email` lets only one succeed; the other is handled as in 5a (FR-DUP-03).

---

## 2. UC-02 Verify email

| Field | Value |
| --- | --- |
| ID | UC-02 |
| Name | Verify email |
| Primary actor | Patient |
| Other actors | Email service |
| Description | The patient proves they own their email address by opening the link sent to it. |
| Trigger | The patient opens the verification link in the email sent by UC-01 (or a resent one). |
| Preconditions | 1. A patient account exists with `emailVerifiedAt` empty. <br> 2. A verification token was issued (only its SHA-256 hash is stored, purpose `EMAIL_VERIFICATION`). |
| Postconditions | 1. `User.emailVerifiedAt` is set and the token is marked used. <br> 2. The patient can now book appointments (SEC-ID-01). |
| Includes / extends | Included by UC-01. |
| Related requirements | CC-9 SEC-ID-01, SEC-ID-02; CC-3 FR-BOOK-01 |
| Related wireframes | `check-email.png`, `email-verified.png` |

**Main flow**

1. Patient opens the link from the email.
2. System finds the token by its hash and checks it is unused and less than 24 hours old (SEC-ID-02).
3. System sets `emailVerifiedAt` and marks the token used, in one conditional update, so the same link cannot succeed twice (CC-30 section 6).
4. System writes the audit entry `EMAIL_VERIFIED`.
5. System shows **Email verified** with a **Log in** button.
6. Use case ends.

**Alternative flows**

- **2a. The link has expired or was already used**
  1. System shows "This link has expired or was already used" and explains how to get a new one (log in and select **Resend link** on the dashboard banner).
  2. Use case ends.
- **1a. The patient never opens the link**
  1. The patient can still log in, but sees a "Please verify your email address" banner with **Resend link** on the dashboard and cannot book until verified (SEC-ID-01, CC-5 UC-11).

---

## 3. UC-03 Log in

| Field | Value |
| --- | --- |
| ID | UC-03 |
| Name | Log in |
| Primary actor | Any user (Patient, Doctor, Receptionist, Administrator) |
| Other actors | Email service (lock-out notice only) |
| Description | A user signs in with email and password and is taken to the dashboard for their role. |
| Trigger | The user selects **Log in**, or opens a page that needs login. |
| Preconditions | 1. The user has an account with a password set. <br> 2. The user is not logged in. |
| Postconditions | 1. A new `UserSession` exists and the browser holds the `cc_session` cookie (HttpOnly, Secure, SameSite=Lax). <br> 2. `failedLoginCount` is reset and audit entry `LOGIN_SUCCESS` exists. |
| Includes / extends | Extended by the administrator second factor when it is built (CC-30 4.8, Sprint 4). |
| Related requirements | CC-2 FR-LOG-01 to 04, FR-LOG-06; CC-9 SEC-PW-04 to 06, SEC-SES-01 to 04, SEC-LOG-01 |
| Related wireframes | `log-in.png` |
| Sequence diagram | Section 10 |

**Main flow**

1. User enters their email address and password and selects **Log in** (FR-LOG-01).
2. System checks the request rate (10 per 15 minutes per IP, *design choice*, CC-30 decision 10, SEC-PW-06) and the request origin (CSRF).
3. System finds the account by email and checks the password.
4. System resets the failed-login count, records the login time, creates a **new** session (SEC-SES-04) and writes `LOGIN_SUCCESS`.
5. System sets the `cc_session` cookie, which holds a signed token with the session ID only, not the role (CC-30 3.2).
6. System opens the dashboard for the user's role (FR-LOG-04).
7. Use case ends.

**Alternative flows**

- **3a. The email or password is wrong, the account is deactivated, or no password has been set yet**
  1. System adds 1 to the failed-login count (if the account exists), writes `LOGIN_FAILED`, and shows "Incorrect email or password" (FR-LOG-02, FR-LOG-03, SEC-PW-04). The response takes the same time in every case.
  2. Return to step 1.
- **3b. Fifth failed login in a row** (agreed at CC-16)
  1. System locks password logins for that account for 15 minutes, writes `ACCOUNT_LOCKED`, emails the owner, and shows the **same** generic message (SEC-PW-05).
  2. Use case ends. The user can still reset their password (UC-05).
- **2a. Too many login requests from the same IP address**
  1. System refuses the request with "Too many attempts. Please wait and try again." (SEC-PW-06).
  2. Use case ends.
- **4a. The user is an administrator and the second factor is in use** (Sprint 4)
  1. Instead of a session, system creates a 5-minute single-use challenge and asks for the authenticator code (CC-30 4.8).
  2. After a correct code, continue at step 4.
- **6a. The user was sent to login from a protected page or a chosen slot**
  1. System returns the user to that page or slot instead of the dashboard (CC-5 FR-DPROF-07).

---

## 4. UC-04 Log out

| Field | Value |
| --- | --- |
| ID | UC-04 |
| Name | Log out |
| Primary actor | Any logged-in user |
| Other actors | None |
| Description | The user ends their session so the browser can no longer act for them. |
| Trigger | The user selects **Log out** in the menu (there is no separate screen). |
| Preconditions | 1. The user is logged in. |
| Postconditions | 1. The session is revoked on the server (`revokedAt` set) and the cookie is cleared. <br> 2. Audit entry `LOGOUT` exists. <br> 3. Protected pages need a new login (FR-LOG-05). |
| Includes / extends | None. |
| Related requirements | CC-2 FR-LOG-05; CC-9 SEC-SES-03, SEC-LOG-01 |
| Related wireframes | Menu item on every logged-in page (for example `user-accounts.png`, `close-account.png`) |

**Main flow**

1. User selects **Log out**.
2. System revokes the user's current session on the server, clears the `cc_session` cookie and writes `LOGOUT`.
3. System shows the **Log in** page.
4. Use case ends.

**Alternative flows**

- **2a. The session has already expired** (30 minutes idle or 8 hours in total, agreed at CC-16, SEC-SES-01)
  1. System clears the cookie and shows the **Log in** page with "Your session has ended. Please log in again."
  2. Use case ends.
- **Afterwards: an old copy of the cookie is used**
  1. The server finds the session revoked and refuses the request with 401 (SEC-SES-03).

---

## 5. UC-05 Reset password

| Field | Value |
| --- | --- |
| ID | UC-05 |
| Name | Reset password |
| Primary actor | Any user with an account |
| Other actors | Email service |
| Description | A user who forgot their password receives a short-lived link and chooses a new password. |
| Trigger | The user selects **Forgot password?** on the Log in page. |
| Preconditions | 1. The user is not logged in. |
| Postconditions | 1. A new password hash is stored and the reset token is marked used. <br> 2. The lock-out is cleared and **all** the user's sessions are revoked (SEC-ID-04). <br> 3. A "Your password was changed" email was sent and `PASSWORD_RESET` audited. |
| Includes / extends | None. |
| Related requirements | CC-9 SEC-ID-03, SEC-ID-04, SEC-PW-01 to 04, SEC-PW-06 |
| Related wireframes | `forgot-password.png`, `new-password.png` |

**Main flow**

1. User selects **Forgot password?** and enters their email address.
2. System shows "If an account exists for this email, we have sent a link. It works for 30 minutes." whether or not the email is registered (SEC-PW-04).
3. If an active account exists, system sends a single-use reset link valid for 30 minutes and cancels any earlier unused reset links (SEC-ID-03).
4. User opens the link.
5. System checks the link is unused and not expired, and shows **Choose a new password** with a note that saving logs out all other devices.
6. User enters a new password and selects **Save new password**.
7. System checks the password rules (SEC-PW-01, 02), saves the new hash, marks the link used, clears the lock-out, revokes all sessions (SEC-ID-04), writes `PASSWORD_RESET` and sends a "Your password was changed" email.
8. System shows **Log in** with "Your password was changed."
9. Use case ends.

**Alternative flows**

- **2a. Too many reset requests from the same IP address**
  1. System refuses the request with a "please wait" message (SEC-PW-06).
- **5a. The link has expired or was already used**
  1. System shows "This link has expired or was already used" with a link to request a new one. Return to step 1.
- **7a. The new password breaks a rule** (too short, common, or contains the name or email)
  1. System shows the reason under the field and saves nothing. Return to step 6.

---

## 6. UC-06 Manage user accounts

| Field | Value |
| --- | --- |
| ID | UC-06 |
| Name | Manage user accounts |
| Primary actor | Administrator |
| Other actors | Email service (setup links) |
| Description | The administrator lists, searches, creates, edits, deactivates and reactivates user accounts and assigns staff to clinics. |
| Trigger | The administrator selects **Users** in the menu. |
| Preconditions | 1. The user is logged in with the Administrator role (FR-RBAC-09). |
| Postconditions | 1. Account changes are saved and audited (`ACCOUNT_CREATED`, `ROLE_CHANGED`, `ACCOUNT_DEACTIVATED`, `ACCOUNT_REACTIVATED`). <br> 2. A role change or deactivation applies at once, including to open sessions (SEC-AC-04). |
| Includes / extends | Creating a staff account starts UC-48 Set up account for the new user. |
| Related requirements | CC-2 FR-USR-01 to 07, FR-RBAC-01 to 05, FR-RBAC-09; CC-9 SEC-ID-05, SEC-AC-04, SEC-LOG-01 |
| Related wireframes | `user-accounts.png`, `edit-user.png` |

**Main flow**

1. Administrator opens **User accounts**.
2. System lists all accounts with name, email, role, clinic and status, with search by name or email and filters by role and status (FR-USR-02).
3. Administrator selects **Edit** on an account.
4. System shows the account details, role and clinic assignments (FR-USR-03).
5. Administrator changes details, the role (FR-USR-04) and/or the clinics of a doctor or receptionist (FR-USR-06), and selects **Save changes**.
6. System validates the changes, saves them in one transaction with their audit entries, and applies a role change to the user's open sessions immediately (SEC-AC-04).
7. System shows "Changes saved."
8. Use case ends.

**Alternative flows**

- **3a. Administrator selects Add staff account**
  1. System shows the same form, empty, with no password field (SEC-ID-05) and the role choices Doctor, Receptionist or Administrator (FR-USR-01).
  2. Administrator fills it in and selects **Create account and send setup link**.
  3. System creates the account with an empty password and sends a setup link (UC-48). Continue at step 7.
- **5a. Administrator selects Deactivate account**
  1. System asks for confirmation.
  2. On confirmation, system deactivates the account, keeps its records and history (FR-USR-05), revokes its sessions and writes `ACCOUNT_DEACTIVATED`.
  3. Continue at step 7. **Reactivate** works the same way on a deactivated account.
- **5b. The change would leave no active administrator**
  1. System refuses to deactivate or demote the last active administrator and shows why (FR-USR-07).
  2. Return to step 5.
- **5c. A field is invalid or the email is already used**
  1. System shows the message under the field and saves nothing. Return to step 5.
- **3b. A staff member did not receive or lost their setup link**
  1. Administrator selects **Resend setup link**; system cancels the old link and sends a new one (CC-30 4.7). The administrator never sees or sets a password.

---

## 7. UC-07 View audit log

| Field | Value |
| --- | --- |
| ID | UC-07 |
| Name | View audit log |
| Primary actor | Administrator |
| Other actors | None |
| Description | The administrator reviews security events and staff access to patient records. |
| Trigger | The administrator selects **Audit log** in the menu. |
| Preconditions | 1. The user is logged in with the Administrator role (SEC-LOG-04). |
| Postconditions | 1. Nothing is changed: the audit log cannot be edited or deleted through the application. |
| Includes / extends | None. |
| Related requirements | CC-9 SEC-LOG-01 to 04; CC-6 FR-RPT-08 |
| Related wireframes | `audit-log.png` |

**Main flow**

1. Administrator opens **Audit log**.
2. System shows the newest entries first. Each shows the date and time, user, action, record type and ID, and IP address (SEC-LOG-03). Passwords, tokens, links and medical details are never stored or shown.
3. Administrator filters by user, action and date range, or searches by record ID.
4. System shows the matching entries, page by page.
5. Use case ends.

**Alternative flows**

- **4a. No entries match**
  1. System shows "No entries match these filters" with an option to clear them.
- **1a. A non-administrator tries to open the audit log**
  1. System refuses with "access denied" and writes `ACCESS_DENIED` (FR-RBAC-04).

---

## 8. UC-48 Set up account

| Field | Value |
| --- | --- |
| ID | UC-48 |
| Name | Set up account |
| Primary actor | New staff member (Doctor, Receptionist or Administrator) or walk-in patient |
| Other actors | Email service |
| Description | A user whose account was created by someone else chooses their own password through a one-time link. |
| Trigger | The user opens the setup link sent when an administrator created their account (UC-06) or a receptionist registered them as a walk-in patient (CC-4 FR-REC-06). |
| Preconditions | 1. The account exists with an empty (`NULL`) password. <br> 2. A setup token was issued (purpose `ACCOUNT_SETUP`, valid 72 hours, *design choice*). |
| Postconditions | 1. The user's own password hash is stored and the token is marked used. <br> 2. The user can log in (UC-03). |
| Includes / extends | Started by UC-06 (staff) or reception walk-in registration (CC-4). |
| Related requirements | CC-9 SEC-ID-05, SEC-PW-01 to 03; CC-2 FR-USR-01; CC-4 FR-REC-06 |
| Related wireframes | `set-up-account.png` |

**Main flow**

1. User opens the setup link from the email.
2. System checks the link is unused and not expired, and shows **Set up your account** with the user's name, role and email (read only).
3. User chooses a password and selects **Save password**.
4. System checks the password rules, stores the hash, marks the link used and writes the audit entry.
5. System shows **Log in** with "Your account is ready."
6. Use case ends.

**Alternative flows**

- **2a. The link has expired or was already used**
  1. System shows that the link is no longer valid and asks the user to contact their administrator (or the clinic) for a new one (UC-06, 3b).
  2. Use case ends.
- **4a. The password breaks a rule**
  1. System shows the reason under the field and saves nothing. Return to step 3.

---

## 9. UC-49 Close account

| Field | Value |
| --- | --- |
| ID | UC-49 |
| Name | Close account |
| Primary actor | Patient |
| Other actors | Administrator (carries out the closure), Email service |
| Description | A patient withdraws consent by asking for their account to be closed; an administrator then erases or anonymises their personal data. |
| Trigger | The patient selects **Request account closure** on their profile. |
| Preconditions | 1. The patient is logged in and viewing their own profile (FR-RBAC-06). |
| Postconditions | 1. The request is recorded and the patient is told it was sent. <br> 2. After the administrator closes the account: personal fields are erased or replaced, free-text fields cleared, sessions revoked, `isActive = false`; appointment records the clinic must keep are kept, pseudonymised, for the retention period (7 years, a team decision agreed at CC-16) and then anonymised (CC-30 section 6). |
| Includes / extends | None. |
| Related requirements | CC-9 PRV-03, PRV-04; CC-10 NFR-DATA-02; CC-2 FR-RBAC-06 |
| Related wireframes | `close-account.png` |

**Main flow**

1. Patient opens **My profile** and selects **Request account closure**.
2. System shows a confirmation explaining that an administrator will close the account and erase their personal data, that they will be logged out and unable to log in again, and that they will be emailed when it is done.
3. Patient ticks "I understand that my personal data will be erased" and selects **Send request**.
4. System records the request, writes the audit entry and shows "Your request was sent. We will email you when your account is closed."
5. Administrator reviews the request and closes the account (erase and anonymise as in the postconditions), which revokes all the patient's sessions and writes `ACCOUNT_CLOSED`.
6. System emails the patient that the account is closed.
7. Use case ends.

**Alternative flows**

- **3a. Patient selects Keep my account**
  1. System closes the dialog and nothing changes. Use case ends.
- **5a. The patient has upcoming appointments** (*design choice*: CC-16 did not cover this case; it follows the agreed deactivation rule, AS-14)
  1. The administrator cancels them before closing the account, so the doctor and the patient are notified (CC-4 FR-NOT-03) and the slots are freed (CC-3 FR-RSC-05).

---

## 10. Sequence diagram: log in with session issue and failed-login lock-out

![Sequence: log in with session issue and failed-login lock-out](login-sequence.png)

*Figure: steps 1–7 are common to every login; the `alt` frame shows the failed-login path with lock-out (steps 8–12, UC-03 3a and 3b) and the successful path that creates a session and sets the cookie (steps 13–19); the last frame shows how every later request is checked (CC-30 3.3). Every call passes through the CC-25 layers: route and middleware → controller → auth service → Prisma.*

## 11. Wireframes

All screens are in `docs/design/wireframes/auth/auth-wireframes.drawio`, one page per screen with Low, Mid and High fidelity for mobile (360 px) and desktop (1280 px), following the CC-77 template and style guide.

| Screen | Use case | Image |
| --- | --- | --- |
| Log in | UC-03 (UC-04 is the menu item) | [log-in.png](../wireframes/auth/log-in.png) |
| Register | UC-01 | [register.png](../wireframes/auth/register.png) |
| Check your email | UC-01 / UC-02 | [check-email.png](../wireframes/auth/check-email.png) |
| Email verified | UC-02 | [email-verified.png](../wireframes/auth/email-verified.png) |
| Forgot password | UC-05 (step 1) | [forgot-password.png](../wireframes/auth/forgot-password.png) |
| Choose new password | UC-05 (step 2) | [new-password.png](../wireframes/auth/new-password.png) |
| Set up account | UC-48 | [set-up-account.png](../wireframes/auth/set-up-account.png) |
| User accounts | UC-06 (list) | [user-accounts.png](../wireframes/auth/user-accounts.png) |
| Edit user account | UC-06 (add / edit) | [edit-user.png](../wireframes/auth/edit-user.png) |
| Audit log | UC-07 | [audit-log.png](../wireframes/auth/audit-log.png) |
| Close account | UC-49 | [close-account.png](../wireframes/auth/close-account.png) |

## 12. Requirement coverage

| Requirement group | Covered in |
| --- | --- |
| FR-REG-01 to 07, FR-DUP-01 to 04 | UC-01 main flow and alternative flows 4a, 4b, 5a, 5b, 5c |
| FR-LOG-01 to 06 | UC-03, UC-04 |
| FR-RBAC-01 to 09 | UC-03 (role dashboard), UC-06, UC-07 1a, UC-49 preconditions |
| FR-USR-01 to 07 | UC-06 main flow and alternative flows 3a, 3b, 5a, 5b |
| SEC-ID-01 to 05 | UC-01, UC-02, UC-05, UC-48 |
| SEC-PW-01 to 06 | UC-01 step 4, UC-03 3a, 3b, 2a, UC-05 |
| SEC-SES-01 to 04 | UC-03 steps 4–5, UC-04, sequence diagram |
| SEC-AC-04, SEC-AC-05 | UC-06 step 6, UC-03 4a |
| SEC-LOG-01 to 04 | Audit entries in every use case; UC-07 |
| PRV-01 to 04 | UC-01 (consent), UC-49 (closure) |
