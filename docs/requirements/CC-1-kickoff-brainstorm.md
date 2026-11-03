# CC-1 Kickoff meeting and role-play brainstorm

- **Jira ticket:** CC-1 (Sprint 1)
- **Notes by:** Chamathka (Scrum Master)
- **Reviewer:** Hiruni
- **Date and time:** Wed 28 Oct 2026, 7:00 pm (online)
- **Where:** Google Meet (meet.google.com/mzy-xuxt-ibs), hosted by Nandun

## 1. Attendance

All five team members attended. The screenshot below was taken at 7:15 pm.
(Six participants are shown because Chamathka joined from two devices.)

| Name | Role in the team | Present |
| --- | --- | --- |
| Chamathka Ramawickrama | Team leader, Scrum Master, Jira administrator | Yes |
| Nandun De Silva | Back-end and Security lead, meeting host | Yes |
| Chavinda Wijethilake | Back-end and database developer | Yes |
| Hirunie Gunawardena | Front-end and UI/UX lead | Yes |
| Ruksha Mohideen | Requirements and QA lead | Yes |

![Google Meet attendance at 7:15 pm](images/CC-1-kickoff-meet.png)

## 2. Purpose of the meeting

- Start Sprint 1 (Wed 28 Oct to Wed 4 Nov): requirements analysis.
- Make sure every member knows their Sprint 1 tickets, files, reviewers and due dates.
- Show the team how to use GitHub and Jira for every task.
- Brainstorm the requirements by role-playing the four user roles of ChronoCare (security and privacy is covered separately as a cross-cutting concern).

## 3. Agenda

1. The coursework brief, the marking scheme and the project plan (v1.1).
2. Sprint 1 tickets and owners, using the Sprint 1 Team Guide.
3. GitHub demo: branch, commit, push and pull request, using Nandun's CC-2 as the example.
4. Jira demo: moving cards, the new In Review column, and the Development panel linked to GitHub.
5. Role-play brainstorm: patient, doctor, receptionist and administrator.
6. Starting Sprint 1 in Jira.

## 4. Decisions

| No. | Decision |
| --- | --- |
| D1 | Sprint 1 runs Wed 28 Oct to Wed 4 Nov. Chamathka starts the sprint in Jira. |
| D2 | Ticket owners, reviewers and due dates are as listed in the Sprint 1 Team Guide (section 5 of these notes). |
| D3 | Every task follows the same workflow: branch from develop, commit with the Jira key, push, open a pull request into develop, add the reviewer, move the card to In Review. |
| D4 | A new **In Review** column is added to the Jira board between In Progress and Done. |
| D5 | develop and main are protected. Work is merged only through a pull request with one approval. |
| D6 | Requirement files are written in Markdown in `docs/requirements/`, following the format of CC-2. PDF copies are kept in the Chrono Care OneDrive folder. |
| D7 | Requirements are reviewed together on Fri 6 Nov and frozen on Sun 8 Nov. |
| D8 | Requirements come from analysing the brief and studying existing systems. No interviews or questionnaires are used. |

## 5. Sprint 1 tickets

| Ticket | Task | Owner | Reviewer | Due |
| --- | --- | --- | --- | --- |
| CC-1 | Kickoff meeting and role-play brainstorm notes | Chamathka | Hiruni | Wed 28 Oct |
| CC-2 | Registration, login, roles and user management | Nandun | Hiruni | Tue 3 Nov |
| CC-3 | Booking, rescheduling, cancellation and doctor availability | Chavinda | Nandun | Tue 3 Nov |
| CC-4 | Support facility, notifications and reception | Chamathka | Ruksha | Tue 3 Nov |
| CC-5 | Search, doctor profiles, patient profile and dashboard | Hiruni | Chamathka | Tue 3 Nov |
| CC-6 | Admin management and reports | Ruksha | Chavinda | Tue 3 Nov |
| CC-7 | Existing systems study (eChannelling, Doc990, ODoc) | Hiruni | Ruksha | Tue 3 Nov |
| CC-8 | Stakeholders and their needs | Ruksha | Hiruni | Tue 3 Nov |
| CC-9 | Hidden, implicit and security requirements | Nandun | Chamathka | Wed 4 Nov |
| CC-10 | Non-functional requirements | Chavinda | Nandun | Wed 4 Nov |
| CC-11 | Assumptions list | Chamathka | Chavinda | Wed 4 Nov |

## 6. Role-play brainstorm

The team role-played the four ChronoCare user roles: patient, doctor, receptionist and administrator.
Each role was covered by a small group, so some members covered more than one role. The group for each
role listed what that user needs and what could go wrong. The points were sent to Chamathka after the
meeting (action I4) and feed into the analysis tickets shown in the last column.

### 6.1 User roles

