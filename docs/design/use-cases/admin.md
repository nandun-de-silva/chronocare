# Admin use cases (CC-29)

| Item | Value |
| --- | --- |
| Jira ticket | CC-29 Admin use case narratives, sequence diagram and wireframes |
| Reviewer | Chavinda |
| Template | CC-77 `use-case-narrative-template.md` |
| Use case IDs | From the CC-13 use case diagram (`docs/design/use-case-diagram.drawio`, page Administration and Reports): UC-39 to UC-46 |
| Requirements covered | CC-6 FR-ADM-01 to 19, FR-RPT-01 to 11 |
| Security rules used | CC-30 security design (role matrix 5.3, account setup 4.7, audit log 8) |
| Wireframes | `docs/design/wireframes/admin/` |
| Sequence diagram | `docs/design/use-cases/admin-deactivate-doctor-sequence.drawio` (editable), `.mmd` (Mermaid source, shown below), `.png` (image) |

| Use case | Name | Narrative below |
| --- | --- | --- |
| UC-39 | Manage doctors (add, update, deactivate, reactivate) | Yes |
| UC-40 | Handle affected appointments («extend» of UC-39, UC-41, UC-42, UC-44) | Yes |
| UC-41 | Manage services | Yes |
| UC-42 | Manage clinics | Yes |
| UC-43 | Manage specialisations and consultation types | Yes |
| UC-44 | Manage doctor schedules | Yes |
| UC-45 | Generate reports | Yes |
| UC-46 | Download report («extend» of UC-45) | Inside UC-45, alternative flow 8b |
| UC-47 | Manage help content (FAQ) | No: it belongs to the support area (CC-4 FR-SUP-14) |

All admin use cases need an administrator who is logged in. The API checks the Administrator role on every request (CC-30 5.2), and the screens are hidden from other roles.

---

### UC-39 Manage doctors

| Field | Value |
| --- | --- |
| ID | UC-39 |
| Name | Manage doctors |
| Primary actor | Administrator |
| Other actors | Email Service (through UC-29 Send notification) |
| Description | An administrator adds a doctor with their clinics, services and consultation types (the doctor gets a login account), updates a doctor, and deactivates or reactivates a doctor. |
| Trigger | The administrator selects **Add doctor**, **Edit**, **Deactivate** or **Reactivate** on the doctor list. |
| Preconditions | 1. The administrator is logged in. <br> 2. For adding, at least one active clinic, specialisation, service and consultation type exists. |
| Postconditions | 1. **Added:** a new active doctor and one linked Doctor user account exist, the doctor appears in the list, search and profiles, and the doctor has been emailed a one-time account setup link. <br> 2. **Updated:** the changes appear on the doctor's profile straight away. <br> 3. **Deactivated:** records and appointment history are kept; the doctor is hidden from search and profiles, cannot receive new bookings and cannot log in; no future appointment (Confirmed or Rescheduled) remains with the doctor; no appointment was deleted. <br> 4. **Reactivated:** all of this is restored, but cancelled appointments are not brought back. <br> 5. Account creation, deactivation and reactivation are written to the audit log. |
| Includes / extends | «include» UC-29 Send notification (setup link). Extended by UC-40 Handle affected appointments [future appointments affected] |
| Related requirements | CC-6 FR-ADM-01 to 08; CC-2 FR-USR-01, FR-LOG-03, FR-RBAC-09; CC-5 FR-SRCH-12; CC-9 SEC-ID-05, SEC-AC-04, SEC-LOG-01 |
| Related wireframes | Doctor list, Add / edit doctor, Deactivate doctor confirmation |

**Main flow** (add a doctor)

1. Administrator opens the doctor list and selects **Add doctor**.
2. System shows the Add doctor form.
3. Administrator enters the full name, SLMC registration number, email address and mobile number, and selects the specialisation.
4. Administrator selects one or more active clinics.
5. Administrator selects the active services and consultation types the doctor offers.
6. Administrator selects **Save**.
7. System checks that all fields are filled in, correctly formatted and not already used by another doctor (SLMC number, email address).
8. In one step, the system saves the doctor and creates the linked Doctor account **without a password** (the form has no password field).
9. System sends the doctor a one-time account setup link, so the doctor chooses their own password (include UC-29 Send notification; UC-48 Set up account).
10. System shows a success message and the new doctor in the list.
11. Use case ends.

**Alternative flows**

