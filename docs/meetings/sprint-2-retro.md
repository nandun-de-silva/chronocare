# CC-83 Sprint 2 review and retrospective

- **Jira ticket:** CC-83 (plan ref S2-23; carried over to Sprint 3)
- **Notes by:** Chamathka (assignee)
- **Reviewer:** Nandun
- **Branch:** `docs/CC-83-sprint-2-retro` (pull request #82). It replaces the v1 draft that was merged on 14 Nov as #50.
- **Output:** `docs/meetings/sprint-2-retro.md`. No screenshot of the meeting was taken.
- **Depends on:** End of Sprint 2 (Sprint 2 was completed in Jira on Sat 14 Nov, 15:09)
- **Due:** Mon 16 Nov 2026
- **Date and place:** Mon 16 Nov 2026, online on Google Meet. The start and end times were not recorded.
- **Status:** Final, confirmed by the attendees on 2 Dec 2026. Nandun reported that the meeting was held on Mon 16 Nov 2026 with all five members. Sections 3 to 6 were prepared from the Jira board and the GitHub repository (`nandun-de-silva/chronocare`) as they stood on the evening of Mon 16 Nov. Nothing in this file is recorded as said by a named person.

> **Correction, 30 Nov 2026.** The meeting entries in this file were filled in on 29 Nov 2026, after the meeting, from Nandun's recollection. The outcomes "actions accepted", "roles confirmed" and "points agreed as written" were added that day. The draft was also revised on 17 and 24 Nov, so the text differs from what the team could see on 16 Nov. Attendance, demo results and agreement are **not yet confirmed by the people who attended**. Until they are, do not quote them as confirmed facts.

> **Confirmed, 2 Dec 2026.** All five attendees confirmed in the team chat that the attendance, roles, demo results, team points and actions in this file are correct as written.

## 1. Attendance

Names are from the CC-1 kickoff notes. The roles in CC-1 were out of date, so the Sprint 2 roles below were proposed; the attendees confirmed them on 2 Dec.

| Name | Role in CC-1 | Role in Sprint 2 | Present |
| --- | --- | --- | --- |
| Chamathka Ramawickrama | Team leader, Scrum Master, Jira administrator | Team leader, Jira administrator | Yes |
| Nandun De Silva | Back-end and Security lead | Back-end and Security lead | Yes |
| Chavinda Wijethilake | Back-end and database developer | Back-end and database developer | Yes |
| Hirunie Gunawardena | Front-end and UI/UX lead | Scrum Master, front-end and UI/UX lead | Yes |
| Ruksha Mohideen | Requirements and QA lead | Design documents (UML, wireframes) and requirements | Yes |

## 2. Purpose and agenda

- Show what was finished in Sprint 2 (demo) and record the result.
- Hold the retrospective: what went well, what to improve, actions.
- Confirm the unfinished tickets moved to Sprint 3, and check that Sprint 3 is realistic.
- Keep evidence for Chapter 6 (use of collaborative tools).

Agenda: 1. Sprint 2 review and demo (section 3). 2. Pace and timeline (section 4). 3. Retrospective (section 5). 4. Sprint 3 plan and risks (section 6). 5. Actions (section 8).

## 3. Sprint 2 review

**Sprint:** CC Sprint 2 (board 3). **Goal:** "Agree the ChronoCare design and have a working code base with CI, registration, login and role-based access, so feature building starts in Sprint 3."
**Started:** Tue 3 Nov 2026, 21:10. **Planned end:** Wed 11 Nov, 23:59. **Completed in Jira:** Sat 14 Nov, 15:09, which is 2 days 15 hours after the planned end. Times are Sri Lanka time.

### 3.1 Result

| Measure | Result |
| --- | --- |
| Tickets at the start of the sprint | 29 tickets, 117 points (as planned in CC-80) |
| Tickets added during the sprint | 2: CC-84 activity diagrams (3 points) and CC-85 UML component diagram (2 points) |
| Tickets in the sprint at the close | 31 tickets, 122 points |
| Tickets Done | 27 of 31 |
| Story points Done | 109 of 122 (89%) |
| Tickets moved to Sprint 3 | 4 (CC-15, CC-37, CC-78 and CC-83), 13 points |
| Sprint 1 for comparison | 11 of 11 tickets, 34 of 34 points |

Points Done by owner: Nandun 34, Chavinda 24, Ruksha 21, Chamathka 19, Hirunie 11 (total 109).

### 3.2 Tickets

| Ticket | Task | Owner | Pts | Original due | Jira status | Pull request |
| --- | --- | --- | --- | --- | --- | --- |
| CC-12 | MoSCoW prioritisation | Chamathka | 2 | Thu 5 Nov | Done | #35 merged (#20 and #28 closed without merging) |
| CC-13 | Use case diagram | Ruksha | 3 | Thu 5 Nov | Done | #24, #46 |
| CC-15 | Assemble Chapter 2 | Hirunie | 5 | Sat 7 Nov | **Moved to Sprint 3** (To Do) | none yet |
| CC-16 | Requirements review and freeze | Chamathka | 2 | Sun 8 Nov | Done | #34 |
| CC-25 | System architecture diagram and alternatives | Ruksha | 5 | Sat 7 Nov | Done | #27 |
| CC-26 | Database design: ERD, 3NF, Prisma schema | Chavinda | 8 | Sat 7 Nov | Done | #25 |
| CC-27 | UML class diagram | Ruksha | 3 | Mon 9 Nov | Done | #44 |
| CC-28 | Search and profile use cases and wireframes | Hirunie | 5 | Mon 9 Nov | Done | #30 |
| CC-29 | Admin use cases and wireframes | Ruksha | 5 | Mon 9 Nov | Done | #33 |
| CC-30 | Security design | Nandun | 5 | Sun 8 Nov | Done | #22 |
| CC-31 | Project scaffold | Nandun | 5 | Fri 6 Nov | Done | #18 |
| CC-32 | Patient registration with duplicate checks | Nandun | 8 | Wed 11 Nov | Done | #31 |
| CC-33 | Login and logout with secure sessions | Nandun | 5 | Wed 11 Nov | Done | #38 |
| CC-34 | Role-based access middleware | Nandun | 3 | Wed 11 Nov | Done | #39 (merged into the CC-33 branch), reached `develop` with #38 |
| CC-35 | Doctor availability API with tests | Chavinda | 8 | Wed 11 Nov | Done | #43, #46 |
| CC-36 | Test plan first draft (Chapter 5) | Chamathka | 5 | Wed 11 Nov | Done | #42 |
| CC-37 | Finalise Chapter 2 after the freeze | Hirunie | 5 | Sun 8 Nov | **Moved to Sprint 3** (To Do) | none yet |
| CC-72 | Continuous integration with GitHub Actions | Nandun | 3 | Sat 7 Nov | Done | #19 |
| CC-73 | Laptop setup guide | Nandun | 2 | Sat 7 Nov | Done | #21 |
| CC-74 | Authentication use cases and login sequence | Nandun | 3 | Mon 9 Nov | Done | #29 |
| CC-75 | API design: REST endpoint list | Chavinda | 3 | Mon 9 Nov | Done | #37, #45 |
| CC-76 | Booking use cases, sequence and wireframes | Chavinda | 5 | Mon 9 Nov | Done | #32, #45 |
| CC-77 | UI style guide and design templates | Ruksha | 3 | Fri 6 Nov | Done | #26 |
| CC-78 | Assemble Chapter 3 design draft | Ruksha | 2 | Wed 11 Nov | **Moved to Sprint 3** (To Do) | none yet |
| CC-79 | Front-end pattern: doctor list page | Hirunie | 3 | Wed 11 Nov | Done | #41, #45 |
| CC-80 | Sprint 1 review, retrospective, Sprint 2 planning | Chamathka | 2 | Thu 5 Nov | Done | #36 merged (#23 closed without merging) |
| CC-81 | Support and notification use cases and wireframes | Chamathka | 5 | Mon 9 Nov | Done | #49 |
| CC-82 | Selenium setup and first smoke test | Chamathka | 3 | Wed 11 Nov | Done | #48 |
| CC-83 | Sprint 2 review and retrospective (this ticket) | Chamathka | 1 | Wed 11 Nov | **Moved to Sprint 3** (In Progress, due Mon 16 Nov) | #50 (v1), this update |
| CC-84 | Activity diagrams for the main workflows (added) | Hirunie | 3 | Wed 11 Nov | Done | #40 |
| CC-85 | UML component diagram (added) | Ruksha | 2 | Wed 11 Nov | Done | #47 |

The Jira due dates of the three carried documents are now Wed 18 Nov (CC-15, CC-37, CC-78) and Mon 16 Nov for CC-83. In Jira on Mon 16 Nov CC-15 and CC-37 show To Do (finding F6).

### 3.3 Demo

The demo showed the Sprint 2 goal. The "How to show it" steps come from the pull request descriptions. Nandun reported on 29 Nov that every item worked; the attendees confirmed each result on 2 Dec.

| No. | Item | Ticket and pull request | How to show it | Result |
| --- | --- | --- | --- | --- |
| 1 | Scaffold running: React 19 + Vite + Tailwind front end, Express 5 API on port 4000, MySQL 8 through Prisma. The home page shows whether the API and database are up. | CC-31, #18 | Fresh clone, `npm install`, set `server/.env`, `npm run dev`, open the home page. | Worked (confirmed 2 Dec) |
| 2 | Continuous integration on every pull request: format, lint, tests and build. | CC-72, #19 | Open a pull request and show the check. | Worked (confirmed 2 Dec) |
| 3 | Patient registration: `POST /api/auth/register`, field rules, duplicate account checks, password rules. | CC-32, #31 | Register a new test patient, then register the same email again. By design (CC-32) the same message is shown (202), and no second account is created in the database. | Worked (confirmed 2 Dec) |
| 4 | Login, logout and current user (`/api/auth/login`, `/logout`, `/me`) with server-side sessions. | CC-33, #38 | Log in, call `/me`, log out, and show that the old cookie no longer works. | Worked (confirmed 2 Dec) |
| 5 | Role-based access: every route needs a login unless it is on the public list, and routes can be limited to roles. | CC-34, #39 | Call a protected route without a login (401) and with the wrong role (403). | Worked (confirmed 2 Dec) |
| 6 | Doctor availability API: sessions, repeating weekly templates, blocked periods, only for logged-in doctors. 196 server tests in 19 suites passed in the pull request. | CC-35, #43 | Run `npm test` and show a doctor creating a session. | Worked (confirmed 2 Dec) |
| 7 | Front-end pattern: doctor list page with six sample doctors at `/doctors`. | CC-79, #41 | Open `http://localhost:5173/doctors`, resize to phone width. | Worked (confirmed 2 Dec) |
| 8 | Selenium smoke test (Chrome, Edge, Firefox). The e2e tests are not in CI yet. | CC-82, #48 | `npm run test:e2e` with the site running. Expect 2 passed. | Worked (confirmed 2 Dec) |
| 9 | Design documents (open each on GitHub): use case diagram UC-01 to UC-49 (CC-13), architecture (CC-25), database design with seed data of 5 clinics, 50 doctors, 1,000 patients and 10,000 appointments (CC-26), security design (CC-30), API design (CC-75), style guide and templates (CC-77), class and component diagrams (CC-27, CC-85), activity diagrams (CC-84), use cases and wireframes for authentication, search, booking, admin, support (CC-74, CC-28, CC-76, CC-29, CC-81), test plan (CC-36). | #22, #24, #25, #26, #27, #29, #30, #32, #33, #37, #40, #42, #44, #47, #49 | Open `docs/design/` and `docs/testing/`. | Worked (confirmed 2 Dec) |

Not part of the demo: email verification (CC-38, #51) was opened after Sprint 2 closed and merged in Sprint 3 (Mon 16 Nov, 16:12).

### 3.4 Not finished

| Ticket | Task | Owner | Pts | Original due | Now due | Note |
| --- | --- | --- | --- | --- | --- | --- |
| CC-15 | Assemble Chapter 2 | Hirunie | 5 | Sat 7 Nov | Wed 18 Nov | Requirements were frozen on Sun 8 Nov. |
| CC-37 | Finalise Chapter 2 after the freeze | Hirunie | 5 | Sun 8 Nov | Wed 18 Nov | Depends on CC-15. |
| CC-78 | Assemble Chapter 3 design draft | Ruksha | 2 | Wed 11 Nov | Wed 18 Nov | The design documents it assembles are now merged. |
| CC-83 | Sprint 2 review and retrospective | Chamathka | 1 | Wed 11 Nov | Mon 16 Nov | This document. |

### 3.5 Findings from the board and the pull requests

| No. | Finding | Where | Suggested fix |
| --- | --- | --- | --- |
| F1 | **UC-29 means different things in different documents.** CC-13 defines UC-29 as "Create Reception Booking", and the CC-81 document (`support.md`) matches it. These documents use "UC-29 Send notification" instead: `docs/design/use-cases/booking.md` (CC-76, Chavinda), `docs/design/use-cases/admin.md` (CC-29, Ruksha), `docs/design/templates/use-case-narrative-template.md` (CC-77, Ruksha) and `docs/design/activity/activity-diagrams.md` (CC-84, Hirunie). CC-13 has no "Send notification" use case at all. | CC-13, CC-76, CC-29, CC-77, CC-84, CC-81 | First decide which use-case ID notifications use (and add the use case to CC-13 if needed), then correct the four documents. |
| F2 | Pull request #39 (CC-34) was merged into the `feature/CC-33-login` branch, not into `develop`. Chavinda requested changes and then commented. The code reached `develop` through #38, which Chavinda approved on 14 Nov. | GitHub #38, #39 | No action. Kept as a note: a stacked pull request needs its review state to be clear before it is merged. |
| F3 | The CI uses a mocked database, and the e2e tests are not in CI. Rules such as the duplicate account check and one booking per slot need a real MySQL test database. | #19, #48, CC-88 | CC-88 (Real-MySQL integration tests and a MySQL service in CI) is Done in Jira on 16 Nov. Check that the e2e tests join the pipeline (action S7). |
| F4 | Pull request #42 (CC-36) has a generic description and an unticked checklist. | GitHub #42 | Describe what the pull request adds, and tick the checklist. |
| F5 | CC-14 (Chapter 1) is still To Do, has no sprint and no due date. | Jira CC-14 | Decide whether Chapter 1 is written now or at the end, and set a sprint and a date (action R7 from the Sprint 1 retrospective). |
| F6 | CC-15 and CC-37 show To Do in Jira on 16 Nov (last updated Sat 14 Nov, 15:45, after Sprint 2 closed). Earlier on 14 Nov they were seen as In Review and In Progress. | Jira CC-15, CC-37 | Confirm whether work started, and move the cards to match. |

## 4. Pace and timeline

| | Sprint 1 | Sprint 2 |
| --- | --- | --- |
| Planned length | 7 days | 8 days |
| Actual length | 6 days 2 hours (28 Oct 19:16 to 3 Nov 21:09) | 10 days 18 hours (3 Nov 21:10 to 14 Nov 15:09) |
| Points planned at the start | 34 | 117 |
| Points Done | 34 | 109 |
| Points Done per day | about 5.5 | about 10.1 |

- Sprint 2 held 3.4 times the points of Sprint 1 and finished 3.2 times as many. CC-80 had warned that the plan was too large for 8 days; the team finished 89% by running about 2 days 15 hours over.
- Merges bunched at the end. 23 of the 30 merged Sprint 2 pull requests were merged on Sat 14 Nov between 12:41 and 14:59. 15 of them had been opened on or before Wed 11 Nov (merged 12:41 to 13:45), and 8 were opened after the planned end, between 12 and 14 Nov (#43 to #50, merged 13:34 to 14:59). Only 7 were merged before Sat 14 Nov (#18, #19, #21, #25, #31, #39, #40). Times are the merge times from GitHub, in Sri Lanka time.
- 21 of the 27 Done tickets show their last Jira update on Sat 14 Nov between 12:43 and 14:59. The other 6 (CC-26, CC-31, CC-32, CC-72, CC-73, CC-84) were updated earlier.
- Sprint 3 started at 15:09 on Sat 14 Nov, the minute Sprint 2 was completed, and ends Wed 18 Nov at 23:59.

## 5. Retrospective

The points below were prepared from the board and GitHub. The team confirmed them on 2 Dec (section 5.5).

### 5.1 What went well

1. The sprint goal was met in substance: the code base, CI, registration, login, role-based access and the first API (doctor availability) are merged, and the design documents are complete. 109 points were Done, three times Sprint 1.
2. Quality checks are in place and used: every pull request runs format, lint, tests and the build. The pull requests report 196 server tests (19 suites) and 6 website tests passing, and the Selenium smoke test passes in Chrome, Edge and Firefox.
3. Design is traceable into code. The pull request descriptions for registration, login and access control cite the CC-30 and CC-9 requirement IDs (for example SEC-PW-03, SEC-PW-04, SEC-SES-03, SEC-AC-04), and the availability API references CC-34.
4. Review feedback was acted on. Two follow-up pull requests (#45 for CC-75, CC-76 and CC-79, and #46 for CC-13 and CC-35) apply the small points from reviews, with one commit per ticket.
5. Reviews worked: 29 of the 30 merged Sprint 2 pull requests show an approval from another member. The exception is #39, which was merged into the `feature/CC-33-login` branch and not into `develop`. Its code reached `develop` through #38, which was approved on 14 Nov (see F2).
6. Open items from earlier documents became tickets: CC-87 (the administrator second factor, an open item in CC-12), CC-89 (the FR-BOOK-04 wording, raised in the CC-12 review) and CC-88 (real MySQL tests in CI, the open item D1 in the CC-36 test plan). All three were created on Sat 14 Nov, and CC-87 and CC-88 are Done on 16 Nov.

### 5.2 What to improve

1. **The sprint ran 2 days 15 hours late.** It was planned for 8 days with 117 points, and closed on day 11. Sprint 3 is now only 4 days and 9 hours long.
2. **Work and updates bunch at the end.** 15 pull requests opened by Wed 11 Nov were merged only on Sat 14 Nov (section 4), and most Jira tickets were last updated that afternoon. This leaves no time for review before the sprint end, and the board does not show real progress during the sprint (action R8 from the Sprint 1 retrospective, "finish a ticket two days before the sprint ends", was not met).
3. **Rework through extra pull requests again.** Three pull requests were closed without merging: #20 and #28 (CC-12) and #23 (CC-80, after four "Request changes" reviews). CC-12 went #20, #28, #35, and CC-80 went #23, #36. Sprint 2 had 33 pull requests (#18 to #50) for 31 tickets: 30 merged and 3 closed without merging.
4. **"Request changes" stayed open after the fixes.** After the author fixed the points, the review that asked for changes was not re-requested or approved. #27 (CC-25) and #33 (CC-29) were fixed on 10 Nov, but the old "Request changes" still blocked them on 14 Nov until it was dismissed. #39 (CC-34) was merged into the CC-33 branch with "Request changes" still open (F2).
5. **Scope changed during the sprint.** CC-84 and CC-85 (5 points) were added after planning.
6. **The report chapters keep slipping.** CC-15, CC-37 and CC-78 (12 points) were not done, and CC-14 (Chapter 1) is still unscheduled. The Chapter 2 requirements were frozen on Sun 8 Nov.
7. **Numbering is not consistent across documents** (F1): four documents use a wrong UC-29, and some were written before CC-13 was merged.
8. **Pull request descriptions and checklists:** #42 has a generic description and an unticked checklist (F4), and the checklists of #20, #23, #28, #35 and #36 are unticked too.
9. **Testing is incomplete in CI:** the database was mocked and the Selenium tests do not run (F3). CC-88 closes the first gap.
10. **Branch mix-ups.** Files ended up on the wrong branch (CC-12 and CC-80; the CC-13 update committed on the CC-27 branch), one file was committed twice under two names with spaces (CC-16), and CC-75 and CC-35 both created `docs/design/api.md` with different content. (Kept from the v1 draft.)
11. **Many review rounds on some tickets.** CC-30 had seven reviews before approval and CC-32 four, partly because points were raised one round at a time. (Kept from the v1 draft.)

### 5.3 Follow-up on the Sprint 1 retrospective actions

| No. | Action from Sprint 1 | Status on 16 Nov, from the board and GitHub |
| --- | --- | --- |
| R4 | Push fixes to the same pull request instead of opening a new one | **Not met.** CC-12 went #20, #28 (both closed without merging), #35 (merged). CC-80 went #23 (closed without merging), #36 (merged). The other tickets used one pull request each, plus two named follow-up pull requests after merge (#45, #46). |
| R7 | Give CC-14 a sprint and a due date | **Not done** (F5). |
| R8 | Finish a ticket two days before the sprint ends | **Not met** (section 5.2, point 2). |
| R1, R2, R3, R5, R6 | CC-11 additions, CC-7 row, link pull requests, cross-reference check, Jira description fixes | Not checked in this review. |

### 5.4 Proposed actions

| No. | Action | Owner | By |
| --- | --- | --- | --- |
| S1 | Decide at the meeting which Sprint 3 tickets are kept (section 6.4) and move the rest to Sprint 4. | All | Mon 16 Nov |
| S2 | Follow the Sprint 3 working rules (section 6.5): review within 24 hours, re-request review after fixes and list all points in one round, merge as soon as a pull request is approved, start every branch from an up-to-date `develop`. | All | Sprint 3 |
| S3 | Move Jira cards the same day: In Progress when work starts, In Review when the pull request opens, Done when it merges. | All | Sprint 3 |
| S4 | First decide which UC ID notifications use and add the use case to CC-13 if needed. Then correct `booking.md`, `admin.md`, `use-case-narrative-template.md` and `activity-diagrams.md` (F1). | Ruksha (CC-13 owner) decides; Chavinda, Ruksha and Hirunie correct their own documents | Tue 17 Nov |
| S5 | Complete the description and checklist of #42 (F4). | Chamathka | Tue 17 Nov |
| S6 | Give CC-14 a sprint and a due date, or move it to the end of the project on purpose (F5). | Chamathka | Tue 17 Nov |
| S7 | Check that the Selenium e2e tests join the pipeline now that CC-88 (MySQL in CI) is Done (F3). | Nandun, Chamathka | Wed 18 Nov |
| S8 | Rebalance the open Sprint 3 work (section 6.3): Hirunie has 18 open points, Chavinda 9 and Chamathka 7, and Nandun has none. | All | Mon 16 Nov |
| S9 | Plan the next sprint from the points actually Done in the last one (Sprint 2: about 10 points a day), not from the full list of tickets. | Chamathka | Sprint 4 planning |
| S10 | Confirm the Sprint 2 roles in the attendance table (Scrum Master, design work) and update the CC-1 roles. | All | At the meeting |
| S11 | Confirm the status of CC-15 and CC-37 and move the cards (F6). | Hirunie | Mon 16 Nov |

### 5.5 Team points

Nandun reported on 29 Nov that the team agreed the points as written. The attendees confirmed this, the actions S1 to S11 and the Sprint 2 roles (action S10) on 2 Dec.

## 6. Sprint 3 plan

**Sprint:** CC Sprint 3 (board 3), started Sat 14 Nov, 15:09. **Ends:** Wed 18 Nov, 23:59.
**Goal:** "Core features: search, doctor profiles, booking with the 10-minute hold, support requests, admin doctors, services and users, email verification and password reset, MySQL tests in CI. Finish the Chapter 2 and 3 report updates and the Sprint 2 retro. Review and retro Wed 18 Nov."

### 6.1 Tickets (18 tickets, 64 points)

Status is from Jira on the evening of Mon 16 Nov.

| Ticket | Task | Owner | Pts | Due | Status |
| --- | --- | --- | --- | --- | --- |
| CC-38 | Verify email address (patient) | Nandun | 5 | Tue 17 Nov | **Done** |
| CC-39 | Reset a forgotten password | Nandun | 3 | Tue 17 Nov | **Done** |
| CC-40 | Admin manages users and roles | Nandun | 5 | Tue 17 Nov | **Done** |
| CC-87 | Decide the administrator second login factor (SEC-AC-05) | Nandun | 1 | Tue 17 Nov | **Done** |
| CC-88 | Real-MySQL integration tests and a MySQL service in CI | Nandun | 3 | Tue 17 Nov | **Done** |
| CC-41 | Book an available slot without double-booking | Chavinda | 8 | Tue 17 Nov | To Do |
| CC-89 | Change request: FR-BOOK-04 wording for the 10-minute Pending hold | Chavinda | 1 | Tue 17 Nov | To Do |
| CC-42 | Search doctors and services by specialisation, clinic, availability, consultation type | Hirunie | 5 | Tue 17 Nov | In Progress |
| CC-43 | View a doctor's profile with free slots | Hirunie | 3 | Tue 17 Nov | To Do |
| CC-15 | Assemble Chapter 2 | Hirunie | 5 | Wed 18 Nov | To Do (F6) |
| CC-37 | Finalise Chapter 2 after the freeze | Hirunie | 5 | Wed 18 Nov | To Do (F6) |
| CC-44 | Submit an inquiry, complaint, feedback or appointment request | Chamathka | 5 | Tue 17 Nov | To Do |
| CC-83 | Sprint 2 review and retrospective | Chamathka | 1 | Mon 16 Nov | In Progress |
| CC-86 | Sprint 3 review and retrospective; Sprint 4 planning | Chamathka | 1 | Wed 18 Nov | To Do |
| CC-45 | Admin adds, updates and deactivates doctors | Ruksha | 5 | Tue 17 Nov | **Done** |
| CC-46 | Admin manages healthcare services | Ruksha | 3 | Tue 17 Nov | **Done** |
| CC-47 | Write Chapter 3: Design | Ruksha | 3 | Wed 18 Nov | In Review |
| CC-78 | Assemble Chapter 3 design draft | Ruksha | 2 | Wed 18 Nov | To Do |

### 6.2 Progress so far

On the morning of Mon 16 Nov nothing was Done (64 points open). By the evening, 7 tickets (25 points) were Done: CC-38, CC-39, CC-40, CC-45, CC-46, CC-87 and CC-88. In Review: 1 ticket, CC-47 (3 points). In Progress: 2 tickets, CC-42 and CC-83 (6 points). To Do: 8 tickets (30 points). Total 18 tickets and 64 points.

### 6.3 Load per person (Sprint 3)

| Member | Tickets | Points in Sprint 3 | Points still open (Mon evening) | Points Done in Sprint 2 |
| --- | --- | --- | --- | --- |
| Nandun | 5 | 17 | 0 | 34 |
| Chavinda | 2 | 9 | 9 | 24 |
| Hirunie | 4 | 18 | 18 | 11 |
| Ruksha | 4 | 13 | 5 | 21 |
| Chamathka | 3 | 7 | 7 | 19 |
| **Total** | **18** | **64** | **39** | **109** |

### 6.4 Capacity check, risks and decisions

- **Morning of Mon 16 Nov:** 64 points open and three days left (16, 17 and 18 Nov), so about 21 points a day were needed, twice the Sprint 2 pace of about 10 points a day.
- **Evening of Mon 16 Nov:** 25 points were Done in about 2 days 5 hours since the sprint started, a pace of about 11 points a day, in line with Sprint 2. 39 points are open with two days left (Tue 17 and Wed 18 Nov), so about 20 points a day are needed, still about twice the pace so far.
- Every story is due Tue 17 Nov, one day before the sprint ends, so there is one day for review.
- Nandun has finished all 17 of his Sprint 3 points. Hirunie has the most open points (18) and finished the fewest in Sprint 2 (11).

| No. | Risk or decision | Evidence | Options |
| --- | --- | --- | --- |
| P1 | **Still too much for the days left.** 39 open points need about 20 a day. | Sections 6.3 and 6.4 | Keep all and accept carry-over, or move tickets that are not needed for a working demo to Sprint 4. Candidates: CC-44 (5, support request form) and CC-43 (3). |
| P2 | **Booking is the biggest open ticket.** CC-41 (8 points, Chavinda) is not started, and it needs search and profiles (CC-42 in progress, CC-43 To Do) to begin a booking. Email verification (CC-38) is now Done, so a verified patient can book (FR-BOOK-01, SEC-ID-01). | Jira | Start CC-41 first thing on Tue 17 Nov; Nandun can help with the back end. |
| P3 | **Hirunie's load.** 18 open points: CC-15 and CC-37 are report tasks carried over, and CC-42 and CC-43 are the search screens. | Section 6.3 | Move CC-37 or CC-43 to Nandun, who has no open points. |
| P4 | **The chapter tickets keep slipping.** Chapter 2 (CC-15, CC-37) and Chapter 3 (CC-47 in review, CC-78) are all due Wed 18 Nov, together with the Sprint 3 review. | Jira | Do them first, since the requirements and the designs are merged. |
| P5 | **CC-89 (change request)** needs a team decision, not code. CC-87 (the second factor decision) is Done. | Jira | Decide CC-89 at the meeting. |

**Outcome:** no Sprint 3 tickets were moved to Sprint 4 after the meeting; the Jira board shows all 18 tickets still in Sprint 3.

**Key dates.** Mon 16 Nov Sprint 2 review. Tue 17 Nov Sprint 3 stories due. Wed 18 Nov Sprint 3 ends; Chapters 2 and 3 due; Sprint 3 review. Fri 4 Dec Chapter 5 draft due (CC-65). Sat 12 Dec final submission.

### 6.5 Sprint 3 working rules

These rules are kept from the v1 draft (actions R1 to R5 there).

1. Review a pull request within 24 hours of the request. If you can't, say so in the team chat so someone else reviews it.
2. After pushing fixes, re-request review. The reviewer re-reviews within 24 hours and approves or lists **all** remaining points in one round. A "Request changes" review is not left open.
3. Merge a pull request as soon as it is approved and CI is green (Update branch first if GitHub asks). Nobody waits for the end of the sprint.
4. Start every branch from an up-to-date `develop` (`git checkout develop`, `git pull`, then `git checkout -b ...`); one ticket per branch; check `git status` before every commit.
5. File names: lower case, dashes, no spaces (CC-77). One document per topic: before adding a file, search the repository for an existing one.

## 7. Evidence from Jira and GitHub

- **Jira:** site `chronocare.atlassian.net`, project CC, board 3. CC Sprint 2 (id 3) started Tue 3 Nov 21:10 and was completed Sat 14 Nov 15:09. CC Sprint 3 (id 4) started Sat 14 Nov 15:09. The ticket statuses in section 3.2 are from the close of Sprint 2; the Sprint 3 statuses in section 6.1 were read on the evening of Mon 16 Nov.
- **GitHub:** repository `github.com/nandun-de-silva/chronocare`. The pull request times, states and reviews below were read directly from GitHub. Times are Sri Lanka time.
- **Pull requests in Sprint 2:** #18 to #50 are 33 pull requests: 30 merged and 3 closed without merging (#20, #23 and #28). 29 were merged into `develop`, each with an approval from another member; #39 was merged into the CC-33 branch (F2). #51 (CC-38) was opened after Sprint 2 closed and merged on Mon 16 Nov.

| PR | Ticket | Opened | Merged or closed | State | Approval recorded |
| --- | --- | --- | --- | --- | --- |
| #18 | CC-31 | 4 Nov 17:46 | 5 Nov 19:27 | Merged | Yes |
| #19 | CC-72 | 5 Nov 19:42 | 5 Nov 20:06 | Merged | Yes |
| #20 | CC-12 | 5 Nov 20:07 | 9 Nov 20:09 | **Closed without merging** | No (comments only) |
| #21 | CC-73 | 5 Nov 20:39 | 9 Nov 17:01 | Merged | Yes |
| #22 | CC-30 | 5 Nov 22:20 | 14 Nov 13:37 | Merged | Yes (after six comment reviews) |
| #23 | CC-80 | 6 Nov 19:50 | 10 Nov 19:45 | **Closed without merging** | No (four "Request changes") |
| #24 | CC-13 | 7 Nov 14:17 | 14 Nov 13:30 | Merged | Yes |
| #25 | CC-26 | 7 Nov 20:07 | 7 Nov 21:48 | Merged | Yes (after two "Request changes") |
| #26 | CC-77 | 8 Nov 19:26 | 14 Nov 13:29 | Merged | Yes |
| #27 | CC-25 | 8 Nov 20:12 | 14 Nov 13:31 | Merged | Yes (an older review dismissed) |
| #28 | CC-12 | 9 Nov 20:12 | 10 Nov 19:45 | **Closed without merging** | No (comments only) |
| #29 | CC-74 | 9 Nov 23:14 | 14 Nov 13:43 | Merged | Yes |
| #30 | CC-28 | 9 Nov 23:44 | 14 Nov 13:32 | Merged | Yes |
| #31 | CC-32 | 10 Nov 00:32 | 11 Nov 13:42 | Merged | Yes (after "Request changes") |
| #32 | CC-76 | 10 Nov 02:10 | 14 Nov 12:45 | Merged | Yes (after "Request changes") |
| #33 | CC-29 | 10 Nov 15:41 | 14 Nov 13:33 | Merged | Yes (an older review dismissed) |
| #34 | CC-16 | 10 Nov 20:20 | 14 Nov 13:28 | Merged | Yes |
| #35 | CC-12 | 10 Nov 20:21 | 14 Nov 13:27 | Merged | Yes |
| #36 | CC-80 | 10 Nov 20:25 | 14 Nov 13:26 | Merged | Yes |
| #37 | CC-75 | 11 Nov 01:27 | 14 Nov 12:41 | Merged | Yes |
| #38 | CC-33 | 11 Nov 14:11 | 14 Nov 13:45 | Merged | Yes |
| #39 | CC-34 | 11 Nov 14:42 | 11 Nov 21:20 | Merged into the CC-33 branch | No: "Request changes", then a comment (code reached `develop` with #38) |
| #40 | CC-84 | 11 Nov 20:21 | 11 Nov 22:39 | Merged | Yes |
| #41 | CC-79 | 11 Nov 22:15 | 14 Nov 12:51 | Merged | Yes |
| #42 | CC-36 | 11 Nov 22:58 | 14 Nov 12:57 | Merged | Yes |
| #43 | CC-35 | 12 Nov 00:17 | 14 Nov 13:55 | Merged | Yes |
| #44 | CC-27 | 13 Nov 19:12 | 14 Nov 13:34 | Merged | Yes |
| #45 | CC-75, CC-76, CC-79 follow-ups | 14 Nov 13:12 | 14 Nov 13:48 | Merged | Yes |
| #46 | CC-13, CC-35 follow-ups | 14 Nov 14:01 | 14 Nov 14:47 | Merged | Yes |
| #47 | CC-85 | 14 Nov 14:11 | 14 Nov 14:50 | Merged | Yes |
| #48 | CC-82 | 14 Nov 14:15 | 14 Nov 14:53 | Merged | Yes |
| #49 | CC-81 | 14 Nov 14:23 | 14 Nov 14:56 | Merged | Yes |
| #50 | CC-83 (v1 of this document) | 14 Nov 14:25 | 14 Nov 14:59 | Merged | Yes |
| #51 | CC-38 (Sprint 3) | 14 Nov 18:02 | 16 Nov 16:12 | Merged | Yes |

No screenshot of the meeting was taken. The screenshots of the Sprint 2 report and the Sprint 3 board for Chapter 6 are taken from Jira.

## 8. Actions

| No. | Action | Owner | Result |
| --- | --- | --- | --- |
| A1 | Hold the meeting, record attendance, date and the demo results (section 3.3). | Chamathka | Held on Mon 16 Nov with all five present; confirmed 2 Dec. |
| A2 | Record the team's points and agreed actions (section 5.5). | Chamathka | Confirmed 2 Dec (section 5.5). |
| A3 | Decide the Sprint 3 scope (P1, P3) and update Jira. | All | Jira shows no tickets moved to Sprint 4 after the meeting. |
| A4 | Take a screenshot of the meeting. | Chamathka | Not done: no screenshot was taken. |
| A5 | Actions S1 to S11 from section 5.4. | As listed | Followed up in the Sprint 3 retrospective (CC-86). |
| A6 | Replace `docs/meetings/sprint-2-retro.md` with this version through a reviewed pull request. | Chamathka | Pull request #82. |

## 9. Done when (from CC-83)

- [x] Sprint 2 completed in Jira (Sat 14 Nov, 15:09). The unfinished tickets (CC-15, CC-37, CC-78, CC-83) were moved to Sprint 3.
- [x] Demo results of Mon 16 Nov confirmed by the attendees (section 3.3).
- [x] The team's points confirmed by the attendees (section 5.5).
- [x] Notes committed (pull request #82). No meeting screenshot was taken.

## 10. Review

| Reviewer | Comments | Date | Result |
| --- | --- | --- | --- |
| Nandun | First review Mon 16 Nov (pull request facts, ticket table, roles, UC-29 owners). Second review Tue 17 Nov: pull request times, states and approvals checked on GitHub; v1 points on branch mix-ups and review rounds restored; working rules taken from v1. | Tue 17 Nov | Approved for the pull request |
| Hirunie | Pull request #82 review after the meeting sections were filled in. | Sun 29 Nov | See GitHub |
