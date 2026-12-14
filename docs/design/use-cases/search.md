# Search, profiles and dashboard: use case narratives (CC-28)

| Item | Value |
| --- | --- |
| Jira ticket | CC-28 Search and profile use case narratives, sequence diagram and wireframes |
| Owner | Hiruni |
| Reviewer | Ruksha |
| Use cases | UC-08 Search doctors and services, UC-09 View doctor profile, UC-10 Manage patient profile, UC-11 View patient dashboard (CC-13 use case diagram, "Search" page) |
| Requirements | CC-5 FR-SRCH-01 to 13, FR-DPROF-01 to 08, FR-PPROF-01 to 08, FR-PDASH-01 to 10 |
| Template | `docs/design/templates/use-case-narrative-template.md` (CC-77) |
| Wireframes | `docs/design/wireframes/search/` (Low, Mid and High fidelity, mobile and desktop) |
| Sequence diagram | `search-sequence.png` (source `search-sequence.drawio`), section 5 |

Actors follow the CC-13 diagram: **Visitor** (not logged in) and **Patient**, who inherits everything a Visitor can do. Sample data in the examples is the fictional CC-26 seed data.

---

## 1. UC-08 Search doctors and services

| Field | Value |
| --- | --- |
| ID | UC-08 |
| Name | Search doctors and services |
| Primary actor | Visitor (and Patient, by inheritance) |
| Other actors | None |
| Description | The user finds active doctors and healthcare services across all clinics, using a name search and filters, and sees each doctor's next free time. |
| Trigger | The user opens **Find a doctor**, or selects a service on the patient dashboard (UC-11). |
| Preconditions | 1. Doctors, services, clinics and schedules have been set up by administrators (CC-5 A1, CC-6). <br> 2. No login is needed (AS-04, *proposed* decision 7). |
| Postconditions | 1. The user sees a list of doctors who match **all** selected filters, or a "no results" message. <br> 2. Nothing in the system is changed. |
| Includes / extends | None. The user can continue to UC-09 View doctor profile. |
| Related requirements | CC-5 FR-SRCH-01 to 13, FR-PPROF-08; CC-10 NFR-PERF-01 |
| Related wireframes | `find-doctor.png`, `search-results.png`, `no-results.png` |

**Main flow**

1. User opens **Find a doctor**.
2. System shows the directory of all active doctors and services from all clinics (FR-SRCH-01), with search and filter options. Deactivated doctors, services and clinics are never shown (FR-SRCH-12).
3. User types all or part of a doctor's name, or a service name, and/or chooses filters: specialisation, service, clinic, consultation type and a date range for availability (FR-SRCH-02 to 06, 08).
4. User selects **Show results**.
5. System finds the doctors who match **all** chosen filters (FR-SRCH-07). Name matching ignores letter case and accepts part of the name (FR-SRCH-08). With a date range, only doctors with at least one free time slot in it are included; booked and past slots never count as free (FR-SRCH-05, 13).
6. System shows the results within 2 seconds (NFR-PERF-01). Each result shows the doctor's name, specialisation, clinic location(s), consultation types, fee and next available time slot (FR-SRCH-09). Active filters are shown as removable chips.
7. User selects **View profile** on a result (FR-SRCH-11).
8. Use case ends; UC-09 View doctor profile starts.

**Alternative flows**

- **2a. The user is a logged-in patient with preferences**
  1. System pre-selects the patient's preferred clinic and consultation type as filters (FR-PPROF-08) and says so in a short note.
  2. Patient can change or remove them. Return to step 3.
- **3a. User browses instead of searching**
  1. User selects a specialisation or service from the "Browse" lists.
  2. System applies it as a filter. Continue at step 5.
- **5a. No doctor matches all filters**
  1. System shows "No doctors match all your filters" with the active filters still visible and the options **Clear all filters** and **Choose more dates** (FR-SRCH-10).
  2. User removes a filter or clears them. Return to step 5.
- **5b. A filter value is not valid** (for example, the end date is before the start date)
  1. System shows a message next to the field saying how to fix it (NFR-USE-02) and does not search.
  2. Return to step 3.
- **6a. User removes one active filter chip**
  1. System runs the search again without that filter. Continue at step 6.

---

## 2. UC-09 View doctor profile

