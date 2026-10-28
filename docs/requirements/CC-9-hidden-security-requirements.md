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
| D5 | Sri Lanka Personal Data Protection Act No. 9 of 2022 (PDPA) | Health data is a special category of personal data. It needs a lawful basis such as consent, a clear purpose, minimal collection, accuracy, limited retention, security, and the data subject's rights. |
| D6 | OWASP Top 10 (2021) | The most common web application risks, such as broken access control (A01), cryptographic failures (A02), injection (A03), security misconfiguration (A05), identification and authentication failures (A07) and logging failures (A09). |
| D7 | NIST SP 800-63B and the OWASP Password Storage Cheat Sheet | Current guidance on passwords, password storage and login protection. |

## 3. Classification

- **Hidden requirement:** not mentioned in the brief at all, but users and the client would
  expect it (for example, password reset).
- **Implicit requirement:** follows from a statement in the brief (for example, "valid email"
  implies email verification).
- **Security requirement:** protects confidentiality, integrity or availability of the system and
  its data.
- **Privacy requirement:** protects the rights of the people whose data is stored.

Type column: **H** = hidden, **I** = implicit.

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
| SEC-PW-01 | Passwords shall be at least 8 characters long and at most 64 characters, and spaces and all printable characters shall be allowed. | H | NIST SP 800-63B recommends length over complex composition rules, which push users to weak, predictable passwords (D7). |
| SEC-PW-02 | The system shall reject passwords found in a list of common or breached passwords, and passwords that contain the user's email address or name. | H | Most account takeovers use common or reused passwords (D7, D6 A07). |
| SEC-PW-03 | Passwords shall be stored only as a salted hash using bcrypt (cost factor 12 or more) or Argon2id. Passwords shall never be stored, logged or emailed in readable form. | H | If the database is stolen, the passwords cannot be read or easily cracked (D6 A02, D7). |
| SEC-PW-04 | Login and registration error messages shall be generic (for example, "Incorrect email or password") and shall not reveal whether an email address is registered. | H | Stops attackers from finding out which patients use the clinic, which is itself private health information (D5, D6 A07). |
| SEC-PW-05 | After 5 failed login attempts in a row, the system shall lock the account for 15 minutes and inform the account owner by email. | H | Prevents brute-force password guessing (D6 A07, D7). |
| SEC-PW-06 | The system shall limit the number of login, registration and password-reset requests accepted from one IP address in a given time. | H | Prevents automated attacks against many accounts at once and protects availability (D6 A07). |

### 4.3 Sessions (SEC-SES)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| SEC-SES-01 | A session shall end automatically after 30 minutes without activity, and after 8 hours in total. | H | Clinic computers at reception are shared. An unattended logged-in screen exposes patient data (D1). |
| SEC-SES-02 | Session tokens shall be stored in a cookie marked HttpOnly, Secure and SameSite, and never in browser local storage or in the URL. | H | Prevents session theft through malicious scripts or leaked links (D6 A07). |
| SEC-SES-03 | Logging out shall end the session on the server, so the old token can no longer be used. | I | Logout in CC-2 (FR-LOG-05) must really end access, not just hide the page (D6 A07). |

### 4.4 Access control (SEC-AC)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| SEC-AC-01 | Access shall be denied by default. Every back-end route shall state which roles may use it, and a route with no rule shall be refused. | I | D4. Forgetting to protect one route is the most common access-control mistake (D6 A01). |
| SEC-AC-02 | For every request that reads or changes a record, the back end shall check that the record belongs to the user or to their clinic (for example, a patient can open only their own appointment, even if they change the ID in the URL). | I | Stops users from reading other patients' data by guessing IDs (D4, D6 A01). |
| SEC-AC-03 | Each role shall have only the permissions it needs for its tasks (least privilege). | I | Limits the damage if any one account is misused (D2, D5). |
| SEC-AC-04 | Changing a user's role or deactivating an account shall take effect immediately, including for sessions that are already open. | H | A dismissed staff member must lose access at once (D1, D6 A01). |
| SEC-AC-05 | Administrator accounts shall be protected by a second login factor (a one-time code by email or an authenticator app). | H | Administrators can see all data and change all accounts, so they are the most valuable target (D2). Priority to be set in CC-12. |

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
| SEC-IN-04 | The server shall send standard security headers (Content-Security-Policy, X-Content-Type-Options, frame protection and HSTS) and shall accept API requests only from the ChronoCare front end. | H | Reduces the impact of script injection and clickjacking (D6 A05). |

### 4.7 Logging and monitoring (SEC-LOG)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| SEC-LOG-01 | The system shall keep an audit log of security events: successful and failed logins, lock-outs, password resets, role changes, account creation and deactivation, and access-denied events. | H | Shows who did what and when, so misuse can be detected and investigated (D2, D6 A09). |
| SEC-LOG-02 | The system shall record in the audit log when staff view or change a patient's record. | I | Accountability for access to health data (D5). |
| SEC-LOG-03 | Each audit entry shall store the user, the action, the date and time, and the IP address. Entries shall never contain passwords or tokens. | H | Makes the log useful without turning it into a new leak (D6 A09). |
| SEC-LOG-04 | Audit log entries shall not be editable or deletable through the application, and only administrators shall be able to view them. | H | An attacker who can edit the log can hide their tracks (D6 A09). |

