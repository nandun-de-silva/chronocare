# CC-12 – MoSCoW Prioritisation

**Project:** ChronoCare  
**Jira ticket:** CC-12  
**Sprint:** Sprint 2  
**Epic:** CC-70 – Requirements Analysis  
**Output file:** `docs/requirements/CC-12-moscow.md`  
**Supporting output:** CC-12 MoSCoW prioritisation PDF  
**Meeting evidence:** CC-16 requirements review, 6 November 2026  
**Document status:** Final candidate – ready for reviewer approval  
**Prepared by:** Chamathka  
**Reviewer:** Chavinda  

---

## 1. Purpose

This document prioritises the ChronoCare requirements using the MoSCoW method. It provides a consolidated prioritisation of the functional, non-functional, security and privacy requirements recorded in CC-2, CC-3, CC-4, CC-5, CC-6, CC-9 and CC-10.

The purpose is to establish which requirements are essential for the first usable release, which provide important additional value, which are optional, and which are explicitly excluded from the current scope.

Every requirement is retained under its original ID to preserve traceability to its source document, design, implementation and testing.

The prioritisation follows the decisions recorded in the CC-16 requirements review of 6 November 2026. The associated assumptions and decisions are recorded in CC-11 and CC-16.

## 2. Prioritisation method

The MoSCoW method uses four priority levels.

| Priority | Meaning | Application to ChronoCare |
|---|---|---|
| Must have | Essential for the system to meet its minimum purpose, operate safely or satisfy a critical requirement. | Core registration, authentication, booking integrity, role-based access, privacy and essential administration. |
| Should have | Important and expected, but the first usable release can operate without it. | Useful search refinements, convenience features, performance targets and secondary workflows. |
| Could have | Desirable where time and resources permit. | Optional enhancements, reporting presentation and convenience features. |
| Won't have | Explicitly excluded from the current release scope. | Features deferred to a possible later release. |

A Must priority does not mean that every implementation detail is already settled. Where a requirement depends on an implementation detail or a recorded assumption, that dependency is identified in the relevant rationale.

A Won't priority means excluded from the current release, not permanently rejected.

## 3. Source requirements and traceability

The prioritisation covers the following requirement sources:

| Source | Requirement area |
|---|---|
| CC-2 | Registration, login, roles and user management |
| CC-3 | Booking, rescheduling, cancellation, appointment statuses and doctor availability |
| CC-4 | Support requests, notifications and reception functions |
| CC-5 | Doctor search, profiles, patient profiles and dashboards |
| CC-6 | Administration and reports |
| CC-9 | Account identity, passwords, sessions, access control, data protection, input handling, logging and privacy |
| CC-10 | Non-functional requirements |

CC-1 provides project and development-process context. CC-7 and CC-8 provide supporting analysis and requirements context where applicable. CC-11 records assumptions and decisions that affect interpretation and priority. CC-16 records the requirements review decisions.

The original requirement IDs are retained. Where two requirements describe overlapping controls, both IDs remain in the document and their relationship is explicitly recorded in Section 8.

## 4. Functional requirements

### 4.1 CC-2 – Registration, login, roles and user management

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| FR-REG-01 | Register as a patient with email and password. | Must | Patient accounts are necessary for the patient-facing booking workflow. Depends on AS-01. |
| FR-REG-02 | Reject an invalid email format and identify the incorrect field. | Must | Invalid contact data must not be accepted. |
| FR-REG-03 | Require full name, mobile number and NIC/passport identifier. | Must | Establishes the agreed patient identity information. NIC/passport collection follows AS-02 and remains subject to data-minimisation controls. |
| FR-REG-04 | Reject an invalid mobile or NIC/passport format where the identifier is collected. | Must | Supports input validation and duplicate prevention. |
| FR-REG-05 | Allow optional appointment preferences during registration. | Should | Preferences can also be added later through the patient profile. |
| FR-REG-06 | Assign the Patient role automatically to self-registered accounts. | Must | Public registration must not permit privilege escalation. |
| FR-REG-07 | Confirm successful registration and direct the patient to log in. | Should | Useful feedback, but not essential to account creation. |
| FR-DUP-01 | Reject a duplicate email address, ignoring case and surrounding spaces. | Must | Duplicate patient accounts must be prevented. |
| FR-DUP-02 | Reject a duplicate NIC/passport number. | Must | Prevents duplicate identity records, following the agreed AS-02 decision. |
| FR-DUP-03 | Maintain account uniqueness when simultaneous registration requests occur. | Must | Duplicate prevention must also work under concurrent requests. |
| FR-DUP-04 | Ensure a rejected duplicate registration creates or changes no records and provides a safe next step. | Must | Prevents partial records and supports safe account recovery. |
| FR-LOG-01 | Allow all roles to log in using email and password. | Must | Authentication is required for protected functions. |
| FR-LOG-02 | Refuse login when the supplied email or password is incorrect. | Must | Basic authentication control. |
| FR-LOG-03 | Refuse login for a deactivated account. | Must | Deactivation must remove access. |
| FR-LOG-04 | Direct users to the dashboard appropriate to their role after login. | Must | Each role requires an appropriate starting point. |
| FR-LOG-05 | Allow users to log out and require authentication again for protected pages. | Must | Particularly important on shared reception devices. |
| FR-LOG-06 | Require login for private functions, while allowing approved public pages to remain accessible without login. | Must | Protects private functions. Public doctor search and profiles are permitted under AS-04. |
| FR-RBAC-01 | Support Patient, Doctor, Receptionist and Administrator roles. | Must | These are the four required system roles. |
| FR-RBAC-02 | Assign exactly one role to each account. | Must | Keeps the initial role model clear and auditable. |
| FR-RBAC-03 | Check authorisation on the back end for every protected request. | Must | Hiding front-end controls alone is not security. |
| FR-RBAC-04 | Deny unauthorised requests and make no unauthorised change. | Must | Enforces role restrictions. |
| FR-RBAC-05 | Display only the menus permitted for the user's role. | Should | Improves usability; server-side checks remain the actual security control. |
| FR-RBAC-06 | Allow patients to view and change only their own personal data. | Must | Protects patient privacy. Cross-reference SEC-AC-02. |
| FR-RBAC-07 | Allow doctors to view patient details only for their own appointments. | Must | Enforces least privilege for patient information. |
| FR-RBAC-08 | Restrict receptionists to appointments and schedules belonging to their assigned clinic or clinics. Receptionists may view schedules but cannot edit them. | Must | Enforces clinic-level access and the view-only receptionist schedule decision recorded in CC-16. |
| FR-RBAC-09 | Restrict user, doctor, service, clinic, schedule and report administration to administrators. | Must | Prevents other roles from using administrator functions. |
| FR-RBAC-10 | Allow doctors to manage only their own availability and schedule. | Must | Prevents doctors from changing another doctor's schedule. |
| FR-USR-01 | Allow administrators to create Doctor, Receptionist and Administrator accounts. | Must | Staff accounts cannot be created through public patient registration. |
| FR-USR-02 | Allow administrators to list, search and filter user accounts. | Should | Makes administration more practical. |
| FR-USR-03 | Allow administrators to view and update user account details. | Should | Supports account corrections and maintenance. |
| FR-USR-04 | Allow administrators to change a user's role. | Should | Useful for account maintenance; must be protected and audited. |
| FR-USR-05 | Allow administrators to deactivate and reactivate accounts while retaining relevant history. | Must | Supports the required deactivation model; accounts should not be silently deleted. |
| FR-USR-06 | Allow administrators to assign receptionists and doctors to clinics. | Must | Required for clinic-level access and scheduling. |
| FR-USR-07 | Prevent deactivation or demotion of the last active administrator. | Should | Protects against administrative lockout. |

