# CC-3 Brief analysis: booking, rescheduling, cancellation and doctor availability

- **Jira ticket:** CC-3 (Sprint 1)
- **Owner:** Chavinda Wijethilake (Back-end and database developer)
- **Reviewer:** Nandun De Silva
- **Source:** CI6125 Software Development Practice coursework brief 2026-27
- **Builds on:** CC-2 Brief Analysis and CC-9 handover of implicit requirements O1–O3
- **Status:** Draft for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

## 1. Purpose and scope

This document analyses the coursework brief and turns every statement about booking, rescheduling, cancelling and tracking appointments, doctors' availability and the doctor dashboard into numbered, testable functional requirements.

In scope: booking an appointment from a free time slot, the appointment statuses, rescheduling and cancelling by the patient, doctors managing their own availability, the doctor dashboard and consultation information.

Out of scope here (covered by other tickets):

- Finding doctors and choosing a slot (search and profiles): **CC-5** (Hiruni).
- Sending confirmations, reminders and other notifications, and reception staff booking for patients: **CC-4** (Chamathka).
- Administrators managing schedules and handling appointments when a doctor, service or clinic is deactivated: **CC-6** (Ruksha).
- Response times and Sri Lanka time zone: **CC-10**.
- Access rules such as "a doctor sees only their own patients": **CC-2** and **CC-9** (Nandun).

## 2. Source statements from the brief

| Ref | Brief statement | Section of the brief |
| --- | --- | --- |
| S1 | "Support appointment management, including booking, rescheduling, cancellation, confirmation, and appointment-status tracking." | High-level objectives |
| S2 | "Allow doctors to manage their availability, appointment schedules, and consultation information." | High-level objectives |
| S3 | "Patients should be able to select an available time slot and make an appointment through the system." | Expected features |
| S4 | "The system should provide appointment confirmations and notifications when an appointment is booked, changed, cancelled, or approaching." | Expected features |
| S5 | "Doctors should have a dashboard showing their daily and upcoming appointments, and should be able to update their availability and manage their appointment schedules." | Expected features |
| S6 | "... the platform should enable doctors, reception staff, and administrators to manage appointments, patient information, clinic schedules, and operational activities efficiently." | Scenario |
| S7 | "The system may optionally integrate with email/SMS notification services, online payment gateways, and external calendar services." | Expected features |

## 3. Analysis of the statements

- **S1** lists five appointment functions: booking, rescheduling, cancellation, confirmation and status tracking. *Status tracking* means every appointment has a status that changes as it moves through its life, and the patient and staff can see it. The team uses one status list across CC-3, CC-5 and CC-6: Pending, Confirmed, Rescheduled, Cancelled and Completed (section 4.2).
- **S3** says only *available* slots can be booked. A slot stops being available as soon as it is booked, so two patients must never get the same slot, even if they press "Book" at the same moment (CC-9 O1). It also implies no booking in the past and no two appointments at the same time for one patient (CC-9 O2).
- **S1** and **S4** say rescheduling and cancelling are normal actions. When they happen, the old slot must be freed for others (CC-9 O3), and the patient and doctor must be told (CC-4).
- Clinics need time to fill a freed slot, so rescheduling and cancelling online should stop shortly before the appointment. The brief does not give a limit; this document proposes 2 hours (assumption A2).
- **S2** and **S5** give doctors control over their own availability and schedule. Administrators (CC-6 FR-ADM-16) and the reception staff of the doctor's clinic (CC-2 FR-RBAC-08, CC-4 FR-REC-11) can also manage schedules. All use the same rules. A doctor cannot remove a slot that a patient has already booked; that is handled by the clinic using CC-6 FR-ADM-08 (assumption A3).
- **S2** also mentions *consultation information*. This is read as two things: the doctor's own consultation details (types offered, fee, short description) and notes about each consultation. The notes are private health data (CC-9 SEC-DATA-03).
- **S5** asks for a doctor dashboard with *daily* and *upcoming* appointments.
- **S7** makes payment and calendar integration optional. They are written as requirements here so the team can prioritise them in MoSCoW (CC-12).
- The brief puts appointment and schedule management in the back-end server application. All booking rules must therefore be checked on the server when the change is saved, not only on the screen, because two requests can arrive at the same moment or a screen can show an old slot.

## 4. Functional requirements

Type (same as CC-2):

- **E** = the whole requirement is stated in the brief.
- **E/D** = the core is stated in the brief, but some details are the team's decision. The derived
  part is shown in *italics*.
