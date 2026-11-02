# CC-2 Brief analysis: registration, login, roles and user management

- **Jira ticket:** CC-2 (Sprint 1)
- **Owner:** Nandun De Silva (Back-end and Security lead)
- **Source:** CI6125 Software Development Practice coursework brief 2026-27
- **Status:** Draft v2 for the requirements review on Fri 6 Nov (freeze Sun 8 Nov). Changes after Hiruni's review are listed in section 10.

## 1. Purpose and scope

This document analyses the coursework brief line by line and turns every statement about
registration, login, user roles and user management into numbered, testable functional
requirements.

In scope: patient registration, duplicate-account prevention, login and logout, the user roles,
role-based access control (RBAC) and the administration of user accounts.

Out of scope here (covered by other tickets):

- Hidden, implicit and security requirements that need justification, such as email
  verification, password rules, account lock-out and audit logging: **CC-9** (see section 7).
- Editing the patient profile and the patient dashboard: **CC-5** (Hiruni).
- Admin management of doctors, services and clinics: **CC-6** (Ruksha).
- Non-functional requirements such as performance and availability: **CC-10** (Chavinda).

## 2. Source statements from the brief

Each requirement traces back to one or more of these statements.

| Ref | Brief statement | Section of the brief |
| --- | --- | --- |
| S1 | "Patients must register using a valid email address and create a profile containing their name, contact details, and relevant appointment preferences." | Expected features |
| S2 | "Back-end server application: responsible for user authentication and authorisation, patient and doctor records ..." | System components |
| S3 | "Duplicate patient accounts must be prevented." | Mandatory requirements |
| S4 | "Role-based access control must be enforced." | Mandatory requirements |
| S5 | "Provide administrators with tools to manage doctors, patients, clinic schedules, services, and system users." | High-level objectives |
| S6 | "... enable doctors, reception staff, and administrators to manage appointments, patient information, clinic schedules, and operational activities efficiently." | Scenario |
| S7 | "A personalised patient dashboard should display ..." and "Doctors should have a dashboard showing their daily and upcoming appointments ..." | Expected features |
| S8 | "Clinic administrators should be able to add, update, deactivate, and manage doctors, healthcare services, schedules, and clinic information." | Expected features |
| S9 | "The system must ensure data security and privacy protection." and "the security mechanisms should be considered as the top priority in this application system." | Mandatory requirements, note |
| S10 | "Allow doctors to manage their availability, appointment schedules, and consultation information." and "Doctors ... should be able to update their availability and manage their appointment schedules." | High-level objectives, Expected features |

## 3. Analysis of the statements

- **S1** makes the email address the patient's identity and requires that it is *valid*.
  It also fixes the minimum profile data captured at registration: name, contact details and
  appointment preferences. Only patients are said to register, so staff accounts must be
  created another way (S5).
- **S2** places authentication (who you are) and authorisation (what you may do) in the
  back end. Checks therefore have to happen on the server, not only in the user interface.
- **S3** says *patient* accounts, not *email addresses*. One person could register twice with two
  different emails, so email uniqueness alone does not meet S3. A second identifier that belongs
  to the person is needed. The brief does not say which one. This document proposes the National
  Identity Card (NIC) number, or a passport number for non-citizens (assumption A2), but this is
  the team's choice and must be agreed at the review. The NIC is personal data, so under the
  Personal Data Protection Act it should be collected only if the team agrees it is needed.
- **S4** and **S6** together give four user roles: patient, doctor, reception staff and
  administrator. RBAC means each role can use only its own functions.
- **S6** and **S9** imply that access also depends on *whose* data it is. A patient should see
  only their own appointments, and a doctor only their own patients' appointments. Without this,
  privacy (S9) is not protected even if the role checks pass.
- **S5** and **S8** give the administrator control over "system users", and the word
  *deactivate* in S8 shows that records are deactivated rather than deleted.
- **S10** gives doctors control of their *own* availability and appointment schedules. So the
  administrator is not the only role that manages schedules: the administrator manages clinic
  schedules and doctor records (S5, S8), a doctor manages their own availability and appointment
  schedule, and a receptionist manages the schedules of their clinic (S6).
- **S7** gives each role its own dashboard, so after login the user should land on the
  dashboard that matches their role.

## 4. User roles

| Role | How the account is created | Main purpose (from the brief) |
| --- | --- | --- |
| Patient | Registers themselves (S1) | Search, book and manage own appointments; maintain own profile; submit support requests |
| Doctor | Created by an administrator (S5) | View daily and upcoming appointments; update own availability; manage own appointment schedule and consultation information (S10) |
| Receptionist | Created by an administrator (S5) | Manage the appointments and schedules of their clinic (S6) |
| Administrator | Created by an administrator (S5); the first one is set up when the system is installed | Manage users, doctors, services, clinics and schedules; generate reports |

## 5. Functional requirements

Type:

- **E** = the whole requirement is stated in the brief.
- **E/D** = the core is stated in the brief, but some details are the team's decision. The derived
  part is shown in *italics*.