### 4.2 CC-3 – Booking, rescheduling, cancellation and doctor availability

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| FR-BOOK-01 | Allow a verified, logged-in patient to book a free slot from a doctor's profile. | Must | Core purpose of ChronoCare. Depends on SEC-ID-01. |
| FR-BOOK-02 | Display a booking summary containing doctor, clinic, time, consultation type and fee, and request confirmation. | Must | Reduces incorrect bookings. The fee is paid at the clinic under AS-20. |
| FR-BOOK-03 | Allow an optional visit reason of up to 500 characters. | Could | Booking can operate without this optional information. |
| FR-BOOK-04 | Hold the appointment as Pending for up to 10 minutes; when the patient selects Book appointment before the hold expires, change it to Confirmed, assign a reference number and show a confirmation screen. | Must | Gives the patient evidence of a successful booking. |
| FR-BOOK-05 | Prevent more than one appointment from being booked into the same slot, including simultaneous requests. | Must | Essential booking-integrity control. |
| FR-BOOK-06 | Reject appointments for slots in the past. | Must | Prevents invalid bookings. |
| FR-BOOK-07 | Reject a booking that overlaps the patient's other active appointment. | Must | Prevents conflicting patient appointments. |
| FR-BOOK-08 | Reject bookings involving a deactivated doctor, service or clinic. | Must | Prevents bookings that cannot be fulfilled. |
| FR-BOOK-09 | Trigger a booking-confirmation notification. | Must | Required appointment communication; see FR-NOT-01. |
| FR-BOOK-10 | Provide an external calendar file (.ics) for a confirmed appointment. | Won't | External calendar integration is excluded from the current release. |
| FR-BOOK-11 | Accept online payment of the consultation fee. | Won't | Online payment is excluded; payment is made at the clinic under AS-20. |
| FR-BOOK-12 | Reject bookings outside a doctor's configured sessions or during a configured blocked period. | Must | The server must validate current availability rather than trust a stale screen. The ability to configure blocked periods depends on FR-AVL-03. |
| FR-BOOK-13 | Provide a clear failure result and prevent partially saved booking changes. | Must | Booking data must not be lost or left in an inconsistent state. |
| FR-STAT-01 | Use the five appointment statuses defined for the system. | Must | Provides consistent status handling across booking, dashboards and reports. See AS-33. |
| FR-STAT-02 | Use Pending as a temporary 10-minute booking hold, separate from the five appointment statuses. | Should | The agreed 10-minute hold supports the booking flow but is not an appointment approval stage or a sixth appointment status. |
| FR-STAT-03 | Define the meanings and transitions of Confirmed and Rescheduled appointments. | Must | Status meanings must be consistent across the system. Rescheduled should be treated consistently as either a current status or a recorded event. |
| FR-STAT-04 | Record who cancelled an appointment and the cancellation reason, and prevent an invalid further change. | Must | Supports accountability and cancellation notifications. |
| FR-STAT-05 | Allow the responsible doctor to mark an appointment Completed and record the status change. | Must | Completion is essential for appointment history, reports and feedback workflows. Reception fallback is separately covered by FR-REC-10. |
| FR-STAT-06 | Record every appointment status change with date, time and responsible user. | Must | Provides an audit trail. |
| FR-STAT-07 | Display the current appointment status to the patient. | Must | Patients must be able to track their appointments. |
| FR-RSC-01 | Allow patients to reschedule their own appointment to another slot with the same doctor, up to two hours before the appointment. | Must | Core booking-management function. The two-hour limit is agreed under AS-18. |
| FR-RSC-02 | Apply booking validation when rescheduling and secure the new slot before releasing the old slot. | Must | Prevents a patient losing the original appointment when the new booking fails. |
| FR-RSC-03 | Release the old slot after successful rescheduling while retaining the appointment reference. | Must | Makes the old slot available without losing appointment traceability. |
| FR-RSC-04 | Allow patients to cancel their own appointment up to two hours before it, with confirmation. | Must | Core booking-management function. The two-hour limit is agreed under AS-18. |
| FR-RSC-05 | Release a cancelled appointment's slot for future bookings. | Must | Prevents cancelled slots remaining unavailable. |
| FR-RSC-06 | Block online rescheduling and cancellation inside the agreed cutoff and direct the patient to contact the clinic. | Must | Enforces the agreed two-hour cutoff. |
| FR-RSC-07 | Notify the patient and doctor after a reschedule or cancellation. | Must | Ensures both parties receive essential appointment changes. |
| FR-AVL-01 | Allow doctors to create and update their own availability sessions. | Must | Booking requires current doctor availability. |
| FR-AVL-02 | Allow doctors to configure repeating weekly availability patterns. | Should | Reduces repeated manual schedule entry. |
| FR-AVL-03 | Allow doctors to block a date or time range, for example for leave. | Should | Useful for schedule management. Its priority does not remove the need to reject bookings during any blocked period that has been configured. |
| FR-AVL-04 | Prevent removal of a booked slot without first identifying and handling affected appointments. | Must | Protects existing bookings from silent loss. |
| FR-AVL-05 | Update search results and profiles when availability changes. | Must | Displayed availability must reflect the current schedule. |
| FR-AVL-06 | Provide a calendar view of the doctor's sessions. | Should | Convenient presentation; a list view can support the essential workflow. |
| FR-AVL-07 | Restrict changes to a doctor's sessions to the doctor and authorised administrators. Receptionists may view schedules but cannot edit them. | Must | Implements the schedule-permission decision recorded in CC-16. |
| FR-DOC-01 | Display the doctor's appointments for the current day in time order. | Must | Essential doctor workflow. |
| FR-DOC-02 | Display upcoming appointments with date and clinic filters. | Should | Improves appointment management. |
| FR-DOC-03 | Allow a doctor to open an appointment and view the patient's permitted details. | Should | Supports consultations while respecting FR-RBAC-07. |
| FR-DOC-04 | Allow a doctor to mark an appointment Completed. | Must | Main completion workflow. |
| FR-DOC-05 | Allow a doctor to add private consultation notes. | Should | Useful clinical information, but introduces additional health-data protection requirements. |
| FR-DOC-06 | Allow a doctor to update their description, consultation types and fee information, subject to administrator-controlled data rules. | Should | Improves profile maintenance. |
| FR-DOC-07 | Display counts of appointments for today and the current week. | Could | Optional dashboard summary. |
| FR-DOC-08 | Clearly identify cancelled and rescheduled appointments so they are not mistaken for active appointments. | Must | Prevents doctors relying on outdated appointment information. |