- **2a. No active clinic, specialisation, service or consultation type exists**
  1. System explains what must be added first (UC-41, UC-42, UC-43).
  2. Use case ends.
- **6a. Administrator selects Cancel**
  1. System discards the form.
  2. Use case ends.
- **7a. A field is missing or wrongly formatted** (FR-ADM-01)
  1. System shows a message under the field, naming the field and how to fix it.
  2. Return to step 3.
- **7b. SLMC number or email address is already used by another doctor** (FR-ADM-01)
  1. System shows a message under the field saying it is already in use.
  2. Return to step 3.
- **8a. Saving fails**
  1. System leaves no half-created doctor or account and shows a clear message saying why.
  2. Use case ends.
- **U. Administrator updates a doctor** (FR-ADM-05)
  1. Administrator selects **Edit** on a doctor.
  2. System shows the current details, clinics, services and consultation types.
  3. Administrator changes them and selects **Save**.
  4. System runs the same checks as step 7 and saves. The changes appear on the doctor's profile straight away.
  5. Use case ends.
- **D. Administrator deactivates a doctor** (FR-ADM-07)
  1. Administrator selects **Deactivate** on an active doctor.
  2. System checks whether the doctor has future appointments (status Confirmed or Rescheduled, start time not yet passed). If there are any, UC-40 Handle affected appointments runs first; deactivation continues only when none remain.
  3. System asks: "Deactivate Dr. [name]? The doctor will be hidden from patients and cannot log in."
  4. Administrator selects **Deactivate doctor**.
  5. In one step, the system checks again that no future appointments remain, marks the doctor and their user account as inactive, ends the doctor's open login sessions straight away (CC-30 SEC-AC-04) and writes `ACCOUNT_DEACTIVATED` to the audit log.
  6. System shows a success message and marks the doctor as deactivated in the list.
  7. Use case ends.
- **D3a. Administrator selects Keep doctor**
  1. System closes the confirmation and changes nothing. Use case ends.
- **D5a. A new future appointment was booked while the administrator was working**
  1. System does not deactivate the doctor and shows the new appointments. Return to step D2.
- **D5b. Saving fails**
  1. System leaves the doctor active and shows a clear message saying why. Use case ends.
- **R. Administrator reactivates a doctor** (FR-ADM-07)
  1. Administrator selects **Reactivate** on a deactivated doctor and confirms.
  2. System makes the doctor and their account active again and writes `ACCOUNT_REACTIVATED` to the audit log. The doctor appears in search again; cancelled appointments stay cancelled.
  3. Use case ends.

---

### UC-40 Handle affected appointments

| Field | Value |
| --- | --- |
| ID | UC-40 |
| Name | Handle affected appointments |
| Primary actor | Administrator |
| Other actors | Email Service (through UC-29 Send notification) |
| Description | Before a doctor, service or clinic is deactivated, or a schedule change removes booked time slots, the administrator reassigns or cancels each affected future appointment, and everyone affected is notified. |
| Trigger | UC-39 (deactivate doctor), UC-41 (deactivate service), UC-42 (deactivate clinic) or UC-44 (remove booked slots) finds future appointments. |
| Preconditions | 1. The administrator is logged in. <br> 2. At least one affected future appointment exists (status Confirmed or Rescheduled, start time not yet passed). |
| Postconditions | 1. Every affected appointment is either reassigned (status **Rescheduled**, same reference number, date and time) or **Cancelled** (cancelled by the administrator, reason "Cancelled by clinic", slot freed). <br> 2. Each change has a status history row and an audit row. <br> 3. The patient and the old and new doctor are notified. <br> 4. Past, Completed and Cancelled appointments are not changed, and no appointment is deleted. |
| Includes / extends | «extend» UC-39, UC-41, UC-42, UC-44 [future appointments affected]; «include» UC-29 Send notification |
| Related requirements | CC-6 FR-ADM-08, FR-ADM-19; CC-3 FR-STAT-03, FR-STAT-04, FR-RSC-04; CC-4 FR-NOT-02 to 04, FR-NOT-08 |
| Related wireframes | Affected appointments |

**Main flow**

1. System shows the list of affected appointments: reference number, patient, date, time, clinic and status.
2. Administrator selects **Reassign** or **Cancel appointment** for one appointment.
3. If Administrator selected Reassign, go to 3a. If Administrator selected Cancel appointment, go to 3c.
4. System shows the updated list. If appointments remain, return to step 2.
5. When no affected appointments remain, the use case ends and the calling use case continues.

