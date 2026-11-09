# ChronoCare - Booking Use-Case Narratives

| Field | Details |
|---|---|
| Jira task | CC-76 - Use-case narratives, booking sequence diagram and booking wireframes |
| Module | Software Development Practices |
| Project | ChronoCare |
| Document | Booking use-case narratives |
| Status | Draft - pending requirements review |
| Related requirements | CC-3: FR-BOOK, FR-STAT, FR-RSC, FR-AVL, FR-DOC; CC-4: FR-REC, FR-NOT |

---

## 1. Purpose

This document describes the main booking-related interactions within ChronoCare. It defines the actors, preconditions, main flows, alternative flows and postconditions for five use cases:

1. Book appointment
2. Reschedule appointment
3. Cancel appointment
4. Manage doctor availability
5. View doctor dashboard

These narratives provide a behavioural reference for the booking sequence diagram and booking wireframes.

## 2. Actors

| Actor | Description |
|---|---|
| Patient | A registered user who books, views, reschedules or cancels their own appointments. |
| Doctor | A medical professional who manages their own availability, views their appointments and manages consultation information. |
| Receptionist | A clinic staff member who can book, reschedule or cancel appointments on behalf of patients and perform other permitted clinic operations. The extent of receptionist access to doctor availability remains subject to requirements review. |
| Administrator | An authorised user who manages system-wide or clinic-level information and doctor schedules. |
| ChronoCare System | The application and its supporting services, including booking validation, slot allocation and notifications. |
| Notification Service | The service responsible for sending appointment-related notifications. |

## 3. Use Case UC-01 - Book Appointment

### 3.1 Description

Allows a registered patient to select an available appointment slot, review the appointment details and confirm a booking.

### 3.2 Primary actor

Patient.

### 3.3 Supporting actors

ChronoCare System, Doctor, Notification Service.

### 3.4 Preconditions

- The patient is logged in.
- The patient's email address is verified.
- The doctor, clinic and consultation service are active.
- The doctor has an available session containing the selected future time slot.
- The selected slot is not blocked or already allocated.

### 3.5 Trigger

The patient selects an available appointment slot and chooses to proceed with booking.

### 3.6 Main success flow

1. The patient opens the doctor's profile or available appointment schedule.
2. The system displays available consultation slots.
3. The patient selects a suitable date and time.
4. The system displays the booking summary, including:
   - Doctor's name and specialisation.
   - Clinic.
   - Appointment date and time.
   - Consultation type.
   - Consultation fee.
5. The patient optionally enters a reason for the appointment, up to 500 characters.
6. The patient reviews the details and selects **Book appointment**.
7. The system validates the patient's eligibility and the selected appointment slot.
8. The system attempts to allocate the slot using a server-side check and database transaction or equivalent concurrency-control mechanism.
9. The system ensures that another patient cannot successfully allocate the same slot at the same time.
10. The system creates the appointment and assigns a unique reference.
11. The system records the appointment status and status history according to the booking-confirmation policy approved by the team.
12. The system commits the booking successfully.
13. The system displays the appropriate booking result and appointment details.
14. The system triggers the relevant confirmation notifications for the patient and doctor.

**Booking status decision:** CC-3 FR-BOOK-04 and assumption A1 describe immediate confirmation, while CC-3 FR-STAT-02 requires a temporary Pending status and a slot hold lasting up to 10 minutes. These rules conflict. The final status transition and corresponding confirmation screen must follow the decision agreed at requirements review.

### 3.7 Alternative and exception flows

**A1 - Slot is no longer available**

1. Another patient successfully allocates the selected slot before the current booking is secured.
2. The system rejects the allocation.
3. The system informs the patient that the slot is no longer available.
4. The patient is invited to select another available slot.
5. No successful booking is reported for the failed attempt.

**A2 - Patient is not eligible**

1. The system detects that the patient is not logged in or does not have a verified email address.
2. The system prevents the booking.
3. The system explains the required action, such as logging in or verifying the email address.

**A3 - Invalid appointment slot**

1. The system detects that the selected slot is in the past, has already started, is outside the doctor's session or is blocked.
2. The system rejects the booking.
3. The patient is informed that the selected slot cannot be booked.