### 4.3 CC-5 – Search, doctor profiles, patient profiles and dashboards

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| FR-SRCH-01 | Provide a central directory of active doctors and services. | Must | Patients need to find doctors and services before booking. |
| FR-SRCH-02 | Search doctors by specialisation. | Must | Required search capability. |
| FR-SRCH-03 | Search services by name. | Must | Required search capability. |
| FR-SRCH-04 | Filter doctors by clinic. | Must | Supports clinic-based discovery. |
| FR-SRCH-05 | Filter doctors by availability. | Must | Patients need to identify bookable doctors. |
| FR-SRCH-06 | Filter doctors by consultation type. | Must | Supports the consultation choices in the brief. |
| FR-SRCH-07 | Combine several search filters. | Should | Improves search flexibility; individual filters remain usable without it. |
| FR-SRCH-08 | Search for doctors by partial name, without case sensitivity. | Could | Additional convenience beyond the core search requirements. |
| FR-SRCH-09 | Display doctor name, specialisation, clinic, consultation types and next available slot in results. | Should | Helps patients compare results. |
| FR-SRCH-10 | Display a no-results message and allow filters to be cleared. | Should | Improves search usability. |
| FR-SRCH-11 | Allow a patient to select a search result and open the doctor's profile. | Must | Required link between search and booking. |
| FR-SRCH-12 | Exclude deactivated doctors, services and clinics from search results. | Must | Prevents discovery of unavailable services. |
| FR-SRCH-13 | Never display an already-booked slot as available. | Must | Essential booking-integrity control. |
| FR-DPROF-01 | Provide a profile page for every active doctor. | Must | Required doctor-profile functionality. |
| FR-DPROF-02 | Display the doctor's name and specialisation. | Must | Core profile information. |
| FR-DPROF-03 | Display the clinic locations where the doctor provides services. | Must | Supports clinic selection. |
| FR-DPROF-04 | Display the consultation types offered by the doctor. | Must | Supports informed booking. |
| FR-DPROF-05 | Display dates on which free slots exist. | Should | Helpful summary of availability. |
| FR-DPROF-06 | Display free slots for a selected date, including clinic and consultation type. | Must | Patients need to identify a slot to book. |
| FR-DPROF-07 | Allow a patient to select a slot and continue to booking, requiring login or registration where necessary. | Must | Connects profiles to the booking workflow. Public profile access follows AS-04. |
| FR-DPROF-08 | Hide a deactivated doctor's profile and show an appropriate message for an old profile link. | Must | Prevents misleading access to inactive doctors. |
| FR-PPROF-01 | Maintain one profile per patient containing name, contact information and preferences. | Must | Provides the patient's core profile record. |
| FR-PPROF-02 | Allow a patient to view their own profile. | Must | Supports access to personal information. |
| FR-PPROF-03 | Allow a patient to update their name and contact details. | Must | Supports correction of personal information. |
| FR-PPROF-04 | Allow a patient to set and change appointment preferences. | Should | Preferences are useful but not essential to booking. |
| FR-PPROF-05 | Validate profile fields before saving. | Must | Prevents invalid profile data. |
| FR-PPROF-06 | Confirm whether profile changes were saved successfully. | Should | Improves user feedback. |
| FR-PPROF-07 | Prevent patients from changing their email or NIC/passport identifier directly. | Must | Protects identity and account-integrity controls. |
| FR-PPROF-08 | Use saved preferences to pre-fill relevant search filters. | Could | Optional convenience feature. |
| FR-PDASH-01 | Provide a patient dashboard after login. | Must | Essential patient starting point. |
| FR-PDASH-02 | List upcoming appointments, with the soonest first. | Must | Patients need to see their future appointments. |
| FR-PDASH-03 | List previous appointments, with the most recent first. | Should | Useful history, but not essential to making a booking. |
| FR-PDASH-04 | Display doctor, clinic, date, time, consultation type and status for each appointment. | Must | Essential appointment information. |
| FR-PDASH-05 | Display appointment status using the defined five-status model. | Must | Ensures consistent status presentation. |
| FR-PDASH-06 | Display notifications on the dashboard and identify unread notifications. | Should | The dedicated notification list is separately Must. |
| FR-PDASH-07 | Display active services with links to the relevant filtered directory. | Could | Optional navigation enhancement. |
| FR-PDASH-08 | Allow a patient to open an appointment and access permitted rescheduling and cancellation actions. | Must | Required to use the booking-management functions. |
| FR-PDASH-09 | Display a message when the patient has no upcoming appointments. | Could | Optional usability improvement. |
| FR-PDASH-10 | Provide links to the doctor directory and patient profile. | Should | Improves navigation. |