| Field | Value |
| --- | --- |
| ID | UC-09 |
| Name | View doctor profile |
| Primary actor | Visitor (and Patient, by inheritance) |
| Other actors | None |
| Description | The user sees a doctor's details and free time slots, picks a free time and continues to booking. |
| Trigger | The user selects **View profile** in the search results (UC-08) or opens a link to a doctor's profile. |
| Preconditions | 1. The doctor exists. <br> 2. No login is needed to view (AS-04); login is needed to book. |
| Postconditions | 1. The user has seen the doctor's clinics, consultation types, fee and free times. <br> 2. If the user chose a time, UC-12 Book appointment starts with that slot. No data is changed by this use case. |
| Includes / extends | Leads to UC-12 Book appointment (CC-3, CC-76). A visitor goes through UC-03 Log in or UC-01 Register first. |
| Related requirements | CC-5 FR-DPROF-01 to 08; CC-3 FR-BOOK-01, 02 |
| Related wireframes | `doctor-profile.png` |

**Main flow**

1. User opens the doctor's profile.
2. System shows the doctor's profile page (FR-DPROF-01): name and specialisation (FR-DPROF-02), every clinic where the doctor consults (FR-DPROF-03), the consultation types offered (FR-DPROF-04), the fee, a short biography, and the dates that have free time slots (FR-DPROF-05).
3. User selects a date.
4. System shows that day's free times, each with its clinic and consultation type. Past and already-booked slots are not shown (FR-DPROF-06).
5. User selects a free time and **Continue to booking** (FR-DPROF-07).
6. Use case ends; UC-12 Book appointment starts with the chosen slot.

**Alternative flows**

- **1a. The doctor has been deactivated** (or the link is wrong)
  1. System shows "This doctor is not available" instead of the profile, with a link back to **Find a doctor** (FR-DPROF-08).
  2. Use case ends.
- **2a. The doctor has no free slots in the coming weeks**
  1. System shows the profile with "No free times at the moment" and a link to search for other doctors.
  2. Use case ends.
- **5a. The user is a visitor (not logged in)**
  1. System shows a note that login is needed, then asks the user to log in (UC-03) or register (UC-01).
  2. After logging in, the system brings the user back to the same doctor and the same slot (FR-DPROF-07). Continue at step 6.
- **6a. The slot was taken by someone else in the meantime**
  1. Detected when booking starts (CC-3 FR-BOOK-05): system shows "This slot is no longer free. Please choose another time." and refreshes the free times.
  2. Return to step 4.

---

## 3. UC-10 Manage patient profile

| Field | Value |
| --- | --- |
| ID | UC-10 |
| Name | Manage patient profile |
| Primary actor | Patient |
| Other actors | None |
| Description | The patient views and updates their own details, appointment preferences and optional notification settings. |
| Trigger | The patient selects **Profile** in the menu or **My profile** on the dashboard. |
| Preconditions | 1. The patient is logged in (CC-2 FR-LOG-06). <br> 2. The profile exists; it was created at registration (FR-PPROF-01). |
| Postconditions | 1. Valid changes are saved and a confirmation is shown. <br> 2. If any field is invalid, nothing is saved. <br> 3. Email and NIC/passport are unchanged. |
| Includes / extends | Links to UC-49 Close account (CC-74) and to changing the password (CC-30 4.6). |
| Related requirements | CC-5 FR-PPROF-01 to 07; CC-4 FR-NOT-11, FR-NOT-13; CC-2 FR-RBAC-06 |
| Related wireframes | `my-profile.png` |

**Main flow**

1. Patient opens **My profile**.
2. System shows the patient's own profile (FR-PPROF-02, FR-RBAC-06): full name, email, NIC or passport number, mobile number, address, appointment preferences (preferred clinic, consultation type, contact method) and notification settings.
3. Patient changes their full name and/or contact details (FR-PPROF-03).
4. Patient changes their appointment preferences (FR-PPROF-04) and/or turns the optional reminder or email copies on or off (CC-4 FR-NOT-13).
5. Patient selects **Save changes**.
6. System checks that all mandatory fields are filled in and correctly formatted (FR-PPROF-05).
7. System saves the changes.
8. System shows "Your profile changes were saved" (FR-PPROF-06).
9. Use case ends.

**Alternative flows**

- **3a. Patient tries to change the email or NIC/passport number**
  1. These fields are read-only. System shows how to change them: email through the verification process (CC-9), NIC/passport by asking the clinic (FR-PPROF-07).
  2. Return to step 3.
- **6a. A field is missing or wrongly formatted** (for example, a mobile number that is too short)
  1. System shows a message under each wrong field saying how to fix it, and saves **nothing** (FR-PPROF-05, NFR-USE-02).
  2. Return to step 3.
- **5a. Patient selects Cancel**
  1. System discards the changes and shows the saved profile again.
  2. Use case ends.
- **7a. Saving fails** (for example, the server cannot be reached)
  1. System shows a message that the changes were not saved and keeps what the patient typed, so they can try again (NFR-USE-03).
  2. Return to step 5.

