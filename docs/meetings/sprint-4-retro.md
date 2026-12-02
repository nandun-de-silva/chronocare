# CC-94 Sprint 4 review and retrospective; Sprint 5 planning

- **Jira ticket:** CC-94 (Sprint 4, epic CC-71 Scrum and project management)
- **Notes by:** Ruksha (assignee), written up from the meeting by Nandun
- **Reviewer:** Hirunie
- **Branch:** `docs/CC-94-sprint-4-retro`
- **Output:** `docs/meetings/sprint-4-retro.md`. No screenshot of the meeting was taken.
- **Date and place:** Mon 30 Nov 2026, the last day of Sprint 4, a WhatsApp call. The start and end times were not recorded.
- **Status:** Final. Sections 3 and 6 describe Jira and the GitHub repository (`nandun-de-silva/chronocare`); the ticket table was read from Jira on Wed 2 Dec. The team agreed the review, the retrospective points and the actions as written. Nothing in this file is recorded as said by a named person. Times are Sri Lanka time.

## 1. Attendance

| Name | Role in the team | Present |
| --- | --- | --- |
| Chamathka Ramawickrama | Team leader, QA | Yes |
| Nandun De Silva | Back-end and Security lead | Yes |
| Chavinda Wijethilake | Back-end and database developer | Yes |
| Hirunie Gunawardena | Front-end and UI/UX lead | Yes |
| Ruksha Mohideen | Design lead; Scrum Master (Sprint 4) | Yes |

## 2. Purpose and agenda

- Show what Sprint 4 delivered and record the result.
- Agree what went well, what to improve, and the actions.
- Agree Sprint 5.

## 3. Sprint 4 review

### 3.1 Result (Jira)

| Measure | Value |
| --- | --- |
| Sprint | CC Sprint 4 (board 3) |
| Planned dates (project plan) | Tue 24 Nov to Mon 30 Nov |
| Dates in Jira | Started Sun 29 Nov, 23:45 (after Sprint 3 was closed) to Mon 30 Nov, 23:59 |
| Planned | 16 tickets, 67 points |
| Done | 15 tickets, 66 points |
| To Do | 1 ticket, 1 point (CC-94, this record) |

The Sprint 4 work was done from 24 Nov, while Sprint 3 was still open in Jira, so the Jira burndown of Sprint 4 starts with 1 point (report Figure 6.3).

### 3.2 Tickets

| Ticket | Task | Owner | Pts | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| CC-48 | Reschedule or cancel an appointment | Chavinda | 8 | Done | #78, merged 29 Nov |
| CC-49 | Doctor dashboard | Chavinda | 5 | Done | #74, merged 25 Nov |
| CC-92 | Lock doctor and service rows during booking | Chavinda | 1 | Done | #80, merged 29 Nov |
| CC-50 | Patient profile and preferences | Hirunie | 5 | Done | #69, merged 24 Nov |
| CC-51 | Patient dashboard | Hirunie | 5 | Done | #71, merged 24 Nov |
| CC-52 | Staff respond to support requests | Chamathka | 5 | Done | #85, merged 29 Nov |
| CC-53 | Notifications | Chamathka | 5 | Done | in #87, merged 29 Nov |
| CC-54 | Reception daily appointments | Chamathka | 5 | Done | #87, merged 29 Nov |
| CC-55 | Clinics and clinic schedules | Ruksha | 5 | Done | #72, merged 25 Nov |
| CC-56 | Administrator reports | Ruksha | 5 | Done | #73, merged 25 Nov |
| CC-57 | Security hardening and audit log | Nandun | 5 | Done | #64, merged 24 Nov |
| CC-90 | Upgrade the tools flagged by npm audit | Nandun | 3 | Done | #70, merged 24 Nov |
| CC-91 | Administrator sign-in code | Nandun | 5 | Done | #65, merged 24 Nov |
| CC-93 | Close a patient account | Nandun | 2 | Done | #67, merged 24 Nov |
| CC-95 | Change password | Nandun | 2 | Done | #66, merged 24 Nov |
| CC-94 | Sprint 4 review and retrospective | Ruksha | 1 | To Do | This file |

### 3.3 Demo

The Sprint 4 features were shown to the team members only. No one outside the team saw them. No major defects were found.

## 4. Retrospective

### 4.1 What went well

- The sprint was finished: 15 of 16 tickets and 66 of 67 points are Done.
- No major defects were found in the review.

### 4.2 What to improve

- Some assigned tasks were not finished by their planned dates, which delayed the work that depended on them.

### 4.3 Actions

| Action | Owner | Due |
| --- | --- | --- |
| Carry on with Sprint 5 as planned in Jira | All | 10 Dec |
| Update the Sprint 5 tickets in Jira (done during the meeting) | All | 30 Nov |

## 5. Sprint 5 planning

The team agreed to carry on with the Sprint 5 plan in Jira (30 Nov to 10 Dec): testing (security, Selenium, user acceptance, responsive and performance), deployment and backups, the report chapters, the code freeze and the submission. The Sprint 5 tickets were updated in Jira during the meeting.

## 6. Evidence

- Jira board 3, CC Sprint 4, read on Wed 2 Dec 2026.
- Pull requests listed in section 3.2, all merged into `develop`.