| Role | Played by | Needs and concerns raised | Feeds into |
| --- | --- | --- | --- |
| Patient | Nandun, Chavinda, Hiruni | • Wants to search for doctors by specialisation, clinic and date and see free time slots, ideally before creating an account.<br>• Worried about two people getting the same slot, or booking a slot that has already passed.<br>• Wants to reschedule or cancel online, get a confirmation and a reminder, and know that only they can see their appointments. | CC-2, CC-3, CC-5 |
| Doctor | Chavinda, Ruksha | • Needs a dashboard showing today's and upcoming appointments.<br>• Wants to set their own sessions and block leave days without losing patients who have already booked.<br>• Should see the details of their own patients only, not every patient in the system. | CC-3, CC-6 |
| Receptionist | Chavinda, Chamathka | • Many patients still phone or walk in, so reception must be able to book, reschedule and cancel for them.<br>• Needs a daily list of the clinic's appointments and a way to mark patients as arrived.<br>• Needs one place to answer patients' inquiries and complaints and show that each one was handled. | CC-3, CC-4 |
| Administrator | Nandun, Ruksha | • Must add, update and deactivate doctors, services and clinics without deleting their history.<br>• Creates staff accounts; doctors and reception staff must not be able to sign up publicly.<br>• Needs reports on appointments, cancellations and service demand over a chosen period. | CC-2, CC-6 |

### 6.2 Cross-cutting concern: security and privacy

Security and privacy is not a user role. It applies to all four roles above, so it is listed separately.

| Concern | Raised by | Needs and concerns raised | Feeds into |
| --- | --- | --- | --- |
| Security and privacy | Nandun | • Passwords must be stored securely, and accounts locked for a while after repeated failed logins.<br>• Each role may see only its own data, and this must be checked on the server, not only hidden on screen.<br>• Logins and admin actions must be logged, and patients must see a privacy notice in line with the PDPA. | CC-9 |

## 7. Open questions raised

These were noted for the requirements review on Fri 6 Nov:

1. Can patients search for doctors without logging in? (CC-2 A4, CC-5 A3)
2. Which appointment statuses will the system use? Proposed: Pending, Confirmed, Rescheduled,
   Cancelled, Completed. (CC-3, CC-5, CC-6)
3. Who can edit a doctor's schedule: the doctor, the administrator, or both? (CC-3, CC-6)
4. What happens to booked appointments when a doctor, service or clinic is deactivated? (CC-6, CC-9)
5. Is the doctor's login account created when the administrator adds the doctor? (CC-2, CC-6)

### 7.1 Where each question has been answered (added 3 Nov)

The questions above are kept as they were raised in the meeting. Since then, the requirement files
have answered most of them. The final answers are agreed at the review on Fri 6 Nov.

| No. | Answer so far | Where | Status |
| --- | --- | --- | --- |
| 1 | Yes. The directory, search and doctor profiles are public; booking needs login. | CC-2 A4, FR-LOG-06; CC-5 A3, FR-DPROF-07; CC-11 AS-04 | Proposed, confirm at review |
| 2 | Five statuses: Pending, Confirmed, Rescheduled, Cancelled, Completed. Pending is only a short hold while a patient finishes booking. "Arrived" is a separate indicator, not a status. | CC-3 FR-STAT-01, FR-STAT-02; CC-4 FR-REC-09; CC-5 FR-PDASH-05; CC-6 FR-RPT-04; CC-11 AS-33 | Answered |
| 3 | Both. The doctor changes their own sessions and administrators can change any schedule, with the same rules. Still open: whether reception staff can also change their clinic's schedules (CC-3 FR-AVL-07 and CC-6 A3 allow it; CC-4 A10 proposes view only). | CC-3 FR-AVL-01, FR-AVL-07; CC-6 FR-ADM-16 to 19; CC-4 Q2; CC-11 AS-13 | Partly answered, decide at review |
| 4 | The administrator sees the future appointments first and reassigns or cancels each one; patients are notified; nothing is deleted, and the deactivated item disappears from search. | CC-6 FR-ADM-08; CC-4 FR-NOT-08; CC-5 FR-SRCH-12; CC-11 AS-14 | Answered |
| 5 | Yes. The Doctor login account is created in the same step as the doctor record. | CC-6 FR-ADM-04; CC-2 FR-USR-01; CC-11 AS-01 | Answered |

## 8. Issues and actions

| No. | Issue | Action | Owner | By |
| --- | --- | --- | --- | --- |
| I1 | Some members were unsure how to start their tasks. | Walked through the Sprint 1 Team Guide and used CC-2 as the example to copy. | Chamathka | Done in meeting |
| I2 | Git was not yet set up on every laptop. | Set up Git and cloned the repository with each member after the meeting; use the HTTPS link, not SSH. | Nandun | Thu 29 Oct |
| I3 | All Sprint 1 pull requests need a review. | Reviewers approve or comment within one day of a PR being opened. | All | Ongoing |
| I4 | Brainstorm points need to be recorded. | Each member sends 2–3 points from their role to Chamathka for section 6. | All | Thu 29 Oct |

## 9. Next meeting

Requirements review on **Fri 6 Nov**: go through every Sprint 1 file, answer the open questions in
section 7, and agree the changes before the freeze on Sun 8 Nov.