- **D** = derived from a brief statement (the reasoning is in section 3).

### 4.1 Booking (FR-BOOK)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-BOOK-01 | The system shall allow a logged-in patient *with a verified email address (CC-9 SEC-ID-01)* to book a free time slot chosen from a doctor's profile (CC-5 FR-DPROF-07). | S1, S3 | E/D |
| FR-BOOK-02 | Before booking, the system shall show a summary of the doctor, specialisation, clinic, date, time, consultation type and fee, and ask the patient to confirm. | S1, S3 | D |
| FR-BOOK-03 | The patient may add a short reason for the visit (optional, up to 500 characters). | S1 | D |
| FR-BOOK-04 | When the patient selects Book appointment while the 10-minute Pending hold is active, the system shall change the appointment status to Confirmed and show its unique reference number on a confirmation screen. | S1, S4 | E/D |
| FR-BOOK-05 | The system shall allow only one appointment per time slot. If two patients try to book the same slot at the same moment, only one booking shall succeed and the other patient shall be told the slot is no longer free (CC-9 O1). The check shall be made on the server when the booking is saved. | S3 | D |
| FR-BOOK-06 | The system shall reject a booking for a slot that has already started or is in the past (CC-9 O2). | S3 | D |
| FR-BOOK-07 | The system shall reject a booking that overlaps another active appointment of the same patient (CC-9 O2). | S3 | D |
| FR-BOOK-08 | The system shall reject a booking with a deactivated doctor, service or clinic (CC-6 FR-ADM-07, 12, 15). | S3 | D |
| FR-BOOK-09 | After booking, the system shall trigger the booking confirmation notification (CC-4 FR-NOT-01). | S4 | E |
| FR-BOOK-10 | The system shall allow the patient to add a confirmed appointment to their own calendar by downloading a calendar file (.ics). (Optional, to be prioritised in CC-12.) | S7 | D |
| FR-BOOK-11 | The system shall allow the patient to pay the consultation fee online through a payment gateway. (Optional, to be prioritised in CC-12. Without it, the fee is paid at the clinic, assumption A4.) | S7 | D |
| FR-BOOK-12 | The system shall reject a booking outside the doctor's sessions or inside a blocked period (FR-AVL-03), even if the screen showed the slot as free. | S2, S3 | D |
| FR-BOOK-13 | If a booking, reschedule or cancellation fails, the system shall show a clear message saying why, and shall leave no half-finished change (for example, no appointment without a slot). A change is shown as successful only after it has been saved. | S1, S3 | D |

### 4.2 Appointment status (FR-STAT)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-STAT-01 | Every appointment shall have exactly one status: *Pending, Confirmed, Rescheduled, Cancelled or Completed*. | S1 | E/D |
| FR-STAT-02 | **Pending** shall be used only while a patient is completing a booking. The slot is held for up to 10 minutes; if the booking is not confirmed in that time, the hold ends and the slot is free again. | S1, S3 | D |
| FR-STAT-03 | **Confirmed** shall mean the booking is complete. **Rescheduled** shall mean the appointment was moved to a new time and is still going ahead. | S1 | D |
| FR-STAT-04 | **Cancelled** shall record who cancelled (patient, doctor, receptionist or administrator, as in CC-4 FR-NOT-03) and, if given, the reason. A cancelled appointment cannot be changed again. | S1 | D |
| FR-STAT-05 | The doctor (or reception staff) shall mark an appointment **Completed** after the consultation. Only an appointment whose time has started can be marked Completed. | S1, S5 | D |
| FR-STAT-06 | The system shall record every status change with the date, time and the user who made it, and show this history on the appointment details. | S1 | D |
| FR-STAT-07 | The patient shall see the current status of each of their appointments on the dashboard (CC-5 FR-PDASH-05). | S1 | E |

