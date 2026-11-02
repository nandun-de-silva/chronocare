# CC-6 Brief analysis: admin management and reports

- **Jira ticket:** CC-6 (Sprint 1)
- **Owner:** Ruksha
- **Reviewer:** Chavinda
- **Source:** CI6125 Software Development Practice coursework brief 2026-27
- **Status:** Draft v2 for the requirements review on Fri 6 Nov (freeze Sun 8 Nov). Changes after Chavinda's review are listed in section 10.

## 1. Purpose and scope

This document analyses the coursework brief and turns every statement about administering
doctors, healthcare services, clinics and schedules, and about reports, into numbered, testable
functional requirements. Each requirement has acceptance criteria that will be reused for
acceptance testing later in the project.

In scope: adding, updating, deactivating and reactivating doctors, healthcare services and
clinics; the lists of specialisations and consultation types; doctor schedules as managed by an
administrator; handling appointments affected by these changes; and all reports.

Out of scope here (covered by other tickets):

- Creating and managing user accounts and roles, including patient accounts: **CC-2** (Nandun), FR-USR.
- Doctors managing their own availability, and booking, rescheduling and cancelling: **CC-3** (Chavinda).
- Sending notifications to patients: **CC-4** (Chamathka).
- How doctors and services appear in search and profiles: **CC-5** (Hiruni).
- Security, audit logging and privacy rules: **CC-9** (Nandun).

## 2. Source statements from the brief

Each requirement traces back to one or more of these statements.

| Ref | Brief statement | Section of the brief |
| --- | --- | --- |
| S1 | "Clinic administrators should be able to add, update, deactivate, and manage doctors, healthcare services, schedules, and clinic information." | Expected features |
| S2 | "Provide administrators with tools to manage doctors, patients, clinic schedules, services, and system users." | High-level objectives |
| S3 | "Administrators should be able to generate reports and monitor appointment activity, cancellations, service demand, and user activity." | Expected features |
| S4 | "Provide reporting facilities for analysing appointments, cancellations, clinic activity, and service trends." | High-level objectives |
| S5 | "Allow doctors to manage their availability, appointment schedules, and consultation information." | High-level objectives |
| S6 | "Back-end server application: responsible for user authentication and authorisation, patient and doctor records, appointment and schedule management, notifications, support requests, reporting, and persistent data storage." | System components |
| S7 | "The system must ensure data security and privacy protection." | Mandatory requirements |

## 3. Analysis of the statements

- **S1** gives administrators four kinds of record to manage: doctors, healthcare services,
  schedules and clinics. For each one the brief names *add*, *update* and *deactivate*. The word
  *deactivate* (not *delete*) means records are kept for history and reports, so deactivation
  must be reversible (reactivation) and must hide the record from patients (CC-5 FR-SRCH-12).
- **S2** repeats S1 and adds *patients* and *system users*. Those accounts are already covered in
  CC-2 (FR-USR), so this document does not repeat them.
- Deactivating a doctor, service or clinic, or changing a schedule, can affect appointments that
  patients have already booked. The brief does not say what happens to them. Silently deleting
  them would leave patients without notice, so this document proposes a default: the administrator
  sees the affected appointments and must cancel or reassign each one, and the patient is notified
  (FR-ADM-08). *Future* means every Confirmed or Rescheduled appointment that has not started yet;
  past and Completed appointments are never changed. This also answers item O5 in CC-9.
- **S1** and **S5** both mention schedules: administrators manage schedules and doctors manage
  their own availability. Both are kept. A doctor edits their own availability (CC-3, CC-2
  FR-RBAC-10), reception staff manage the schedules of their own clinic (CC-2 FR-RBAC-08, CC-4
  FR-REC-11), and an administrator can create and change any doctor's schedule (this document). The
  same rules (no overlaps, affected appointments handled) apply to all of them (assumption A3).
- CC-5 searches by specialisation and consultation type and shows each doctor's clinics and
  services. Administrators therefore need to keep those lists and link doctors to them, even though
  S1 does not list them word for word.
