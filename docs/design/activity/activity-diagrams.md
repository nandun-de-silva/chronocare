# CC-84 Activity diagrams: notes for report section 3.2.5

Branch: `docs/CC-84-activity-diagrams` · Reviewer: Chavinda · Depends on: CC-13 (use case diagram), CC-3 (booking requirements), CC-4 (notifications)

## 1. Files (in `docs/design/activity/`)

| Diagram | Use cases | Source (edit in draw.io) | Image |
|---|---|---|---|
| Book an appointment | UC-12 (UC-08, 09, 03, 01, 02, 29) | `book-appointment.drawio` | `book-appointment.png` |
| Reschedule an appointment | UC-13 (UC-11, 29) | `reschedule-appointment.drawio` | `reschedule-appointment.png` |
| Cancel an appointment | UC-14 (UC-11, 29) | `cancel-appointment.drawio` | `cancel-appointment.png` |

Swimlanes: **Patient**, **ChronoCare System**, **«system» Email Service** (names as in CC-13).
Symbols: black dot = start, ringed dot = end, rounded box = action, yellow diamond = decision, red box = failure path, black bar = fork / join.

## 2. Traceability: every branch to a requirement

### 2.1 Book an appointment (UC-12)

| Step or branch | Requirement |
|---|---|
| Search, open profile, choose a free slot | UC-08, UC-09, FR-BOOK-01 (CC-5 FR-DPROF-07) |
| Decision: logged in with a verified email? No: log in / register and verify | FR-BOOK-01 (CC-9 SEC-ID-01), UC-03, UC-01, UC-02 |
| Hold the slot 10 minutes, status Pending | FR-STAT-02 |
| Show booking summary | FR-BOOK-02 |
| Optional reason, up to 500 characters | FR-BOOK-03 |
| Decision: hold expired? Yes: slot freed, patient told, choose again | FR-STAT-02 |
| Decision: slot free and booking allowed? No: reason shown, nothing saved, choose again | FR-BOOK-05 (double booking), 06 (past), 07 (overlap), 08 (deactivated doctor, service or clinic), 12 (outside sessions or blocked), 13 (clear message, no half-finished change) |
| Save: status Confirmed, unique reference number, status history | FR-BOOK-04, FR-STAT-06 |
| Fork: confirmation screen for the patient | FR-BOOK-04 |
| Fork: in-app notifications for patient and doctor | FR-BOOK-09, FR-NOT-01, FR-NOT-04, UC-29 |
| Fork: confirmation email to the patient, no medical details | FR-NOT-11, FR-NOT-12 |

### 2.2 Reschedule an appointment (UC-13)

| Step or branch | Requirement |
|---|---|
| Choose an upcoming appointment (UC-11) | FR-STAT-07 |
| Decision: status Confirmed or Rescheduled and more than 2 hours before start? No: blocked, clinic phone number shown | FR-RSC-01, FR-RSC-06 (assumption A2) |
| Show free slots of the same doctor | FR-RSC-01 (assumption A5) |
| Decision: new slot free and booking allowed? No: reason shown, original unchanged | FR-RSC-02, FR-BOOK-05 to 08, 12, 13 |
| Secure the new slot first | FR-RSC-02 |
| Move appointment: status Rescheduled, same reference number | FR-RSC-03, FR-STAT-03 |
| Release the old slot straight away, record history | FR-RSC-03 (CC-9 O3), FR-STAT-06 |
| Fork: patient sees updated appointment | FR-STAT-07 |
| Fork: in-app notifications to patient (old and new time) and doctor | FR-RSC-07, FR-NOT-02, FR-NOT-04, UC-29 |
| Fork: email to the patient | FR-NOT-11 |

### 2.3 Cancel an appointment (UC-14)