### 4.4 CC-6 – Administration and reports

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| FR-ADM-01 | Allow administrators to add a doctor with name, specialisation, SLMC number, email and mobile number. | Must | Required doctor administration data. |
| FR-ADM-02 | Allow administrators to assign a doctor to one or more clinics. | Must | Required for clinic-specific schedules and search. |
| FR-ADM-03 | Allow administrators to configure a doctor's services and consultation types. | Must | Required for search and profiles. |
| FR-ADM-04 | Create the doctor's login account as part of the doctor-creation workflow. | Must | Allows the doctor to access the system. |
| FR-ADM-05 | Allow administrators to update a doctor's details, clinics, services and consultation types. | Must | Maintains accurate doctor information. |
| FR-ADM-06 | Provide a searchable and filterable list of doctors for administrators. | Should | Improves administration. |
| FR-ADM-07 | Allow administrators to deactivate and reactivate doctors. | Must | Required lifecycle control; records must be retained appropriately. |
| FR-ADM-08 | Require administrators to identify and handle future appointments before doctor deactivation, through reassignment or cancellation, and notify affected patients. | Must | Prevents patients being left with appointments that cannot be fulfilled. The required notice for affected appointments is mandatory; a broader general deactivation alert is separately covered by FR-NOT-08. |
| FR-ADM-09 | Allow administrators to maintain lists of specialisations and consultation types. | Should | Useful maintenance function; initial lists could be configured in advance. |
| FR-ADM-10 | Allow administrators to add a service. | Must | Required service administration. |
| FR-ADM-11 | Allow administrators to update a service and list services by status. | Must | Maintains accurate service records. |
| FR-ADM-12 | Allow administrators to deactivate and reactivate services. | Must | Required service lifecycle control. |
| FR-ADM-13 | Allow administrators to add a clinic with address, contact details and opening hours. | Must | Required clinic administration. |
| FR-ADM-14 | Allow administrators to update clinics and list clinics by status. | Must | Maintains accurate clinic records. |
| FR-ADM-15 | Allow administrators to deactivate and reactivate clinics. | Must | Required clinic lifecycle control. |
| FR-ADM-16 | Allow administrators to create and update doctor schedules using sessions. | Must | Required for booking and reception workflows. Receptionists have view-only access to schedules. |
| FR-ADM-17 | Reject overlapping sessions and sessions outside clinic opening hours. | Must | Protects schedule integrity. |
| FR-ADM-18 | Update bookable slots when a schedule changes. | Must | Prevents stale availability being presented to patients. |
| FR-ADM-19 | Identify and handle appointments affected by a schedule change before removing booked slots. | Must | Prevents existing bookings being lost or invalidated silently. |
| FR-RPT-01 | Generate the five report types defined for the initial reporting scope. | Should | Reporting is required by the brief, but the system's core booking workflow can operate without it. The five reports must be explicitly identified in the agreed scope. |
| FR-RPT-02 | Allow date-range and clinic filters, with a default range of the last 30 days. | Should | Makes reports more useful. |
| FR-RPT-03 | Display report totals with charts over time by day, week or month. | Could | Visual presentation is optional; totals can be sufficient initially. |
| FR-RPT-04 | Generate an appointment activity report by status, clinic and doctor. | Should | Supports operational monitoring. |
| FR-RPT-05 | Generate a cancellation report using a defined cancellation-rate calculation. | Should | Supports monitoring of cancellations. |
| FR-RPT-06 | Generate a clinic activity report. | Could | Additional management information. |
| FR-RPT-07 | Generate a service-demand report and trend. | Could | Additional management information. |
| FR-RPT-08 | Generate a user activity report covering registrations, logins and failed logins. | Could | Additional management information; depends on audit records. |
| FR-RPT-09 | Ensure reports display aggregate totals and do not expose identifiable patient information. | Must | Essential privacy restriction. Cross-reference PRV-05. |
| FR-RPT-10 | Display a clear message when a report contains no data. | Could | Optional usability improvement. |
| FR-RPT-11 | Allow a report to be downloaded as PDF or CSV. | Could | Useful export feature, but screen viewing is sufficient for the initial release. |

### 4.5 CC-4 – Support requests

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| FR-SUP-01 | Allow a user to submit a support request with type, subject and description. | Must | Essential to the support facility. |
| FR-SUP-02 | Give each support request a unique reference number and initial Open status. | Must | Makes requests traceable. |
| FR-SUP-03 | Validate a support request before saving it. | Must | Prevents invalid input. |
| FR-SUP-04 | Use Open, In Progress, Resolved and Closed support statuses and show them to the patient. | Must | Allows patients to track support progress. |
| FR-SUP-05 | Restrict patients to viewing their own support requests. | Must | Essential privacy restriction. |
| FR-SUP-06 | Route support requests to clinic reception or administrators and allow filtering. | Must | Ensures requests reach an appropriate staff member. |
| FR-SUP-07 | Allow authorised staff to reply to requests and change their status. | Must | Required for the support workflow. |
| FR-SUP-08 | Allow patients to reply to a request while it is not Closed, maintaining one conversation. | Must | Supports two-way communication. |
| FR-SUP-09 | Allow a support request to be linked to the patient's own appointment. | Should | Provides useful context but is not essential to submitting a request. |
| FR-SUP-10 | Allow a Resolved support request to be reopened within seven days. | Should | Optional workflow improvement. Depends on the CC-4 A7 decision. |
| FR-SUP-11 | Invite a patient to provide a rating from 1 to 5 after a Completed appointment. | Should | Optional feedback facility. Its relationship to the support-request workflow must be clarified. |
| FR-SUP-12 | Provide a public help page containing FAQs, contact details and opening hours. | Should | Useful self-service information. |
| FR-SUP-13 | Allow a support request to be escalated to administrators. | Could | Administrators can already access requests through the routing function. |
| FR-SUP-14 | Allow administrators to manage FAQ entries. | Could | Depends on whether the FAQ facility is included. |
| FR-SUP-15 | Record who created, replied to or changed a support request. | Must | Essential accountability and audit information. |

### 4.6 CC-4 – Notifications

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| FR-NOT-01 | Notify the patient when a booking is confirmed. | Must | Essential booking communication. |
| FR-NOT-02 | Notify the patient when an appointment is rescheduled, showing the old and new times. | Must | Prevents patients relying on an outdated appointment time. |
| FR-NOT-03 | Notify the patient when an appointment is cancelled and identify who cancelled it. | Must | Essential cancellation communication. |
| FR-NOT-04 | Notify the doctor when appointments are booked, rescheduled or cancelled. | Must | Keeps doctor schedules current. |
| FR-NOT-05 | Send a reminder 24 hours before an appointment. | Must | Supports attendance. The 24-hour reminder is the agreed initial reminder under AS-24. |
| FR-NOT-06 | Notify patients when a support request receives a reply or status change. | Must | Patients need to know when support information changes. |
| FR-NOT-07 | Notify reception or administrators when a new support request arrives. | Should | Staff can also identify requests through their request list. |
| FR-NOT-08 | Provide a general notification to affected patients when a doctor, service or clinic is deactivated. | Should | A broader deactivation alert is useful. However, notifications about an affected appointment being reassigned or cancelled are mandatory under FR-ADM-08 and FR-NOT-02/03. |
| FR-NOT-09 | Provide an in-app notification list with an unread count. | Must | In-app notifications are the primary notification channel under AS-23. |
| FR-NOT-10 | Ensure notification delivery failure does not prevent the underlying booking or other action from completing. | Must | Notification failure must not corrupt or block the core workflow. |
| FR-NOT-11 | Provide optional email copies of appointment and support notifications. | Should | In-app notifications remain available. This requirement does not cover security-critical email such as verification, password reset or account setup. |
| FR-NOT-12 | Prevent medical details from being included in email or SMS notifications. | Must | Essential privacy protection. SMS is excluded as a notification channel in the current scope. Cross-reference PRV-06. |
| FR-NOT-13 | Allow users to control optional notification preferences, such as email copies. | Could | Optional preference control; required security emails must not be disabled through this setting. |