- **S3** and **S4** together give six report subjects: appointment activity, cancellations,
  clinic activity, service demand, service trends and user activity. *Monitor* and *trends* mean
  totals over a chosen period and how they change over time, not single records. Rates such as the
  cancellation rate must be defined exactly, so that every report run gives the same answer for the
  same data (FR-RPT-05).
- **S7** and CC-9 PRV-05 mean reports must show totals and trends, not identifiable patients.
  Report access is limited to administrators by CC-2 FR-RBAC-09.

## 4. Functional requirements

Type (same as CC-2):

- **E** = the whole requirement is stated in the brief.
- **E/D** = the core is stated in the brief, but some details are the team's decision. The derived
  part is shown in *italics*.
- **D** = derived from a brief statement (the reasoning is in section 3).

The acceptance criteria under each requirement say how it will be tested.

### 4.1 Doctors (FR-ADM-01 to 09)

| ID | Requirement and acceptance criteria | Source | Type |
| --- | --- | --- | --- |
| FR-ADM-01 | **The system shall allow an administrator to add a doctor *with full name, specialisation, SLMC registration number, email address and mobile number*.**<br>• Missing or wrongly formatted fields are rejected with a message naming the field.<br>• An SLMC number or email address already used by another doctor is rejected (assumption A2).<br>• A saved doctor appears in the admin doctor list. | S1, S6 | E/D |
| FR-ADM-02 | **The system shall allow an administrator to assign a doctor to one or more clinics.**<br>• A doctor must have at least one clinic before schedules can be created.<br>• Only active clinics can be selected. | S1, S2 | D |
| FR-ADM-03 | **The system shall allow an administrator to set the healthcare services and consultation types each doctor offers.**<br>• Only active services and consultation types can be selected.<br>• The selection appears on the doctor's profile in CC-5. | S1 | D |
| FR-ADM-04 | **When an administrator adds a doctor, the system shall create the linked Doctor user account in the same step (CC-2 FR-USR-01).**<br>• The new doctor can log in with the email address entered.<br>• One doctor record has exactly one Doctor account. | S1, S2 | D |
| FR-ADM-05 | **The system shall allow an administrator to update a doctor's details, clinics, services and consultation types.**<br>• Current details are shown for editing.<br>• The same checks as FR-ADM-01 apply.<br>• Changes appear on the doctor's profile in CC-5 straight away. | S1 | E |
| FR-ADM-06 | **The system shall show administrators a list of all doctors that can be searched by name and filtered by specialisation, clinic and status (active or deactivated).**<br>• Deactivated doctors appear in this list, marked as deactivated. | S1, S2 | D |
| FR-ADM-07 | **The system shall allow an administrator to deactivate *and reactivate* a doctor.** *Deactivation shall keep the doctor's records and appointment history.*<br>• Confirmation is asked for before deactivating.<br>• Future appointments with the doctor are handled first by FR-ADM-08.<br>• A deactivated doctor disappears from search and profiles (CC-5 FR-SRCH-12) and cannot receive new bookings.<br>• Their user account cannot log in (CC-2 FR-LOG-03).<br>• Reactivation restores all of this, but does not bring back cancelled appointments. | S1 | E/D |
| FR-ADM-08 | **Before a doctor, service or clinic with future appointments is deactivated, the system shall list the affected appointments, and the administrator shall reassign or cancel each one.**<br>• Future appointments are those with status Confirmed or Rescheduled whose start time has not passed. Past, Completed and Cancelled appointments are not changed.<br>• Reassigning is allowed only to an active doctor with the same specialisation who is free at the same time and, for a clinic being deactivated, at another active clinic. The appointment keeps its reference number, date and time, and its status becomes Rescheduled (CC-3 FR-STAT-03).<br>• Cancelled appointments record the administrator as the person who cancelled (CC-3 FR-STAT-04), with the reason "Cancelled by clinic", and their slots are freed.<br>• Every affected patient, and the old and new doctor, is notified (CC-4 FR-NOT-02 to FR-NOT-04 and FR-NOT-08). A patient who does not accept the new doctor can cancel as usual (CC-3 FR-RSC-04).<br>• Deactivation completes only when no affected appointments remain.<br>• No appointment is deleted. | S1, S6 | D |
| FR-ADM-09 | **The system shall allow an administrator to maintain the list of specialisations and the list of consultation types, for example In-person and Video.**<br>• Items can be added, renamed and deactivated.<br>• Deactivated items cannot be chosen for doctors or as search filters. | S1 | D |

