# ChronoCare – Booking Use-Case Narratives

| Document field | Details |
|---|---|
| Jira ticket | CC-76 |
| Module | Software Development Practices |
| Project | ChronoCare |
| Document type | Booking use-case narratives |
| Status | Draft – design review |
| Related requirements | CC-2, CC-3, CC-4, CC-9, CC-10 |
| Related design | CC-13 use case diagram, CC-25 architecture, CC-26 database design, CC-30 security design, CC-77 style guide and templates |
| Wireframes | `docs/design/wireframes/booking/` (one draw.io file, one PNG per screen) |
| Sequence diagram | `docs/design/use-cases/booking-sequence.drawio` + `booking-sequence.png` |

## 1. Purpose

This document describes the booking-related use cases for ChronoCare. It defines the interactions between patients, doctors, receptionists, administrators and the system when booking, rescheduling and cancelling appointments, managing doctor availability, and handling consultation information.

The use-case identifiers and names follow the CC-13 use-case diagram. The narratives use a consistent structure to describe actors, triggers, preconditions, postconditions, main flows and alternative flows.

The document records the current design interpretation of the related requirements. Where requirements conflict or a design decision remains unconfirmed, the issue is identified rather than treated as an approved requirement.

## 2. Actors

| Actor | Description |
|---|---|
| Patient | A registered patient who books, reschedules, cancels and views their appointments. |
| Doctor | A doctor who manages their own availability, views appointments and manages consultation information. |
| Receptionist | A receptionist who performs authorised appointment operations for patients and views schedules for their assigned clinic(s). |
| Administrator | An administrator who manages clinic schedules and has authorised access to relevant system functions. |
| ChronoCare System | The application that validates requests, manages appointments and availability, and records changes. |
| Email Service | The external service responsible for sending appointment-related email notifications. It is referenced through UC-29. |

## 3. Use-case narratives

### 3.1 UC-12 – Book appointment

| Field | Description |
|---|---|
| ID | UC-12 |
| Name | Book appointment |
| Primary actor | Patient |
| Other actors | ChronoCare System; Email Service |
| Description | Allows a patient to select an available consultation slot, review the appointment details and confirm a booking. Receptionist booking on behalf of a patient is handled separately through UC-34. |
| Trigger | The patient selects an available appointment slot. |
| Preconditions | The patient is registered, logged in and has a verified email address for self-booking (CC-9 SEC-ID-01). The selected doctor, service and clinic are active. |
| Postconditions | On success, the appointment is saved with status Confirmed (after a Pending hold of at most 10 minutes) and has a unique reference number. The patient can view the booking result. The relevant notification is triggered. On failure, no half-finished booking remains and the slot is not incorrectly shown as booked. |
| Includes/extends | Includes UC-29 Send notification after a successful booking. |
| Related requirements | CC-3 FR-BOOK-01–09, FR-BOOK-12–13 and FR-STAT-01–03; CC-4 FR-NOT-01, FR-NOT-04 and FR-NOT-10; CC-9 SEC-ID-01 and O1–O2. |
| Related wireframes | `booking-summary.png`, `booking-confirmation.png` |

**Main flow**

1. The patient opens a doctor's profile or appointment schedule.
2. The system displays the doctor's available appointment slots.
3. The patient selects an available date and time and chooses **Continue to booking**. The system holds the slot by saving a Pending appointment and its slot allocation (FR-STAT-02).
4. The system displays the booking summary, including the doctor's name, specialisation, clinic, date, time, service, consultation type and consultation fee, with a 10-minute countdown.
5. The patient optionally enters a reason for the visit, up to 500 characters.
6. The patient selects **Book appointment**.
7. The system validates that the patient is eligible to book and that the selected slot is valid.
8. The system checks that the slot is still available and that the patient has no overlapping active appointment.
9. The system checks that the slot is within the doctor's active consultation sessions and is not blocked.
10. The system changes the appointment from Pending to Confirmed, only if it is still Pending and the hold has not ended (createdAt + 10 minutes).
11. The system records the status change and the reference number, and saves the patient and doctor notification records in the same transaction.
12. The system commits the transaction.
13. The system displays the booking result, including the appointment reference and relevant appointment details.
14. The system triggers the booking notification through UC-29.

**Alternative flows**

- **1a – Patient is not logged in:** The system asks the patient to log in or register. After successful authentication, the patient returns to the booking process at step 2. If the patient does not continue, the use case ends.
- **1b – Patient email is not verified:** The system explains that email verification is required before booking. The patient must verify the email address before proceeding with self-booking. Use case ends if verification is not completed.
- **3a – Selected slot is no longer available:** The system informs the patient that the slot is unavailable and displays the remaining available slots. Return to step 2.
- **6a – Patient chooses another time:** The patient selects **Choose another time**. The system cancels the hold straight away (cancellation source PATIENT) and frees the slot. Return to step 2.
- **6b – The hold ends before the patient books:** The countdown reaches 0. The system shows "Time ran out" and returns the patient to the free slots. The hold expiry job cancels the Pending appointment (cancellation source SYSTEM) and frees the slot. If the patient presses **Book appointment** after this, the system answers 409 HOLD_EXPIRED and nothing is changed. Return to step 2.
- **6c – Patient closes the browser:** No request is sent. The hold stays until the job ends it, as in 6b. Use case ends.
- **7a – Patient is not eligible to book:** The system displays an appropriate message and does not create the appointment. Use case ends.
- **8a – Patient has an overlapping active appointment:** The system informs the patient of the scheduling conflict and does not create the appointment. Use case ends.
- **9a – Doctor, service or clinic is inactive:** The system rejects the booking and informs the patient that the selected option is unavailable. Return to step 2.
- **9b – Slot is outside the doctor's consultation sessions or inside a blocked period:** The system rejects the booking and asks the patient to select another slot. Return to step 2.
- **10a – Saving the booking fails:** The system does not display a successful confirmation. It informs the patient that the booking could not be completed and ensures that no half-finished appointment or slot allocation remains. Use case ends.
- **14a – Notification fails:** The system records the notification failure. The saved appointment remains valid and the booking is not reversed. Use case ends.