### 4.7 CC-4 – Reception functions

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| FR-REC-01 | Provide a receptionist login and dashboard. | Must | Reception is a required system role. |
| FR-REC-02 | Allow receptionists to view and filter appointments belonging to their clinic. | Must | Essential reception workflow. |
| FR-REC-03 | Allow receptionists to search for registered patients. | Must | Required to assist patients. |
| FR-REC-04 | Allow receptionists to book appointments on behalf of registered patients. | Must | Supports telephone and desk bookings. |
| FR-REC-05 | Prevent receptionists from creating double bookings. | Must | Booking-integrity rule applies to every booking channel. |
| FR-REC-06 | Allow receptionists to register walk-in patients without an existing account. | Must | The agreed registration model includes reception-assisted registration. Depends on AS-01 and AS-22. |
| FR-REC-07 | Allow receptionists to reschedule appointments on behalf of patients, subject to authorised rules. | Must | Supports reception-assisted appointment management. |
| FR-REC-08 | Allow receptionists to cancel appointments on behalf of patients and record a reason. | Must | Supports reception-assisted cancellation and accountability. |
| FR-REC-09 | Provide an arrival indicator that can be undone. | Should | Useful for daily workflow; it is an indicator, not an additional appointment status. |
| FR-REC-10 | Allow receptionists to mark an appointment Completed when the doctor has not done so, subject to permission and audit rules. | Should | Provides a fallback to the doctor's Must completion function in FR-DOC-04 and FR-STAT-05. |
| FR-REC-11 | Allow receptionists to view doctors' schedules and free slots without changing them. | Must | Required for reception booking. The view-only permission is agreed in CC-16. |
| FR-REC-12 | Allow receptionists to handle support requests assigned to their clinic. | Must | Supports the clinic support workflow. |
| FR-REC-13 | Allow receptionists to print or export the day's appointment list. | Could | Convenience feature; the screen list supports the essential workflow. |
| FR-REC-14 | Prevent receptionists from accessing administrator functions and restrict patient details to what their role requires. | Must | Essential role and privacy restriction. |
| FR-REC-15 | Record each receptionist action with the responsible user, date and time. | Must | Essential accountability and audit trail. |

## 5. Non-functional requirements

### 5.1 CC-10 – Performance, scalability and availability

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| NFR-PERF-01 | Return search results within two seconds for 95% of searches under the agreed test conditions. | Should | Important performance target. The test environment and measurement method must be defined. |
| NFR-PERF-02 | Complete booking, rescheduling and cancellation requests within three seconds for 95% of requests under agreed test conditions. | Should | Important responsiveness target. |
| NFR-PERF-03 | Make pages usable within three seconds on a 4G connection under agreed test conditions. | Should | Supports mobile usability. |
| NFR-PERF-04 | Generate 12-month reports within five seconds under agreed test conditions. | Could | Optional performance target for reporting. |
| NFR-SCAL-01 | Support 500 concurrent users under an agreed load-test profile. | Should | Scalability target. The figure and test profile follow AS-30. |
| NFR-SCAL-02 | Avoid storing session state only in one application server's memory. | Should | Supports reliable session handling and future scalability. |
| NFR-SCAL-03 | Allow new clinics, doctors and services to be added through administration without code changes. | Should | Supports data-driven configuration. |
| NFR-AVL-01 | Target 99.5% monthly availability, excluding agreed maintenance periods. | Should | Useful service-availability target. Measurement and exclusions must be defined. |
| NFR-AVL-02 | Never lose a confirmed booking or leave a failed data-changing operation partially saved. | Must | Essential booking and transaction integrity. |
| NFR-AVL-03 | Perform daily database backups and test restoration before release; the recovery target is four hours with a maximum one-day data-loss window. | Must | Essential data recovery control. Cross-reference SEC-DATA-04. |
| NFR-AVL-04 | Ensure email delivery failure does not stop the core system from operating. | Must | Notification failure must not block bookings or other core actions. SMS is outside the current notification scope. |

### 5.2 Usability, responsiveness and accessibility

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| NFR-USE-01 | Allow a first-time patient to complete a booking in five steps or fewer and within three minutes under agreed test conditions. | Should | Useful usability target; the measurement conditions must be defined. |
| NFR-USE-02 | Display form validation errors beside the relevant field using clear language. | Should | Improves error recovery. |
| NFR-USE-03 | Display a clear success or failure message after data-changing actions. | Should | Improves user feedback. |
| NFR-USE-04 | Use a consistent layout, colours, buttons and wording. | Could | Desirable presentation consistency. |
| NFR-USE-05 | Use English as the initial interface language, DD/MM/YYYY date display, 12-hour time display and LKR currency. | Should | Establishes initial presentation conventions. Language scope follows AS-31. |
| NFR-RESP-01 | Ensure every screen works at viewport widths from 360 px to 1920 px. | Must | Mobile responsiveness is a required project characteristic. |
| NFR-RESP-02 | Provide mobile tap targets of at least 44 × 44 px. | Should | Supports mobile usability. |
| NFR-RESP-03 | Support the latest two versions of Chrome, Edge and Firefox, Chrome on Android and Safari on iOS. | Must | Cross-browser compatibility is required. Exact supported versions should be recorded at testing time. |
| NFR-ACC-01 | Target WCAG 2.1 Level AA accessibility. | Should | Accessibility target for the release. The project must state which criteria are tested. |
| NFR-ACC-02 | Make every function usable through keyboard-only interaction. | Should | Supports accessibility. |
| NFR-ACC-03 | Meet the specified 4.5:1 text contrast target and provide appropriate text alternatives. | Should | Supports accessible content and controls. |

### 5.3 Maintainability and data handling

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| NFR-MNT-01 | Store project code in Git and require changes to be submitted through reviewed pull requests. | Must | Supports team collaboration and controlled integration. |
| NFR-MNT-02 | Aim for automated tests to cover at least 70% of back-end code. | Should | Useful quality target; feasibility and coverage measurement must be agreed. |
| NFR-MNT-03 | Maintain separate front-end and back-end components, a documented API and a layered back end. | Must | Reflects the required system architecture. |
| NFR-MNT-04 | Use an agreed code style and a linter to check code quality. | Could | Helpful development practice; not itself a user-facing release requirement. |
| NFR-MNT-05 | Provide automated tests for core booking rules and require those tests to pass before merging changes. | Should | Protects booking integrity. |
| NFR-DATA-01 | Store timestamps consistently in UTC and display appointment times using the Asia/Colombo time zone. | Must | Prevents incorrect local appointment times and reminders. |
| NFR-DATA-02 | Apply a seven-year retention period to appointment and audit records, subject to the applicable legal and institutional requirements. | Must | Seven years is the team's recorded project decision, not a claim that the law prescribes a universal seven-year period. |

