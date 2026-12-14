# CC-5 Brief analysis: search, doctor profiles, patient profile and dashboard

- **Jira ticket:** CC-5 (Sprint 1)
- **Owner:** Hiruni
- **Reviewer:** Chamathka
- **Source:** CI6125 Software Development Practice coursework brief 2026-27
- **Status:** Draft for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

## 1. Purpose and scope

This document analyses the coursework brief and turns every statement about finding doctors and
services, doctor profiles, the patient profile and the patient dashboard into numbered, testable
functional requirements.

In scope: the doctor and healthcare service directory, search and filters, doctor profiles,
viewing and updating the patient profile and appointment preferences, and the patient dashboard.

Out of scope here (covered by other tickets):

- Registration, login, roles and access control: **CC-2** (Nandun).
- Booking, rescheduling, cancelling and doctor availability: **CC-3** (Chavinda).
- Sending notifications and the support facility: **CC-4** (Chamathka).
- Adding, updating and deactivating doctors, services and clinics: **CC-6** (Ruksha).
- Security and privacy rules such as "own data only": **CC-9** (Nandun).
- Performance, for example how fast search results load: **CC-10** (Chavinda).

## 2. Source statements from the brief

Each requirement traces back to one or more of these statements.

| Ref | Brief statement | Section of the brief |
| --- | --- | --- |
| S1 | "Provide a centralised directory where patients can search for doctors and healthcare services by specialization, clinic, availability, and consultation type." | High-level objectives |
| S2 | "Patients should be able to search for doctors and services and view doctor profiles, specialisation, clinic location, consultation type, and available time slots." | Expected features |
| S3 | "Patients should be able to select an available time slot and make an appointment through the system." | Expected features |
| S4 | "Enable patients to maintain their profiles and view their upcoming and previous appointments." | High-level objectives |
| S5 | "Patients must register using a valid email address and create a profile containing their name, contact details, and relevant appointment preferences." | Expected features |
| S6 | "A personalised patient dashboard should display upcoming appointments, previous appointments, notifications, and available services." | Expected features |
| S7 | "Clinic administrators should be able to add, update, deactivate, and manage doctors, healthcare services, schedules, and clinic information." | Expected features |
| S8 | "The system must ensure data security and privacy protection." | Mandatory requirements |

## 3. Analysis of the statements

- **S1** names four search criteria: specialisation, clinic, availability and consultation type.
  The word *centralized* means one directory across all participating clinics, not one per clinic.
  Patients will often want to combine criteria (for example a cardiologist at a Colombo clinic
  this week), so the filters must work together.
- **S2** lists what a doctor profile must show: specialisation, clinic location, consultation type
  and available time slots. Because a slot shown as free must really be bookable (S3), the slots
  must come from the live schedule managed in CC-3, not a copy.
- **S3** connects the profile to booking. Selecting a slot hands over to the booking process in
  CC-3, so CC-5 ends at "slot selected".
- **S4** and **S5** together define the patient profile: name, contact details and appointment
  preferences, created at registration (CC-2) and *maintained* afterwards, which means the patient
  can view and update it. The brief does not say what "appointment preferences" are. CC-2 uses
  preferred clinic, preferred consultation type and preferred contact method, and this document
  uses the same list.
- **S6** lists four things on the dashboard. "Available services" is not explained in the brief.
  It is read here as a short list of the active healthcare services, each linking to the
  directory filtered by that service (question 5).
- **S7** says administrators can *deactivate* doctors and services, so deactivated records must
  disappear from the directory, search results and profiles (this is also item O5 in CC-9).
- **S8** means a patient's profile, appointments and notifications are private. The rules are
  already written in CC-2 and CC-9, so they are referenced in section 6 instead of repeated.

In this document **user** means anyone using the directory, whether a guest or a logged-in
patient (assumption A3). **Patient** means a logged-in user with the Patient role.

## 4. Functional requirements

Type: **E** = explicit in the brief, **D** = derived directly from a brief statement
(the reasoning is in section 3).

