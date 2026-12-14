# Support, notifications and reception: use case narratives (CC-81)

| Item | Value |
| --- | --- |
| Jira ticket | CC-81 Support and notification use case narratives, sequence diagram and wireframes |
| Owner | Chamathka |
| Reviewer | Ruksha |
| Use cases | UC-23 Submit support request, UC-25 Respond to support request, UC-27 Receive notifications, UC-29 Create reception booking (CC-13 use case diagram, "Support" and "Appointments" pages) |
| Requirements | CC-4 FR-SUP-01 to 15, FR-NOT-01 to 13, FR-REC-01 to 15 |
| Template | `docs/design/templates/use-case-narrative-template.md` (CC-77) |
| Wireframes | `docs/design/wireframes/support/` (Low, Mid and High fidelity, mobile and desktop) |
| Sequence diagram | `support-sequence.png` (source `support-sequence.drawio`), section 5 |

Actors follow the CC-13 diagram: **Patient**, **Receptionist**, **Administrator** and the **Email Service** (outside system). Names, references and dates in the examples are fictional sample data. The related use cases UC-24 View support requests, UC-26 Manage support requests, UC-28 Send email notification and UC-30 to UC-32 (reception) are covered inside these four narratives where they meet them.

---

## 1. UC-23 Submit support request

| Field | Value |
| --- | --- |
| ID | UC-23 |
| Name | Submit support request |
| Primary actor | Patient |
| Other actors | Receptionist or Administrator (receive the request), Email Service |
| Description | A logged-in patient sends the clinic an inquiry, complaint, feedback or appointment request and gets a reference number to follow it up. |
| Trigger | The patient selects **Contact support** in the menu, on the help page, or **Ask about this appointment** on one of their appointments. |
| Preconditions | 1. The patient is logged in (AS-27). <br> 2. The patient's account is active. |
| Postconditions | 1. A support request is saved with a unique reference, status **Open** and the patient as its owner (FR-SUP-02). <br> 2. It is routed to the reception staff of the linked clinic, or to the administrators if no clinic is linked (FR-SUP-06). <br> 3. The routed staff get an in-app notification (FR-NOT-07). <br> 4. The action is recorded in the audit log (FR-SUP-15). |
| Includes / extends | None |
| Related requirements | CC-4 FR-SUP-01 to 03, 05, 06, 09, 15, FR-NOT-07; CC-9 SEC-IN-01; CC-2 FR-RBAC-06 |
| Related wireframes | `support-request-form.png`, `support-requests.png` |

**Main flow**