## 6. Security and privacy requirements

### 6.1 CC-9 – Account identity

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| SEC-ID-01 | Send an email verification link and prevent unverified patients from booking. | Must | Supports account identity assurance and booking eligibility. Requires a working email-delivery mechanism. |
| SEC-ID-02 | Make verification links single-use and expire them after 24 hours. | Must | Prevents indefinite reuse of verification links. |
| SEC-ID-03 | Provide password reset through a single-use link that expires after 30 minutes. | Must | Required account recovery function. |
| SEC-ID-04 | End other active sessions after a password reset or password change. | Should | Important session-security improvement. |
| SEC-ID-05 | Provide staff and desk-registered patients with a one-time account setup link; administrators must never see users' passwords. | Must | Supports secure account creation and setup. |

### 6.2 CC-9 – Passwords and login

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| SEC-PW-01 | Require passwords to be at least 15 characters, allow passphrases and avoid arbitrary composition rules. | Must | Establishes the agreed password baseline. |
| SEC-PW-02 | Reject commonly used or known breached passwords. | Should | Additional password protection. |
| SEC-PW-03 | Store passwords only as secure bcrypt or Argon2id hashes, using appropriate parameters. | Must | Passwords must never be stored as plaintext or reversibly encrypted. |
| SEC-PW-04 | Use generic login and registration messages that do not reveal whether an account exists. | Must | Prevents account enumeration. |
| SEC-PW-05 | Apply a 15-minute account lock after five consecutive failed login attempts and provide safe recovery guidance. | Must | Implements the agreed brute-force protection thresholds. |
| SEC-PW-06 | Rate-limit login, registration and password-reset requests by IP address and other appropriate signals. | Should | Provides additional protection against automated attacks. |

### 6.3 CC-9 – Sessions

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| SEC-SES-01 | Enforce server-side session expiry after 30 minutes of inactivity and eight hours maximum duration. | Must | Implements the agreed session limits and is particularly important on shared reception computers. |
| SEC-SES-02 | Use session cookies with HttpOnly, Secure in production and appropriate SameSite settings; do not store session identifiers in local storage or URLs. | Must | Protects session credentials. |
| SEC-SES-03 | End server-side sessions on logout, password reset, role change or account deactivation. | Must | Prevents continued access after important account changes. |
| SEC-SES-04 | Generate a new session identifier after login and privilege changes. | Should | Helps prevent session fixation. |

### 6.4 CC-9 – Access control

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| SEC-AC-01 | Deny access by default and explicitly define permitted roles for every protected route. | Must | Prevents unprotected routes and missing authorisation checks. |
| SEC-AC-02 | Check record ownership on every relevant request. | Must | Prevents access to another patient's records by changing an identifier. Cross-reference FR-RBAC-06. |
| SEC-AC-03 | Apply least privilege to every role. | Must | Limits unnecessary access to sensitive information. |
| SEC-AC-04 | Apply role changes and account deactivation immediately, including existing sessions. | Must | Ensures revoked permissions cannot continue to be used. |
| SEC-AC-05 | Require a second authentication factor for administrator accounts using a one-time code from an authenticator app, with single-use recovery codes. | Should | Additional protection for privileged accounts. The CC-16 review records this as Should. Method changed from "code sent by email" by CC-87 (16 Nov 2026, CC-30 4.8, decision 15). |

### 6.5 CC-9 – Data protection

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| SEC-DATA-01 | Use HTTPS with TLS 1.2 or later for all application traffic and redirect HTTP to HTTPS. | Must | Protects credentials and sensitive information in transit. |
| SEC-DATA-02 | Keep secrets outside source code and prevent them from being committed to Git. | Must | Protects credentials and service secrets in the shared repository. |
| SEC-DATA-03 | Restrict consultation notes to the treating doctor and other explicitly authorised parties where access is necessary. | Must | Protects sensitive health information. Applies when consultation notes are implemented. |
| SEC-DATA-04 | Perform daily database backups and test restoration before release. | Must | Essential recovery control. Cross-reference NFR-AVL-03; one control should have a single primary implementation and test reference. |
| SEC-DATA-05 | Prevent user-facing error messages from exposing technical details. | Should | Reduces information disclosure. |

### 6.6 CC-9 – Input handling

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| SEC-IN-01 | Validate all relevant input on the server. | Must | Client-side validation can be bypassed. |
| SEC-IN-02 | Use parameterised queries or a suitably configured ORM for database access. | Must | Protects against SQL injection. |
| SEC-IN-03 | Encode user-provided text appropriately before displaying it. | Must | Protects against cross-site scripting. |
| SEC-IN-04 | Configure security headers and a restrictive CORS policy appropriate to the application. | Should | Provides defence in depth. |
| SEC-IN-05 | Apply CSRF protection to state-changing requests where cookie-based authentication is used. | Must | Prevents unauthorised cross-site actions. |

### 6.7 CC-9 – Logging and auditing

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| SEC-LOG-01 | Maintain an audit log of relevant security events. | Must | Supports detection and investigation of misuse. |
| SEC-LOG-02 | Record when staff view or change patient records. | Must | Provides accountability for access to patient information. |
| SEC-LOG-03 | Ensure audit entries do not contain passwords, tokens or unnecessary medical details. | Must | Prevents audit logs becoming another source of sensitive-data exposure. |
| SEC-LOG-04 | Protect audit logs against unauthorised editing or deletion and restrict access to authorised administrators. | Should | Strengthens audit integrity and access control. |

### 6.8 CC-9 – Privacy

| ID | Requirement | Priority | Rationale / dependency |
|---|---|---|---|
| PRV-01 | Present a privacy notice and record the applicable consent or other lawful basis, including the notice version and relevant date. | Must | Privacy information and lawful processing must be addressed. The precise legal basis must be verified rather than assuming consent is appropriate for every processing activity. |
| PRV-02 | Collect only personal data necessary for the stated ChronoCare purposes. | Must | Data minimisation. Relevant to the NIC/passport decision under AS-02. |
| PRV-03 | Provide a process for patients to access and correct their personal data. | Must | Supports applicable data-subject rights. |
| PRV-04 | Provide a process to handle withdrawal of consent and applicable erasure or anonymisation requests, while retaining records where a valid legal or operational basis requires it. | Must | Requires a documented process distinguishing withdrawal, account closure, erasure, anonymisation and lawful retention. |
| PRV-05 | Ensure reports contain aggregate totals and trends rather than identifiable patient information. | Must | Privacy restriction. Cross-reference FR-RPT-09. |
| PRV-06 | Prevent medical details from appearing in email or SMS notifications. | Must | Privacy restriction. Cross-reference FR-NOT-12. |
| PRV-07 | Use fictional test data and never use real patient records in development or testing. | Must | Prevents unnecessary exposure of real patient information. |