| Step or branch | Requirement |
|---|---|
| Choose an upcoming appointment (UC-11) | FR-STAT-07 |
| Decision: upcoming and more than 2 hours before start? No: blocked, clinic phone number shown | FR-RSC-04, FR-RSC-06 (assumption A2) |
| Ask for confirmation, optional reason from a short list | FR-RSC-04 |
| Decision: patient confirms? No: appointment unchanged | FR-RSC-04 |
| Set status Cancelled, record who cancelled and the reason | FR-STAT-04, FR-STAT-06 |
| Release the slot straight away | FR-RSC-05 (CC-9 O3) |
| Fork: patient sees Cancelled | FR-STAT-07 |
| Fork: in-app notifications to patient and doctor, saying who cancelled | FR-RSC-07, FR-NOT-03, FR-NOT-04, UC-29 |
| Fork: email to the patient | FR-NOT-11 |

## 3. Confirmed facts and assumptions

**Confirmed in CC-3 / CC-4 / CC-13:**
- 10-minute hold while status is Pending (FR-STAT-02).
- New slot secured before the old one is released; original stays unchanged on failure (FR-RSC-02).
- Notifications are triggered after booking, rescheduling and cancelling (FR-RSC-07, FR-NOT-01 to 04).
- A failed notification does not stop the change (FR-NOT-10). Not drawn as a branch, only noted.
- UC-15 (pay online) and UC-16 (calendar file) are not drawn: both are Won't have in CC-12.

**Agreed at the CC-16 requirements review (6 Nov 2026):**
- The 10-minute hold (CC-3 question 6).
- The 2-hour limit for online changes, with no cancellation fee (CC-3 question 1, AS-18).
- Reschedule only with the same doctor (AS-19), with no limit on the number of reschedules (CC-3 question 3).

**Assumptions to confirm at the review (not stated in CC-3):**
1. The 10-minute hold starts when the booking summary is shown (the CC-76 booking design uses the same point).
2. After logging in or verifying email, the patient returns to the same slot.
3. "Patient confirms?" in the cancel diagram is a separate step from the 2-hour check.

**Not covered (other tickets):** reception booking, rescheduling and cancelling for patients (UC-34, UC-35); reminders (UC-30); admin handling of affected appointments (UC-40).

## 4. Draft report text (section 3.2.5)

### 3.2.5 Activity diagrams

Activity diagrams show the order of steps in a workflow and who does each step. We modelled the three main appointment workflows from the use case diagram (CC-13): booking (UC-12), rescheduling (UC-13) and cancelling (UC-14). Each diagram has three swimlanes: the Patient, the ChronoCare System and the Email Service. Decision diamonds show where the system checks a rule, and fork and join bars show steps that happen at the same time, such as showing the confirmation screen while the notifications are sent.

**Book an appointment (Figure 3.x).** The patient searches for a doctor and chooses a free slot. The system checks that the patient is logged in with a verified email address. If not, the patient logs in or registers first. The system then holds the slot for 10 minutes with the status Pending and shows a booking summary. When the patient confirms, the system first checks that the hold has not expired. If it has, the slot is released and the patient chooses again. The system then checks again that the slot is still free and that the booking is allowed (not in the past, no overlap, doctor, service and clinic active, inside the doctor's sessions). If a check fails, nothing is saved and the patient sees the reason. Otherwise the appointment is saved as Confirmed with a unique reference number. In parallel, the patient sees a confirmation screen, the patient and doctor receive in-app notifications, and the Email Service sends a confirmation email.

**Reschedule an appointment (Figure 3.y).** The patient chooses an upcoming appointment. Online changes are allowed only more than 2 hours before the start; inside that time the patient is shown the clinic's phone number. The patient chooses a new free slot of the same doctor. The system applies the same checks as for booking. If they fail, the original appointment stays unchanged. If they pass, the system secures the new slot first, moves the appointment (status Rescheduled, same reference number) and then releases the old slot for other patients. The patient and doctor are notified, and the patient also receives an email.

**Cancel an appointment (Figure 3.z).** The same 2-hour limit applies. The system asks the patient to confirm and offers a short list of reasons. After confirmation, the status becomes Cancelled, the system records who cancelled and why, and the slot is freed straight away. The patient and doctor are notified, saying that the patient cancelled, and the patient also receives an email.