**Pending hold and confirmation design**

The booking flow uses a Pending appointment and a slot hold of up to 10 minutes while the patient completes the booking. When the patient selects Book appointment before the hold expires, the appointment changes from Pending to Confirmed:

1. **Continue to booking** saves a Pending appointment and its slot allocation. The UNIQUE `SlotAllocation.timeSlotId` means a second patient can't take the same slot while the first is on the summary screen (409 SLOT_TAKEN).
2. **Book appointment** changes Pending to Confirmed at that moment, so from the patient's point of view the appointment is Confirmed when they confirm (FR-BOOK-04).
3. The hold ends at `createdAt + 10 minutes`. The CC-26 `Appointment` table has no `expiresAt` field and none is added. A hold expiry job runs every minute through the booking service (`expireHolds()`). It cancels Pending appointments older than 10 minutes with cancellation source SYSTEM and deletes their slot allocation.
4. Confirm and expiry are both conditional updates on `status = Pending`, so only one can succeed. The other updates 0 rows and stops without writing history, notifications or releasing the slot.
5. An expired hold is stored as Cancelled with source SYSTEM. No sixth status is added.

**Requirement alignment:** FR-BOOK-04 describes the Pending-to-Confirmed transition when the patient selects Book appointment. The 10-minute Pending hold and its expiry behaviour are described in the booking flow below. The related assumptions remain recorded in CC-11 for review.

### 3.2 UC-13 – Reschedule appointment

| Field | Description |
|---|---|
| ID | UC-13 |
| Name | Reschedule appointment |
| Primary actor | Patient |
| Other actors | ChronoCare System; Email Service |
| Description | Allows a patient to move an eligible appointment to another available slot with the same doctor. Receptionist rescheduling on behalf of a patient is handled separately through UC-35. |
| Trigger | The patient selects the reschedule option for an existing appointment. |
| Preconditions | The appointment belongs to the patient and has status Confirmed or Rescheduled. The patient is authorised to perform the operation. The proposed two-hour restriction is subject to confirmation. |
| Postconditions | On success, the appointment is moved to the new slot, retains its reference number and has status Rescheduled. The original slot becomes available. The patient and doctor are notified. On failure, the original appointment remains unchanged. |
| Includes/extends | Includes UC-29 Send notification after a successful reschedule. |
| Related requirements | CC-3 FR-RSC-01–03, FR-RSC-07, FR-BOOK-05–08 and FR-BOOK-12–13; CC-4 FR-NOT-02, FR-NOT-04 and FR-NOT-10; CC-9 O1–O3. |
| Related wireframes | `reschedule-appointment.png` |

**Main flow**

1. The patient opens their appointment list.
2. The system displays the patient's appointments.
3. The patient selects an eligible appointment.
4. The system displays the appointment details and the reschedule option.
5. The patient selects **Reschedule appointment**.
6. The system displays available slots for the same doctor.
7. The patient selects a new date and time.
8. The system validates the new slot against the booking rules.
9. The system checks that the new slot is available and that the patient has no overlapping active appointment.
10. The system secures the new slot before releasing the original slot.
11. The system updates the appointment to the new date and time and sets its status to Rescheduled.
12. The system retains the original appointment reference number, subject to confirmation of the FR-RSC-03 interpretation.
13. The system releases the original slot for other patients.
14. The system records the appointment change.
15. The system displays the updated appointment details.
16. The system triggers notifications to the patient and doctor through UC-29.

**Alternative flows**

- **3a – Appointment is not eligible:** The system informs the patient that the appointment cannot be rescheduled. Use case ends.
- **4a – Appointment is within the proposed two-hour limit:** If the two-hour restriction is approved, the system prevents online rescheduling and displays the clinic's phone number so the patient can contact the clinic. Use case ends. If the restriction is not approved, the system follows the agreed rescheduling policy.
- **6a – No available slots:** The system informs the patient that no suitable slots are currently available. Use case ends.
- **7a – Selected slot is no longer available:** The system informs the patient and displays the remaining available slots. Return to step 6.
- **8a – Selected slot is in the past or outside the doctor's consultation sessions:** The system rejects the selected slot and asks the patient to choose another. Return to step 6.
- **8b – Doctor, service or clinic is inactive:** The system rejects the selected slot and informs the patient that it is unavailable. Use case ends.
- **9a – Patient has an overlapping active appointment:** The system informs the patient of the conflict and does not change the original appointment. Use case ends.
- **10a – New slot cannot be secured:** The system informs the patient that rescheduling failed. The original appointment and its slot remain unchanged. Use case ends.
- **11a – Saving the reschedule fails:** The system rolls back the incomplete change, preserving the original appointment and slot. Use case ends.
- **16a – Notification fails:** The system records the notification failure. The successfully saved reschedule remains valid. Use case ends.