## 7. Won't-have scope for the current release

The following features are excluded from the current release scope.

| Scope item | Decision | Explanation |
|---|---|---|
| SMS notifications | Won't have | In-app notifications are the primary channel. Optional email copies are covered separately. |
| Online consultation payments | Won't have | Patients pay consultation fees at the clinic. |
| ChronoCare's own video consultation system | Won't have | The system will not build or host its own video consultation service. A clinic may provide an external meeting link separately. |
| External calendar integration or appointment `.ics` download | Won't have | External calendar integration is outside the current release. |
| Support-request file attachments | Won't have | Support requests will use text fields without file uploads in the current release. |

These are scope exclusions, not additional requirement IDs. The two Won't requirement IDs in the 258-row register are FR-BOOK-10 and FR-BOOK-11. The broader Won't-have list contains five scope items and must not be added to the 258 requirement count.

## 8. Duplicate and overlapping requirement traceability

The following pairs overlap. Both original IDs must remain in the requirements register, but implementation and testing should avoid treating the same control as two unrelated features.

| Primary implementation reference | Related reference | Shared control | Required handling |
|---|---|---|---|
| SEC-DATA-04 | NFR-AVL-03 | Daily database backup and restoration | Maintain one backup implementation and link both IDs to the same design and test evidence. |
| FR-RBAC-06 | SEC-AC-02 | Patients may access only their own records | FR-RBAC-06 describes the functional access restriction; SEC-AC-02 defines the security enforcement. |
| FR-RPT-09 | PRV-05 | Reports must not expose identifiable patient information | Keep the functional report requirement and privacy control linked to the same acceptance tests. |
| FR-NOT-12 | PRV-06 | Medical details must not appear in email or SMS notifications | Keep the notification requirement and privacy control linked to the same notification-content tests. |

A duplicate reference must not be silently deleted from the register or counted as a separate requirement ID without justification.

## 9. Agreed assumptions and decisions affecting priorities

The following assumptions and decisions must be read with the CC-11 assumptions register and CC-16 requirements review.

| Reference | Assumption or decision | Effect on prioritisation |
|---|---|---|
| AS-01 / AS-22 | Patient self-registration and receptionist-assisted registration are both supported routes. | FR-REC-06 is Must because walk-in registration is part of the agreed registration model. |
| AS-02 | NIC/passport is used as the second identity check for duplicate prevention. | FR-REG-03, FR-REG-04 and FR-DUP-02 reflect the agreed identifier decision. PRV-02 requires data minimisation. |
| AS-04 | Public doctor search and profiles may be available without login; booking requires login. | Affects FR-LOG-06 and FR-DPROF-07. |
| AS-05 | The system uses four roles: Patient, Doctor, Receptionist and Administrator. | Affects the RBAC requirements. |
| AS-08 / AS-09 | Administrator-provided doctor, service and clinic data is used to establish the directory. | Affects CC-6 administration requirements. |
| AS-10 | Doctors may be associated with one or more clinics. | Affects clinic filters, doctor profiles and receptionist access. |
| AS-11 | Consultation types are In-person and Video, with the list maintained by administrators. | Affects search and profile requirements. |
| AS-12 | Free slots come from doctors' schedules. | Affects FR-AVL-05, FR-BOOK-12 and search/profile requirements. |
| AS-13 | Doctors and administrators may edit schedules; receptionists have view-only access. | Affects FR-RBAC-08, FR-AVL-07, FR-ADM-16 and FR-REC-11. |
| AS-14 / AS-15 | Deactivation is used instead of silent deletion; affected records and appointments require appropriate handling. | Affects account, doctor, service and clinic lifecycle requirements. The seven-year retention period is a team decision. |
| AS-17 / AS-33 | Bookings are confirmed immediately when the patient confirms and the slot is available. Pending is a temporary 10-minute hold, not an approval stage or a sixth appointment status. The system uses five appointment statuses. | Affects FR-STAT-01 to FR-STAT-03 and dashboard/report consistency. |
| AS-18 | Online rescheduling and cancellation are limited to up to two hours before the appointment, with no cancellation fee. | Affects FR-RSC-01, FR-RSC-04 and FR-RSC-06. |
| AS-19 | Rescheduling is limited to another slot with the same doctor. | Affects FR-RSC-01. |
| AS-20 | Online payment is excluded; consultation fees are paid at the clinic. | Supports FR-BOOK-02 and FR-BOOK-11. |
| AS-21 | Clinics may provide external video-meeting links; ChronoCare will not provide its own video consultation service. | The clinic enters the video link outside the system; no separate video consultation system is included. |
| AS-23 | In-app notifications are always available; email is the main external channel; SMS is excluded. | Affects FR-NOT-09 to FR-NOT-13 and security email workflows. |
| AS-24 | One appointment reminder is sent 24 hours before the appointment. | Affects FR-NOT-05. |
| AS-25 | Reception answers support requests; administrators can answer all requests. | Affects FR-SUP-06, FR-SUP-07 and FR-REC-12. |
| AS-26 / AS-27 | File attachments are excluded; a public help page is provided. | Affects FR-SUP-12 and the Won't-have scope. |
| AS-28 | Service demand is measured using booked appointments. | Affects reporting interpretation. |
| AS-29 | Test data must be fictional. | Affects PRV-07. |
| AS-30 | The initial concurrency target is 500 users. | Affects NFR-SCAL-01. |
| AS-31 | English is the initial interface language. | Affects NFR-USE-05. |
| AS-32 | Internet access is required; there is no offline mode. | Defines the operating assumption for the initial release. |
| AS-34 | Requirements are based on the project brief and existing-system analysis. | Defines the agreed requirements evidence boundary. |
| CC-4 A7 | Reopening a Resolved support request within seven days is proposed. | Affects FR-SUP-10. |
| CC-4 A8 | Support requests are not intended to collect medical questions. | The support interface should warn users not to submit medical details and direct clinical questions to the clinic. |
| CC-4 A9 | A receptionist may be assigned to one or more clinics. | Access must be limited to currently assigned clinics, with assignment changes and revocation reflected in authorisation. |
| CC-4 A11 | Arrived is an arrival indicator, not a sixth appointment status. | Affects FR-REC-09 and the five-status model. |