### 4.3 Rescheduling and cancelling (FR-RSC)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-RSC-01 | The system shall allow a patient to reschedule their own Confirmed or Rescheduled appointment to another free slot *of the same doctor, up to 2 hours before the appointment starts (assumption A2)*. | S1 | E/D |
| FR-RSC-02 | Rescheduling shall use the same checks as booking (FR-BOOK-05 to 08 and 12). The new slot shall be secured before the old slot is released. If the new slot is no longer free, the original appointment shall stay unchanged. | S1, S3 | D |
| FR-RSC-03 | When an appointment is rescheduled, the old slot shall become free for other patients straight away (CC-9 O3) and the appointment shall keep its reference number. | S1 | D |
| FR-RSC-04 | The system shall allow a patient to cancel their own upcoming appointment, *up to 2 hours before it starts, after asking for confirmation. The patient may choose a reason from a short list.* | S1 | E/D |
| FR-RSC-05 | When an appointment is cancelled, its slot shall become free for other patients straight away (CC-9 O3). | S1 | D |
| FR-RSC-06 | Inside the 2-hour limit, the system shall not allow online changes and shall show the clinic's phone number so the patient can call. | S1 | D |
| FR-RSC-07 | Every reschedule and cancellation shall trigger a notification to the patient *and the doctor* (CC-4 FR-NOT-02 to FR-NOT-04). | S4 | E/D |

### 4.4 Doctor availability (FR-AVL)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-AVL-01 | The system shall allow a doctor to create and update their own consultation sessions *(clinic, day or date, start and end time, slot length), using the same rules as CC-6 FR-ADM-16 and FR-ADM-17*. | S2, S5 | E/D |
| FR-AVL-02 | The system shall allow a doctor to set a repeating weekly pattern of sessions, for example every Monday 4–7 pm at one clinic, for a chosen date range. | S2, S5 | D |
| FR-AVL-03 | The system shall allow a doctor to block a date or time range as unavailable, for example leave, which removes the free slots in that range. | S2, S5 | D |
| FR-AVL-04 | Before a change is saved, the system shall check it against booked appointments. A doctor shall not be able to remove or block a slot that already has a booked appointment; the system shall list the affected appointments and tell the doctor to contact the clinic, which handles them using CC-6 FR-ADM-08. Booked appointments are never moved or cancelled silently. | S2, S6 | D |
| FR-AVL-05 | Changes to availability shall update the free slots shown in search and profiles straight away (CC-5 FR-SRCH-13). | S2, S3 | D |
| FR-AVL-06 | The system shall show a doctor their sessions in a calendar view, with booked, free and blocked slots marked differently. | S2, S5 | D |
| FR-AVL-07 | Only the doctor themselves (CC-2 FR-RBAC-10), administrators, and the reception staff of that doctor's clinic (CC-2 FR-RBAC-08, CC-4 FR-REC-11) shall be able to change a doctor's sessions. Patients cannot. | S2, S6 | D |

### 4.5 Doctor dashboard and consultation information (FR-DOC)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-DOC-01 | The system shall show a doctor, after login, a dashboard with today's appointments, *in time order, each with time, patient name, consultation type, clinic and status*. | S5 | E/D |
| FR-DOC-02 | The dashboard shall also list upcoming appointments, *filtered by date range and clinic*. | S5 | E/D |
| FR-DOC-03 | The system shall allow a doctor to open an appointment and see the patient's name, contact number, reason for visit and their previous appointments with that doctor only (CC-2 FR-RBAC-07). No other patient information is shown. | S5, S6 | D |
| FR-DOC-04 | The system shall allow a doctor to mark an appointment Completed (FR-STAT-05). | S1, S5 | D |
| FR-DOC-05 | The system shall allow a doctor to add consultation notes to a Completed appointment. The notes are visible only to that doctor, the patient and administrators where needed (CC-9 SEC-DATA-03). | S2 | D |
| FR-DOC-06 | The system shall allow a doctor to update their consultation information: *a short description, the consultation types they offer and their consultation fee. Changes appear on their profile in CC-5.* | S2 | E/D |
| FR-DOC-07 | The doctor dashboard shall show the number of appointments today and this week. | S5 | D |
| FR-DOC-08 | Cancelled and rescheduled appointments shall be clearly marked on the dashboard and shall not be shown as active bookings. | S1, S5 | D |

## 5. Links to other tickets

| CC-3 item | Depends on |
| --- | --- |
| Choosing a slot before booking (FR-BOOK-01) | CC-5 FR-DPROF-07 |
| Verified email before booking (FR-BOOK-01) | CC-9 SEC-ID-01 |
| Confirmation, change and cancellation notifications (FR-BOOK-09, FR-RSC-07) | CC-4 FR-NOT |
| Reception staff booking, rescheduling and cancelling for patients | CC-4 FR-REC |
| Admin schedules and deactivation handling (FR-AVL-01, FR-AVL-04) | CC-6 FR-ADM-08, 16 to 19 |
| Status list used in dashboard and reports (FR-STAT-01) | CC-5 FR-PDASH-05, CC-6 FR-RPT-04 |
| Times shown in Sri Lanka time | CC-10 (CC-9 O4) |
| Booking response time | CC-10 |