### 4.1 Directory and search (FR-SRCH)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-SRCH-01 | The system shall provide one central directory of the active doctors and healthcare services of all participating clinics. | S1 | E |
| FR-SRCH-02 | The system shall allow users to search for doctors by medical specialisation. | S1, S2 | E |
| FR-SRCH-03 | The system shall allow users to search for healthcare services by service name. | S1, S2 | E |
| FR-SRCH-04 | The system shall allow users to filter doctors by clinic location. | S1 | E |
| FR-SRCH-05 | The system shall allow users to filter doctors by availability, showing only doctors who have at least one free time slot on a chosen date or within a chosen date range. | S1 | E |
| FR-SRCH-06 | The system shall allow users to filter doctors by consultation type (assumption A5). | S1 | E |
| FR-SRCH-07 | The system shall allow users to apply several filters at the same time. The results shall match all selected filters. | S1 | D |
| FR-SRCH-08 | The system shall allow users to search for a doctor by name. Matching shall ignore letter case and accept part of the name (assumption A7). | S1 | D |
| FR-SRCH-09 | Each search result shall show the doctor's name, specialisation, clinic location, consultation types and next available time slot. | S2 | D |
| FR-SRCH-10 | When no doctors or services match, the system shall show a "no results" message and offer to clear the filters. | S1 | D |
| FR-SRCH-11 | The system shall allow users to select a doctor in the search results to open that doctor's profile. | S2 | D |
| FR-SRCH-12 | The system shall exclude deactivated doctors, healthcare services and clinics from the directory and all search results. | S7 | D |
| FR-SRCH-13 | A time slot that has already been booked shall not be shown as available in the search results. | S2, S3 | D |

### 4.2 Doctor profiles (FR-DPROF)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-DPROF-01 | The system shall provide a profile page for each active doctor. | S2 | E |
| FR-DPROF-02 | The doctor profile shall show the doctor's name and medical specialisation. | S2 | E |
| FR-DPROF-03 | The doctor profile shall show every clinic location where the doctor consults (assumption A4). | S2 | E |
| FR-DPROF-04 | The doctor profile shall show the consultation types the doctor offers. | S2 | E |
| FR-DPROF-05 | The doctor profile shall show the dates on which the doctor has free time slots. | S2 | E |
| FR-DPROF-06 | When the user selects a date, the system shall show the doctor's free time slots for that date, with the clinic and consultation type of each slot. Past and already-booked slots shall not be shown. | S2, S3 | E/D |
| FR-DPROF-07 | The system shall allow the user to select a free time slot and continue to booking (CC-3). If the user is not logged in, the system shall ask them to log in or register and then return them to the same slot. | S3 | D |
| FR-DPROF-08 | If a doctor is deactivated, their profile shall no longer be shown, and an old link to it shall show a "doctor not available" message. | S7 | D |

### 4.3 Patient profile (FR-PPROF)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-PPROF-01 | The system shall keep one profile for each registered patient containing full name, contact details and appointment preferences. The profile is created at registration (CC-2 FR-REG-03 and FR-REG-05). | S5 | E |
| FR-PPROF-02 | The system shall allow a patient to view their profile. | S4 | E |
| FR-PPROF-03 | The system shall allow a patient to update their full name and contact details. | S4 | E |
| FR-PPROF-04 | The system shall allow a patient to set and change their appointment preferences: preferred clinic, preferred consultation type and preferred contact method. | S4, S5 | E |
| FR-PPROF-05 | The system shall check that all mandatory fields are filled in and correctly formatted before saving. If a check fails, the system shall show which field is wrong and save nothing. | S5 | D |
| FR-PPROF-06 | The system shall confirm to the patient when their profile changes have been saved. | S4 | D |
| FR-PPROF-07 | A patient shall not be able to change their email address or NIC/passport number from the profile page. Email changes follow the verification process in CC-9, and NIC/passport corrections are made by an administrator, so the duplicate-account checks in CC-2 (FR-DUP) cannot be bypassed. | S5 | D |
| FR-PPROF-08 | When a logged-in patient opens the directory, the system shall pre-select their preferred clinic and consultation type as filters, which the patient can change (question 4). | S5 | D |

### 4.4 Patient dashboard (FR-PDASH)