**A4 - Patient has an overlapping appointment**

1. The system detects another active appointment for the patient at an overlapping time.
2. The system rejects the booking.
3. The patient is informed that another appointment conflicts with the selected time.

**A5 - Doctor, clinic or service is inactive**

1. The system detects that the selected doctor, clinic or consultation service is no longer active.
2. The system rejects the booking.
3. The patient is informed that the selected service is unavailable.

**A6 - Booking save fails**

1. The system encounters a failure while saving the appointment or allocating the slot.
2. The transaction is rolled back.
3. The system informs the patient that the booking could not be completed.
4. The system does not display a successful confirmation.

**A7 - Notification fails**

1. The appointment is successfully saved.
2. The notification service fails to send one or more notifications.
3. The system records the notification failure.
4. The saved appointment remains in its successfully committed status.
5. Notification failure does not reverse the booking.

**A8 - Pending booking hold expires (subject to requirements decision)**

1. The system creates a temporary Pending booking and holds the selected slot.
2. The patient does not complete the required confirmation within the 10-minute period.
3. The system expires the temporary hold.
4. The system releases the slot for other patients.
5. The system informs the patient that the booking was not completed.

This alternative applies only if the team confirms the Pending and 10-minute hold process in CC-3 FR-STAT-02.

### 3.8 Postconditions

**Success:**
- A booking exists with a unique reference.
- The selected slot has the appropriate active allocation or temporary hold, depending on the approved booking-confirmation policy.
- Appointment status history is recorded.
- Relevant notifications are triggered.

**Failure:**
- No partially saved booking or invalid slot allocation remains.
- The selected slot is released if the booking transaction fails.
- An unsuccessful booking is not presented as confirmed.

---

## 4. Use Case UC-02 - Reschedule Appointment

### 4.1 Description

Allows a patient to move an existing eligible appointment to another available time slot with the same doctor.

### 4.2 Primary actor

Patient.

### 4.3 Supporting actors

ChronoCare System, Doctor, Receptionist, Notification Service.

### 4.4 Preconditions

- The patient is logged in, or an authorised receptionist is acting on the patient's behalf.
- The appointment belongs to the patient.
- The appointment has Confirmed or Rescheduled status.
- The appointment is eligible for rescheduling.
- For online patient rescheduling, the request is made at least two hours before the existing appointment starts, subject to confirmation of this policy.
- The doctor and associated clinic and service remain active.
- The actor is authorised to perform the requested operation.

### 4.5 Trigger

The patient opens an eligible appointment and selects **Reschedule**. Alternatively, an authorised receptionist starts the operation on behalf of a patient.

### 4.6 Main success flow

1. The patient opens their appointment details, or the receptionist locates the relevant patient's appointment.
2. The system displays the current appointment information and status.
3. The patient or authorised receptionist selects **Reschedule**.
4. The system displays available future slots for the same doctor.
5. The patient or receptionist selects a new date and time.
6. The system displays the current and proposed appointment details.
7. The patient or receptionist confirms the rescheduling request.
8. The system validates the new slot, actor permissions and appointment restrictions.
9. The system attempts to secure the new slot before releasing the original slot.
10. The system updates the appointment while retaining its existing reference.
11. The system records the status change as Rescheduled and updates the status history.
12. The system releases the original slot allocation.
13. The system commits the transaction.
14. The system displays the updated appointment details.
15. The system triggers rescheduling notifications for the patient and doctor.

### 4.7 Alternative and exception flows

**A1 - New slot is no longer available**

1. The system detects that another booking has already allocated the selected new slot.
2. The system rejects the rescheduling request.
3. The original appointment remains unchanged.
4. The original slot remains allocated to the existing appointment.
5. The patient or receptionist is asked to select another available slot.

**A2 - Appointment or actor is not eligible**

1. The system detects that the appointment does not belong to the patient, does not have an eligible status or is otherwise invalid.
2. Alternatively, the system detects that the receptionist does not have permission to manage the appointment.
3. The system prevents rescheduling.
4. The system provides an appropriate explanation.

**A3 - Rescheduling time limit has passed**