### 4.2 Healthcare services (FR-ADM-10 to 12)

| ID | Requirement and acceptance criteria | Source | Type |
| --- | --- | --- | --- |
| FR-ADM-10 | **The system shall allow an administrator to add a healthcare service *with a name, description, related specialisation and usual appointment length in minutes*.**<br>• Missing fields are rejected.<br>• A service name that already exists is rejected.<br>• A saved service appears in the admin list and in CC-5 search. | S1, S2 | E/D |
| FR-ADM-11 | **The system shall allow an administrator to update a service *and to see a list of all services, filtered by status*.**<br>• The same checks as FR-ADM-10 apply.<br>• Changes appear in CC-5 straight away. | S1, S2 | E/D |
| FR-ADM-12 | **The system shall allow an administrator to deactivate *and reactivate* a service.**<br>• A deactivated service disappears from search and the patient dashboard and cannot be booked.<br>• Future appointments for it are handled by FR-ADM-08.<br>• Past appointments and reports keep the service name. | S1 | E/D |

### 4.3 Clinics (FR-ADM-13 to 15)

| ID | Requirement and acceptance criteria | Source | Type |
| --- | --- | --- | --- |
| FR-ADM-13 | **The system shall allow an administrator to add a clinic *with name, address, city, phone number, email address and opening hours for each day of the week*.**<br>• Missing or wrongly formatted fields are rejected.<br>• Closing time must be after opening time. | S1 | E/D |
| FR-ADM-14 | **The system shall allow an administrator to update a clinic *and to see a list of all clinics, filtered by status*.**<br>• Changes appear on doctor profiles and search filters in CC-5 straight away. | S1 | E/D |
| FR-ADM-15 | **The system shall allow an administrator to deactivate *and reactivate* a clinic.**<br>• A deactivated clinic disappears from search filters and doctor profiles and cannot be booked.<br>• Future appointments at it are handled by FR-ADM-08.<br>• Doctors linked to it stay linked to their other clinics, and their sessions at the deactivated clinic end. | S1 | E/D |

### 4.4 Doctor schedules (FR-ADM-16 to 19)

| ID | Requirement and acceptance criteria | Source | Type |
| --- | --- | --- | --- |
| FR-ADM-16 | **The system shall allow an administrator to create and update a doctor's schedule *as consultation sessions, each with a clinic, day or date, start time, end time and slot length*.**<br>• The system divides each session into bookable time slots of the chosen length.<br>• Only the doctor's own active clinics can be chosen. | S1, S2, S5 | E/D |
| FR-ADM-17 | **The system shall reject a session that overlaps another session of the same doctor (at any clinic) or falls outside the clinic's opening hours.**<br>• A message explains which session it clashes with. | S1, S6 | D |
| FR-ADM-18 | **Schedule changes shall update the bookable time slots straight away.**<br>• New slots appear in CC-5 search and profiles.<br>• Removed slots can no longer be booked (CC-3). | S1, S6 | D |
| FR-ADM-19 | **If a schedule change removes time slots that already have booked appointments, the system shall list those appointments and the administrator shall reassign or cancel each one, as in FR-ADM-08.**<br>• The change is saved only when no affected appointments remain. | S1, S6 | D |

### 4.5 Reports (FR-RPT-01 to 11)

