# CC-4 Brief analysis: support facility, notifications and reception

- **Jira ticket:** CC-4 (Sprint 1)
- **Owner:** Chamathka
- **Reviewer:** Ruksha
- **Due:** Tue 3 Nov 2026
- **Source:** CI6125 Software Development Practice coursework brief 2026-27
- **Method:** Analysis of the coursework brief and study of existing systems (CC-1 D8). No interviews or questionnaires.
- **Status:** Draft v3, review comments from Hiruni addressed, for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

## 1. Purpose and scope

This file lists the functional requirements for three parts of ChronoCare: the support facility
(patients ask for help, complain or give feedback, and staff answer), notifications (the system
tells users about events that affect them), and the reception role (front-desk staff manage
appointments and patients on the clinic's behalf).

It does not cover booking rules, login or reports. Those are in CC-3, CC-2 and CC-6 and are only
referred to here.

Wording: *shall* means required. Priority uses MoSCoW: **Must**, **Should**, **Could**.

## 2. Source statements from the brief

Each requirement traces back to one or more of these statements.

| Ref | Brief statement | Section of the brief |
| --- | --- | --- |
| S1 | "Provide communication facilities for patients to submit inquiries, complaints, feedback, and appointment-related requests." | High-level objectives |
| S2 | "Patients should be able to submit feedback, complaints, and inquiries through a dedicated support facility." | Expected features |
| S3 | "The system should provide appointment confirmations and notifications when an appointment is booked, changed, cancelled, or approaching." | Expected features |
| S4 | "The system may optionally integrate with email/SMS notification services, online payment gateways, and external calendar services." | Expected features |
| S5 | "The system is intended to provide patients with a convenient way to find healthcare services, book and manage appointments, communicate with clinics, and access relevant appointment information." | Scenario |
| S6 | "... the platform should enable doctors, reception staff, and administrators to manage appointments, patient information, clinic schedules, and operational activities efficiently." | Scenario |
| S7 | "Back-end server application: responsible for ... notifications, support requests ..." | System components |
| S8 | "Clinic administrators should be able to add, update, deactivate, and manage doctors, healthcare services, schedules, and clinic information." | Expected features |
| S9 | "The system must ensure data security and privacy protection." | Mandatory requirements |

## 3. Analysis of the statements

- **S1** and **S2** name four kinds of message: inquiries, complaints, feedback and
  appointment-related requests. These become the request types. *Dedicated support facility*
  means a separate part of the system, not just an email address.
- **S5** says patients *communicate with clinics*, so support is two-way: staff reply and the
  patient can answer back.
- The brief does not say who answers. Most requests are about one clinic, so the reception staff
  of that clinic handle them, and administrators can see and handle all of them (A1).
- **S3** names four events that need a notification: booked, changed, cancelled and approaching
  (a reminder). Because CC-3 confirms a booking as soon as it is made (CC-3 A1, FR-BOOK-04), the
  booking notification is also the *confirmation*.
- **S4** makes email and SMS optional. Notifications are always shown inside the system, and email
  is the outside channel because every patient has a verified email address (CC-9 SEC-ID-01).
- **S6** gives reception staff their own work: appointments, patient information and clinic
  schedules. Many patients in Sri Lanka still book by phone or at the desk, so receptionists must be
  able to book for patients. **S8** gives the management of schedules to administrators, and CC-2
  also lets doctors manage their own availability. So receptionists *view* schedules, to book and
  to answer patients, but do not change them (A10). When a schedule change affects booked
  appointments, the receptionist handles those appointments (FR-REC-07, FR-REC-08).
- Arriving at the clinic is not one of the five appointment statuses fixed in CC-3. Adding a sixth
  status would change CC-3, CC-5 and CC-6 (dashboard and reports). So "Arrived" is recorded as a
  separate indicator on the appointment, and the status stays as it is (A11).
- **S8** lets administrators deactivate doctors, services and clinics, so affected patients must be
  told (CC-6 FR-ADM-08, CC-9 O5).
- **S9** means messages and reception screens show only what each user needs (CC-2 FR-RBAC-08,
  CC-9 PRV-06).

## 4. Users involved

| Role | Involvement in CC-4 |
| --- | --- |
| Patient | Sends support requests and feedback, reads replies and notifications. |
| Doctor | Receives notifications about their own appointments. |
| Receptionist | Works the daily appointment list of their clinic(s), books and changes appointments for patients, marks patients as arrived, views (but does not change) doctors' schedules, answers support requests. |
| Administrator | Sees and answers all support requests, handles escalated ones and manages help content. Creates receptionist accounts (CC-2 FR-USR-01). |

## 5. Functional requirements

Type:

- **E** = the whole requirement is stated in the brief.
- **E/D** = the core is stated in the brief, but some details are the team's decision. The derived
  part is shown in *italics*.
- **D** = derived from a brief statement (the reasoning is in section 3).

### 5.1 Support facility (FR-SUP)

| ID | Requirement | Source | Type | Priority |
| --- | --- | --- | --- | --- |
| FR-SUP-01 | A logged-in patient shall be able to submit a support request with a type (Inquiry, Complaint, Feedback or Appointment request)*, a subject and a description*. *An Appointment request is a message to the clinic about an appointment, for example a question about preparing for the visit, a special need, or a request for a time that is not shown as free. It is not used to book, reschedule or cancel; the patient does that directly through the booking functions in CC-3 (FR-BOOK, FR-RSC).* | S1, S2 | E/D | Must |
| FR-SUP-02 | The system shall give every support request a unique reference number and set its status to Open when it is created. | S2, S7 | D | Must |
| FR-SUP-03 | The system shall validate a request before saving: the subject and description cannot be empty, and each has a maximum length (CC-9 SEC-IN-01). | S2 | D | Must |
| FR-SUP-04 | Support requests shall use these statuses: Open, In Progress, Resolved, Closed. The patient shall always see the current status (CC-9 O6). | S1, S2 | D | Must |
| FR-SUP-05 | A patient shall be able to view a list of their own support requests, with reference number, type, status, date and replies. A patient shall not see other patients' requests (CC-2 FR-RBAC-06). | S2, S9 | D | Must |
| FR-SUP-06 | A request linked to a clinic or appointment shall go to the reception staff of that clinic; a request with no clinic shall go to the administrators. A receptionist shall be able to see the requests of their assigned clinic(s), filter them by status and type, and open any of them (CC-2 FR-RBAC-08). Administrators can see all requests. | S1, S6 | D | Must |
| FR-SUP-07 | A receptionist or administrator shall be able to reply to a request and change its status. The reply shall be visible to the patient (FR-NOT-06). | S1, S5 | D | Must |
| FR-SUP-08 | The patient shall be able to reply to staff while the request is not Closed. All messages shall be kept as one conversation in date order. | S5 | D | Must |
| FR-SUP-09 | A patient shall be able to link a support request to one of their own appointments (CC-3). | S1 | D | Should |
| FR-SUP-10 | A patient shall be able to reopen a Resolved request within 7 days (A7). After that it closes automatically. | S1 | D | Should |
| FR-SUP-11 | After a Completed appointment, the system shall invite the patient to give feedback with a rating from 1 to 5 and an optional comment. | S1, S2 | D | Should |
| FR-SUP-12 | The system shall show a help page with frequently asked questions and the clinic's contact details and opening hours. This page shall be open to visitors who are not logged in (Q1). | S5 | D | Should |
| FR-SUP-13 | A receptionist shall be able to escalate a request to the administrators, who then see it in a separate list (CC-6). | S1, S6 | D | Could |
| FR-SUP-14 | An administrator shall be able to add, edit and remove FAQ entries (CC-6). | S5 | D | Could |
| FR-SUP-15 | The system shall record who created, replied to or changed each request, and when (CC-9). | S7, S9 | D | Must |

### 5.2 Notifications (FR-NOT)

| ID | Requirement | Source | Type | Priority |
| --- | --- | --- | --- | --- |
| FR-NOT-01 | When an appointment is booked, the system shall send the patient a confirmation *showing the appointment reference, doctor, clinic, date, time and consultation type* (CC-3 FR-BOOK-09). | S3 | E/D | Must |
| FR-NOT-02 | When an appointment is rescheduled, the system shall notify the patient, *showing the old and the new date and time* (CC-3 FR-RSC-07). | S3 | E/D | Must |
| FR-NOT-03 | When an appointment is cancelled, the system shall notify the patient *and say whether the patient, the doctor, the receptionist or the administrator cancelled it* (CC-3 FR-RSC-07). | S3 | E/D | Must |
| FR-NOT-04 | The system shall notify the doctor when an appointment with them is booked, rescheduled or cancelled. | S3, S6 | D | Must |
| FR-NOT-05 | The system shall send the patient a reminder before the appointment, *by default 24 hours before (A4)*. No reminder is sent for a cancelled appointment. | S3 | E/D | Must |
| FR-NOT-06 | The system shall notify the patient when staff reply to a support request or change its status. | S1, S3 | D | Must |
| FR-NOT-07 | The system shall notify the receptionists of the related clinic (or the administrators, FR-SUP-06) when a new support request is created. | S1, S7 | D | Should |
| FR-NOT-08 | The system shall notify patients whose appointments are affected when a doctor, service or clinic is deactivated (CC-6 FR-ADM-08, CC-9 O5). | S3, S8 | D | Should |
| FR-NOT-09 | The system shall provide an in-app notification list for every logged-in user, with an unread count. Users shall be able to mark notifications as read (CC-5 FR-PDASH-06). | S3, S7 | D | Must |
| FR-NOT-10 | If a notification cannot be sent, the system shall record the failure and carry on. A failed notification shall not stop a booking or change from being saved (CC-10 NFR-AVL-04). | S3 | D | Must |
| FR-NOT-11 | The system shall also send the notifications in FR-NOT-01 to FR-NOT-03 and FR-NOT-05 by email to the verified address in the user's profile (A3). Email is on by default. A patient can turn these emails off (FR-NOT-13); the in-app notification is still sent. | S3, S4 | D | Should |
| FR-NOT-12 | Email and SMS notifications shall not contain medical details; only the date, time, clinic, doctor and reference number (CC-9 PRV-06). | S9 | D | Must |
| FR-NOT-13 | A user shall be able to choose which optional notifications they receive: the appointment reminder (FR-NOT-05) and the email copies (FR-NOT-11) (CC-5 FR-PPROF-04, preferred contact method). In-app notifications for bookings, changes, cancellations and support replies (FR-NOT-01 to FR-NOT-06) are always sent and cannot be turned off, so the patient always knows the current state of their appointments. | S4 | D | Could |

### 5.3 Reception (FR-REC)

| ID | Requirement | Source | Type | Priority |
| --- | --- | --- | --- | --- |
| FR-REC-01 | A receptionist shall log in with an account created by an administrator (CC-2 FR-USR-01) and see a reception dashboard showing today's appointments at their assigned clinic(s) and the number of open support requests. | S6 | D | Must |
| FR-REC-02 | The receptionist shall be able to view the appointments of all doctors at their assigned clinic(s) and filter them by date, doctor and status (CC-2 FR-RBAC-08). Each appointment shall show its arrival indicator (FR-REC-09). | S6 | D | Must |
| FR-REC-03 | The receptionist shall be able to search for a registered patient by name, phone number, appointment reference or NIC/passport number (if collected, CC-2 A2). | S6 | D | Must |
| FR-REC-04 | The receptionist shall be able to book an appointment at their clinic on behalf of a registered patient (phone or walk-in), using the same availability and booking rules as patient booking (CC-3 FR-BOOK-05 to 08). The patient is notified (FR-NOT-01). | S6 | D | Must |
| FR-REC-05 | The system shall prevent double booking and tell the receptionist when the chosen slot is not available (CC-3 FR-BOOK-05). | S6 | D | Must |
| FR-REC-06 | The receptionist shall be able to register a walk-in patient who has no account, using the same details and duplicate checks as self-registration (CC-2 FR-REG and FR-DUP). The patient then receives a one-time email link to set their own password, which also verifies the email address (CC-9 SEC-ID-05, SEC-ID-01). | S6 | D | Should |
| FR-REC-07 | The receptionist shall be able to reschedule an appointment on behalf of a patient. The patient and doctor are notified (FR-NOT-02, FR-NOT-04). | S6 | D | Must |
| FR-REC-08 | The receptionist shall be able to cancel an appointment on behalf of a patient and shall enter a reason. The patient and doctor are notified (FR-NOT-03, FR-NOT-04). | S6 | D | Must |
| FR-REC-09 | The receptionist shall be able to mark a patient as arrived on the day of the appointment, for an appointment at their clinic whose status is Confirmed or Rescheduled. "Arrived" is an **arrival indicator** on the appointment (arrived: yes or no, with the time and the user who marked it), **not an appointment status** (A11). Marking a patient as arrived shall not change the appointment status or the statuses in section 6. If the receptionist marks a patient by mistake, they shall be able to undo it, and both actions are recorded (FR-REC-15). | S6 | D | Should |
| FR-REC-10 | The receptionist shall be able to mark an appointment as Completed after the visit if the doctor has not (CC-3 FR-STAT-05). | S6 | D | Should |
| FR-REC-11 | The receptionist shall be able to **view** the schedules and free slots of the doctors at their assigned clinic(s) (CC-2 FR-RBAC-08). The receptionist shall **not** be able to create, change or block sessions or slots (A10). Schedules are managed by the doctor (own availability, CC-2 FR-RBAC-10) and by administrators (CC-6 FR-ADM-16 to 19). When a schedule change affects booked appointments, the receptionist moves or cancels those appointments (FR-REC-07, FR-REC-08). | S6, S8 | D | Must |
| FR-REC-12 | The receptionist shall be able to handle the support requests of their clinic(s) as described in FR-SUP-06 to FR-SUP-08. | S1, S6 | D | Must |
| FR-REC-13 | The receptionist shall be able to print or export the day's appointment list for their clinic. | S6 | D | Could |
| FR-REC-14 | The receptionist shall not be able to use administrator functions (managing users, doctors, services, schedules or reports) and shall see only the patient details needed for reception work (CC-2 FR-RBAC-09, CC-9 PRV-02). | S9 | D | Must |
| FR-REC-15 | The system shall record every booking, change, cancellation and arrival mark (including an undone one) made by a receptionist with the user, date and time (CC-3 FR-STAT-06, CC-9). | S6, S9 | D | Must |

## 6. Reference lists

- **Appointment statuses** (fixed in CC-3 FR-STAT-01): Pending, Confirmed, Rescheduled, Cancelled,
  Completed. Pending is used only while a patient is completing a booking (CC-3 FR-STAT-02).
- **Arrival indicator** (not a status): a patient is marked as arrived or not arrived, with time and
  user (FR-REC-09, A11). It is shown on the appointment but is not counted as a status in
  dashboards or reports.
- **Support request types:** Inquiry, Complaint, Feedback, Appointment request (a message about an appointment, not a booking or change; see FR-SUP-01).
- **Support request statuses:** Open, In Progress, Resolved, Closed.

## 7. Assumptions (for the CC-11 list)

| ID | Assumption | Reason |
| --- | --- | --- |
| A1 | Reception staff of the related clinic answer support requests; administrators can see and answer all of them. | The brief does not say who answers. Most requests concern one clinic. |
| A2 | Patients cannot attach files to support requests in this version. | Files add security risks (malicious uploads) and storage. Provisional until Q8 is confirmed at the review. |
| A3 | The first version sends in-app notifications and email. SMS is optional and not in this version. | S4 makes email and SMS optional. Every patient has a verified email (CC-9 SEC-ID-01). |
| A4 | The appointment reminder is sent 24 hours before the appointment. | Common practice; gives time to cancel. To be confirmed. |
| A5 | Reception staff book only for registered patients; a new patient is registered at the desk first (FR-REC-06). | Keeps the duplicate-account checks in CC-2 working. |
| A6 | Only logged-in patients can submit support requests. The help page is public. | Requests are linked to the patient's account and appointments. Provisional until Q6 (and Q1 for the help page) is confirmed at the review. |
| A7 | A patient may reopen a Resolved support request within 7 days. | Gives the patient time to reply without leaving requests open forever. |
| A8 | Support requests are about the system and bookings, not medical questions, and the help page shall say so. | ChronoCare is not a medical advice service. |
| A9 | A receptionist works for one or more clinics and can see all doctors of those clinics. | Matches CC-2 FR-USR-06 and FR-RBAC-08. |
| A10 | Receptionists can view doctors' schedules but cannot change them. Doctors manage their own availability and administrators manage schedules. Receptionists handle the booked appointments affected by a schedule change. | S8 gives schedule management to administrators. Matches CC-11 A-13 (Doctors and Administrators change schedules; Reception staff handle booked appointments). To be confirmed at the review. |
| A11 | "Arrived" is an indicator on the appointment, not a sixth appointment status. | The five statuses are fixed (CC-3 FR-STAT-01, CC-11 A-33) and used by CC-3, CC-5 and CC-6. A separate indicator avoids changing all three. |

## 8. Open questions

Items carried over from section 7 of the kickoff notes (CC-1) and new ones from this file, for
the review on Fri 6 Nov.

| No. | Question | Affects |
| --- | --- | --- |
| Q1 | Can visitors view the help page without logging in? | FR-SUP-12, A6 |
| Q2 | Should receptionists update doctors' schedules at their clinic, as CC-2 FR-RBAC-08 allows, or only view them? **Proposed answer: view only (A10).** CC-2 FR-RBAC-08 and CC-6 FR-ADM-16 to 19 need to match. Confirm at the review. | FR-REC-11, FR-REC-14, A10 |
| Q3 | Is one reminder 24 hours before enough, or do we add a second one, for example 2 hours before? | FR-NOT-05, A4 |
| Q4 | Email only, or email and SMS? | FR-NOT-11, A3 |
| Q5 | Is the doctor's login account created when the administrator adds the doctor? | FR-NOT-04 |
| Q6 | Should visitors who are not logged in be able to send an inquiry? | A6 |
| Q7 | Can visitors search for doctors and services without logging in (CC-2 A4)? This is a separate decision from Q1. | CC-5 search, CC-2 A4 |
| Q8 | Should patients be able to attach files (for example a photo or a document) to a support request? | FR-SUP-01, A2 |

Questions from CC-1 that are now answered elsewhere:

- Which appointment statuses will be used? Answered in CC-3 FR-STAT-01 (section 6).
- What happens to booked appointments when a doctor, service or clinic is deactivated? The
  administrator reassigns or cancels them (CC-6 FR-ADM-08) and patients are notified (FR-NOT-08).
- Is "Arrived" an appointment status? No. It is a separate arrival indicator (FR-REC-09, A11), so the
  statuses in CC-3 FR-STAT-01 do not change.
- Who marks an appointment Completed? The doctor, or reception staff if the doctor has not
  (CC-3 FR-STAT-05, FR-REC-10).

## 9. Links to other tickets

| Ticket | What CC-4 needs from it |
| --- | --- |
| CC-2 | Receptionist role and accounts (FR-USR-01, FR-USR-06); clinic-only access (FR-RBAC-08), which must show receptionists as view-only for schedules (A10); registration and duplicate checks (FR-REG, FR-DUP). |
| CC-3 | Booking, rescheduling and cancellation rules (FR-BOOK, FR-RSC); appointment statuses (FR-STAT), which stay at five (A11); the events that trigger notifications. |
| CC-5 | Notifications on the patient dashboard (FR-PDASH-06); preferred contact method (FR-PPROF-04). |
| CC-6 | Doctor schedules (FR-ADM-16 to 19), changed by administrators only, not receptionists (A10); what happens on deactivation (FR-ADM-08); FAQ and escalated requests. |
| CC-9 | Privacy, audit and access rules for notifications, support requests and reception (SEC-ID-01, SEC-ID-05, SEC-IN-01, PRV-02, PRV-06, O5, O6). |
| CC-10 | Notifications must not stop the system when email is down (NFR-AVL-04). |

## 10. Review

| Reviewer | Comments | Date | Result |
| --- | --- | --- | --- |
| Hiruni | Add file attachments (A2) to the open questions; clarify whether patients can opt out of the emails in FR-NOT-11 given FR-NOT-13; split Q1 into two questions; mark A6 as provisional until Q6 is confirmed; clarify the Appointment request type in FR-SUP-01 so it does not overlap with CC-3. All addressed in v3. | 3 Nov 2026 | Changes made |
| Ruksha |  |  |  |