The CC-11 register remains the authoritative assumptions record. Any CC-4 assumptions that are not present in CC-11 should be added to that register or explicitly linked to the relevant CC-4 decision record.

## 10. Implementation clarifications and remaining scope checks

The CC-16 review resolves the priority-affecting decisions listed in Section 9. The following points are implementation or requirements-quality checks. They must be clarified in the relevant design, acceptance criteria or source requirement documents before the affected functionality is tested.

| Ref | Clarification | Required handling |
|---|---|---|
| C1 | Pending booking hold | Define expiry processing, release of abandoned holds and handling of simultaneous requests while retaining the agreed 10-minute duration. |
| C2 | Appointment status model | Define the exact meanings and transitions of the five statuses. Record Rescheduled consistently as a status or event. |
| C3 | Appointment completion | Implement doctor completion as the primary route. Reception completion remains the Should fallback in FR-REC-10. |
| C4 | NIC/passport identifier | Apply the agreed second identity check while limiting collection, display and access to what is necessary. |
| C5 | Two-hour rescheduling/cancellation cutoff | Implement the agreed cutoff and define the reception-assisted process inside that period. |
| C6 | Security email | Define delivery and handling for verification, password reset, account setup and administrator one-time codes. These are separate from optional notification copies. |
| C7 | Password and login protection | Implement the agreed 15-character minimum, five failed attempts and 15-minute lockout. |
| C8 | Session expiry | Implement the agreed 30-minute idle and eight-hour maximum session limits. |
| C9 | Data retention | Document the seven-year team decision and verify the applicable legal and institutional requirements before deployment. |
| C10 | Data-subject requests | Define the practical process for access, correction, withdrawal, erasure, anonymisation and legally required retention. |
| C11 | Performance and availability targets | Define test conditions and acceptance methods for performance, concurrency and monthly availability. |
| C12 | Reporting scope | Identify the exact five reports included in the initial release. |
| C13 | Support feedback | Clarify whether FR-SUP-11 is a support feature or a separate appointment-feedback feature. |
| C14 | Video links | Clinics enter external video links outside ChronoCare. Do not introduce an in-system video consultation feature into this release. |
| C15 | Security and privacy overlap | Confirm primary implementation references and shared test evidence for the four overlapping requirement pairs in Section 8. |

## 11. Priority distribution and reconciliation

### 11.1 Final row-level distribution

The final priority distribution is based on the 258 requirement rows and follows the priority decisions recorded in CC-16 Section 7.

| Priority | Count |
|---|---:|
| Must | 173 |
| Should | 64 |
| Could | 19 |
| Won't | 2 |
| **Total** | **258** |

### 11.2 Category distribution

| Category | Must | Should | Could | Won't | Total |
|---|---:|---:|---:|---:|---:|
| Functional requirements | 131 | 39 | 16 | 2 | 188 |
| Non-functional requirements | 9 | 17 | 3 | 0 | 29 |
| Security and privacy requirements | 33 | 8 | 0 | 0 | 41 |
| **Total** | **173** | **64** | **19** | **2** | **258** |

The five Won't-have scope exclusions in Section 7 are separate from the 258 requirement IDs. They must not be added to the row-level requirement count.

### 11.3 Priority reconciliation

The CC-16 Section 7 decision table records the distribution of 258 requirement IDs as 173 Must, 64 Should, 19 Could and 2 Won't. It also records the priority changes agreed during the review.

The agreed priority changes include:

- FR-REC-06 changed from Should to Must.
- FR-DOC-01, FR-DOC-04 and FR-DOC-08 are Must.
- FR-PDASH-01, FR-PDASH-02, FR-PDASH-04, FR-PDASH-05 and FR-PDASH-08 are Must.
- FR-PPROF-02 and FR-PPROF-03 are Must.
- FR-RPT-01, FR-RPT-02, FR-RPT-04 and FR-RPT-05 are Should.
- NFR-SCAL-01, NFR-SCAL-02 and NFR-SCAL-03 are Should.
- NFR-RESP-01 and NFR-RESP-03 are Must.
- SEC-AC-05 administrator two-factor authentication is Should.
- Receptionist schedule editing is excluded; receptionists have view-only schedule access.
- NFR-DATA-02 and PRV-04 retain Must priority, with seven years recorded as a team retention decision.

The row-level totals and category totals in Sections 11.1 and 11.2 must remain consistent with the requirement tables in Sections 4, 5 and 6.

A high Must percentage is not automatically incorrect. Each Must should nevertheless have a clear reason tied to the minimum viable system, security, privacy, data integrity or an explicit project requirement.

## 12. Actions

| ID | Action | Expected outcome |
|---|---|---|
| A1 | Review the complete CC-12 requirements table and priority distribution. | Reviewer can confirm the requirement coverage and priorities. |
| A2 | Confirm that all source requirement files reflect the CC-16 decisions. | Consistent requirements across CC-2 to CC-10. |
| A3 | Ensure the CC-11 assumptions register reflects the decisions recorded in CC-16. | One traceable assumptions and decisions record. |
| A4 | Define the exact five reports included in the initial release. | Reporting scope is testable. |
| A5 | Complete the implementation clarifications in Section 10 in the relevant design and acceptance criteria. | Requirements can be implemented and tested consistently. |
| A6 | Link overlapping requirement pairs to common implementation and test evidence. | No duplicated implementation or acceptance testing. |
| A7 | Obtain Chavinda's final review comments and record the review outcome. | Reviewer record is complete. |

## 13. Completion and acceptance criteria

CC-12 can be considered complete when:

- All 258 requirement IDs are present and traceable to their source documents.
- Every requirement has one MoSCoW priority.
- The row-level totals match the summary totals.
- Priority changes are consistent with the decisions recorded in CC-16.
- The five Won't-have scope exclusions are clearly distinguished from requirement IDs.
- Assumptions and decisions are consistent with CC-11 and CC-16.
- Duplicate and overlapping requirements have explicit cross-references.
- Requirements are sufficiently clear to support design and testing.
- The reviewer has recorded their comments and review outcome.
- The approved version is merged into the project repository through the required pull-request process.

## 14. Review and approval record

**Meeting evidence:** CC-16 requirements review, 6 November 2026.

**Priority decision record:** CC-16 Section 7 records the agreed distribution as 173 Must, 64 Should, 19 Could and 2 Won't across 258 requirement IDs.

**Assumptions and decision record:** CC-11, reviewed through CC-16.

**Prepared by:** Chamathka

**Reviewer:** Chavinda

**Reviewer comments:** To be completed by the reviewer.

**Review date:** To be recorded.

**Review outcome:** Pending reviewer confirmation.

**Final approval:** Pending reviewer confirmation and completion of the project pull-request process.

---

**End of CC-12 MoSCoW Prioritisation**