| ID | Requirement | Source | Type |
| --- | --- | --- | --- |
| FR-PDASH-01 | The system shall provide a personal dashboard that a patient sees after logging in (CC-2 FR-LOG-04). | S6 | E |
| FR-PDASH-02 | The dashboard shall list the patient's upcoming appointments, soonest first. | S4, S6 | E |
| FR-PDASH-03 | The dashboard shall list the patient's previous appointments, most recent first. | S4, S6 | E |
| FR-PDASH-04 | Each appointment shall show the doctor's name, specialisation, clinic location, date, time, consultation type and status. | S6 | D |
| FR-PDASH-05 | Appointment status shall be one of: Pending, Confirmed, Rescheduled, Cancelled or Completed (to be agreed with CC-3, question 3). | S6 | D |
| FR-PDASH-06 | The dashboard shall show the patient's appointment notifications (booking confirmations, changes, cancellations and reminders), mark unread ones and let the patient mark them as read. | S6 | E |
| FR-PDASH-07 | The dashboard shall show the active healthcare services. Selecting a service shall open the directory filtered by that service (question 5). | S6 | E |
| FR-PDASH-08 | The system shall allow the patient to select an appointment to see its full details and, for upcoming appointments, the reschedule and cancel options from CC-3. | S4, S6 | D |
| FR-PDASH-09 | When the patient has no upcoming appointments, the dashboard shall say so and link to the directory. | S6 | D |
| FR-PDASH-10 | The dashboard shall link to the directory and search and to the patient's profile. | S4, S6 | D |

## 5. Links to other tickets

| CC-5 item | Depends on |
| --- | --- |
| Free time slots in search and profiles (FR-SRCH-05, FR-SRCH-13, FR-DPROF-05 to 07) | Doctor availability and booking in CC-3 |
| Appointment statuses (FR-PDASH-05) | Status list in CC-3 |
| Notifications shown on the dashboard (FR-PDASH-06) | Notification events in CC-4 |
| Deactivated doctors, services and clinics (FR-SRCH-12, FR-DPROF-08) | Admin management in CC-6 |
| Profile created at registration, preferences list (FR-PPROF-01, FR-PPROF-04) | CC-2 FR-REG-03 and FR-REG-05 |
| Email change process (FR-PPROF-07) | CC-9 |
| Search response time | CC-10 |

## 6. Security and privacy (referenced, not repeated)

These come from S8 and are already written in other documents:

- A patient can view and change only their own profile, appointments and notifications:
  **CC-2 FR-RBAC-06** and **CC-9 SEC-AC-02** (object ownership).
- Every profile and dashboard request is checked on the server, not only hidden in the user
  interface: **CC-2 FR-RBAC-03**.
- The directory shows only public doctor information. No patient data appears in search results
  or doctor profiles: **CC-9 PRV** requirements.
- Input checks on profile fields to stop harmful input: **CC-9 SEC-IN**.

## 7. Assumptions (for the CC-11 list)

| ID | Assumption | Reason |
| --- | --- | --- |
| A1 | Doctor, service and clinic information is entered and kept up to date by administrators (CC-6). | S7 gives this job to clinic administrators. |
| A2 | Free time slots come from the doctors' schedules managed in CC-3. | S2 and S3 need slots that are really bookable. |
| A3 | The directory, search and doctor profiles can be used without logging in; booking needs login. | Same as CC-2 assumption A4. Existing systems such as eChannelling and Doc990 work this way. To be confirmed at the review. |
| A4 | A doctor can consult at more than one clinic, and each slot belongs to one clinic. | Common in Sri Lankan channelling centres; S1 lists clinic as a separate search criterion. |
| A5 | Consultation types are a fixed list kept by administrators, for example In-person and Video. | The brief uses "consultation type" but does not list the types. |
| A6 | Notifications on the dashboard are in-app. Whether email is also sent is decided in CC-4. | S6 only says the dashboard displays notifications. |
| A7 | Users can also search for a doctor by name. | Not in the brief, but patients often know the doctor they want. Easy to drop at the review. |

## 8. Questions for the review meeting (Fri 6 Nov)

1. Can the directory, search and doctor profiles be used without logging in (A3 and CC-2 A4)?
   This affects FR-DPROF-07 and CC-2 FR-LOG-06.
2. Which consultation types does ChronoCare offer (A5)? CC-3 and CC-6 need the same list.
3. Do we agree on the appointment statuses Pending, Confirmed, Rescheduled, Cancelled and
   Completed (FR-PDASH-05)? Chavinda to confirm in CC-3.
4. Are the preferences preferred clinic, consultation type and contact method, and should they
   pre-fill the search filters (FR-PPROF-04, FR-PPROF-08)?
5. Is our reading of "available services" on the dashboard correct (FR-PDASH-07)?