## 6. How each area will be tested

| Area | Requirements | Test evidence |
| --- | --- | --- |
| Booking a free slot | FR-BOOK-01 to 04, FR-BOOK-12 | Valid booking succeeds with status Confirmed and a reference number; a slot outside the doctor's sessions is rejected. |
| Double booking | FR-BOOK-05 | Two users book the same slot at the same moment; only one booking is saved. |
| Past and overlapping bookings | FR-BOOK-06, FR-BOOK-07 | A past slot and an overlapping slot are both rejected. |
| Failed changes | FR-BOOK-13, FR-RSC-02 | Stop the server or take the new slot during a reschedule; the original appointment stays as it was. |
| Statuses | FR-STAT-01 to 07 | Each status change is shown to the patient and recorded with date, time and user. |
| Rescheduling and cancelling | FR-RSC-01 to 07 | Old slot becomes free; changes inside the 2-hour limit are blocked; notifications are sent. |
| Doctor availability | FR-AVL-01 to 07 | New sessions appear in search; a booked slot cannot be blocked; a patient cannot change a schedule. |
| Doctor dashboard | FR-DOC-01 to 08 | Today's and upcoming lists are correct; cancelled appointments are marked; another doctor's patient cannot be opened. |

## 7. Security and privacy (referenced, not repeated)

- A patient can see and change only their own appointments: **CC-2 FR-RBAC-06**, **CC-9 SEC-AC-02**.
- A doctor sees patient details only for their own appointments: **CC-2 FR-RBAC-07**.
- Consultation notes are restricted: **CC-9 SEC-DATA-03**.
- Viewing or changing a patient's record is logged: **CC-9 SEC-LOG-02**.
- Online payment, if built, must not store card details in ChronoCare; the payment gateway handles them (to be written in Sprint 2 security design).

## 8. Assumptions (for the CC-11 list)

| ID | Assumption | Reason |
| --- | --- | --- |
| A1 | A booking is held as Pending for up to 10 minutes while the patient completes the booking. When the patient selects Book appointment before the hold expires, the system changes the appointment to Confirmed; clinics do not approve each booking by hand. | The booking flow uses a temporary Pending hold to protect the selected slot. Confirmation occurs when the patient selects Book appointment before the hold expires. |
| A2 | Patients can reschedule or cancel online up to 2 hours before the appointment. | Gives the clinic time to fill the slot. The brief gives no limit. To be confirmed at the review. |
| A3 | Doctors (this document), administrators (CC-6) and the reception staff of the doctor's clinic (CC-4) can edit schedules, but only the clinic handles slots that are already booked. | S2 and S5 give availability to doctors; CC-6 gives schedules to admins; CC-2 FR-RBAC-08 lets receptionists manage their clinic's schedules. |
| A4 | Without online payment, the consultation fee is paid at the clinic. | Online payment is optional in S7. |
| A5 | A patient can reschedule only to another slot with the same doctor. Changing doctor means cancelling and booking again. | Keeps rescheduling simple and the reference number meaningful. |
| A6 | Video consultations use a meeting link that the clinic adds to the appointment; ChronoCare does not include its own video system. | The brief mentions consultation type but no video feature. |
| A7 | Slot length is set per session by the doctor or administrator. Back-to-back slots are allowed, with no gap between them. | The brief does not say. Doctors can leave a gap by choosing a longer slot length. |

## 9. Questions for the review meeting (Fri 6 Nov)

1. Is the 2-hour limit for online rescheduling and cancelling right (A2)?
2. Should "No-show" be added as a status for patients who do not arrive? It would change CC-5 and CC-6.
3. How many times can one appointment be rescheduled? (No limit is proposed.)
4. Do we include online payment and calendar files (FR-BOOK-10, FR-BOOK-11), or leave them as Could?
5. Can doctors, administrators and reception staff all edit schedules (A3, CC-6 A3, CC-4 Q2)?
6. Is a 10-minute hold on a slot while the patient completes the booking right (FR-STAT-02)?

## 10. Change history

- **CC-89:** Updated FR-BOOK-04 following the CC-76 booking design clarification. The unique reference number is generated when the Pending hold begins; the requirement now focuses on changing the appointment to Confirmed and displaying the reference on the confirmation screen.