| ID | Requirement and acceptance criteria | Source | Type |
| --- | --- | --- | --- |
| FR-RPT-01 | **The system shall allow an administrator to choose and generate these reports: appointment activity, cancellations, clinic activity, service demand and user activity.**<br>• Each report is built from the data stored in the system at the time it is generated. | S3, S4, S6 | E |
| FR-RPT-02 | **Every report shall be filtered by a date range and optionally by clinic. The default is the last 30 days and all clinics.**<br>• An end date before the start date is rejected.<br>• Results include only records inside the chosen range and clinic. | S3, S4 | D |
| FR-RPT-03 | **Every report shall show totals for the period and *a chart of* how they changed over time, *by day, week or month*.**<br>• The totals in the table and the chart match the stored data. | S3, S4 | E/D |
| FR-RPT-04 | **The appointment activity report shall show the number of appointments *by status (Confirmed, Rescheduled, Cancelled, Completed), by clinic and by doctor*.**<br>• The status list matches CC-3 FR-STAT-01 and CC-5 FR-PDASH-05. Pending is left out, because it is only a short hold while a patient books (CC-3 FR-STAT-02). | S3, S4 | E/D |
| FR-RPT-05 | **The cancellations report shall show the number of cancellations *and the cancellation rate, split by who cancelled*.**<br>• **Cancellation rate = cancelled appointments ÷ all booked appointments × 100**, shown as a percentage to one decimal place.<br>• Both counts use the appointments whose appointment date falls in the chosen period and clinic (FR-RPT-02), not the date the cancellation was made, so the same period always gives the same rate.<br>• "Booked" means every appointment that reached Confirmed, whatever its status now (Confirmed, Rescheduled, Cancelled or Completed). Expired Pending holds are not counted. A rescheduled appointment counts once, because it keeps its reference number (CC-3 FR-RSC-03).<br>• The split is "by patient" and "by clinic" (doctor, receptionist or administrator, CC-3 FR-STAT-04), each with its own count and rate. Cancellations by deactivation (FR-ADM-08) count as "by clinic".<br>• If no appointments were booked in the period, the rate is not shown and FR-RPT-10 applies.<br>• Test: 20 booked, 3 cancelled by patients and 1 by the clinic gives 20.0% overall, 15.0% by patient and 5.0% by clinic. | S3, S4 | E/D |
| FR-RPT-06 | **The clinic activity report shall show appointments, cancellations and completed consultations for each clinic side by side.**<br>• Every active clinic is included, even with zero appointments.<br>• The figures for all clinics add up to the overall totals. | S4 | E |
| FR-RPT-07 | **The service demand report shall show *the number of booked appointments for each service and specialisation, with completed consultations shown separately, and* the trend over the period.**<br>• Services can be sorted from highest to lowest demand.<br>• The counts match the appointment activity report for the same period. | S3, S4 | E/D |
| FR-RPT-08 | **The user activity report shall show *new patient registrations, active users by role and the number of logins and failed logins* over the period.**<br>• Figures are totals only, taken from the audit log (CC-9 SEC-LOG). | S3 | E/D |
| FR-RPT-09 | **Reports shall show totals and trends only and shall not show patient names, email addresses, phone numbers or NIC/passport numbers (CC-9 PRV-05).**<br>• Doctor and clinic names may be shown, as they are public. | S7 | D |
| FR-RPT-10 | **When a report has no matching data, the system shall say so instead of showing an empty table or chart.** | S3 | D |
| FR-RPT-11 | **The system shall allow an administrator to download a generated report as a PDF or CSV file (to be prioritised in MoSCoW, CC-12).**<br>• The file contains the same figures as the screen. | S3, S4 | D |

## 5. Links to other tickets

| CC-6 item | Depends on |
| --- | --- |
| Doctor login account created with the doctor (FR-ADM-04) | CC-2 FR-USR-01 and review question 4 in CC-2 |
| Deactivated doctors cannot log in (FR-ADM-07) | CC-2 FR-LOG-03 |
| Hidden from search, profile changes shown (FR-ADM-03, 05, 07, 12, 14, 15) | CC-5 FR-SRCH-12 and FR-DPROF |
| Doctors editing their own availability, booking rules (FR-ADM-16 to 19) | CC-3 |
| Patients notified about cancelled or reassigned appointments (FR-ADM-08) | CC-4 FR-NOT-02 to 04, FR-NOT-08 |
| Appointment status list, who cancelled, reschedule rules (FR-ADM-08, FR-RPT-04, FR-RPT-05) | CC-3 FR-STAT-01 to 04, FR-RSC-03, FR-RSC-04 and CC-5 FR-PDASH-05 |
| Login figures in the user activity report (FR-RPT-08) | CC-9 SEC-LOG |
| Report speed with large amounts of data | CC-10 |