### 3.3 UC-14 – Cancel appointment

| Field | Description |
|---|---|
| ID | UC-14 |
| Name | Cancel appointment |
| Primary actor | Patient |
| Other actors | ChronoCare System; Email Service |
| Description | Allows a patient to cancel an eligible upcoming appointment. Receptionist cancellation on behalf of a patient is handled separately through UC-35. |
| Trigger | The patient selects the cancellation option for an appointment. |
| Preconditions | The appointment belongs to the patient and has status Confirmed or Rescheduled. The patient is authorised to perform the operation. The proposed two-hour restriction is subject to confirmation. |
| Postconditions | On success, the appointment has status Cancelled, the cancellation details are recorded, the slot becomes available and notifications are triggered. A cancelled appointment cannot be changed again. |
| Includes/extends | Includes UC-29 Send notification after a successful cancellation. |
| Related requirements | CC-3 FR-RSC-04–07, FR-STAT-04 and FR-BOOK-13; CC-4 FR-NOT-03, FR-NOT-04 and FR-NOT-10; CC-9 O3. |
| Related wireframes | `cancel-appointment.png` |

**Main flow**

1. The patient opens their appointment list.
2. The system displays the patient's appointments.
3. The patient selects an eligible appointment.
4. The system displays the appointment details and cancellation option.
5. The patient selects **Cancel appointment**.
6. The system displays a cancellation confirmation dialog.
7. The patient confirms the cancellation.
8. The patient optionally selects or provides a cancellation reason.
9. The system validates that the appointment is eligible for online cancellation.
10. The system changes the appointment status to Cancelled.
11. The system records who cancelled the appointment, the date, time and any supplied reason.
12. The system releases the appointment slot for other patients.
13. The system records the status change in the appointment history.
14. The system displays the cancellation result.
15. The system triggers notifications to the patient and doctor through UC-29.

**Alternative flows**

- **3a – Appointment is not eligible:** The system informs the patient that the appointment cannot be cancelled. Use case ends.
- **5a – Patient chooses to keep the appointment:** The patient selects **Keep appointment**. The system closes the confirmation dialog without changing the appointment. Use case ends.
- **6a – Patient does not confirm:** The system does not cancel the appointment. Use case ends.
- **9a – Appointment is within the proposed two-hour limit:** If the two-hour restriction is approved, the system prevents online cancellation and displays the clinic's phone number so the patient can contact the clinic. Use case ends. If the restriction is not approved, the system follows the agreed cancellation policy.
- **9b – Appointment has already been cancelled or is otherwise ineligible:** The system informs the patient that the appointment cannot be cancelled again. Use case ends.
- **10a – Saving the cancellation fails:** The system does not show a successful cancellation. The original appointment remains unchanged and the slot is not incorrectly released. Use case ends.
- **15a – Notification fails:** The system records the notification failure. The saved cancellation remains valid. Use case ends.

### 3.4 UC-17 – Manage availability

| Field | Description |
|---|---|
| ID | UC-17 |
| Name | Manage availability |
| Primary actor | Doctor |
| Other actors | ChronoCare System |
| Description | Allows a doctor to create and update their own consultation sessions, define repeating weekly availability and block unavailable dates or times. Administrator management of doctor schedules is handled separately through UC-44. |
| Trigger | The doctor opens the availability management function. |
| Preconditions | The doctor is logged in and authorised to manage their own availability. |
| Postconditions | Valid availability changes are saved and reflected in the free slots displayed to patients. Existing booked appointments are not silently moved or cancelled. |
| Related requirements | CC-3 FR-AVL-01–07; CC-2 FR-RBAC-09–10. |
| Related wireframes | `availability-calendar.png` |

**Main flow**

1. The doctor opens the availability calendar.
2. The system displays the doctor's existing consultation sessions, booked slots and blocked periods.
3. The doctor selects an option to create or update a consultation session.
4. The doctor enters the clinic, day or date, start time, end time and slot length.
5. The doctor optionally defines a repeating weekly pattern and its date range.
6. The doctor reviews the proposed availability.
7. The doctor submits the change.
8. The system validates the session details and checks for conflicts.
9. The system checks the proposed change against existing booked appointments.
10. The system saves the valid availability change.
11. The system updates the free slots displayed in search and doctor profiles.
12. The system displays the updated availability calendar.

**Alternative flows**

- **3a – Doctor chooses to block a date or time:** The doctor selects a date or time range and provides the required details. The system continues at step 7.
- **4a – Required details are missing or invalid:** The system highlights the invalid fields and asks the doctor to correct them. Return to step 4.
- **5a – Repeating pattern is invalid:** The system explains the problem with the selected pattern or date range. Return to step 5.
- **8a – Proposed session conflicts with existing availability:** The system informs the doctor of the conflict and asks them to revise the session. Return to step 4.
- **9a – Proposed change affects booked appointments:** The system lists the affected appointments and informs the doctor that booked appointments cannot be removed or blocked through this operation. The doctor must use the appropriate clinic process to handle the affected appointments. Use case ends.
- **9b – Actor is not authorised:** The system denies the operation and does not save the change. Use case ends.
- **10a – Saving the availability change fails:** The system informs the doctor that the change could not be saved and retains the previous availability. Use case ends.

