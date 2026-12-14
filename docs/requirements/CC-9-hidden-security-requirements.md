# CC-9 Hidden, implicit and security requirements

- **Jira ticket:** CC-9 (Sprint 1)
- **Owner:** Nandun De Silva (Back-end and Security lead)
- **Builds on:** CC-2 Brief analysis (section 7, "Handed over to CC-9")
- **Status:** Draft for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

## 1. Purpose

The brief asks the team to "derive and justify the hidden and implicit requirements" and says
"the security mechanisms should be considered as the top priority in this application system".
This document lists the requirements that the brief does not state word for word but that
ChronoCare needs in order to be secure, private and trustworthy. Every requirement has a
justification: the brief statement it supports, the threat it prevents, or the law or standard
it follows.

## 2. Why these requirements exist

| Ref | Driver | What it means for ChronoCare |
| --- | --- | --- |
| D1 | Brief: "The system must ensure data security and privacy protection." | Personal and health data must be protected from unauthorised access, change and loss. |
| D2 | Brief: "security mechanisms should be considered as the top priority" | Security is designed in from the start, not added at the end. |
| D3 | Brief: "Patients must register using a valid email address" | "Valid" is read as a real address the patient owns, not just a correct format. |
| D4 | Brief: "Role-based access control must be enforced." | Access is checked on the server for every request and every record. |
| D5 | Sri Lanka Personal Data Protection Act No. 9 of 2022, as amended by the Personal Data Protection (Amendment) Act No. 22 of 2025 (PDPA) | Health data is a special category of personal data. Processing needs a lawful basis (for ChronoCare, the patient's consent), a specified purpose, minimal and accurate data, retention no longer than needed, security, and respect for the data subject's rights (access, correction, withdrawal of consent and erasure). The 2025 amendment lets the Minister bring the remaining parts of the Act into force by Gazette order, so ChronoCare follows the whole Act as if it already applies. |
| D6 | OWASP Top 10 (2021) | The most common web application risks, such as broken access control (A01), cryptographic failures (A02), injection (A03), security misconfiguration (A05), identification and authentication failures (A07) and logging failures (A09). |
| D7 | NIST SP 800-63B-4 (2025) and the OWASP Password Storage, Authentication, Session Management and Logging Cheat Sheets | Current guidance on passwords, password storage, login protection, sessions and logging. |

## 3. Classification

- **Hidden requirement:** not mentioned in the brief at all, but users and the client would
  expect it (for example, password reset).
- **Implicit requirement:** follows from a statement in the brief (for example, "valid email"
  implies email verification).
- **Security requirement:** protects confidentiality, integrity or availability of the system and
  its data.
- **Privacy requirement:** protects the rights of the people whose data is stored.

Type column: **H** = hidden, **I** = implicit.

This document contains **34 security requirements** (SEC) in section 4 and **7 privacy
requirements** (PRV) in section 5, **41 in total**. Values marked *proposed* (for example time
limits) are the team's suggested values, to be confirmed at the review on Fri 6 Nov.

## 4. Security requirements

### 4.1 Account and identity (SEC-ID)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| SEC-ID-01 | The system shall send a verification link to the patient's email address after registration, and shall not allow an unverified patient to book appointments. | I | D3: proves the patient owns the address, so confirmations and notifications reach the right person. It also blocks fake accounts (D6 A07). |
| SEC-ID-02 | Email verification links shall be single-use and expire after 24 hours. | H | A link that never expires can be reused if an old email is leaked (D6 A07). |
| SEC-ID-03 | The system shall allow a user to reset a forgotten password through a single-use link sent to their registered email address, valid for 30 minutes. | H | Users expect to recover their account. A short-lived, single-use link limits the time an attacker could misuse it (D7). |
| SEC-ID-04 | After a password reset or password change, the system shall end all of the user's other active sessions. | H | If an attacker had access, changing the password must lock them out (D6 A07). |
| SEC-ID-05 | Staff accounts created by an administrator shall receive a one-time setup link to choose their own password. Administrators shall never see or set a staff member's password. | H | Passwords known to another person cannot prove who performed an action (D2, D6 A07). |

### 4.2 Passwords and login (SEC-PW)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| SEC-PW-01 | Passwords shall be at least 15 characters long. The system shall accept passwords of at least 64 characters, allow spaces and all printable characters (so passphrases can be used), and shall not force composition rules such as "one capital and one symbol". | H | Patients, doctors and reception staff log in with a password only (single-factor). NIST SP 800-63B-4 requires a minimum of 15 characters for single-factor passwords; 8 is allowed only when the password is part of multi-factor login. Using 15 for every account, including administrators who also have a second factor (SEC-AC-05), keeps one simple rule. NIST also advises against composition rules, which lead to predictable passwords (D7). |
| SEC-PW-02 | The system shall reject passwords found in a list of common or breached passwords, and passwords that contain the user's email address or name. | H | Most account takeovers use common or reused passwords (D7, D6 A07). |
| SEC-PW-03 | Passwords shall be stored only as a salted hash using bcrypt (cost factor 12 or more) or Argon2id. Passwords shall never be stored, logged or emailed in readable form. | H | If the database is stolen, the passwords cannot be read or easily cracked (D6 A02, D7). |
| SEC-PW-04 | Login and registration error messages shall be generic (for example, "Incorrect email or password") and shall not reveal whether an email address is registered. | H | Stops attackers from finding out which patients use the clinic, which is itself private health information (D5, D6 A07). |
| SEC-PW-05 | After 5 failed login attempts in a row on one account (*proposed*), the system shall block further password attempts on that account for 15 minutes (*proposed*) and inform the account owner by email. The block shall be temporary and shall not stop the owner from resetting their password (SEC-ID-03). | H | Prevents password guessing on one account (D6 A07). NIST requires the number of failed attempts to be limited (D7). A permanent lock would let an attacker lock real users out on purpose (a denial of service, as the OWASP Authentication Cheat Sheet warns), so the block is short, the owner can still reset, and attacks across many accounts are handled by SEC-PW-06. The values are proposed and listed in section 8. |
| SEC-PW-06 | The system shall limit the number of login, registration and password-reset requests accepted from one IP address in a given time. | H | Prevents automated attacks against many accounts at once and protects availability (D6 A07). |

### 4.3 Sessions (SEC-SES)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| SEC-SES-01 | A session shall end automatically after 30 minutes without activity and after 8 hours in total (*proposed*). Both limits shall be enforced on the server, not only by the browser. | H | Clinic computers at reception are shared. An unattended logged-in screen exposes patient data (D1). A limit kept only in the browser can be bypassed by reusing the token (OWASP Session Management Cheat Sheet). |
| SEC-SES-02 | Session tokens shall be stored in a cookie marked HttpOnly, Secure and SameSite, and never in browser local storage or in the URL. | H | Prevents session theft through malicious scripts or leaked links (D6 A07). |
| SEC-SES-03 | Logging out, a password reset (SEC-ID-04) and a role change or deactivation (SEC-AC-04) shall end the session on the server, so the old token can no longer be used. The server shall therefore keep a record of active sessions (or refresh tokens) that it can revoke. | I | Logout in CC-2 (FR-LOG-05) must really end access, not just hide the page (D6 A07). |
| SEC-SES-04 | The system shall issue a new session identifier (new tokens) after a successful login and after any change of privilege, such as a role change or completing a second login factor. A session identifier from before login shall never be reused. | H | Prevents session fixation, where an attacker plants a known session ID and waits for the victim to log in with it (OWASP Session Management Cheat Sheet). |

### 4.4 Access control (SEC-AC)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| SEC-AC-01 | Access shall be denied by default. Every back-end route shall state which roles may use it, and a route with no rule shall be refused. | I | D4. Forgetting to protect one route is the most common access-control mistake (D6 A01). |
| SEC-AC-02 | For every request that reads or changes a record, the back end shall check that the record belongs to the user or to their clinic (for example, a patient can open only their own appointment, even if they change the ID in the URL). | I | Stops users from reading other patients' data by guessing IDs (D4, D6 A01). |
| SEC-AC-03 | Each role shall have only the permissions it needs for its tasks (least privilege). | I | Limits the damage if any one account is misused (D2, D5). |
| SEC-AC-04 | Changing a user's role or deactivating an account shall take effect immediately, including for sessions that are already open. | H | A dismissed staff member must lose access at once (D1, D6 A01). |
| SEC-AC-05 | Administrator accounts shall be protected by a second login factor: a one-time code from an authenticator app, with single-use recovery codes. | H | Administrators can see all data and change all accounts, so they are the most valuable target (D2). Priority set in CC-12 (Should). Method decided in CC-87 (CC-30 4.8, decision 15); an email code was considered and rejected, because it is not a factor separate from the mailbox. |

### 4.5 Data protection (SEC-DATA)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| SEC-DATA-01 | All communication between the browser and the server shall use HTTPS (TLS 1.2 or higher). Plain HTTP requests shall be redirected to HTTPS. | H | Stops passwords and health data from being read on public or clinic Wi-Fi (D1, D6 A02). |
| SEC-DATA-02 | Passwords, keys and database credentials shall be kept in environment settings outside the source code and shall never be committed to Git. | H | Code is shared through GitHub. Secrets in code would be exposed to anyone with access (D6 A02). |
| SEC-DATA-03 | Consultation notes and other medical details shall be visible only to the treating doctor, the patient, and administrators where needed. Reception staff shall see appointment details but not consultation notes. | I | Health data is a special category under the PDPA and must be shared only on a need-to-know basis (D5). |
| SEC-DATA-04 | The database shall be backed up daily, and a restore shall be tested at least once before release. | H | Lost appointments or records would stop clinics from working (D1 integrity and availability). |
| SEC-DATA-05 | Error messages shown to users shall not contain technical details such as stack traces, SQL or file paths. | H | Technical details help attackers plan an attack (D6 A05). |

### 4.6 Input handling (SEC-IN)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| SEC-IN-01 | All input shall be validated on the server for type, length and format, even when it is also checked in the browser. | I | Browser checks can be skipped by sending requests directly to the API (D6 A03). |
| SEC-IN-02 | All database access shall use parameterised queries or the ORM. SQL shall never be built by joining user input into a string. | H | Prevents SQL injection, which could expose or delete the whole database (D6 A03). |
| SEC-IN-03 | Text entered by users (for example, support messages, feedback and profile fields) shall be encoded before it is displayed. | H | Prevents cross-site scripting, where one user's input runs as code in another user's browser, such as a staff member reading a complaint (D6 A03). |
| SEC-IN-04 | The server shall send standard security headers (Content-Security-Policy, X-Content-Type-Options, frame protection and HSTS). Its CORS policy shall allow browser requests only from the ChronoCare front-end address. CORS is not an access control: every protected endpoint shall still require a valid session and a role and ownership check (SEC-AC-01, SEC-AC-02). | H | Headers reduce the impact of script injection and clickjacking (D6 A05). CORS only controls what other websites' scripts can read in a browser; tools such as Postman or curl ignore it, so it cannot protect the API by itself (D6 A01). |
| SEC-IN-05 | Requests that change data shall be protected against cross-site request forgery (CSRF), using SameSite cookies (SEC-SES-02) together with a CSRF token or a check of the request's Origin header. | H | Session cookies are sent automatically by the browser, so another website could otherwise trigger a booking or cancellation in the user's name (D6 A01). |

### 4.7 Logging and monitoring (SEC-LOG)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| SEC-LOG-01 | The system shall keep an audit log of security events: successful and failed logins, lock-outs, password resets, role changes, account creation and deactivation, and access-denied events. | H | Shows who did what and when, so misuse can be detected and investigated (D2, D6 A09). |
| SEC-LOG-02 | The system shall record in the audit log when staff view or change a patient's record. | I | Accountability for access to health data (D5). |
| SEC-LOG-03 | Each audit entry shall store the user, the action, the record type and ID, the date and time, and the IP address. Entries shall never contain passwords, session IDs or tokens, verification or reset links, or medical details such as consultation notes; records are referred to by ID only. | H | Makes the log useful without turning it into a new leak (D5, D6 A09, OWASP Logging Cheat Sheet). |
| SEC-LOG-04 | Audit log entries shall not be editable or deletable through the application, and only administrators shall be able to view them. | H | An attacker who can edit the log can hide their tracks (D6 A09). |

## 5. Privacy requirements (PDPA)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| PRV-01 | At registration the system shall show a privacy notice explaining what data is collected, why, who can see it, how long it is kept and how to use their rights. The patient shall actively agree (an unticked box they must tick) before the account is created, and the system shall record the date and the version of the notice agreed to. | H | The PDPA requires processing to be transparent and to have a lawful basis; ChronoCare uses the patient's consent, and must be able to show that consent was given (D5). |
| PRV-02 | The system shall collect only the personal data needed to book and manage appointments. | H | Data minimisation under the PDPA (D5). Less data stored means less damage in a breach. |
| PRV-03 | The system shall allow a patient to view and correct their own personal data. | I | PDPA rights of access and rectification (D5). Supports profile editing in CC-5. |
| PRV-04 | The system shall allow a patient to withdraw consent by requesting that their account be closed. Their personal data shall then be erased or anonymised, except appointment records the clinic still needs for a legal or medical reason, which shall be kept only for the retention period agreed by the team (CC-10 NFR-DATA-02) and then erased or anonymised. | H | The PDPA gives data subjects rights to withdraw consent and to erasure, and requires data to be kept no longer than needed for its purpose. The Act does not set a fixed number of years, so the retention period is a team decision recorded in CC-10 (D5). |
| PRV-05 | Reports for administrators shall show totals and trends, not identifiable patient details, unless the report is specifically about a patient. | I | Brief asks for reports on appointments and user activity. Aggregated reports meet that need without exposing individuals (D5). |
| PRV-06 | Email and SMS notifications shall not include medical details beyond the date, time, clinic and doctor of the appointment. | H | Messages may be read by other people on a shared phone or inbox (D5). |
| PRV-07 | Test and demonstration data shall be fictional. Real patient data shall never be used for testing. | H | Testing in Sprints 4 and 5 must not process real personal data (D5). |

## 6. Other implicit requirements found (for other owners)

These are outside the security scope but were noticed during this analysis. They are passed to
the owner of each area to include in their analysis.

| Ref | Implicit requirement | Reason | Pass to | Covered in |
| --- | --- | --- | --- | --- |
| O1 | Two patients shall not be able to book the same time slot, even when they book at the same moment. | Booking only "available" slots implies a slot stops being available once booked. | CC-3 Chavinda | CC-3 FR-BOOK-05 |
| O2 | A patient shall not be able to book a time slot in the past, or two appointments at the same time. | Basic correctness of booking. | CC-3 Chavinda | CC-3 FR-BOOK-06, FR-BOOK-07 |
| O3 | Rescheduling or cancelling shall release the old time slot for other patients. | Otherwise free slots are lost. | CC-3 Chavinda | CC-3 FR-RSC-03, FR-RSC-05 |
| O4 | All dates and times shall use Sri Lanka time (Asia/Colombo). | Clinics are in Sri Lanka. Mixed time zones cause wrong appointment times. | CC-10 Chavinda | CC-10 NFR-DATA-01 |
| O5 | Deactivated doctors and services shall not appear in search, and their future appointments shall be handled (patients notified). | The brief allows doctors to be deactivated (S8 in CC-2). | CC-5 Hiruni, CC-6 Ruksha | CC-5 FR-SRCH-12; CC-6 FR-ADM-07, FR-ADM-08 |
| O6 | Every support request shall have a status (for example, open, in progress, resolved) and the patient shall see it. | Patients need to know their complaint was handled. | CC-4 Chamathka | CC-4 FR-SUP-04 |

## 7. Traceability

### 7.1 To the brief

| Brief statement | Covered by |
| --- | --- |
| "The system must ensure data security and privacy protection." (D1) | SEC-DATA-01 to 05, SEC-IN-01 to 05, SEC-SES-01 to 04, PRV-01 to 07 |
| "security mechanisms should be considered as the top priority" (D2) | Whole document; SEC-AC-05, SEC-LOG-01 to 04 |
| "Patients must register using a valid email address" (D3) | SEC-ID-01, SEC-ID-02 |
| "Role-based access control must be enforced." (D4) | SEC-AC-01 to 05, SEC-SES-03, SEC-SES-04, SEC-IN-04 |
| "derive and justify the hidden and implicit requirements" | Type and Justification columns in sections 4 and 5; section 6 (O1 to O6) |

### 7.2 To CC-2

| CC-2 item (section 7) | Covered by |
| --- | --- |
| Email verification | SEC-ID-01, SEC-ID-02 |
| Password policy and secure storage | SEC-PW-01, SEC-PW-02, SEC-PW-03 |
| Forgotten-password reset | SEC-ID-03, SEC-ID-04 |
| Account lock-out | SEC-PW-05, SEC-PW-06 |
| Session timeout | SEC-SES-01, SEC-SES-03, SEC-SES-04, SEC-ID-04 |
| Generic login and registration messages | SEC-PW-04 |
| Audit log | SEC-LOG-01 to SEC-LOG-04 |
| Consent and privacy notice (PDPA) | PRV-01 to PRV-07 |
| Least privilege and stronger admin protection | SEC-AC-03, SEC-AC-05 |

## 8. Questions for the review meeting (Fri 6 Nov)

1. Is two-factor login for administrators (SEC-AC-05) a Must or a Should? Decide in CC-12.
2. Are the proposed numbers acceptable: 5 failed logins and a 15-minute block (SEC-PW-05), 30-minute idle
   and 8-hour total session limits (SEC-SES-01)?
3. Is a 15-character minimum password acceptable for patients, with passphrases allowed (SEC-PW-01)?
4. How long should appointment records be kept after an account is closed (PRV-04, CC-10 NFR-DATA-02)?
5. Should email notifications be built, or only in-app notifications? SEC-ID-01 and SEC-ID-03
   need email to be sent.

## 9. References

- Temoshok, D. et al. (2025) *Digital Identity Guidelines: Authentication and Authenticator
  Management*. NIST Special Publication 800-63B-4. Gaithersburg, MD: National Institute of
  Standards and Technology. Available at: https://pages.nist.gov/800-63-4/sp800-63b.html
- OWASP Foundation (2021) *OWASP Top 10: 2021*. Available at: https://owasp.org/Top10/
- OWASP Foundation (n.d.) *Password Storage Cheat Sheet*. Available at:
  https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- OWASP Foundation (n.d.) *Authentication Cheat Sheet*. Available at:
  https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP Foundation (n.d.) *Session Management Cheat Sheet*. Available at:
  https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- OWASP Foundation (n.d.) *Logging Cheat Sheet*. Available at:
  https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
- Parliament of the Democratic Socialist Republic of Sri Lanka (2022) *Personal Data Protection
  Act, No. 9 of 2022*. Colombo: Government Publications Bureau.
- Parliament of the Democratic Socialist Republic of Sri Lanka (2025) *Personal Data Protection
  (Amendment) Act, No. 22 of 2025*. Colombo: Government Publications Bureau. Available at:
  https://www.dpa.gov.lk/guidelines.php