## 5. Privacy requirements (PDPA)

| ID | Requirement | Type | Justification |
| --- | --- | --- | --- |
| PRV-01 | At registration the system shall show a privacy notice explaining what data is collected, why, who can see it and how long it is kept, and the patient shall actively agree before the account is created. | H | PDPA requires transparency and a lawful basis, such as consent, for processing health data (D5). |
| PRV-02 | The system shall collect only the personal data needed to book and manage appointments. | H | Data minimisation under the PDPA (D5). Less data stored means less damage in a breach. |
| PRV-03 | The system shall allow a patient to view and correct their own personal data. | I | PDPA rights of access and rectification (D5). Supports profile editing in CC-5. |
| PRV-04 | The system shall allow a patient to request that their account be closed. Their personal data shall then be removed or anonymised, except appointment records the clinic must keep, which shall be kept only as long as needed. | H | PDPA right to erasure and limited storage (D5). |
| PRV-05 | Reports for administrators shall show totals and trends, not identifiable patient details, unless the report is specifically about a patient. | I | Brief asks for reports on appointments and user activity. Aggregated reports meet that need without exposing individuals (D5). |
| PRV-06 | Email and SMS notifications shall not include medical details beyond the date, time, clinic and doctor of the appointment. | H | Messages may be read by other people on a shared phone or inbox (D5). |
| PRV-07 | Test and demonstration data shall be fictional. Real patient data shall never be used for testing. | H | Testing in Sprints 4 and 5 must not process real personal data (D5). |

## 6. Other implicit requirements found (for other owners)

These are outside the security scope but were noticed during this analysis. They are passed to
the owner of each area to include in their analysis.

| Ref | Implicit requirement | Reason | Pass to |
| --- | --- | --- | --- |
| O1 | Two patients shall not be able to book the same time slot, even when they book at the same moment. | Booking only "available" slots implies a slot stops being available once booked. | CC-3 Chavinda |
| O2 | A patient shall not be able to book a time slot in the past, or two appointments at the same time. | Basic correctness of booking. | CC-3 Chavinda |
| O3 | Rescheduling or cancelling shall release the old time slot for other patients. | Otherwise free slots are lost. | CC-3 Chavinda |
| O4 | All dates and times shall use Sri Lanka time (Asia/Colombo). | Clinics are in Sri Lanka. Mixed time zones cause wrong appointment times. | CC-10 Chavinda |
| O5 | Deactivated doctors and services shall not appear in search, and their future appointments shall be handled (patients notified). | The brief allows doctors to be deactivated (S8 in CC-2). | CC-5 Hiruni, CC-6 Ruksha |
| O6 | Every support request shall have a status (for example, open, in progress, resolved) and the patient shall see it. | Patients need to know their complaint was handled. | CC-4 Chamathka |

## 7. Traceability to CC-2

| CC-2 item (section 7) | Covered by |
| --- | --- |
| Email verification | SEC-ID-01, SEC-ID-02 |
| Password policy and secure storage | SEC-PW-01, SEC-PW-02, SEC-PW-03 |
| Forgotten-password reset | SEC-ID-03, SEC-ID-04 |
| Account lock-out | SEC-PW-05, SEC-PW-06 |
| Session timeout | SEC-SES-01, SEC-SES-03, SEC-ID-04 |
| Generic login and registration messages | SEC-PW-04 |
| Audit log | SEC-LOG-01 to SEC-LOG-04 |
| Consent and privacy notice (PDPA) | PRV-01 to PRV-07 |
| Least privilege and stronger admin protection | SEC-AC-03, SEC-AC-05 |

## 8. Questions for the review meeting (Fri 6 Nov)

1. Is two-factor login for administrators (SEC-AC-05) a Must or a Should? Decide in CC-12.
2. Are the numbers acceptable: 5 failed logins, 15-minute lock, 30-minute idle timeout?
3. How long should appointment records be kept after an account is closed (PRV-04)?
4. Should email notifications be built, or only in-app notifications? SEC-ID-01 and SEC-ID-03
   need email to be sent.

## 9. References

- Grassi, P.A. et al. (2017) *Digital Identity Guidelines: Authentication and Lifecycle
  Management*. NIST Special Publication 800-63B. Gaithersburg, MD: National Institute of
  Standards and Technology.
- OWASP Foundation (2021) *OWASP Top 10: 2021*. Available at: https://owasp.org/Top10/
- OWASP Foundation (n.d.) *Password Storage Cheat Sheet*. Available at:
  https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- Parliament of the Democratic Socialist Republic of Sri Lanka (2022) *Personal Data Protection
  Act, No. 9 of 2022*. Colombo: Government Publications Bureau.