**Alternative flows**

- **3a. Administrator reassigns an appointment** (FR-ADM-08)
  1. System lists active doctors with the same specialisation who have a free slot at the same date and start time (for a clinic being deactivated, only at another active clinic).
  2. Administrator selects one doctor.
  3. In one step, the system moves the appointment to that doctor's slot and frees the old slot. The reference number, date and time stay the same and the status becomes **Rescheduled**. A status history row and an audit row are written.
  4. After saving, the system notifies the patient and the old and new doctor (include UC-29 Send notification). A patient who does not accept the new doctor can cancel as usual (FR-RSC-04).
  5. Return to step 4.
- **3b. No doctor is free for this appointment**
  1. System says no doctor can take it and that it must be cancelled.
  2. Go to 3c.
- **3c. Administrator cancels an appointment** (FR-ADM-08)
  1. System asks for confirmation.
  2. In one step, the system sets the status to **Cancelled**, records the administrator as the person who cancelled with the reason "Cancelled by clinic", frees the time slot, and writes a status history row and an audit row.
  3. After saving, the system notifies the patient and the doctor (include UC-29 Send notification).
  4. Return to step 4.
- **3d. Another user changed the appointment at the same moment** (for example the patient cancelled it)
  1. System saves nothing for that appointment, shows its new status and refreshes the list. Return to step 4.
- **2a. Administrator leaves before all affected appointments are handled**
  1. The calling use case does not complete: the doctor, service or clinic stays active, or the schedule change is not saved. Appointments already reassigned or cancelled stay that way.
  2. Use case ends.
- **3e. An email cannot be sent**
  1. The reassignment or cancellation stays saved; the notification is marked as failed (CC-4 FR-NOT-10). Return to step 4.

---

### UC-41 Manage services

| Field | Value |
| --- | --- |
| ID | UC-41 |
| Name | Manage services |
| Primary actor | Administrator |
| Other actors | None (Email Service only through UC-40) |
| Description | An administrator adds, updates, deactivates and reactivates healthcare services and sees the list of all services. |
| Trigger | The administrator opens the service list. |
| Preconditions | 1. The administrator is logged in. <br> 2. For adding, at least one active specialisation exists. |
| Postconditions | 1. The service list shows the saved change. <br> 2. Active services appear in patient search and the patient dashboard. Deactivated services do not and cannot be booked. <br> 3. Past appointments and reports keep the service name. |
| Includes / extends | Extended by UC-40 Handle affected appointments [future appointments affected] |
| Related requirements | CC-6 FR-ADM-10 to 12, FR-ADM-08 |
| Related wireframes | Service list, Add / edit service, Deactivate service confirmation |

**Main flow** (add or update a service)

1. Administrator opens the service list.
2. System shows all services with a filter by status (active or deactivated).
3. Administrator selects **Add service**, or **Edit** on an existing service.
4. System shows the form (empty, or with the current details).
5. Administrator enters the name, description, related specialisation and usual appointment length in minutes.
6. Administrator selects **Save**.
7. System checks that all fields are filled in and that the name is not already used by another service.
8. System saves the service.
9. System shows a success message and the updated list.
10. Use case ends.

**Alternative flows**

- **3a. Administrator deactivates a service** (FR-ADM-12)
  1. Administrator selects **Deactivate** on an active service.
  2. System checks for future appointments for the service. If there are any, UC-40 Handle affected appointments runs first.
  3. System asks for confirmation. Administrator selects **Deactivate service**.
  4. System checks again that no future appointments remain and deactivates the service. It disappears from search and the patient dashboard and cannot be booked.
  5. Use case ends.
- **3b. Administrator reactivates a service**
  1. Administrator selects **Reactivate** on a deactivated service.
  2. System makes the service active again. Use case ends.
- **6a. Administrator selects Cancel**
  1. System discards the changes. Use case ends.
- **7a. A field is missing or wrongly formatted**
  1. System shows a message under the field. Return to step 5.
- **7b. The service name already exists**
  1. System shows a message under the name field. Return to step 5.
- **8a. Saving fails**
  1. System shows a clear message saying why and keeps the old details. Use case ends.

---

### UC-42 Manage clinics