**Receptionist permission note**

CC-2 FR-RBAC-08 allows receptionists to view and manage clinic appointments and schedules. However, CC-4 FR-REC-11 and assumption A10 explicitly state that receptionists may view schedules and free slots but may not create, change or block sessions or slots.

UC-17 follows the CC-4 view-only position for receptionists, the same as CC-30 (security design), which treats receptionist schedules as view only until AS-13 is decided. Administrator schedule management is represented separately by UC-44. The conflict between CC-2 and CC-4 remains unresolved and must be reviewed by the relevant requirements owners. The current design must not be treated as a final permission decision.

### 3.5 UC-18 – View doctor dashboard

| Field | Description |
|---|---|
| ID | UC-18 |
| Name | View doctor dashboard |
| Primary actor | Doctor |
| Other actors | ChronoCare System |
| Description | Allows a doctor to view today's appointments and upcoming appointments, including relevant appointment information and status. |
| Trigger | The doctor opens the dashboard after logging in. |
| Preconditions | The doctor is logged in and authorised to access their own dashboard. |
| Postconditions | The doctor sees the current appointment information available to them. No appointment data is changed. |
| Related use cases | UC-19 View appointment details may be started from the dashboard. |
| Related requirements | CC-3 FR-DOC-01, FR-DOC-02, FR-DOC-07 and FR-DOC-08. |
| Related wireframes | `doctor-dashboard.png` |

**Main flow**

1. The doctor logs in and opens the dashboard.
2. The system retrieves the doctor's appointments for the current day.
3. The system displays today's appointments in time order.
4. Each appointment displays its time, patient name, consultation type, clinic and status.
5. The system displays the number of appointments scheduled for today and the current week.
6. The system displays upcoming appointments.
7. The doctor selects a date range or clinic filter.
8. The system updates the upcoming appointment list according to the selected filters.
9. The doctor selects an appointment to view its details through UC-19.

**Alternative flows**

- **2a – No appointments are scheduled for today:** The system displays an appropriate empty-state message. The doctor may continue to view upcoming appointments. Continue at step 6.
- **6a – No upcoming appointments are available:** The system displays an appropriate empty-state message. Use case ends.
- **7a – No appointments match the selected filters:** The system informs the doctor that no matching appointments were found. Return to step 7.
- **9a – Selected appointment is unavailable:** The system informs the doctor that the appointment details cannot be displayed. Use case ends.

### 3.6 UC-19 – View appointment details

| Field | Description |
|---|---|
| ID | UC-19 |
| Name | View appointment details |
| Primary actor | Doctor |
| Other actors | ChronoCare System |
| Description | Allows a doctor to view the details and history of an appointment booked with that doctor, including relevant patient information and previous appointments with the same doctor. |
| Trigger | The doctor selects an appointment from the dashboard or appointment list. |
| Preconditions | The doctor is logged in. The appointment is associated with that doctor. |
| Postconditions | The authorised doctor can view the permitted appointment information. No appointment data is changed. |
| Related use cases | May be started from UC-18 View doctor dashboard. |
| Related requirements | CC-3 FR-DOC-03 and FR-STAT-06; CC-2 FR-RBAC-07; CC-9 SEC-DATA-03. |
| Related wireframes | `doctor-dashboard.png` (appointment details view, if represented on the screen). |

**Main flow**

1. The doctor selects an appointment.
2. The system checks that the appointment belongs to the logged-in doctor.
3. The system retrieves the appointment details.
4. The system displays the patient's name, contact number and reason for the visit.
5. The system displays the patient's previous appointments with that doctor only.
6. The system displays the appointment's current status and recorded status history.
7. The doctor reviews the appointment information.

**Alternative flows**

- **2a – Appointment belongs to another doctor:** The system denies access and does not display the patient's details. Use case ends.
- **3a – Appointment details cannot be retrieved:** The system displays an appropriate error message without exposing technical information. Use case ends.
- **5a – No previous appointments exist with this doctor:** The system displays an appropriate empty-state message. Continue at step 6.
- **6a – No status changes have been recorded beyond the current status:** The system displays the available status information. Continue at step 7.

### 3.7 UC-20 – Complete appointment

| Field | Description |
|---|---|
| ID | UC-20 |
| Name | Complete appointment |
| Primary actor | Doctor |
| Other actors | Receptionist (authorised clinic staff); ChronoCare System |
| Description | Allows a doctor or authorised receptionist to mark an appointment as Completed once its scheduled time has started, subject to any additional completion condition confirmed by the requirements owners. |
| Trigger | The doctor or authorised receptionist selects the option to complete an appointment. |
| Preconditions | The actor is logged in and authorised. The appointment exists and is accessible to the actor. |
| Postconditions | The appointment status becomes Completed. The system records the status change, including the date, time and user who performed it. |
| Related use cases | May be started from UC-18 or UC-19. |
| Related requirements | CC-3 FR-STAT-05, FR-STAT-06 and FR-DOC-04; CC-4 FR-REC-10. |
| Related wireframes | `doctor-dashboard.png` (appointment action, if represented on the screen). |

