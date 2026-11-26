# CC-86 Sprint 3 review and retrospective; Sprint 4 planning

- **Jira ticket:** CC-86 (Sprint 3, epic CC-71 Scrum and project management)
- **Notes by:** Chamathka (assignee)
- **Reviewer:** Nandun
- **Output:** `docs/meetings/sprint-3-retro.md` + screenshot of the meeting
- **Date, time and place:** to be recorded at the meeting
- **Status:** Draft prepared from the Jira board and the GitHub repository on Tue 24 Nov 2026. Nothing in this file is recorded as said by a named person. The team adds its own points at the meeting (section 4.5). Times are Sri Lanka time.

## 1. Attendance

| Name | Role in the team | Present |
| --- | --- | --- |
| Chamathka Ramawickrama | Team leader, QA | |
| Nandun De Silva | Back-end and Security lead | |
| Chavinda Wijethilake | Back-end and database developer | |
| Hirunie Gunawardena | Front-end and UI/UX lead | |
| Ruksha Mohideen | Design lead (UML, wireframes) | |

## 2. Purpose and agenda

- Show what Sprint 3 delivered.
- Check actions R1 to R8 from the Sprint 2 retrospective.
- Agree what went well, what to improve, and the actions with owners.
- Complete Sprint 3 in Jira, move unfinished work to Sprint 4 and start Sprint 4.

## 3. Sprint 3 review

### 3.1 Result (Jira, read on Tue 24 Nov 2026)

| Measure | Value |
| --- | --- |
| Sprint | CC Sprint 3 (board 3) |
| Planned dates | Sat 14 Nov, 15:09 to Wed 18 Nov, 23:59 |
| Jira state on 24 Nov | **Still active**, six days after the planned end |
| Planned | 18 tickets, 64 points |
| Done | 9 tickets, 38 points (59%) |
| Not Done | 9 tickets, 26 points |

### 3.2 Tickets

| Ticket | Task | Owner | Pts | Status on 24 Nov | Evidence |
| --- | --- | --- | --- | --- | --- |
| CC-38 | Verify email address | Nandun | 5 | **Done** | #51 |
| CC-39 | Reset a forgotten password | Nandun | 3 | **Done** | #54 |
| CC-40 | Admin manages users and roles | Nandun | 5 | **Done** | #55 |
| CC-87 | Administrator second factor decision | Nandun | 1 | **Done** | #53 |
| CC-88 | Real-MySQL tests and MySQL in CI | Nandun | 3 | **Done** | #52 |
| CC-41 | Book a slot without double-booking | Chavinda | 8 | **Done** | #60 |
| CC-42 | Search doctors and services | Hirunie | 5 | **Done** | #59 |
| CC-45 | Admin manages doctors | Ruksha | 5 | **Done** | #56 |
| CC-46 | Admin manages healthcare services | Ruksha | 3 | **Done** | #58 |
| CC-47 | Write Chapter 3: Design | Ruksha | 3 | In Review | #57 and #61 are merged, so the card may be ready for Done |
| CC-89 | FR-BOOK-04 change request | Chavinda | 1 | In Review | #62, changes requested on 24 Nov |
| CC-43 | Doctor profile with free slots | Hirunie | 3 | In Progress | Profile and availability were merged in #60. Confirm what is left. |
| CC-44 | Submit a support request | Chamathka | 5 | In Progress | Pull request to be opened |
| CC-83 | Sprint 2 review and retrospective | Chamathka | 1 | In Progress | Needs the meeting record |
| CC-86 | Sprint 3 review and retrospective (this ticket) | Chamathka | 1 | To Do | This document |
| CC-15 | Assemble Chapter 2 | Hirunie | 5 | To Do | Confirm the state of the shared report |
| CC-37 | Finalise Chapter 2 after the freeze | Hirunie | 5 | To Do | Confirm the state of the shared report |
| CC-78 | Assemble Chapter 3 design draft | Ruksha | 2 | To Do | Confirm the state of the shared report |

### 3.3 Load per person

| Member | Tickets | Points | Done | Not Done |
| --- | --- | --- | --- | --- |
| Nandun | 5 | 17 | 17 | 0 |
| Chavinda | 2 | 9 | 8 | 1 |
| Hirunie | 4 | 18 | 5 | 13 |
| Ruksha | 4 | 13 | 8 | 5 |
| Chamathka | 3 | 7 | 0 | 7 |
| **Total** | **18** | **64** | **38** | **26** |

### 3.4 Demo

Record the result of each item at the meeting.

| Item | Ticket | Result at the meeting |
| --- | --- | --- |
| Doctor and service search | CC-42 | |
| Doctor profile and free slots | CC-41, CC-43 | |
| Booking with the 10-minute hold | CC-41 | |
| Support requests | CC-44 | |
| Admin doctors and services | CC-45, CC-46 | |
| Email verification | CC-38 | |
| Password reset | CC-39 | |
| User management | CC-40 | |

## 4. Retrospective

The points below come from the board and GitHub. The team adds, changes or removes points at the meeting.

### 4.1 What went well