- **D** = derived from a brief statement (the reasoning is in section 3).

### 5.1 Registration (FR-REG)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-REG-01 | The system shall allow a visitor to register as a patient by providing an email address *and a password*. | S1 | E/D |
| FR-REG-02 | The system shall reject a registration whose email address is not in a valid email format *and shall tell the user which field is wrong*. | S1 | E/D |
| FR-REG-03 | The system shall require the patient's full name and contact details (*a mobile phone number*) at registration. *If the team confirms assumption A2, the NIC or passport number shall also be required.* | S1, S3 | E/D |
| FR-REG-04 | The system shall reject a registration whose mobile number, or NIC/passport number if collected (A2), is not in a valid format. | S1 | D |
| FR-REG-05 | The system shall allow the patient to record appointment preferences at registration *(preferred clinic, preferred consultation type and preferred contact method). These fields are optional.* | S1 | E/D |
| FR-REG-06 | The system shall give every self-registered account the Patient role. It shall not be possible to choose or create any other role through registration. | S1, S4 | D |
| FR-REG-07 | After a successful registration the system shall confirm that the account was created and direct the patient to log in. | S1 | D |

### 5.2 Duplicate-account prevention (FR-DUP)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-DUP-01 | The system shall reject a registration that uses an email address already linked to an existing account. Email addresses shall be compared ignoring letter case and leading or trailing spaces. | S1, S3 | D |
| FR-DUP-02 | If assumption A2 is confirmed, the system shall reject a registration that uses an NIC or passport number already linked to an existing patient account, even when the email address is different. | S3 | D |
| FR-DUP-03 | The system shall keep accounts unique even when two registrations with the same email or NIC/passport number are submitted at the same moment. | S3 | D |
| FR-DUP-04 | When a registration is rejected as a duplicate, the system shall not create or change any account and shall direct the user to log in or reset their password. (Exact message wording is decided in CC-9 to avoid revealing which emails are registered.) | S3, S9 | D |

### 5.3 Login and logout (FR-LOG)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-LOG-01 | The system shall allow users of every role to log in *with their email address and password*. | S2 | E/D |
| FR-LOG-02 | The system shall refuse login when the email address or password is wrong and shall grant no access. | S2 | D |
| FR-LOG-03 | The system shall refuse login to a deactivated account. | S2, S8 | D |
| FR-LOG-04 | After a successful login the system shall take the user to the dashboard for their role (patient, doctor, receptionist or administrator). | S7, S4 | D |
| FR-LOG-05 | The system shall allow a logged-in user to log out. After logout, protected pages and functions shall require logging in again. | S2 | D |
| FR-LOG-06 | The system shall require a logged-in user for every function except the public pages: home, registration, login and password reset (and doctor search, if the team confirms assumption A4). | S2, S4 | D |

### 5.4 Role-based access control (FR-RBAC)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-RBAC-01 | The system shall support four roles: Patient, Doctor, Receptionist and Administrator. | S4, S6 | E |
| FR-RBAC-02 | Every user account shall have exactly one role. | S4 | D |
| FR-RBAC-03 | The back end shall check the user's role for every protected request. Hiding a button or menu item in the front end shall not be the only protection. | S2, S4 | D |
| FR-RBAC-04 | The system shall deny any request for a function that the user's role does not allow, *return an "access denied" response and perform no part of the action*. | S4 | E/D |
| FR-RBAC-05 | The front end shall show each user only the menus and pages allowed for their role. | S4, S7 | D |
| FR-RBAC-06 | A patient shall be able to view and change only their own profile, appointments and support requests. | S4, S9 | D |
| FR-RBAC-07 | A doctor shall be able to view patient details only for appointments booked with that doctor. | S4, S6, S9 | D |
| FR-RBAC-08 | A receptionist shall be able to view and manage only the appointments and schedules of the clinic(s) they are assigned to. | S4, S6 | D |
| FR-RBAC-09 | Only an administrator shall be able to manage user accounts; add, update and deactivate doctors, services and clinics; manage clinic schedules; and generate reports. Doctors manage their own availability and schedules (FR-RBAC-10) and receptionists those of their clinic (FR-RBAC-08). | S5, S8, S10 | E/D |
| FR-RBAC-10 | A doctor shall be able to update their own availability and manage their own appointment schedule, *but not those of another doctor*. | S10, S4 | E/D |

### 5.5 User management by the administrator (FR-USR)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-USR-01 | The system shall allow an administrator to create Doctor, Receptionist and Administrator accounts. *Staff accounts shall not be created through public registration.* | S5 | E/D |
| FR-USR-02 | The system shall allow an administrator to view a list of all user accounts with name, email, role and status, and to search it by name or email and filter it by role and status. | S5 | D |
| FR-USR-03 | The system shall allow an administrator to view and update the account details of any user, including patients. | S5 | E |
| FR-USR-04 | The system shall allow an administrator to change a user's role. | S5 | D |
| FR-USR-05 | The system shall allow an administrator to deactivate *and reactivate* a user account. *Deactivation shall keep the user's records and appointment history.* | S5, S8 | E/D |
| FR-USR-06 | The system shall allow an administrator to assign a receptionist or doctor to one or more clinics. | S5, S6 | D |
| FR-USR-07 | The system shall prevent an administrator from deactivating or removing the Administrator role from the last active administrator account. | S5 | D |