**Main flow**

1. The doctor opens an appointment.
2. The system displays the appointment details and current status.
3. The doctor selects **Complete appointment**.
4. The system checks that the appointment's scheduled time has started. The additional check that the consultation or visit has taken place is a proposed clarification pending team confirmation.
5. The system changes the appointment status to Completed.
6. The system records the status change with the date, time and user who performed it.
7. The system displays the updated appointment status.

**Alternative flows**

- **1a – Receptionist completes the appointment:** The receptionist opens the relevant appointment at their assigned clinic and selects the completion action. The system follows the same validation and status-update process from step 4, subject to the confirmed completion rules.
- **4a – Appointment time has not started:** The system prevents the appointment from being marked Completed and informs the actor that the scheduled time has not started. Use case ends.
- **4b – Consultation or visit has not taken place:** If the proposed additional condition is approved, the system prevents the appointment from being marked Completed and informs the actor that the consultation or visit must take place first. Use case ends.
- **4c – Actor is not authorised:** The system denies the operation and does not change the appointment status. Use case ends.
- **5a – Saving the status change fails:** The system informs the actor that the operation could not be completed. The appointment retains its previous status. Use case ends.
- **5b – Appointment is already Completed:** The system informs the actor that no further completion action is required. Use case ends.

**Completion-condition clarification**

CC-3 FR-STAT-05 explicitly states that only an appointment whose scheduled time has started can be marked Completed. Requiring confirmation that the consultation or visit has actually taken place is an additional proposed safeguard. The team must confirm whether this additional condition is required before it is treated as an approved business rule.

### 3.8 UC-21 – Add consultation notes

| Field | Description |
|---|---|
| ID | UC-21 |
| Name | Add consultation notes |
| Primary actor | Doctor |
| Other actors | ChronoCare System |
| Description | Allows the treating doctor to add consultation notes to an appointment after it has been marked Completed. |
| Trigger | The doctor selects the option to add consultation notes to a completed appointment. |
| Preconditions | The doctor is logged in and authorised to access the appointment as its treating doctor. The appointment has status Completed. |
| Postconditions | The consultation notes are saved and are visible only to the treating doctor, the patient and administrators where needed. Reception staff cannot view the notes. |
| Related use cases | May be started from UC-19 View appointment details or UC-20 Complete appointment. |
| Related requirements | CC-3 FR-DOC-05; CC-9 SEC-DATA-03. |
| Related wireframes | No separate consultation-notes wireframe is currently specified in the CC-76 screen list. |

**Main flow**

1. The doctor opens a completed appointment.
2. The system checks that the doctor is the treating doctor for the appointment and is authorised to access it.
3. The system displays the option to add consultation notes.
4. The doctor enters the consultation notes.
5. The doctor submits the notes.
6. The system saves the consultation notes.
7. The system confirms that the notes have been saved.

**Alternative flows**

- **2a – Appointment belongs to another doctor:** The system denies access to the appointment and its consultation information. Use case ends.
- **2b – Appointment is not Completed:** The system informs the doctor that consultation notes can only be added to a Completed appointment. Use case ends.
- **5a – Notes are invalid or cannot be submitted:** The system identifies the problem and asks the doctor to correct the information. Return to step 4.
- **6a – Saving the notes fails:** The system informs the doctor that the notes could not be saved. The system does not display an unconfirmed save as successful. Use case ends.

**Privacy note**

Consultation notes are protected information. Access must follow CC-9 SEC-DATA-03. The doctor access restriction applies to the treating doctor for the appointment, not simply any doctor with general system access. Receptionists may view appointment details needed for reception work, but must not view consultation notes. Administrator access must be limited to circumstances permitted by the relevant access-control and privacy requirements.

### 3.9 UC-22 – Update consultation information

| Field | Description |
|---|---|
| ID | UC-22 |
| Name | Update consultation information |
| Primary actor | Doctor |
| Other actors | ChronoCare System |
| Description | Allows a doctor to update their consultation description, the consultation types they offer and their consultation fees. |
| Trigger | The doctor opens the consultation information management function. |
| Preconditions | The doctor is logged in and authorised to update their own consultation information. |
| Postconditions | Valid consultation information is saved and reflected on the doctor's profile. |
| Related use cases | No mandatory related use case identified. |
| Related requirements | CC-3 FR-DOC-06. |
| Related wireframes | No separate consultation-information wireframe is currently specified in the CC-76 screen list. |

**Main flow**

1. The doctor opens their consultation information.
2. The system displays the current consultation description, consultation types and fees.
3. The doctor selects the information they want to update.
4. The doctor enters the revised consultation description, consultation types or fees.
5. The doctor reviews the changes.
6. The doctor submits the updated information.
7. The system validates the submitted information.
8. The system saves the changes.
9. The system updates the information displayed on the doctor's profile only after the changes have been saved successfully.
10. The system confirms that the information has been updated.

**Alternative flows**