| Field | Value |
| --- | --- |
| ID | UC-42 |
| Name | Manage clinics |
| Primary actor | Administrator |
| Other actors | None (Email Service only through UC-40) |
| Description | An administrator adds, updates, deactivates and reactivates clinics and sees the list of all clinics. |
| Trigger | The administrator opens the clinic list. |
| Preconditions | The administrator is logged in. |
| Postconditions | 1. The clinic list shows the saved change. <br> 2. Changes appear on doctor profiles and search filters. <br> 3. A deactivated clinic is hidden from search and profiles and cannot be booked. Doctors stay linked to their other clinics, and their future sessions at that clinic end. |
| Includes / extends | Extended by UC-40 Handle affected appointments [future appointments affected] |
| Related requirements | CC-6 FR-ADM-13 to 15, FR-ADM-08 |
| Related wireframes | Clinic list, Add / edit clinic, Deactivate clinic confirmation |

**Main flow** (add or update a clinic)

1. Administrator opens the clinic list.
2. System shows all clinics with a filter by status (active or deactivated).
3. Administrator selects **Add clinic**, or **Edit** on an existing clinic.
4. System shows the form (empty, or with the current details).
5. Administrator enters the name, address, city, phone number, email address and opening hours for each day of the week.
6. Administrator selects **Save**.
7. System checks that all fields are filled in and correctly formatted, and that each closing time is after its opening time.
8. System saves the clinic.
9. System shows a success message and the updated list.
10. Use case ends.

**Alternative flows**

- **3a. Administrator deactivates a clinic** (FR-ADM-15)
  1. Administrator selects **Deactivate** on an active clinic.
  2. System checks for future appointments at the clinic. If there are any, UC-40 Handle affected appointments runs first (reassignment only to a doctor at another active clinic).
  3. System asks for confirmation. Administrator selects **Deactivate clinic**.
  4. System checks again that no future appointments remain, deactivates the clinic and ends the future sessions of doctors at that clinic.
  5. Use case ends.
- **3b. Administrator reactivates a clinic**
  1. Administrator selects **Reactivate** on a deactivated clinic.
  2. System makes the clinic active again. Ended sessions are not brought back; new sessions are added with UC-44. Use case ends.
- **6a. Administrator selects Cancel**
  1. System discards the changes. Use case ends.
- **7a. A field is missing or wrongly formatted, or a closing time is not after its opening time**
  1. System shows a message under the field. Return to step 5.
- **8a. Saving fails**
  1. System shows a clear message saying why and keeps the old details. Use case ends.

---

### UC-43 Manage specialisations and consultation types

| Field | Value |
| --- | --- |
| ID | UC-43 |
| Name | Manage specialisations and consultation types |
| Primary actor | Administrator |
| Other actors | None |
| Description | An administrator maintains the list of specialisations and the list of consultation types (for example In-person and Video). |
| Trigger | The administrator opens **Specialisations** or **Consultation types**. |
| Preconditions | The administrator is logged in. |
| Postconditions | 1. The list shows the saved change. <br> 2. Deactivated items cannot be chosen for doctors or as search filters; existing doctors and appointments keep them. |
| Includes / extends | None |
| Related requirements | CC-6 FR-ADM-09 |
| Related wireframes | Uses the same list and form layout as the Service list (no separate screen) |

**Main flow**

1. Administrator opens the list of specialisations or consultation types.
2. System shows all items with their status.
3. Administrator selects **Add**, or **Rename** on an item, and enters the name.
4. Administrator selects **Save**.
5. System checks that the name is filled in and not already used in that list, and saves it.
6. System shows a success message and the updated list.
7. Use case ends.

**Alternative flows**

- **3a. Administrator deactivates or reactivates an item**
  1. Administrator selects **Deactivate** or **Reactivate** and confirms.
  2. System changes the status. Use case ends.
- **5a. The name is empty or already used**
  1. System shows a message under the name field. Return to step 3.

---

### UC-44 Manage doctor schedules

