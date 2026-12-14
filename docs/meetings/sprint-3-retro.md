# CC-86 Sprint 3 review and retrospective; Sprint 4 planning

- **Jira ticket:** CC-86 (Sprint 3, epic CC-71 Scrum and project management)
- **Notes by:** Chamathka (assignee)
- **Reviewer:** Nandun
- **Branch:** `docs/CC-86-sprint-3-retro` (pull request #83)
- **Output:** `docs/meetings/sprint-3-retro.md`. No screenshot of the meeting was taken.
- **Date and place:** Wed 18 Nov 2026, the last day of Sprint 3, online on Google Meet. The start and end times were not recorded.
- **Status:** Final, confirmed by the attendees on 2 Dec 2026. Sections 3 to 5 describe the Jira board and the GitHub repository (`nandun-de-silva/chronocare`) as they stood on Wed 18 Nov. Nothing in this file is recorded as said by a named person. Times are Sri Lanka time.

> **Correction, 30 Nov 2026.** The meeting entries in this file were filled in on 29 Nov 2026, after the meeting, from Nandun's recollection. Sections 3 to 5 were largely rewritten that day to describe 18 Nov, including the demo list and actions T1 to T7, so the team cannot have agreed this exact text on 18 Nov. "Scrum Master" was added beside Hirunie's name by mistake; the Scrum Master for Sprint 3 was Chavinda (confirmed by Hirunie on 30 Nov). Attendance, demo results and agreement are **not yet confirmed by the people who attended**. Until they are, do not quote them as confirmed facts.

> **Confirmed, 2 Dec 2026.** All five attendees confirmed in the team chat that the attendance, roles, demo results, team points and actions in this file are correct as written.

## 1. Attendance

| Name | Role in the team | Present |
| --- | --- | --- |
| Chamathka Ramawickrama | Team leader, QA | Yes |
| Nandun De Silva | Back-end and Security lead | Yes |
| Chavinda Wijethilake | Back-end and database developer | Yes |
| Hirunie Gunawardena | Front-end and UI/UX lead | Yes |
| Ruksha Mohideen | Design lead (UML, wireframes) | Yes |

## 2. Purpose and agenda

- Show what Sprint 3 delivered (demo) and record the result.
- Check the actions from the Sprint 2 retrospective (CC-83).
- Agree what went well, what to improve, and the actions with owners.
- Agree what happens to the unfinished Sprint 3 work and what Sprint 4 holds.

## 3. Sprint 3 review

### 3.1 Result (Jira, Wed 18 Nov)

| Measure | Value |
| --- | --- |
| Sprint | CC Sprint 3 (board 3) |
| Planned dates | Sat 14 Nov, 15:09 to Wed 18 Nov, 23:59 |
| Planned | 18 tickets, 64 points |
| Done | 8 tickets, 30 points (47%) |
| In Review | 3 tickets, 12 points |
| In Progress | 3 tickets, 9 points |
| To Do | 4 tickets, 13 points |

### 3.2 Tickets

| Ticket | Task | Owner | Pts | Status on 18 Nov | Evidence |
| --- | --- | --- | --- | --- | --- |
| CC-38 | Verify email address | Nandun | 5 | **Done** | #51, merged 16 Nov |
| CC-39 | Reset a forgotten password | Nandun | 3 | **Done** | #54, merged 16 Nov |
| CC-40 | Admin manages users and roles | Nandun | 5 | **Done** | #55, merged 16 Nov |
| CC-87 | Administrator second factor decision | Nandun | 1 | **Done** | #53, merged 16 Nov |
| CC-88 | Real-MySQL tests and MySQL in CI | Nandun | 3 | **Done** | #52, merged 16 Nov |
| CC-42 | Search doctors and services | Hirunie | 5 | **Done** | #59, merged 17 Nov |
| CC-45 | Admin manages doctors | Ruksha | 5 | **Done** | #56, merged 16 Nov |
| CC-46 | Admin manages healthcare services | Ruksha | 3 | **Done** | #58, merged 16 Nov |
| CC-41 | Book a slot without double-booking | Chavinda | 8 | In Review | #60 open since 17 Nov; conflicts with `develop` after CC-42; updated 17 Nov, waiting for re-review |
| CC-89 | FR-BOOK-04 change request | Chavinda | 1 | In Review | #62 open since 17 Nov, not yet reviewed |
| CC-47 | Write Chapter 3: Design | Ruksha | 3 | In Review | #57 and #61 merged on 17 Nov, so the card is ready for Done |
| CC-43 | Doctor profile with free slots | Hirunie | 3 | In Progress | No pull request yet |
| CC-44 | Submit a support request | Chamathka | 5 | In Progress | No pull request yet |
| CC-83 | Sprint 2 review and retrospective | Chamathka | 1 | In Progress | Meeting held 16 Nov; notes to be updated |
| CC-15 | Assemble Chapter 2 | Hirunie | 5 | To Do | Carried over from Sprint 2 |
| CC-37 | Finalise Chapter 2 after the freeze | Hirunie | 5 | To Do | Carried over from Sprint 2 |
| CC-78 | Assemble Chapter 3 design draft | Ruksha | 2 | To Do | Carried over from Sprint 2 |
| CC-86 | Sprint 3 review and retrospective (this ticket) | Chamathka | 1 | To Do | This document |

### 3.3 Load per person

| Member | Tickets | Points | Done | Not Done |
| --- | --- | --- | --- | --- |
| Nandun | 5 | 17 | 17 | 0 |
| Chavinda | 2 | 9 | 0 | 9 |
| Hirunie | 4 | 18 | 5 | 13 |
| Ruksha | 4 | 13 | 8 | 5 |
| Chamathka | 3 | 7 | 0 | 7 |
| **Total** | **18** | **64** | **30** | **34** |

### 3.4 Demo

The list below holds the work that was merged into `develop` by 18 Nov. Nandun reported on 29 Nov that the demo items worked, but this list was written afterwards, and the attendees confirmed on 2 Dec that these items were shown.

| Item | Ticket and pull request | Result |
| --- | --- | --- |
| Doctor and service search with filters | CC-42, #59 | Shown (confirmed 2 Dec) |
| Admin adds, updates and deactivates doctors | CC-45, #56 | Shown (confirmed 2 Dec) |
| Admin manages healthcare services | CC-46, #58 | Shown (confirmed 2 Dec) |
| Email verification with the Mailpit inbox | CC-38, #51 | Shown (confirmed 2 Dec) |
| Password reset by email link | CC-39, #54 | Shown (confirmed 2 Dec) |
| Admin manages users and roles | CC-40, #55 | Shown (confirmed 2 Dec) |
| Integration tests on a real MySQL database in CI | CC-88, #52 | Shown (confirmed 2 Dec) |

Not merged on 18 Nov: booking with the 10-minute hold and the doctor profile page (CC-41, #60, still in review), the doctor profile ticket (CC-43) and support requests (CC-44), which had no pull request yet.

## 4. Retrospective

The points below were prepared from the board and GitHub on 29 Nov. The team confirmed them on 2 Dec.

### 4.1 What went well

1. All five of Nandun's tickets (17 points) were merged by Mon 16 Nov, two days before the sprint end.
2. Search (CC-42) and admin doctors and services (CC-45, CC-46) were merged, so the directory side of the system works end to end.
3. Every merged Sprint 3 pull request (#51 to #59 and #61) shows an approval from another member.
4. Real MySQL integration tests run in CI (CC-88, 16 Nov) before the booking rules are merged, so CC-41 can prove that two patients cannot book the same slot.

### 4.2 What to improve

1. **Less than half of the sprint is Done.** 30 of 64 points are Done on the last day; 34 points are not.
2. **Booking is late and in conflict.** CC-41 (8 points) opened #60 on 17 Nov. It conflicts with `develop` because CC-41 and CC-42 both built `GET /doctors` and the doctor list page.
3. **Work is uneven.** Nandun finished all 17 points, while Chavinda and Chamathka have no points Done and Hirunie has 13 points open.
4. **The report tickets slipped again.** CC-15, CC-37 and CC-78 (12 points) are still To Do after being carried over from Sprint 2.
5. **Reviews were slow on the last pull requests.** #62 (CC-89) was opened on 17 Nov at 01:16 and has no review after more than a day.
6. **Jira lags behind GitHub.** CC-47 is In Review although #57 and #61 were merged on 17 Nov.

### 4.3 Follow-up on the Sprint 2 retrospective actions (CC-83)

| No. | Action | Status on 18 Nov |
| --- | --- | --- |
| S2 | Working rules: review within 24 hours, re-request review, merge when approved, branch from an up-to-date `develop` | **Not met** for #62, which waited more than 24 hours for a first review. |
| S3 | Move Jira cards the same day | **Partly met.** CC-47 stayed In Review after its merge. |
| S4 | Decide the UC-29 numbering and correct the four documents | **Not done.** None of the four files changed since 14 Nov. |
| S5 | Complete the description and checklist of #42 | **Not done.** |
| S6 | Give CC-14 (Chapter 1) a sprint and a due date | **Not done.** |
| S7 | Add the Selenium e2e tests to CI | **Not done.** CC-88 added MySQL to CI; the e2e tests are not in the pipeline yet. |
| S8 | Rebalance the open Sprint 3 work | **Not met.** See section 3.3. |
| S11 | Confirm the status of CC-15 and CC-37 | Both are To Do. |

### 4.4 Actions (written 29 Nov, confirmed 2 Dec)

| No. | Action | Owner | By |
| --- | --- | --- | --- |
| T1 | Update #60 (CC-41) with `develop`, keep the CC-42 search and doctor list, and get it reviewed and merged. | Chavinda | As soon as possible |
| T2 | Review #62 (CC-89). | Nandun | Within 24 hours |
| T3 | Open pull requests for CC-43 and CC-44. | Hirunie, Chamathka | As soon as possible |
| T4 | Finish the report tickets CC-15, CC-37 and CC-78, and move CC-47 to Done. | Hirunie, Ruksha | Before Sprint 4 starts |
| T5 | Complete Sprint 3 in Jira and start Sprint 4, moving only the agreed tickets. | Scrum Master | When the open Sprint 3 work is merged |
| T6 | Agree who owns shared routes and pages (for example `GET /doctors`) before two tickets start on them. | All | Sprint 4 |
| T7 | Carry S4 to S7 into Sprint 4. | As in CC-83 | Sprint 4 |

## 5. Sprint 4 planning

On 18 Nov Sprint 4 (id 5) had not been filled or started. The Sprint 4 stories already in the backlog are CC-48 to CC-57 (reschedule and cancel, doctor dashboard, patient profile and dashboard, support responses, notifications, reception, admin clinics and reports, security hardening), CC-90 (npm audit upgrades) and CC-91 (administrator sign-in with an authenticator app). The unfinished Sprint 3 tickets in section 3.2 are finished first (actions T1 to T5).

**Key dates (plan on 18 Nov):** Fri 4 Dec Chapter 5 draft (CC-65). Wed 9 Dec code freeze. Sat 12 Dec team submission. Mon 14 Dec official deadline.

## 6. Evidence from Jira and GitHub

Times are Sri Lanka time.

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
| #60 | CC-41 | 17 Nov 00:20 | Open on 18 Nov | Review comments on 17 Nov, waiting for re-review |
| #61 | CC-47 | 17 Nov 00:55 | 17 Nov 01:03 | Yes |
| #62 | CC-89 | 17 Nov 01:16 | Open on 18 Nov | No review yet |

## 7. Done when (from CC-86)

- [x] Sprint review on Wed 18 Nov and the demo results confirmed by the attendees (section 3.4).
- [x] What went well, what to improve and the actions confirmed by the team (section 4).
- [x] `docs/meetings/sprint-3-retro.md` committed (pull request #83). No meeting screenshot was taken.
- [x] Sprint 3 completed in Jira and unfinished work moved to Sprint 4 (action T5): done late on Sun 29 Nov 2026, see `sprint-4-retro.md` section 3.1.
- [x] Sprint 4 started with every ticket owned and dated (action T5): started in Jira late on Sun 29 Nov 2026 with 16 tickets, each with an owner and a due date.

## 8. Review

| Reviewer | Comments | Date | Result |
| --- | --- | --- | --- |
| Hirunie | Pull request #83 review after the meeting sections were filled in. | Sun 29 Nov | See GitHub |
