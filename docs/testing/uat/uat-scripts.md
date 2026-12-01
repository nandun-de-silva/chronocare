# User Acceptance Testing Scripts

## General instructions

- Use fictional patient, doctor and appointment information throughout testing.
- Use the designated test environment and accounts.
- Record actual outcomes in `result-form.md`.
- Use **Pass**, **Fail**, **Blocked** or **Not Run** for each test.
- Record defects in `defect-log.md`, including steps to reproduce and supporting evidence where appropriate.
- Do not mark a test as passed unless it has actually been executed.
- Test optional or Should requirements only where the relevant functionality is implemented and available.
- Protect participant privacy and do not use real patient medical information.

---

## UAT-01: Patient registration and appointment booking

**Objective:** Verify that a patient can register, verify their email address, log in and complete an appointment booking.

**Preconditions:** Test environment available; Mailpit configured; an active doctor, clinic, service and free future appointment slot available.

1. Open the registration page.
2. Register using fictional patient details and an `example.test` email address.
3. Retrieve the verification email from Mailpit and verify the account.
4. Log in using the registered account.
5. Search for a doctor using a specialisation or clinic.
6. Select an available appointment slot and select **Continue to booking**.
7. Review the booking summary, including the doctor, specialisation, clinic, date, time and fee. Choose the service and consultation type.
8. Select **Reserve appointment slot** to begin the Pending hold.
9. Verify that the appointment is held and that the 10-minute countdown is shown.
10. Select **Confirm appointment** while the hold is active.
11. Verify that the appointment changes to Confirmed and that its unique reference number appears on the confirmation screen.
12. Verify that the booking confirmation notification is triggered.

**Expected result:** Only a patient with a verified email address can book. The booking summary is displayed before confirmation. The appointment enters Pending during the 10-minute hold and changes to Confirmed when the patient selects Confirm appointment within that period. The confirmation screen displays the unique reference number.

**Additional checks, where supported:** Verify that the system rejects a past slot, an overlapping active appointment, a deactivated doctor, service or clinic, and a slot that has already been booked by another patient.

---

## UAT-02: Appointment rescheduling and cancellation

**Objective:** Verify that a patient can reschedule and cancel eligible appointments while the system enforces the defined booking rules.

**Preconditions:** A verified patient account with suitable future Confirmed appointments, another free slot with the same doctor, and appointments suitable for testing the two-hour restriction.

1. Log in as the patient.
2. Open the appointment dashboard.
3. Select an eligible Confirmed or Rescheduled appointment.
4. Reschedule it to another available slot with the same doctor.
5. Verify that the new slot is secured and the old slot becomes available.
6. Verify that the appointment retains its original reference number and its status becomes Rescheduled.
7. Verify that the patient and doctor receive the relevant rescheduling notifications.
8. Select another eligible upcoming appointment.
9. Start the cancellation process and verify that confirmation is requested.
10. Confirm the cancellation.
11. Verify that the appointment status becomes Cancelled, the cancellation is recorded against the correct actor and the slot becomes available.
12. Verify that the patient and doctor receive the relevant cancellation notifications.
13. Using separate appointments scheduled to start within two hours, attempt to reschedule one appointment and cancel the other online.
14. Verify that both operations are blocked and that the clinic's telephone number is displayed.

**Expected result:** Rescheduling and cancellation follow FR-RSC-01 to FR-RSC-07. The new slot must be secured before the old slot is released. The appointment reference must be retained after rescheduling. Cancellation requires confirmation and releases the slot. Both operations trigger notifications to the patient and doctor. Online changes within the two-hour restriction are blocked.

**Additional check:** If a selected replacement slot becomes unavailable during rescheduling, verify that the original appointment remains unchanged.

---

## UAT-03: Patient support

**Objective:** Verify that patients can submit support requests and communicate with authorised staff.

**Preconditions:** Patient account and authorised receptionist or administrator account available.

1. Log in as a patient.
2. Open the support section.
3. Submit a support request using fictional information.
4. Record the request reference and initial status.
5. Log in using an authorised staff account.
6. Open the submitted request.
7. Reply to the request and update its status where permitted.
8. Return to the patient account.
9. Verify that the reply and updated status are visible.
10. Verify that the patient cannot access another patient's support request.

**Expected result:** Support requests and replies are stored correctly and visible only to authorised users. Staff access follows role and clinic permissions.

---

## UAT-04: Doctor appointment workflow

**Objective:** Verify that doctors can view authorised appointments and perform permitted consultation actions.

**Preconditions:** Doctor account with assigned appointments, including one whose scheduled start time has not arrived and one whose start time has arrived.

1. Log in as a doctor.
2. Open the doctor dashboard.
3. Review today's and upcoming appointments.
4. Open an appointment assigned to that doctor.
5. Verify the displayed patient and appointment information.
6. Attempt to mark an appointment Completed before its scheduled start time.
7. Verify that the system prevents this action.
8. Open an appointment whose scheduled start time has arrived.
9. Complete the consultation workflow using fictional information.
10. Mark the appointment as Completed.
11. Verify the updated status and status history, including date, time and responsible user.
12. Attempt to access an appointment belonging to another doctor, where suitable test data is available.
13. Verify that access is denied.
14. Open **My availability** and create a new session (FR-AVL-01).
15. Verify that its free times appear on the doctor's public profile.