1. The system detects that an online patient request is within the restricted two-hour period before the appointment.
2. Online rescheduling is disabled.
3. The system displays the clinic's contact number and advises the patient to contact the clinic.

**A4 - New slot fails validation**

1. The system detects that the new slot is in the past, blocked, outside the doctor's session or otherwise invalid.
2. The system rejects the request.
3. The original appointment remains unchanged.

**A5 - Save operation fails**

1. The system encounters an error during the rescheduling transaction.
2. The transaction is rolled back.
3. The original appointment and allocation remain unchanged.
4. The patient or receptionist receives an error message.

**A6 - Notification fails**

1. The rescheduled appointment is successfully saved.
2. The notification service fails.
3. The system records the failure without reversing the rescheduling operation.

### 4.8 Postconditions

**Success:**
- The appointment retains its original reference.
- The appointment is updated to the new time.
- Its status is Rescheduled.
- The new slot is allocated and the original slot is released.
- Status history is recorded.
- Relevant notifications are triggered.

**Failure:**
- The original appointment and slot allocation remain unchanged.
- No partial rescheduling operation is retained.

---

## 5. Use Case UC-03 - Cancel Appointment

### 5.1 Description

Allows a patient to cancel an eligible upcoming appointment.

### 5.2 Primary actor

Patient.

### 5.3 Supporting actors

ChronoCare System, Doctor, Receptionist, Notification Service.

### 5.4 Preconditions

- The patient is logged in, or an authorised receptionist is acting on the patient's behalf.
- The appointment belongs to the patient.
- The appointment is in Confirmed or Rescheduled status.
- The appointment is eligible for cancellation.
- For online patient cancellation, the request is made at least two hours before the appointment starts, subject to confirmation of this policy.
- The actor is authorised to perform the requested operation.

### 5.5 Trigger

The patient opens an eligible appointment and selects **Cancel appointment**. Alternatively, an authorised receptionist starts the cancellation on behalf of a patient.

### 5.6 Main success flow

1. The patient opens their appointment details, or the receptionist locates the relevant patient's appointment.
2. The system displays the appointment information and current status.
3. The patient or receptionist selects **Cancel appointment**.
4. The system displays a confirmation dialog explaining that cancellation is permanent and the appointment will no longer be active.
5. The patient or receptionist optionally records a cancellation reason.
6. The patient or receptionist confirms the cancellation.
7. The system validates the actor's authority and the appointment's eligibility.
8. The system updates the appointment status to Cancelled.
9. The system records who cancelled the appointment, the date and time, and the optional reason.
10. The system records the status history.
11. The system releases the active slot allocation.
12. The system commits the cancellation.
13. The system displays a cancellation confirmation.
14. The system triggers cancellation notifications for the patient and doctor.

### 5.7 Alternative and exception flows

**A1 - Patient keeps the appointment**

1. The patient selects **Keep appointment** in the confirmation dialog.
2. The system closes the dialog.
3. The appointment remains unchanged.

**A2 - Appointment or actor is not eligible**

1. The system detects that the appointment does not belong to the patient, is not in an eligible status or is otherwise invalid.
2. Alternatively, the system detects that the receptionist does not have permission to manage the appointment.
3. The system prevents cancellation.
4. The system informs the actor.

**A3 - Cancellation time limit has passed**

1. The system detects that an online patient request is within the restricted two-hour period before the appointment.
2. Online cancellation is disabled.
3. The system displays the clinic's contact number and advises the patient to contact the clinic.

**A4 - Cancellation save fails**

1. The system encounters an error while saving the cancellation.
2. The transaction is rolled back.
3. The appointment remains in its previous status.
4. Its slot allocation remains active.
5. The patient or receptionist receives an error message.

**A5 - Notification fails**

1. The cancellation is successfully saved.
2. The notification service fails.
3. The system records the notification failure.
4. The cancellation remains effective.

### 5.8 Postconditions

**Success:**
- The appointment status is Cancelled.
- The cancellation actor, date, time and optional reason are recorded.
- The active slot allocation is released.
- The appointment reference and history are retained.
- Relevant notifications are triggered.

**Failure:**
- The appointment remains unchanged.
- The slot is not released unless the cancellation transaction succeeds.

---