| Field | Value |
| --- | --- |
| ID | UC-44 |
| Name | Manage doctor schedules |
| Primary actor | Administrator |
| Other actors | None (Email Service only through UC-40) |
| Description | An administrator creates and changes a doctor's consultation sessions. The system turns each session into bookable time slots. |
| Trigger | The administrator selects **Schedule** for a doctor on the doctor list. |
| Preconditions | 1. The administrator is logged in. <br> 2. The doctor is active and linked to at least one active clinic. |
| Postconditions | 1. The doctor's sessions are saved and divided into bookable time slots. <br> 2. New slots appear in patient search and profiles straight away. Removed slots can no longer be booked. <br> 3. No appointment is left on a removed slot. |
| Includes / extends | Extended by UC-40 Handle affected appointments [booked slots removed] |
| Related requirements | CC-6 FR-ADM-16 to 19, FR-ADM-08; CC-3 (booking rules) |
| Related wireframes | Doctor schedule, Add / edit session |

**Main flow**

1. Administrator opens a doctor's schedule.
2. System shows the doctor's sessions by clinic, day or date, start time, end time and slot length.
3. Administrator selects **Add session**, or **Edit** on an existing session.
4. System shows the session form.
5. Administrator selects one of the doctor's active clinics, enters the day or date, start time, end time and slot length.
6. Administrator selects **Save**.
7. System checks that the session does not overlap another session of the same doctor at any clinic and is inside the clinic's opening hours.
8. System checks whether the change removes time slots that already have booked appointments.
9. System saves the session and divides it into bookable time slots.
10. System shows a success message and the updated schedule.
11. Use case ends.

**Alternative flows**

- **2a. The doctor has no active clinic**
  1. System says the doctor must be linked to a clinic first.
  2. Use case ends.
- **3a. Administrator removes a session**
  1. Administrator selects **Remove** on a session. Go to step 8.
- **6a. Administrator selects Cancel**
  1. System discards the changes. Use case ends.
- **7a. The session overlaps another session of the doctor** (FR-ADM-17)
  1. System shows which session it clashes with. Return to step 5.
- **7b. The session is outside the clinic's opening hours** (FR-ADM-17)
  1. System shows the clinic's opening hours. Return to step 5.
- **8a. The change removes slots that have booked appointments** (FR-ADM-19)
  1. UC-40 Handle affected appointments runs for those appointments.
  2. When none remain, return to step 9. If the administrator leaves before all are handled, the system does not save the change and the use case ends.
- **9a. Saving fails**
  1. System shows a clear message saying why and keeps the old schedule. Use case ends.

---

### UC-45 Generate reports

| Field | Value |
| --- | --- |
| ID | UC-45 |
| Name | Generate reports |
| Primary actor | Administrator |
| Other actors | None |
| Description | An administrator generates a report for a date range and clinic, sees totals and a chart of the trend, and can download it (UC-46). |
| Trigger | The administrator opens **Reports**. |
| Preconditions | The administrator is logged in. |
| Postconditions | 1. The report is shown with totals and a chart built from the stored data. <br> 2. The report shows no patient names, email addresses, phone numbers or NIC/passport numbers; doctor and clinic names may be shown. <br> 3. If downloaded, the file has the same figures as the screen. |
| Includes / extends | Extended by UC-46 Download report |
| Related requirements | CC-6 FR-RPT-01 to 11; CC-9 PRV-05; CC-2 FR-RBAC-09 |
| Related wireframes | Reports |

**Main flow**

1. Administrator opens **Reports**.
2. System shows the report types (appointment activity, cancellations, clinic activity, service demand, user activity), with the date range set to the last 30 days and the clinic set to all clinics.
3. Administrator selects a report type.
4. Administrator changes the date range and, optionally, the clinic.
5. Administrator selects **Generate report**.
6. System checks the date range.
7. System builds the report from the stored data.
8. System shows the totals for the period and a chart of how they changed over time, by day, week or month.
9. Use case ends.

**Alternative flows**

- **4a. Administrator keeps the default filters**
  1. Go to step 5.
- **6a. The end date is before the start date** (FR-RPT-02)
  1. System shows a message under the date field. Return to step 4.
- **7a. No data matches the filters** (FR-RPT-10)
  1. System says there is no data for this period and clinic instead of showing an empty table or chart.
  2. Return to step 4.
- **7b. The report cannot be built**
  1. System shows a clear message saying why and no report data. Use case ends.
- **8a. Administrator changes the chart grouping**
  1. Administrator selects day, week or month.
  2. System redraws the chart. Return to step 8.
- **8b. Administrator downloads the report** («extend» UC-46 Download report; FR-RPT-11, priority set in CC-12)
  1. Administrator selects **Download PDF** or **Download CSV**.
  2. System creates a file with the same figures as the screen.
  3. Use case ends.

---

## Sequence diagram: deactivate a doctor with future appointments