## 6. Draft role and permission matrix

A starting point for the security design task in Sprint 2, where it will be finalised.
Y = allowed, Own = own records only, Clinic = assigned clinic only, - = not allowed.

| Function | Patient | Doctor | Receptionist | Administrator |
| --- | --- | --- | --- | --- |
| Register through the public page | Y | - | - | - |
| Log in and log out | Y | Y | Y | Y |
| View and edit profile | Own | Own | Own | Y (all users) |
| Book, reschedule or cancel appointments | Own | - | Clinic | Y |
| View appointments | Own | Own | Clinic | Y |
| View patient details | Own | Own patients | Clinic | Y |
| Manage availability and appointment schedules | - | Own | Clinic | Y |
| Submit support requests | Own | - | - | - |
| Respond to support requests | - | - | Clinic | Y |
| Manage user accounts and roles | - | - | - | Y |
| Manage doctors, services, clinics and clinic schedules | - | - | - | Y |
| Generate reports | - | - | - | Y |

The rows for booking, availability and support depend on CC-3 (Chavinda) and CC-4 (Chamathka)
and must be checked against their analysis at the review on Fri 6 Nov.

## 7. Handed over to CC-9 (hidden, implicit and security requirements)

The brief does not state these directly, but S9 makes security the top priority. They will be
written and justified in CC-9:

- Email verification before a patient can book, so "valid email" in S1 means a working,
  owned address and not just a correct format.
- Password policy and secure password storage (hashing, never stored in plain text).
- Forgotten-password reset by a time-limited email link.
- Account lock-out or delay after repeated failed logins (brute-force protection).
- Session timeout after inactivity, and ending all sessions after a password change.
- Generic login and registration messages that do not reveal whether an email is registered.
- Audit log of logins, failed logins, role changes and account deactivations.
- Patient consent and privacy notice at registration, in line with the Sri Lanka Personal Data
  Protection Act No. 9 of 2022.
- Least privilege for staff accounts and stronger protection for administrator accounts.

## 8. Assumptions (for the CC-11 list)

| ID | Assumption | Reason |
| --- | --- | --- |
| A1 | Only patients register themselves; all staff accounts are created by an administrator. | The brief mentions registration for patients only, and admins manage "system users" (S5). |
| A2 | NIC number (or passport number for non-citizens) identifies a patient for duplicate checks. | S3 requires duplicate *patient* accounts to be prevented, which email alone cannot guarantee. The brief does not name an identifier, so this is a team decision for the review. |
| A3 | A patient account belongs to one adult. Booking for children or dependants is not supported in this version. | Keeps duplicate checks and data ownership simple. To be confirmed at the review. |
| A4 | Doctor and service search can be used without logging in; booking requires login. | Existing systems such as eChannelling and Doc990 work this way. To be confirmed with CC-5 and CC-7. |
| A5 | Each user has one role. A doctor who is also an administrator uses two separate accounts. | Keeps RBAC simple and auditable. |
| A6 | The first administrator account is created when the system is installed (seed data). | There is no one to create the first admin through the system. |

## 9. Questions for the review meeting (Fri 6 Nov)

1. Should NIC/passport be mandatory at registration as the second duplicate check (A2)? It is not
   in the brief. If not, the fallback is email plus mobile number, and FR-REG-03, FR-REG-04 and
   FR-DUP-02 are changed to match.
2. Should the doctor search be public (A4)? This affects FR-LOG-06 and Hiruni's CC-5.
3. Can a receptionist book appointments for walk-in or phone patients who have no account?
   This affects CC-3, CC-4 and the duplicate rules.
4. When an administrator adds a doctor in CC-6, is the doctor's login account created in the
   same step (FR-USR-01)?

## 10. Changes in v2 (after Hiruni's review, 31 Oct)

| Point raised | Change |
| --- | --- |
| Some requirements marked E include derived details. | Added the E/D type. Requirements whose core is in the brief but whose details are the team's decision are now E/D, with the derived part in italics (FR-REG-01, 02, 05, FR-LOG-01, FR-RBAC-04, FR-USR-01, 05). FR-DUP-01 and FR-LOG-02 changed to D. |
| NIC/passport is not in the brief. | Section 3, FR-REG-03, FR-REG-04, FR-DUP-02 and A2 now say NIC/passport depends on the team agreeing A2. Question 1 asks whether it should be mandatory and gives the fallback. |
| FR-RBAC-09 conflicts with doctors managing their own availability and schedules. | Added source S10. FR-RBAC-09 now covers clinic schedules only. New FR-RBAC-10 for the doctor's own availability and schedule. Updated the doctor role and the permission matrix. |