1. All five of the planned authentication, account and CI tickets owned by Nandun were merged by 16 Nov.
2. Admin doctors and services (CC-45, CC-46), search (CC-42) and booking (CC-41) are merged.
3. Every merged Sprint 3 pull request (#51 to #61) shows an approval from another member.
4. CI now runs real MySQL integration tests (CC-88), and CC-41 uses them to prove two patients cannot book the same slot.

### 4.2 What to improve

1. **The sprint overran.** It was planned to end on Wed 18 Nov and was still active on Tue 24 Nov.
2. **Reviews stalled after 17 Nov.** #60 was updated on 17 Nov at 19:11 and approved on 24 Nov. #62 was opened on 17 Nov at 01:16 and first reviewed on 24 Nov.
3. **Work was uneven.** Nandun finished all 17 points, while Hirunie has 13 points and Chamathka 7 points not Done.
4. **The report tickets slipped again.** CC-15, CC-37 and CC-78 (12 points) are still To Do in Jira.
5. **Overlapping work.** CC-41 and CC-42 both built `GET /doctors` and the doctor list page, which caused conflicts in #60.
6. **Jira cards lag behind GitHub.** CC-47 is In Review although its pull requests are merged.

### 4.3 Follow-up on the Sprint 2 retrospective actions

| No. | Action | Status on 24 Nov, from the board and GitHub |
| --- | --- | --- |
| R1 | Review within 24 hours | **Not met** for #60 (re-review) and #62. |
| R2 | Re-request review, and list all points in one round | **Partly met.** Chavinda asked for a re-review of #60 on 17 Nov, but the answer took about six days. |
| R3 | Merge as soon as approved and CI is green | **Met for #60.** Check the others at the meeting. |
| R4 | Start every branch from an up-to-date `develop` | Check at the meeting. |
| R5 | File names and one document per topic | Check at the meeting. |
| R6 | Complete the sprint on its last day and start the next | **Not met.** Sprint 3 is still active and Sprint 4 has not started. |
| R7 | Copy merged design documents into the report weekly | **Partly met.** Chapter 3 is merged (#57, #61), and CC-78 is still To Do. |
| R8 | Real-MySQL tests in CI before the booking rules | **Met.** CC-88 (#52) was merged on 16 Nov, before CC-41. |

### 4.4 Proposed actions

| No. | Action | Owner | By |
| --- | --- | --- | --- |
| T1 | Hold the meeting and record attendance, demo results and team points. | Chamathka | At the meeting |
| T2 | Complete Sprint 3 in Jira and start Sprint 4, moving only agreed tickets. | Scrum Master | At the meeting |
| T3 | Give every Sprint 4 ticket an owner, points and a due date, including CC-92. | All | At the meeting |
| T4 | Fix and merge CC-89 (#62), and record the 10-minute hold decision in CC-16 and CC-11. | Chavinda | Agree at the meeting |
| T5 | Confirm what is left of CC-43 now that #60 is merged. | Hirunie | Agree at the meeting |
| T6 | Confirm the state of CC-15, CC-37, CC-47 and CC-78, and move the cards. | Hirunie, Ruksha | Agree at the meeting |
| T7 | Agree who owns shared routes and pages before two tickets start on them. | All | Sprint 4 |

### 4.5 Team points added at the meeting

*(To be filled in at the meeting: went well, to improve, agreed actions.)*

## 5. Sprint 4 planning

**Sprint:** CC Sprint 4 (id 5). Not started on 24 Nov. Its planned end date in Jira is Tue 24 Nov, so **the dates must be reset at the meeting**.

**In Sprint 4 now:** CC-90 (npm audit upgrades, Nandun, 3 points) and CC-92 (booking row locks, no owner or points yet).

**Proposed carry-over from Sprint 3, for the team to agree:** every ticket still open in section 3.2.

**Key dates:** Fri 4 Dec Chapter 5 draft (CC-65). Wed 9 Dec code freeze. Sat 12 Dec team submission. Mon 14 Dec official deadline.

*(To be filled in at the meeting: Sprint 4 goal, dates, tickets, owners and due dates.)*

## 6. Evidence from Jira and GitHub

| Pull request | Ticket | Opened | Merged | Approved by another member |
| --- | --- | --- | --- | --- |
| #51 | CC-38 | 14 Nov 18:02 | 16 Nov 16:12 | Yes |
| #52 | CC-88 | 16 Nov 13:40 | 16 Nov 16:09 | Yes |
| #53 | CC-87 | 16 Nov 13:58 | 16 Nov 16:06 | Yes |
| #54 | CC-39 | 16 Nov 16:13 | 16 Nov 17:43 | Yes |
| #55 | CC-40 | 16 Nov 16:35 | 16 Nov 17:48 | Yes |
| #56 | CC-45 | 16 Nov 17:34 | 16 Nov 17:52 | Yes |
| #57 | CC-47 | 16 Nov 17:39 | 17 Nov 00:53 | Yes |
| #58 | CC-46 | 16 Nov 17:59 | 16 Nov 18:02 | Yes |
| #59 | CC-42 | 16 Nov 23:54 | 17 Nov 00:08 | Yes |
| #60 | CC-41 | 17 Nov 00:20 | 24 Nov 01:03 | Yes |
| #61 | CC-47 | 17 Nov 00:55 | 17 Nov 01:03 | Yes |
| #62 | CC-89 | 17 Nov 01:16 | Open | Changes requested |

## 7. Done when (from CC-86)

- [ ] Sprint review held and the demo results recorded (section 3.4).
- [ ] Actions R1 to R8 checked, and went well, to improve and actions with owners agreed (section 4).
- [ ] `docs/meetings/sprint-3-retro.md` merged, with the meeting screenshot (`docs/meetings/sprint-3-retro-meet.png`).
- [ ] Sprint 3 completed in Jira and unfinished work moved to Sprint 4.
- [ ] Sprint 4 started with every ticket owned and dated.

## 8. Review

| Reviewer | Comments | Date | Result |
| --- | --- | --- | --- |
| Nandun | | | |