1. Patient opens **Contact support**.
2. System shows the support form: request type (Inquiry, Complaint, Feedback, Appointment request), clinic (optional), related appointment (optional, only the patient's own appointments), subject and description. It shows a note: "Please do not include medical details. File uploads are not available" (AS-26, CC-9 PRV-06).
3. Patient chooses the type, fills in the subject and the description, and optionally chooses a clinic or one of their appointments.
4. Patient selects **Send request**.
5. System checks the request: the type is one of the four, the subject (1 to 200 characters) and the description are not empty and within their maximum length, and a linked appointment belongs to this patient (FR-SUP-03, FR-SUP-09, SEC-IN-01).
6. System saves the request with a new reference (for example `SR-2026-00042`), status **Open**, the date and time, and the clinic of the linked appointment or the chosen clinic.
7. System routes the request: to the receptionists of that clinic, or to the administrators when there is no clinic (FR-SUP-06), creates an in-app notification for them (FR-NOT-07) and records the action in the audit log (FR-SUP-15).
8. System shows "Request sent. Your reference is SR-2026-00042" and opens the request in **My support requests**, where the status is shown (FR-SUP-04, FR-SUP-05).
9. Use case ends.

**Alternative flows**

- **1a. Patient opens the form from an appointment**
  1. System fills in the related appointment and its clinic, and sets the type to **Appointment request**.
  2. Return to step 3.
- **1b. Patient is not logged in**
  1. System asks the patient to log in first and returns them to the form afterwards (AS-27).
  2. Return to step 2.
- **5a. A field is missing or too long**
  1. System shows a message next to each field saying how to fix it (NFR-USE-02) and keeps what the patient typed.
  2. Return to step 3.
- **5b. The chosen appointment is not the patient's own**
  1. System refuses the request with "We couldn't find that appointment" and saves nothing (FR-RBAC-06).
  2. Return to step 3.
- **7a. The staff notification cannot be created**
  1. System still keeps the saved request and records the failure (FR-NOT-10).
  2. Continue at step 8.

---

## 2. UC-25 Respond to support request

| Field | Value |
| --- | --- |
| ID | UC-25 |
| Name | Respond to support request |
| Primary actor | Receptionist (or Administrator) |
| Other actors | Patient (receives the reply), Email Service |
| Description | Clinic staff read a patient's request, reply in the conversation and change its status, and the patient is told. |
| Trigger | The receptionist opens **Support requests** from the reception dashboard (FR-REC-01) or from a "New support request" notification. |
| Preconditions | 1. The receptionist is logged in. <br> 2. The request belongs to one of the receptionist's assigned clinics, or the user is an administrator (FR-SUP-06). <br> 3. The request is not **Closed**. |
| Postconditions | 1. The reply is saved in the conversation in date order (FR-SUP-08). <br> 2. The status is updated if the staff member changed it (FR-SUP-04, FR-SUP-07). <br> 3. The patient gets an in-app notification (FR-NOT-06). <br> 4. Who replied and who changed the status, and when, is recorded (FR-SUP-15). |
| Includes / extends | None |
| Related requirements | CC-4 FR-SUP-04, 06 to 08, 10, 13, 15, FR-NOT-06, FR-NOT-09, FR-REC-12, FR-REC-14; CC-2 FR-RBAC-08 |
| Related wireframes | `support-requests.png` |

**Main flow**

1. Receptionist opens **Support requests**.
2. System lists the requests of the receptionist's assigned clinic(s), newest first, with reference, type, subject, patient name, status and date. Administrators see all requests (FR-SUP-06).
3. Receptionist filters the list by status and type if needed (FR-SUP-06) and opens a request.
4. System shows the request details and the whole conversation in date order (FR-SUP-08). It shows only the patient details needed for reception work (FR-REC-14).
5. Receptionist types a reply and, if needed, changes the status, for example from **Open** to **In Progress** or **Resolved**.
6. Receptionist selects **Send reply**.
7. System checks that the reply is not empty and within its maximum length, and that the status change is allowed (Open → In Progress → Resolved → Closed).
8. System saves the reply and the new status, records who did it and when (FR-SUP-15), and sets the resolved date when the status becomes **Resolved** (FR-SUP-10).
9. System creates an in-app notification for the patient: "The clinic replied to your request SR-2026-00042" (FR-NOT-06, FR-NOT-09).
10. System shows the updated conversation and status.
11. Use case ends.

**Alternative flows**

- **2a. The receptionist has no assigned clinic**
  1. System shows "You are not assigned to a clinic yet. Ask an administrator" and an empty list.
  2. Use case ends.
- **3a. The request belongs to another clinic** (for example, opened from an old link)
  1. System shows "Request not found" and does not show any detail (CC-30: 404 instead of 403).
  2. Use case ends.
- **5a. Receptionist escalates the request** (FR-SUP-13, Could)
  1. Receptionist selects **Escalate to administrator** and adds a short reason.
  2. System records the escalation and moves the request into the administrators' list.
  3. Use case ends.
- **7a. The reply is empty or too long**
  1. System shows a message next to the reply box.
  2. Return to step 5.
- **7b. The request was closed meanwhile** (for example, 7 days after Resolved, FR-SUP-10)
  1. System shows "This request is closed, so no more replies can be added".
  2. Use case ends.
- **9a. The notification cannot be created**
  1. System keeps the saved reply and records the failure (FR-NOT-10).
  2. Continue at step 10.
- **11a. The patient replies** (FR-SUP-08)
  1. The patient opens the request in **My support requests**, types a reply and selects **Send reply**.
  2. System saves it in the same conversation and notifies the receptionists of the clinic. If the request was **Resolved** less than 7 days ago, the patient can select **Reopen request** and the status goes back to **Open** (FR-SUP-10).

---

## 3. UC-27 Receive notifications

| Field | Value |
| --- | --- |
| ID | UC-27 |
| Name | Receive notifications |
| Primary actor | Patient (also Doctor, Receptionist, Administrator) |
| Other actors | Email Service |
| Description | The user sees in-app notifications about their appointments and support requests, with an unread count, and marks them as read. Email copies are sent for appointment events. |
| Trigger | An event creates a notification (booking, reschedule, cancellation, reminder, support reply or status change), or the user opens the notifications list. |
| Preconditions | 1. The user is logged in to see the list. <br> 2. For email copies: the user's email is verified and email copies are turned on (FR-NOT-11, FR-NOT-13). |
| Postconditions | 1. Each notification is stored for its user with its status (Pending, Sent, Failed or Read). <br> 2. Notifications the user opened are marked **Read** and the unread count goes down (FR-NOT-09). |
| Includes / extends | UC-28 Send email notification extends UC-12, UC-13 and UC-14 (CC-13 diagram); this use case shows how the user receives them. |
| Related requirements | CC-4 FR-NOT-01 to 13; CC-9 PRV-06; CC-10 NFR-AVL-04 |
| Related wireframes | `notifications.png` |

**Main flow**

1. An event happens, for example a receptionist replies to the patient's support request (UC-25) or an appointment is booked (UC-12).
2. System creates an in-app notification for each user who must be told, with a short title and message. The message holds only the date, time, clinic, doctor and reference, never medical details (FR-NOT-12).
3. For appointment events, system also sends an email copy to the verified address through the Email Service, if the user has email copies turned on (FR-NOT-11, FR-NOT-13).
4. The header shows a bell with the number of unread notifications on every page (FR-NOT-09).
5. User selects the bell.
6. System shows the notifications list, newest first, with unread ones highlighted, and the filters **All** and **Unread**.
7. User selects a notification.
8. System marks it as **Read**, lowers the unread count and opens the related appointment or support request.
9. Use case ends.

**Alternative flows**

- **3a. The email cannot be sent**
  1. System records the email as **Failed** and carries on. The in-app notification and the appointment or reply stay saved (FR-NOT-10, NFR-AVL-04).
  2. Continue at step 4.
- **3b. The user turned email copies off** (FR-NOT-13)
  1. System sends no email. In-app notifications for bookings, changes and cancellations are always created.
  2. Continue at step 4.
- **6a. The user has no notifications**
  1. System shows "You have no notifications yet".
  2. Use case ends.
- **6b. User selects Mark all as read**
  1. System marks all the user's notifications as **Read** and sets the count to 0.
  2. Return to step 6.
- **8a. The related item is no longer available** (for example, a cancelled appointment)
  1. System still marks the notification as **Read** and shows the item's current state, for example "Cancelled".
  2. Use case ends.

---

## 4. UC-29 Create reception booking

| Field | Value |
| --- | --- |
| ID | UC-29 |
| Name | Create reception booking |
| Primary actor | Receptionist |
| Other actors | Patient (by phone or at the desk), Email Service |
| Description | A receptionist books an appointment at their clinic for a registered patient, using the same availability and booking rules as patient booking. |
| Trigger | A patient phones or walks in and asks for an appointment, and the receptionist selects **Book for a patient** on the reception day view. |
| Preconditions | 1. The receptionist is logged in and assigned to at least one clinic (FR-REC-01). <br> 2. The patient is registered (AS-22); a walk-in with no account is registered first (FR-REC-06). |
| Postconditions | 1. A **Confirmed** appointment is saved for the patient at the receptionist's clinic, with its slot allocation (FR-REC-04, FR-BOOK-05). <br> 2. The patient and the doctor are notified (FR-NOT-01, FR-NOT-04). <br> 3. The booking is recorded with the receptionist's user, date and time (FR-REC-15). |
| Includes / extends | Includes UC-15 Check availability (CC-13 diagram). Uses UC-31 Find patient record and UC-32 View reception schedule. |
| Related requirements | CC-4 FR-REC-01 to 05, 11, 14, 15, FR-NOT-01, FR-NOT-04; CC-3 FR-BOOK-05 to 08; CC-2 FR-RBAC-08 |
| Related wireframes | `reception-day-view.png` |

**Main flow**

1. Receptionist opens the reception day view.
2. System shows today's appointments at the receptionist's clinic(s), by time, with doctor, patient, status and arrival indicator, and the number of open support requests (FR-REC-01, FR-REC-02).
3. Receptionist selects **Book for a patient**.
4. Receptionist searches for the patient by name, phone number, appointment reference or NIC/passport number (UC-31, FR-REC-03).
5. System shows the matching registered patients with only the details needed to tell them apart (FR-REC-14).
6. Receptionist selects the patient.
7. Receptionist chooses the doctor, service and consultation type at their clinic.
8. System shows the doctor's free time slots at that clinic (UC-15 Check availability, FR-REC-11). Booked, blocked and past slots are not shown.
9. Receptionist selects a slot and selects **Book appointment**.
10. System applies the same booking rules as patient booking: the slot is free and in the future, it belongs to an active session at the receptionist's clinic, and the patient has no overlapping appointment (FR-BOOK-05 to 08, FR-REC-05).
11. System saves the appointment as **Confirmed** with its slot allocation in one transaction and records the receptionist as the person who booked it (FR-REC-15).
12. System notifies the patient and the doctor in the app, and sends the patient a confirmation email after the save (FR-NOT-01, FR-NOT-04, FR-NOT-11).
13. System shows the confirmation with the appointment reference, and the new appointment appears on the day view.
14. Use case ends.

**Alternative flows**

- **5a. No patient matches**
  1. System shows "No patient found" and the option **Register walk-in patient** (FR-REC-06).
  2. Receptionist registers the patient; the patient gets a one-time email link to set their password (AS-22).
  3. Return to step 6.
- **8a. The doctor has no free slots on the chosen dates**
  1. System shows "No free times" and lets the receptionist choose other dates or another doctor.
  2. Return to step 7.
- **10a. The slot was taken meanwhile** (FR-REC-05)
  1. System saves nothing and shows "This time was just taken. Choose another time" with the free slots updated.
  2. Return to step 8.
- **10b. The patient already has an appointment at that time**
  1. System saves nothing and shows the clash.
  2. Return to step 8.
- **10c. The doctor, service or clinic is not active, or the clinic is not the receptionist's** (FR-RBAC-08)
  1. System refuses the booking and saves nothing.
  2. Use case ends.
- **12a. A notification or the email fails**
  1. System keeps the booking and records the failure (FR-NOT-10).
  2. Continue at step 13.

**Notes**

- A booking made by a receptionist is **Confirmed** straight away. The 10-minute **Pending** hold (CC-76) is for patients completing a booking online; the receptionist books in one step while the patient is on the phone or at the desk.
- Receptionists can **view** doctors' schedules but cannot create, change or block sessions (FR-REC-11, AS-13, CC-30).

---

## 5. Sequence diagram: support request, staff reply and notification

![Support request sequence diagram](support-sequence.png)

*Source: `support-sequence.drawio`.*

The diagram follows UC-23 and UC-25 through the CC-25 layers: the React app, the Express API (routes, `requireAuth`, `requireRole`, controller), the Support service, the Notification service and MySQL (through Prisma).

- The patient's request and the reply are each saved in **one transaction** together with the audit row, so a request is never saved without its record (FR-SUP-15).
- The receptionist's access is checked against their assigned clinics before anything is shown (FR-SUP-06). A request from another clinic answers **404**, so its existence is not revealed (CC-30).
- Notifications are created **after** the save. If a notification fails, it is recorded as **Failed** and the request or reply stays saved (FR-NOT-10).

---

## 6. Wireframes

All screens follow the CC-77 style guide and section 8 of it: Low, Mid and High fidelity, each for mobile (360 px) and desktop (1280 px). The draw.io source has one page per screen.

| Screen | File | Use cases |
| --- | --- | --- |
| Support request form | `wireframes/support/support-request-form.png` | UC-23 |
| Support requests list and conversation | `wireframes/support/support-requests.png` | UC-23, UC-24, UC-25 |
| Notifications list | `wireframes/support/notifications.png` | UC-27 |
| Reception day view | `wireframes/support/reception-day-view.png` | UC-29, UC-30, UC-32 |

Source: `wireframes/support/support-wireframes.drawio`.

Support request statuses reuse the CC-77 badge colours (section 5.4): **Open** blue, **In Progress** amber, **Resolved** green, **Closed** grey. The word is always shown, never colour only. CC-77 should add these four to its badge table.

---

## 7. Requirement coverage

| Requirement | Covered by |
| --- | --- |
| FR-SUP-01, 02, 03, 09 | UC-23 |
| FR-SUP-04, 05 | UC-23, UC-25 |
| FR-SUP-06, 07, 08 | UC-25 |
| FR-SUP-10 | UC-25 (11a, 7b) |
| FR-SUP-11 | Not in this ticket: the feedback invitation after a Completed appointment is designed with the appointment screens |
| FR-SUP-12, 14 | Not in this ticket: the public help page and FAQ management (Should/Could) are designed separately |
| FR-SUP-13 | UC-25 (5a) |
| FR-SUP-15 | UC-23, UC-25 |
| FR-NOT-01 to 05, 08, 11 to 13 | UC-27 (and the booking use cases UC-12 to UC-14 in CC-76) |
| FR-NOT-06, 07 | UC-25, UC-23 |
| FR-NOT-09, 10 | UC-27 |
| FR-REC-01 to 05, 11, 14, 15 | UC-29 |
| FR-REC-06 | UC-29 (5a) |
| FR-REC-07 to 10, 13 | Reception day view wireframe (reschedule, cancel, arrived, completed, print); a separate narrative for UC-30 Manage reception bookings is still to be written |
| FR-REC-12 | UC-25 |