- **2a – Existing consultation information cannot be retrieved:** The system informs the doctor that the information could not be loaded. Use case ends.
- **4a – Required information is missing or invalid:** The system highlights the relevant fields and asks the doctor to correct them. Return to step 4.
- **6a – Doctor cancels the update:** The system discards the unsaved changes and retains the existing consultation information. Use case ends.
- **8a – Saving the changes fails:** The system informs the doctor that the update could not be saved and retains the previous information. Use case ends.

## 4. Requirement coverage table

The following table maps the CC-3 booking requirement groups to the use cases in this document. Requirements that are optional or belong to another feature are identified separately rather than being presented as implemented by these use cases.

| Requirement | Covered by | Coverage |
|---|---|---|
| FR-BOOK-01 | UC-12 | Patient selects a free slot and must meet the login and email-verification requirements. |
| FR-BOOK-02 | UC-12 | Booking summary displays doctor, specialisation, clinic, date, time, consultation type and fee. |
| FR-BOOK-03 | UC-12 | Optional reason for visit, up to 500 characters. |
| FR-BOOK-04 | UC-12 | Book appointment changes Pending to Confirmed within the 10-minute hold and shows the unique reference on the confirmation screen (A1). |
| FR-BOOK-05 | UC-12, UC-13 | Server-side prevention of double booking and validation of new slots during rescheduling. |
| FR-BOOK-06 | UC-12, UC-13 | Past or already-started slots are rejected. |
| FR-BOOK-07 | UC-12, UC-13 | Overlapping active appointments for the same patient are rejected. |
| FR-BOOK-08 | UC-12, UC-13 | Deactivated doctors, services and clinics cannot be used for booking or rescheduling. |
| FR-BOOK-09 | UC-12 | Booking confirmation notification is triggered through UC-29. |
| FR-BOOK-10 | Outside current scope | Optional calendar-file download; not included in the current CC-76 use-case set. |
| FR-BOOK-11 | Outside current scope | Optional online payment; payment handling is not included in the current CC-76 booking flow. |
| FR-BOOK-12 | UC-12, UC-13 | Slots outside consultation sessions or within blocked periods are rejected. |
| FR-BOOK-13 | UC-12, UC-13, UC-14 | Failed booking changes must not leave half-finished records or be presented as successful. |
| FR-STAT-01 | UC-12, UC-13, UC-14, UC-20 | Appointment status is one of Pending, Confirmed, Rescheduled, Cancelled or Completed. |
| FR-STAT-02 | UC-12 | Pending hold of 10 minutes from createdAt; the expiry job frees the slot (alternative flow 6b). |
| FR-STAT-03 | UC-12, UC-13 | Confirmed means booking is complete; Rescheduled means the appointment has moved and is still going ahead. |
| FR-STAT-04 | UC-14 | Cancellation records the cancelling actor and any supplied reason. |
| FR-STAT-05 | UC-20 | Doctor or authorised reception staff can mark an appointment Completed after its scheduled time has started. The additional visit-taken-place condition is proposed and pending confirmation. |
| FR-STAT-06 | UC-13, UC-14, UC-20; displayed in UC-19 | UC-13, UC-14 and UC-20 record status changes with date, time and responsible user. UC-19 displays the available current status and recorded status history. |
| FR-STAT-07 | Outside current use-case set | Patient dashboard status display belongs to the patient-dashboard feature, not the doctor booking use cases. |
| FR-RSC-01 | UC-13 | Rescheduling of an eligible appointment. The same-doctor condition and two-hour restriction remain subject to confirmation against the approved requirement wording. |
| FR-RSC-02 | UC-13 | Rescheduling applies booking validation rules and secures the new slot before releasing the old one. |
| FR-RSC-03 | UC-13 | Original slot is released. Retention of the original appointment reference is based on the current interpretation and requires confirmation. |
| FR-RSC-04 | UC-14 | Patient can cancel an eligible upcoming appointment after confirmation and may provide a reason. The two-hour restriction is pending confirmation. |
| FR-RSC-05 | UC-14 | Cancelled appointment slot is released for other patients. |
| FR-RSC-06 | UC-13, UC-14 | The proposed online restriction inside the two-hour limit is pending confirmation. |
| FR-RSC-07 | UC-13, UC-14 | Reschedule and cancellation notifications are triggered through UC-29. |
| FR-AVL-01 | UC-17 | Doctor creates and updates their own consultation sessions. |
| FR-AVL-02 | UC-17 | Doctor defines repeating weekly session patterns. |
| FR-AVL-03 | UC-17 | Doctor blocks unavailable dates or time ranges. |
| FR-AVL-04 | UC-17 | Proposed availability changes are checked against booked appointments. |
| FR-AVL-05 | UC-17 | Availability changes update free slots in search and doctor profiles. |
| FR-AVL-06 | UC-17 | Doctor views sessions in a calendar with booked, free and blocked slots distinguished. |
| FR-AVL-07 | UC-17 | Availability editing is restricted to authorised actors; the receptionist schedule-edit conflict is recorded in the design note. |
| FR-DOC-01 | UC-18 | Doctor views today's appointments in time order with the required details. |
| FR-DOC-02 | UC-18 | Doctor views upcoming appointments filtered by date range and clinic. |
| FR-DOC-03 | UC-19 | Doctor views permitted patient details and previous appointments with that doctor only. |
| FR-DOC-04 | UC-20 | Doctor can mark an appointment Completed. |
| FR-DOC-05 | UC-21 | Treating doctor adds notes to a Completed appointment with the required privacy restrictions. |
| FR-DOC-06 | UC-22 | Doctor updates consultation description, types and fees. |
| FR-DOC-07 | UC-18 | Dashboard displays appointment counts for today and the week. |
| FR-DOC-08 | UC-18 | Cancelled and rescheduled appointments are clearly distinguished and not shown as active bookings. |