## 6. Use Case UC-04 - Manage Doctor Availability

### 6.1 Description

Allows an authorised user to create or update doctor availability sessions and block unavailable periods while protecting existing appointments.

### 6.2 Primary actor

Doctor.

### 6.3 Supporting actors

ChronoCare System, Administrator.

### 6.4 Preconditions

- The doctor or administrator is logged in.
- The actor is authorised to manage the selected doctor's schedule.
- The doctor and selected clinic are active.

### 6.5 Trigger

The doctor opens the availability calendar and chooses to create, update or block an availability period.

### 6.6 Main success flow

1. The doctor opens the availability calendar.
2. The system displays the doctor's existing sessions, free slots, booked appointments and blocked periods.
3. The doctor selects the required clinic and date or date range.
4. The doctor chooses to create or update an availability session, or block an unavailable period.
5. For a session, the doctor enters the working day or date, start time, end time and slot length.
6. The doctor may configure a repeating weekly pattern over a selected date range.
7. For a blocked period, the doctor enters the relevant date and time range.
8. The system validates the submitted schedule information.
9. The system checks for conflicts with existing sessions and booked appointments.
10. The doctor reviews the proposed changes.
11. The doctor saves the changes.
12. The system updates the availability calendar.
13. The system makes the resulting free slots available for appointment searches.

### 6.7 Alternative and exception flows

**A1 - Invalid session details**

1. The system detects an invalid date, time range or slot length.
2. The system highlights the relevant fields.
3. The doctor corrects the information before saving.

**A2 - Schedule conflicts with existing appointments**

1. The system detects that the proposed change would affect already booked appointments.
2. The system prevents the conflicting change from being applied silently.
3. The system displays the affected appointments.
4. The doctor is advised to contact the clinic to arrange the necessary changes.
5. Existing appointments remain unchanged.

**A3 - Actor is not authorised**

1. The system detects that the actor does not have permission to manage the selected doctor's schedule.
2. The system rejects the request.
3. The existing schedule remains unchanged.

**A4 - Save operation fails**

1. The system encounters an error while saving the availability changes.
2. The system does not report success.
3. The existing schedule remains unchanged.
4. The actor receives an appropriate error message.

### 6.8 Postconditions

**Success:**
- The authorised availability changes are saved.
- The calendar reflects the updated sessions or blocked periods.
- Free slots are updated for appointment searches.
- Existing booked appointments are not silently moved or cancelled.

**Failure:**
- The existing schedule remains unchanged.
- No conflicting availability change is applied.

### 6.9 Permission note and pending decision

The receptionist's schedule permissions are inconsistent across the current requirements documents:

- CC-2 FR-RBAC-08 and its permission matrix allow receptionists to view and manage schedules at their assigned clinics.
- CC-4 FR-REC-11 proposes that receptionists can view schedules and free slots but cannot create, update or block sessions.
- CC-4 assumption A10 and question Q2 identify this as a decision requiring review.
- CC-2 FR-RBAC-09 and FR-RBAC-10 also distinguish administrator clinic-level management from doctors managing their own availability.

This use case therefore describes the doctor and administrator schedule-management flow without treating receptionist schedule-editing permissions as settled. The team must reconcile CC-2 FR-RBAC-08 with CC-4 FR-REC-11 before finalising the permission model.

---

## 7. Use Case UC-05 - View Doctor Dashboard

### 7.1 Description

Allows a doctor to view today's appointments, review upcoming appointments and access permitted patient and consultation information.

### 7.2 Primary actor

Doctor.

### 7.3 Supporting actors

ChronoCare System.

### 7.4 Preconditions

- The doctor is logged in.
- The doctor has an active account.
- The doctor is authorised to access their own dashboard.

### 7.5 Trigger

The doctor logs in or selects the dashboard from the application navigation.

### 7.6 Main success flow

1. The doctor opens the dashboard.
2. The system retrieves the doctor's appointments for the current day.
3. The system displays today's appointments in chronological order.
4. Each appointment displays:
   - Appointment time.
   - Patient name.
   - Consultation type.
   - Clinic.
   - Appointment status.