---

## 4. UC-11 View patient dashboard

| Field | Value |
| --- | --- |
| ID | UC-11 |
| Name | View patient dashboard |
| Primary actor | Patient |
| Other actors | None |
| Description | The patient sees their upcoming and previous appointments, notifications and the available services in one place. |
| Trigger | The patient logs in (the dashboard opens automatically, CC-2 FR-LOG-04) or selects **My appointments**. |
| Preconditions | 1. The patient is logged in. |
| Postconditions | 1. Notifications marked as read stay read. <br> 2. Nothing else is changed. |
| Includes / extends | Leads to UC-08 (services and Find a doctor), UC-10 (My profile), UC-19 View appointment details and from there UC-13 Reschedule / UC-14 Cancel (CC-3). |
| Related requirements | CC-5 FR-PDASH-01 to 10; CC-4 FR-NOT-09; CC-3 FR-STAT-01; CC-9 SEC-ID-01 |
| Related wireframes | `patient-dashboard.png` |

**Main flow**

1. Patient logs in.
2. System opens the dashboard (FR-PDASH-01).
3. System shows the upcoming appointments, soonest first (FR-PDASH-02), and the previous appointments, most recent first (FR-PDASH-03). Each shows the doctor's name, specialisation, clinic, date, time, consultation type and status (FR-PDASH-04) as a coloured badge: Pending, Confirmed, Rescheduled, Cancelled or Completed (FR-PDASH-05, CC-77 style guide).
4. System shows the patient's notifications with the unread ones marked and an unread count (FR-PDASH-06, CC-4 FR-NOT-09).
5. System shows the active healthcare services and links to **Find a doctor** and **My profile** (FR-PDASH-07, 10).
6. Patient selects **View details** on an appointment.
7. System shows the appointment's full details, with the reschedule and cancel options for an upcoming appointment (FR-PDASH-08, CC-3 UC-19).
8. Use case ends.

**Alternative flows**

- **3a. Patient has no upcoming appointments**
  1. System shows "You have no upcoming appointments" with a link to **Find a doctor** (FR-PDASH-09).
  2. Continue at step 4.
- **3b. Patient's email address is not verified yet**
  1. System shows a banner "Please verify your email address to book appointments" with **Resend link** (CC-9 SEC-ID-01, CC-30 4.3).
  2. Continue at step 4.
- **4a. Patient selects Mark all as read** (or opens one notification)
  1. System marks the notification(s) as read and updates the unread count (FR-PDASH-06).
  2. Continue at step 5.
- **6a. Patient selects a service instead**
  1. System opens **Find a doctor** filtered by that service (FR-PDASH-07). UC-08 starts.
  2. Use case ends.

---

## 5. Sequence diagram: search with filters and choose a free slot

![Sequence: search with filters and choose a free slot](search-sequence.png)

*Figure: steps 1–8 are UC-08, 9–23 are UC-09, and 24–27 hand over to UC-12 Book appointment (CC-76). Every call passes through the API layers described in CC-25 (routes and controllers → service → Prisma). Endpoint names are proposals; the final list is in CC-75.*

## 6. Wireframes

All screens are in `docs/design/wireframes/search/search-wireframes.drawio`, one page per screen with Low, Mid and High fidelity for mobile (360 px) and desktop (1280 px), following the CC-77 template and style guide.

| Screen | Use case | Image |
| --- | --- | --- |
| Find a doctor | UC-08 | [find-doctor.png](../wireframes/search/find-doctor.png) |
| Search results | UC-08 | [search-results.png](../wireframes/search/search-results.png) |
| No results | UC-08 (5a) | [no-results.png](../wireframes/search/no-results.png) |
| Doctor profile | UC-09 | [doctor-profile.png](../wireframes/search/doctor-profile.png) |
| My profile | UC-10 | [my-profile.png](../wireframes/search/my-profile.png) |
| Patient dashboard | UC-11 | [patient-dashboard.png](../wireframes/search/patient-dashboard.png) |

## 7. Requirement coverage

| Requirement group | Covered in |
| --- | --- |
| FR-SRCH-01 to 13 | UC-08 main flow 2–7, alternative flows 2a, 3a, 5a, 5b, 6a; sequence steps 1–8 |
| FR-DPROF-01 to 08 | UC-09 main flow 2–5, alternative flows 1a, 5a; sequence steps 9–26 |
| FR-PPROF-01 to 08 | UC-10 main flow 2–8, alternative flows 3a, 6a; FR-PPROF-08 in UC-08 2a |
| FR-PDASH-01 to 10 | UC-11 main flow 2–7, alternative flows 3a, 4a, 6a |