## 5. Shared business rules

The following rules reflect the current design interpretation of the requirements. Rules identified as proposed or pending must not be treated as approved until the relevant decision is confirmed.

| ID | Business rule |
|---|---|
| BR-01 | An appointment has exactly one status: Pending, Confirmed, Rescheduled, Cancelled or Completed. |
| BR-02 | Pending is used only while the patient is on the booking summary. The hold ends at createdAt + 10 minutes; an expired hold becomes Cancelled with source SYSTEM. |
| BR-03 | A Confirmed appointment is a completed booking. Confirm and expiry are conditional updates on status Pending, so only one of them can succeed. |
| BR-04 | A Rescheduled appointment has been moved to a new time and remains active. |
| BR-05 | A Cancelled appointment cannot be changed again. |
| BR-06 | **Proposed clarification:** An appointment can only be marked Completed after its scheduled time has started and the consultation or visit has taken place. The requirement explicitly states the scheduled-time condition; the additional visit condition requires confirmation. |
| BR-07 | A patient cannot book a slot that has started or is in the past. |
| BR-08 | A patient cannot have overlapping active appointments. |
| BR-09 | A slot cannot be allocated to more than one appointment. |
| BR-10 | A failed notification must not reverse a successfully saved booking, reschedule or cancellation. |
| BR-11 | A failed booking change must not leave a half-finished appointment or slot allocation. |
| BR-12 | A reschedule must secure the new slot before releasing the original slot. |
| BR-13 | Rescheduling and cancellation release the original slot for other patients. |
| BR-14 | A rescheduled appointment retains its original reference number, based on the current interpretation of FR-RSC-03. This interpretation requires confirmation. |
| BR-15 | Doctors may view patient details only for appointments booked with them, subject to the applicable role and access restrictions. |
| BR-16 | Consultation notes are restricted to the treating doctor, the patient and administrators where needed. Receptionists must not see consultation notes. |
| BR-17 | **Design rule requiring source confirmation:** A change to doctor availability must not silently move or cancel an existing booked appointment. Affected appointments must be identified and handled through an appropriate process. |
| BR-18 | Consultation information updates must be validated and saved successfully before the updated information is displayed as current. |

## 6. Assumptions and decisions requiring review

| ID | Assumption or decision | Current treatment |
|---|---|---|
| A1 | Pending hold versus immediate confirmation | The design retains the 10-minute Pending hold. Selecting Book appointment changes Pending to Confirmed. CC-11 AS-17 and AS-33 remain Open pending review. |
| A2 | Two-hour reschedule and cancellation limit | The current narratives provisionally use a two-hour restriction. Its status as an approved requirement must be verified with the CC-3 requirement owner before it is treated as mandatory. |
| A3 | Receptionist schedule permissions | CC-4 FR-REC-11 and A10 specify view-only access, while CC-2 FR-RBAC-08 permits schedule management. The current working design follows the CC-4 view-only position pending review. |
| A4 | Online payment | FR-BOOK-11 identifies online payment as optional. Payment handling is outside the current CC-76 booking flow. Payment at the clinic should only be treated as the agreed process if confirmed by the relevant requirements owner. |
| A5 | Same-doctor rescheduling | The current design assumes that a rescheduled appointment must use another free slot belonging to the same doctor. Confirm this against the approved requirement wording. |
| A6 | Video consultation link | The video consultation link is provided by the clinic according to the existing assumption. This is not expanded into a separate CC-76 use case. |
| A7 | Slot length | The current design assumes that appointment slot length follows the doctor's configured consultation session. Confirm this against the availability requirements and database design. |
| A8 | UC-20 visit-taken-place condition | FR-STAT-05 explicitly requires the scheduled appointment time to have started. The additional requirement to verify that the consultation or visit has taken place is a proposed clarification requiring team confirmation. |
| A9 | Appointment reference retention | The current design retains the original reference number after rescheduling, based on the current interpretation of FR-RSC-03. Confirm that this matches the approved requirement and database design. |
| A10 | Availability changes affecting booked appointments | The working design prevents availability changes from silently moving or cancelling existing booked appointments. Confirm the handling process with the requirements and administration design owners. |

**Requirements conflicts requiring review**

**Booking confirmation**

- CC-3 FR-BOOK-04 specifies that the appointment changes from Pending to Confirmed when the patient selects Book appointment.
- CC-3 FR-STAT-02 describes a Pending appointment and a temporary slot hold lasting up to 10 minutes.
- The 10-minute Pending hold prevents another patient from taking the slot while the first patient reviews the booking summary. FR-BOOK-04 now describes the subsequent Pending-to-Confirmed transition.
- The narrative, sequence diagram and CC-26 data model agree (createdAt + 10 minutes, no new field). The wording in CC-3 FR-BOOK-04 now reflects this flow.

**Receptionist schedule permissions**

