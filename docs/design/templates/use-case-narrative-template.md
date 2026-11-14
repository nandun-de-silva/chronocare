# Use Case Narrative Template

Copy the blank template below for each use case. Use the **exact ID and name** from the CC-13 use case diagram (`docs/design/use-case-diagram.drawio`). A filled-in example (UC-12 Book appointment) follows the template.

## How to fill it in

| Field | What to write |
| --- | --- |
| ID and name | From the CC-13 diagram, e.g. `UC-12 Book appointment` |
| Primary actor | The actor who starts the use case |
| Other actors | Other actors or systems involved, e.g. Email Service |
| Description | One or two sentences: what the actor achieves |
| Trigger | What starts the use case |
| Preconditions | What must already be true before it starts |
| Main flow | Numbered steps of the normal, successful path. Alternate between actor and system ("Patient selects…", "System shows…") |
| Alternative flows | What happens when something is different or goes wrong. Number them after the main-flow step where they start: `3a`, `3b`, `5a` |
| Postconditions | What is true after the main flow finishes successfully |
| Includes / extends | The «include» and «extend» links shown on the diagram |
| Related requirements | The FR, NFR, SEC IDs from CC-2 to CC-11 that this use case covers |
| Related wireframes | The wireframe screens for this use case |

Rules:

- One action per step. Write in the present tense: "System checks…", not "System will check…".
- Describe **what** happens, not how it is coded (no "sends a POST request").
- Every alternative flow ends with where it goes next: "Use case ends" or "Return to step 4".
- Use the words from the style guide (section 6): "Book appointment", "Cancel appointment", "Log in".

---

## Blank template

```markdown
### UC-XX Use case name

| Field | Value |
| --- | --- |
| ID | UC-XX |
| Name | |
| Primary actor | |
| Other actors | |
| Description | |
| Trigger | |
| Preconditions | 1. <br> 2. |
| Postconditions | 1. <br> 2. |
| Includes / extends | |
| Related requirements | |
| Related wireframes | |

**Main flow**

1. Actor …
2. System …
3. …

**Alternative flows**

- **2a. <condition>**
  1. System …
  2. Return to step 2. / Use case ends.
```

---

## Example: UC-12 Book appointment

### UC-12 Book appointment

| Field | Value |
| --- | --- |
| ID | UC-12 |
| Name | Book appointment |
| Primary actor | Patient |
| Other actors | Email Service (through UC-29 Send notification) |
| Description | A patient books a free time slot with a doctor and receives a confirmed appointment with a reference number. |
| Trigger | The patient selects a free time slot on a doctor's profile. |
| Preconditions | 1. The patient is logged in. <br> 2. The patient's email address is verified (CC-9 SEC-ID-01). <br> 3. The doctor, service and clinic are active. |
| Postconditions | 1. A new appointment exists with status **Confirmed** and a unique reference number. <br> 2. The time slot is no longer free for other patients. <br> 3. A booking confirmation notification is sent to the patient. |
| Includes / extends | «include» UC-29 Send notification |
| Related requirements | CC-3 FR-BOOK-01 to 09, 12, 13; FR-STAT-01 to 03; CC-5 FR-DPROF-07; CC-4 FR-NOT-01; CC-10 NFR-USE-01 to 03 |
| Related wireframes | Doctor profile, Booking summary, Booking confirmation |

**Main flow**

1. Patient opens a doctor's profile and selects a free time slot.
2. System holds the slot for the patient for up to 10 minutes (status **Pending**).
3. System shows a booking summary: doctor, specialisation, clinic, date, time, consultation type and fee.
4. Patient optionally enters a reason for the visit (up to 500 characters).
5. Patient selects **Book appointment**.
6. System checks that the slot is still free, is in the future, does not overlap another active appointment of the patient, and is inside the doctor's sessions.
7. System saves the appointment with status **Confirmed** and a unique reference number.
8. System shows the confirmation screen with the reference number and appointment details.
9. System sends the booking confirmation (include UC-29 Send notification).
10. Use case ends.

**Alternative flows**

- **1a. Patient is not logged in**
  1. System asks the patient to log in or register (CC-5 FR-DPROF-07).
  2. After logging in, return to step 2.
- **1b. Patient's email address is not verified**
  1. System explains that the email address must be verified before booking, using the link sent after registration (CC-9 SEC-ID-01).
  2. Use case ends.
- **5a. Patient does not confirm within 10 minutes**
  1. System releases the held slot (FR-STAT-02).
  2. System tells the patient the hold has ended and asks them to choose a time again.
  3. Use case ends.
- **5b. Patient selects Back**
  1. System releases the held slot.
  2. Use case ends.
- **6a. Slot was taken by another patient** (FR-BOOK-05)
  1. System shows "This slot is no longer free. Please choose another time."
  2. System shows the doctor's remaining free slots. Return to step 1.
- **6b. Slot has already started or is in the past** (FR-BOOK-06)
  1. System shows a message that the time has passed. Return to step 1.
- **6c. Slot overlaps another active appointment of the patient** (FR-BOOK-07)
  1. System shows the clashing appointment. Use case ends.
- **6d. Doctor, service or clinic was deactivated, or the slot is outside the doctor's sessions** (FR-BOOK-08, FR-BOOK-12)
  1. System shows that the slot can no longer be booked. Return to step 1.
- **7a. Saving fails**
  1. System leaves no half-finished booking and shows a clear message saying why (FR-BOOK-13).
  2. Use case ends.