## 6. Security and privacy (referenced, not repeated)

- Only administrators can use the functions in this document: **CC-2 FR-RBAC-09**, checked on
  the server for every request (**CC-2 FR-RBAC-03**). A denied request shows no report data.
- Every add, update, deactivate and reactivate is recorded in the audit log with who did it and
  when: **CC-9 SEC-LOG**.
- Reports show totals only, never identifiable patients: **CC-9 PRV-05** (FR-RPT-09).
- Stronger protection for administrator accounts: **CC-9 SEC-AC**.

## 7. Assumptions (for the CC-11 list)

| ID | Assumption | Reason |
| --- | --- | --- |
| A1 | One administrator role manages all clinics; there are no clinic-specific administrators in this version. | Keeps roles the same as CC-2 (four roles). To be confirmed at the review. |
| A2 | Each doctor has a Sri Lanka Medical Council (SLMC) registration number, which is used to stop the same doctor being added twice. | All practising doctors in Sri Lanka are registered with the SLMC. |
| A3 | Administrators (this document), doctors (CC-3) and the reception staff of the doctor's clinic (CC-4 FR-REC-11) can change a doctor's schedule, using the same rules. | S1 gives schedules to administrators and S5 gives availability to doctors; CC-2 FR-RBAC-08 lets receptionists manage their clinic's schedules. |
| A4 | A doctor can work at more than one clinic, with separate sessions at each. | Common in Sri Lanka, and the same as CC-5 assumption A4. |
| A5 | When a doctor, service or clinic is deactivated, its future appointments are reassigned or cancelled by the administrator, never deleted. | The brief does not say; this protects patients and keeps reports correct. |
| A6 | Service demand is measured by booked appointments, with completed consultations shown alongside. | Bookings show demand even when the consultation has not happened yet. |
| A7 | Records are never deleted, only deactivated. | S1 says "deactivate", and reports need the history. |

## 8. Questions for the review meeting (Fri 6 Nov)

1. Do we agree with the default in FR-ADM-08 (reassign or cancel each affected appointment
   before deactivation, and notify the patient)?
2. Should the doctor's login account be created in the same step as the doctor (FR-ADM-04)?
   This answers question 4 in CC-2.
3. Do we agree that doctors, administrators and reception staff can all edit schedules (A3,
   CC-3 A3, CC-4 Q2)?
4. Should cancellation reports also record the patient's reason for cancelling? This would add a
   reason field to cancellation in CC-3.
5. Which figures should the user activity report include (FR-RPT-08)?
6. Is report download (FR-RPT-11) a Must, Should or Could for MoSCoW?

## 9. Use of generative AI

Generative AI was used to help structure this analysis and draft candidate requirements and
acceptance criteria. All content was checked against the coursework brief, CC-2, CC-5 and CC-9,
and will be confirmed by the group at the requirements review.

## 10. Changes in v2 (after Chavinda's review)

| Point raised | Change |
| --- | --- |
| Clarify what happens to existing future appointments when a doctor or clinic is deactivated. | FR-ADM-07 now points to FR-ADM-08, like FR-ADM-12 and FR-ADM-15. FR-ADM-08 defines "future" appointments, what a reassigned appointment keeps (reference number, date, time, status Rescheduled), who is recorded as cancelling, and which CC-4 notifications are sent. FR-ADM-15 says the doctor's sessions at a deactivated clinic end. |
| Specify how the cancellation rate is calculated so results are consistent. | FR-RPT-05 now gives the formula, which appointments count as booked, which date decides the period, how reschedules count, the patient and clinic split, the zero case and a worked test example. |

Other updates to match the final CC-2, CC-3 and CC-4: the E/D type was added; reception staff can
manage their clinic's schedules (A3, question 3); and Pending is left out of the status report
(FR-RPT-04).