5. The system displays the number of appointments scheduled for today and the current week.
6. The doctor selects an appointment to view its details.
7. The system displays permitted patient information, including the patient's name, contact number and appointment reason.
8. The system displays previous appointments with that doctor only.
9. Where applicable, the doctor can view or add consultation notes in accordance with the relevant appointment status and access permissions.
10. The doctor can mark an eligible appointment as Completed after the consultation has started.
11. The system records the status change and its history.
12. The doctor can filter upcoming appointments by date range and clinic.
13. The doctor can open their consultation or service management function.
14. The system displays the doctor's current consultation description, available consultation types and fees.
15. The doctor updates the relevant description, consultation types or fee.
16. The system validates the submitted information.
17. The doctor saves the changes.
18. The system updates the doctor's consultation information and makes the updated information available on the doctor's profile.

### 7.7 Alternative and exception flows

**A1 - No appointments scheduled today**

1. The system finds no appointments for the current day.
2. The dashboard displays an informative empty state.
3. The doctor can still view upcoming appointments and dashboard statistics.

**A2 - Appointment is cancelled or rescheduled**

1. The system identifies the appointment's current status.
2. Cancelled and rescheduled appointments are clearly distinguished from active bookings.
3. Cancelled appointments are not presented as active bookings.
4. Updated appointment times are reflected in the dashboard.

**A3 - Appointment cannot be marked Completed**

1. The doctor attempts to complete an appointment whose scheduled time has not started.
2. The system rejects the status change.
3. The doctor is informed that the appointment cannot yet be marked Completed.

**A4 - Appointment details are unavailable**

1. The system cannot retrieve the selected appointment.
2. The system displays an appropriate error message.
3. The doctor can return to the dashboard and try again.

**A5 - Access is not authorised**

1. The system detects that the doctor is attempting to access information outside their permitted scope.
2. The system denies access.
3. No restricted patient information is displayed.

**A6 - Consultation information is invalid**

1. The system detects invalid or incomplete consultation information, such as an invalid fee or missing required description.
2. The system rejects the update.
3. The system identifies the information that needs correction.
4. The previously saved consultation information remains unchanged.

**A7 - Consultation information cannot be saved**

1. The system encounters an error while saving the updated consultation information.
2. The system does not report success.
3. The previously saved consultation information remains unchanged.
4. The doctor receives an appropriate error message.

### 7.8 Postconditions

**Success:**
- The doctor can view their own appointment information.
- Dashboard statistics and filters reflect the retrieved appointment data.
- Any permitted consultation notes or status changes are saved.
- Consultation descriptions, types and fees are updated when a valid update is saved.
- Status changes are recorded in the appointment history.

**Failure:**
- No unauthorised patient information is disclosed.
- Failed updates do not result in an incorrect appointment status.
- Failed consultation-information updates do not overwrite previously saved information.

### 7.9 Related receptionist permissions

CC-3 FR-STAT-05 permits a doctor or reception staff member to mark an appointment Completed after its scheduled time has started. CC-4 FR-REC-10 also covers receptionist completion of an appointment when the doctor has not marked it Completed.

This use case describes the doctor's dashboard. It does not imply that receptionists use the doctor dashboard; receptionist completion should be provided through the appropriate receptionist workflow and permission checks.

---

## 8. Shared Business Rules

The following rules apply across the booking-related use cases.

| ID | Business rule |
|---|---|
| BR-01 | An appointment must have one of the five defined statuses: Pending, Confirmed, Rescheduled, Cancelled or Completed. The booking-confirmation transition remains subject to the decision recorded in section 9. |
| BR-02 | A slot must not have more than one active appointment allocation or temporary hold at a time. |
| BR-03 | A patient must not have overlapping active appointments. |
| BR-04 | Appointments cannot be booked for past or already-started time slots. |
| BR-05 | A booking must pass server-side validation before it is saved successfully. |
| BR-06 | A booking operation must not be reported as successful before its data has been saved successfully. |
| BR-07 | A failed rescheduling operation must leave the original appointment and allocation unchanged. |
| BR-08 | A successfully cancelled appointment must release its active slot allocation. |
| BR-09 | Appointment status changes must be recorded with the date, time and responsible user or system actor. |
| BR-10 | Notification failure must not reverse a successfully saved booking, rescheduling or cancellation. |
| BR-11 | Patients can access only their own appointment information. |
| BR-12 | Doctors can access only patient and appointment information permitted for their role and clinical relationship. |
| BR-13 | Cancelled appointments retain their history and cannot be changed again. |
| BR-14 | The doctor dashboard must distinguish cancelled and rescheduled appointments from active bookings. |
| BR-15 | A schedule change must not silently move or cancel an existing booked appointment. |
| BR-16 | Consultation information updates must be validated and saved before the updated information is displayed as current. |