- CC-2 FR-RBAC-08 and its permission matrix permit receptionists to manage schedules at assigned clinics.
- CC-4 FR-REC-11 and assumption A10 propose view-only schedule access for receptionists.
- The current working design follows the view-only interpretation, but the conflict remains unresolved.
- The team must agree on one permission model and update the conflicting requirements consistently.

**Two-hour rescheduling and cancellation restriction**

- The current narratives use a two-hour restriction for online rescheduling and cancellation.
- The earlier requirements review identified this restriction as an assumption requiring confirmation.
- The relevant requirement owners must confirm whether the restriction is mandatory, optional or subject to a different policy before it is treated as an approved rule.

**Appointment completion**

- CC-3 FR-STAT-05 states that an appointment can only be marked Completed after its scheduled time has started.
- Requiring the consultation or visit to have taken place is an additional proposed clarification.
- The team must confirm whether this additional condition is required and update the requirement wording if approved.

**Receptionist appointment operations**

- CC-4 FR-REC-07 and FR-REC-08 cover receptionist rescheduling and cancellation on behalf of patients.
- CC-3 FR-STAT-05 and CC-4 FR-REC-10 cover receptionist completion of appointments under the stated conditions.
- Receptionist booking is represented separately through UC-34.
- These operations should be enforced through receptionist-specific permissions and workflows rather than being added to patient self-service use cases without corresponding CC-13 diagram changes.

## 7. Design artefacts

**Booking sequence diagram:** `docs/design/use-cases/booking-sequence.drawio` (source) and `booking-sequence.png` (image).

It shows UC-12 with the Pending hold:

- `requireAuth`, `requireRole(PATIENT)` and the email-verified check (403 EMAIL_NOT_VERIFIED, CC-30 4.3, SEC-ID-01).
- The hold: Appointment (Pending) + SlotAllocation + status history in one transaction.
- A second patient trying the same slot: the UNIQUE `timeSlotId` makes the insert fail and they get 409.
- **alt** confirm in time: conditional update Pending → Confirmed, then notifications saved, commit, and emails sent after the commit.
- **alt** time runs out: the React countdown reaches 0, and the hold expiry job calls the booking service (`expireHolds()`), which cancels the hold and frees the slot.
- The CC-25 layers: React → Express API (routes + controllers) → booking service → MySQL (Prisma). Nothing skips the service.

**Booking wireframes:** `docs/design/wireframes/booking/booking-wireframes.drawio`, made from the CC-77 template with one page per screen, plus one PNG per screen. Each screen is drawn at Low, Mid and High fidelity, for mobile 360 px and desktop 1280 px.

| Screen | PNG | Use case |
|---|---|---|
| Booking summary | `booking-summary.png` | UC-12 |
| Booking confirmation | `booking-confirmation.png` | UC-12 |
| Reschedule appointment | `reschedule-appointment.png` | UC-13 |
| Cancel appointment | `cancel-appointment.png` | UC-14 |
| Doctor dashboard | `doctor-dashboard.png` | UC-18 (opens UC-19 to UC-21) |
| Availability calendar | `availability-calendar.png` | UC-17 |

UC-19 to UC-22 start from the doctor dashboard and reuse its layout. They have no separate screen in CC-76.

## 8. Related documents

| Document | Relationship |
|---|---|
| CC-2 Authentication and authorisation requirements | Defines roles and access permissions. |
| CC-3 Booking requirements | Defines booking, status, rescheduling, cancellation, availability and doctor-dashboard requirements. |
| CC-4 Support and notifications requirements | Defines receptionist operations and notification requirements. |
| CC-6 Administration requirements | Defines administrator schedule management and deactivation handling. |
| CC-9 Hidden security requirements | Defines email verification, access restrictions, privacy and implicit booking rules. |
| CC-10 Non-functional requirements | Defines system-wide non-functional constraints. |
| CC-13 Use-case diagram | Source of the use-case IDs and names used in this document. |
| CC-16 Requirements change review | Potential location for recording the booking-status conflict resolution, subject to confirmation of the team's change-control process. |
| CC-26 Database design | Defines the appointment data model. |
| CC-81 Support and notification design | Defines notification behaviour referenced by these use cases (UC-29). |
| CC-30 Security design | Defines security and access-control design constraints. |

## 9. Document status

**Status:** Draft – design review.

This document records the current design interpretation of the CC-3 and related requirements. It does not independently amend approved requirement documents. Conflicts and assumptions are retained for review rather than treated as resolved decisions.

The following items require coordination with the relevant ticket owners:

1. Confirm the 10-minute Pending hold and expiry behaviour with the CC-16 reviewer; CC-11 AS-17 and AS-33 remain Open until that review is recorded.
2. Confirm the receptionist schedule permission conflict between CC-2 FR-RBAC-08 and CC-4 FR-REC-11/A10.
3. Pending hold uses createdAt + 10 minutes, so no CC-26 change is needed.
4. Confirm whether the two-hour rescheduling and cancellation restriction is an approved requirement.
5. Confirm the additional consultation-or-visit-taken-place condition for UC-20.
6. Confirm whether FR-RSC-03 requires retention of the original appointment reference number.
7. Confirm that the use-case coverage and names remain aligned with the final CC-13 version.
8. Confirm the sequence diagram and wireframe coverage, including whether separate UC-21 and UC-22 wireframes are required.