Covers CC-6 FR-ADM-07 and FR-ADM-08 (UC-39 with UC-40). Source: `admin-deactivate-doctor-sequence.mmd`. Image: `admin-deactivate-doctor-sequence.png`.

Each change is saved in one database transaction together with its history, audit and notification rows; emails are sent only after the save, so a failed email never undoes a change (CC-25 section 5, CC-30 section 8). The final check runs again inside the deactivation, in case a patient booked the doctor while the administrator was working.

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrator
    participant UI as Admin screen
    participant API as Server
    participant DB as Database
    participant Mail as Email Service

    Admin->>UI: Select Deactivate on a doctor
    UI->>API: Request deactivation of the doctor
    API->>DB: Find future appointments (Confirmed or Rescheduled, not started)
    DB-->>API: Affected appointments

    opt Future appointments exist (UC-40 Handle affected appointments)
        API-->>UI: Affected appointments list
        UI-->>Admin: Show appointments to reassign or cancel
        loop Until no affected appointments remain
            alt Admin selects Reassign
                Admin->>UI: Select Reassign
                UI->>API: Request eligible doctors
                API->>DB: Find active doctors, same specialisation, with a free slot at the same start time
                DB-->>API: Eligible doctors
                API-->>UI: Eligible doctors
                Admin->>UI: Select new doctor
                UI->>API: Reassign appointment
                API->>DB: One transaction: move to the new doctor's slot (same reference, date and time), status Rescheduled, history row, audit row, notification rows (PENDING)
            else Admin selects Cancel appointment
                Admin->>UI: Select Cancel appointment and confirm
                UI->>API: Cancel appointment
                API->>DB: One transaction: status Cancelled (source ADMIN, reason "Cancelled by clinic"), free the slot, history row, audit row, notification rows (PENDING)
            end
            API--)Mail: After the commit: notify patient and doctor(s) (UC-29 Send notification)
            API-->>UI: Updated list of remaining appointments
        end
    end

    UI-->>Admin: Show confirm dialog
    Admin->>UI: Select Deactivate doctor
    UI->>API: Confirm deactivation

    API->>DB: One transaction: re-check no future appointments remain
    alt New future appointment found (booked meanwhile)
        API-->>UI: Affected appointments list
        UI-->>Admin: Show the new appointments to handle first
    else None remain
        API->>DB: Doctor and user account inactive, revoke the doctor's sessions, audit ACCOUNT_DEACTIVATED
        API-->>UI: Success
        UI-->>Admin: Show success message
    end
```

---

## Wireframe screens (to draw, see `docs/design/wireframes/admin/`)

One draw.io page per screen, all three fidelity levels, mobile 360 and desktop 1280 (style guide section 8). One PNG per screen.

| Screen | Use case | Requirements |
| --- | --- | --- |
| Doctor list (search, filters: specialisation, clinic, status; Deactivate / Reactivate) | UC-39 | FR-ADM-06, FR-ADM-07 |
| Add / edit doctor (no password field) | UC-39 | FR-ADM-01 to 05 |
| Deactivate doctor confirmation | UC-39 | FR-ADM-07 |
| Affected appointments (reassign or cancel) | UC-40 | FR-ADM-08 |
| Service list (status filter) and Add / edit service; also used for specialisations and consultation types | UC-41, UC-43 | FR-ADM-09 to 12 |
| Clinic list (status filter) and Add / edit clinic | UC-42 | FR-ADM-13 to 15 |
| Doctor schedule and Add / edit session | UC-44 | FR-ADM-16 to 19 |
| Reports (filters, totals, chart, download) | UC-45, UC-46 | FR-RPT-01 to 11 |

## Notes for the reviewer

- Patient names appear on the Affected appointments screen only. Reports never show them (FR-RPT-09).
- A new doctor never gets a password from the administrator: the account is created without one and the doctor sets it through the one-time setup link (CC-30 4.7, CC-9 SEC-ID-05, UC-48).
- FR-RPT-11 (download) is shown as an alternative flow until its MoSCoW priority is set in CC-12.
- The CC-13 diagram shows UC-40 extending UC-39 and UC-44. FR-ADM-12 and FR-ADM-15 also need it for services and clinics, so two «extend» arrows (UC-40 → UC-41, UC-40 → UC-42) and an «include» arrow (UC-40 → UC-29) are to be added in CC-13.