**Expected result:** Doctors can access only authorised appointments. An appointment cannot be marked Completed before its scheduled start time. Permitted status changes are recorded in the appointment history.

**Dependency:** Steps 14 and 15 need CC-107. If it is not in the version under test, record them as Blocked. Test consultation notes under FR-DOC-05 as well (CC-106).

---

## UAT-05: Receptionist appointment workflow

**Objective:** Verify that receptionists can perform authorised clinic-level appointment and support tasks.

**Preconditions:** Receptionist account, fictional patient records and suitable appointments available.

1. Log in as a receptionist.
2. Open appointment management.
3. Search for a patient and locate an appointment belonging to the receptionist's clinic.
4. Create a booking on behalf of a patient where available.
5. Reschedule an eligible appointment on behalf of a patient.
6. Verify that the new slot is secured and the old slot released.
7. Cancel an eligible appointment on behalf of a patient.
8. Verify the cancellation status and appointment information.
9. Open the clinic schedule and view available sessions and free slots.
10. Verify that the receptionist cannot create, change or block doctor sessions.
11. Open a support request assigned to the receptionist's clinic and respond where permitted.
12. Attempt to access another clinic's appointment information, where suitable test data is available.

**Expected result:** Receptionists can perform permitted clinic-level tasks and cannot access unauthorised clinic information or administer doctor schedules.

**Optional checks:** Test arrival indicators and receptionist completion actions only if implemented. Do not treat these Should requirements as Must acceptance criteria.

---

## UAT-06: Administrator and doctor management

**Objective:** Verify that administrators can manage staff accounts, doctor records and clinic assignments.

**Preconditions:** Administrator account and fictional test data available.

1. Log in as an administrator.
2. Open user or staff management.
3. Create a fictional staff account where supported.
4. Open doctor management.
5. Create a doctor using fictional details.
6. Assign the doctor to an appropriate clinic.
7. Verify the doctor record and clinic assignment.
8. Update the doctor information where supported.
9. Deactivate the test doctor where permitted.
10. Verify that the doctor is shown as deactivated.
11. Verify the handling of affected appointments and notifications where implemented.
12. Confirm that administrative functions are restricted to authorised users.

**Expected result:** Administrative actions follow role permissions. Doctor information and clinic assignments are stored correctly, and deactivation is handled according to implemented requirements.

**Note:** Use fictional accounts and records. Do not deactivate real or shared test accounts.

---

## UAT-07: Administrative reports

**Objective:** Verify that authorised administrators can access the five required reports.

**Preconditions:** Administrator account and suitable fictional test data covering appointments, cancellations, clinics, services and user activity.

1. Log in as an administrator.
2. Open the reporting section.
3. Open the appointment activity report.
4. Open the cancellations report.
5. Open the clinic activity report.
6. Open the service demand report.
7. Open the user activity report.
8. Compare report figures with the corresponding fictional test data.
9. Apply date-range or clinic filters where available.
10. Check that reports do not expose identifiable patient information.
11. Test PDF or CSV export where implemented.
12. Record missing reports, inaccurate figures, inaccessible functions or privacy concerns.

**Expected result:** The five reports are available to authorised administrators and display appropriate information. Available filters and exports work correctly without unnecessarily exposing identifiable patient information.

**Required reports:**
- Appointment activity
- Cancellations
- Clinic activity
- Service demand
- User activity

---

## UAT-08: First-time-user booking usability test

**Objective:** Assess whether people unfamiliar with ChronoCare can independently find a doctor and complete an appointment booking.

**Participants:** At least three people who are not project-team members and have never used ChronoCare.

**Target:** Five steps or fewer and within three minutes, without assistance.

**Preconditions:**
- Test environment and fictional booking data ready.
- Each participant has a separate, pre-created patient account with a verified email address.
- Each participant starts logged in on the patient home page.
- The account must not contain a pre-existing appointment that interferes with the task.
- Participant consent obtained.

**Procedure:**

1. Explain the task without demonstrating the system.
2. Give the participant the fictional details needed for the booking.
3. Start timing when the participant begins.
4. Ask the participant to find an appropriate doctor and complete a booking.
5. Do not guide or assist the participant.
6. Stop timing when the booking reaches Confirmed, or when the participant stops.
7. Record completion, number of steps, elapsed time and assistance required.
8. Ask the participant to complete the feedback form.
9. Repeat for at least three eligible participants.

**Expected result:** Each participant should be able to find a doctor and complete a booking independently within five steps and three minutes.

**Measurement rules:** Agree on what counts as one step before the first session. Apply the same definition to all participants. Record actual results even when the target is not achieved. Do not exclude unsuccessful attempts.

**Privacy:** Record anonymous participant codes only. Do not record participant names or personal medical information.