## 9. Assumptions and Pending Decisions

The following items are not treated as approved requirements until the relevant review is completed.

| ID | Assumption or pending decision | Current treatment |
|---|---|---|
| A1 / AS-17 | Booking is confirmed immediately after the patient confirms. This conflicts with CC-3 FR-STAT-02, which requires a Pending hold lasting up to 10 minutes. | Both rules are recorded as a conflict. The team must decide the booking status transition and confirmation behaviour before the sequence diagram and final narrative are treated as approved. |
| A2 / AS-18 | Patients can reschedule or cancel online up to two hours before the appointment starts. | Used in UC-02 and UC-03; pending review. |
| A3 / AS-13 | Doctors and administrators manage doctor schedules. Receptionist schedule-editing permissions are unresolved because CC-2 FR-RBAC-08 conflicts with CC-4 FR-REC-11. | UC-04 describes doctor and administrator schedule management. Receptionist permissions remain a pending decision. |
| A4 / AS-20 | If online payment is not implemented, the consultation fee is paid at the clinic. | No payment step is included in the main booking flow; pending review. |
| A5 / AS-19 | Patients can reschedule only with the same doctor. | Used in UC-02; pending review. |
| A6 / AS-21 | Video consultation links are added by the clinic. | Not included in the core booking flow; pending review. |
| A7 | Slot length is defined for each availability session. | Used in UC-04; pending review. |

### 9.1 Requirements conflicts requiring review

**Booking confirmation**

- CC-3 FR-BOOK-04 describes creating a Confirmed appointment when the patient confirms.
- CC-3 FR-STAT-02 describes a Pending appointment and a temporary slot hold lasting up to 10 minutes.
- CC-3 assumption A1 and CC-4's booking-notification analysis also describe immediate confirmation.
- The team must agree whether Pending is a genuine booking stage, a temporary technical hold, or whether immediate confirmation is the intended behaviour.

**Receptionist schedule permissions**

- CC-2 FR-RBAC-08 and its permission matrix permit receptionists to manage schedules at assigned clinics.
- CC-4 FR-REC-11 and assumption A10 propose view-only schedule access for receptionists.
- The team must agree on one permission model and update the conflicting requirements consistently.

**Other related receptionist operations**

- CC-4 FR-REC-07 and FR-REC-08 cover receptionist rescheduling and cancellation on behalf of patients.
- CC-3 FR-STAT-05 and CC-4 FR-REC-10 cover receptionist completion of appointments under the stated conditions.
- These operations should be enforced through receptionist-specific permissions and workflows rather than assumed to be doctor-only functions.

---

## 10. Related Requirements and Design Artefacts

- CC-2 - Registration, authentication, roles and user management.
- CC-3 - Booking, appointment status, rescheduling, cancellation, doctor availability and doctor dashboard requirements.
- CC-4 - Notifications and receptionist requirements.
- CC-9 - Hidden, implicit and security requirements.
- CC-10 - Non-functional requirements.
- CC-11 - Assumptions and pending decisions.

The booking sequence diagram should illustrate the successful booking process, including two patients attempting to book the same slot and only one successfully securing it. Its final status transition and notification behaviour must be checked against the booking-confirmation decision in section 9.

The booking wireframes should represent the booking summary, confirmation, rescheduling, cancellation, doctor dashboard and availability calendar for mobile and desktop layouts.

---

**Document status:** Draft for requirements and design review.

**Template note:** The shared CC-77 use-case narrative template and UI Style Guide were not found in the current branch during the document review. This document follows the available ChronoCare requirements and existing documentation conventions. Compliance with the shared CC-77 template and style guide must be checked when those artefacts are available.