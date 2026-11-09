# CC-80 Sprint 1 review and retrospective; Sprint 2 planning

- **Jira ticket:** CC-80 (Sprint 2, epic CC-71 Scrum and project management)
- **Notes by:** Chamathka (assignee)
- **Reviewer:** Nandun
- **Output:** `docs/meetings/sprint-1-retro.md` + screenshot of the meeting
- **Due:** Thu 5 Nov 2026 (plan ref S2-19)
- **Date, time and place:Nov 07,7.00 PM and Google Meet (https://meet.google.com/paz-fnsu-phd)
- **Status:** Draft v2 (spelling and path fixed after Nandun's review on 6 Nov). Prepared from the Jira board and the GitHub repository (`nandun-de-silva/chronocare`) on Fri 6 Nov 2026. The retrospective points in section 5 come from the board and pull request evidence. The team adds its own points at the meeting, and nothing in this file is recorded as said by a named person.

## 1. Attendance

Names and roles are from the CC-1 kickoff notes. Mark attendance at the meeting.

| Name | Role in the team | Present |
| --- | --- | --- |
| Chamathka Ramawickrama | Team leader, Scrum Master, Jira administrator |Present |
| Nandun De Silva | Back-end and Security lead | Present|
| Chavinda Wijethilake | Back-end and database developer | Present|
| Hirunie Gunawardena | Front-end and UI/UX lead |Present |
| Ruksha Mohideen | Requirements and QA lead |Present |

## 2. Purpose and agenda

- Close Sprint 1 properly and record what it delivered.
- Hold the retrospective: what went well, what to improve, actions.
- Plan Sprint 2 and agree what is realistic by Wed 11 Nov.
- Keep evidence for Chapter 6 (use of collaborative tools).

Agenda: 1. Sprint 1 review (section 3). 2. Retrospective (section 5). 3. Sprint 2 plan, risks and decisions (sections 6 and 7). 4. Actions (section 9).

## 3. Sprint 1 review

**Sprint:** CC Sprint 1, board 3. **Goal:** "Requirements analysed and drafted from the brief."
**Started:** Wed 28 Oct 2026, 19:16. **Completed in Jira:** Tue 3 Nov 2026, 21:09, about 3 hours before the planned end (midnight at the end of Tue 3 Nov). Times are Sri Lanka time.

### 3.1 Result

| Measure | Result |
| --- | --- |
| Tickets planned | 11 (CC-1 to CC-11) |
| Tickets Done | 11 of 11 |
| Story points | 34 of 34 |
| Tickets moved to Sprint 2 when the sprint closed | 0 |

### 3.2 Tickets

| Ticket | Task | Owner | Reviewer | Pts | Due | Jira status | GitHub evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CC-1 | Kickoff meeting and role-play brainstorm | Chamathka | Hirunie | 2 | Wed 28 Oct | Done | No pull request linked in Jira (12 repository links in Jira) |
| CC-2 | Registration, login, roles and user management | Nandun | Hirunie | 3 | Tue 3 Nov | Done | 6 merged pull requests linked; PR #1 approved and merged |
| CC-3 | Booking, rescheduling, cancellation and availability | Chavinda | Nandun | 3 | Tue 3 Nov | Done | 5 merged pull requests linked |
| CC-4 | Support facility, notifications and reception | Chamathka | Ruksha | 3 | Tue 3 Nov | Done | PR #11 and #12 declined; PR #15 approved and merged |
| CC-5 | Search, doctor profiles, patient profile and dashboard | Hirunie | Chamathka | 3 | Tue 3 Nov | Done | 4 merged pull requests linked; PR #3 approved and merged |
| CC-6 | Admin management and reports | Ruksha | Chavinda | 3 | Tue 3 Nov | Done | 5 merged pull requests linked; PR #4 merged |
| CC-7 | Existing systems study | Hirunie | Ruksha | 5 | Tue 3 Nov | Done | 1 merged pull request |
| CC-8 | Stakeholders and their needs | Ruksha | Hirunie | 2 | Tue 3 Nov | Done | 1 merged pull request |
| CC-9 | Hidden, implicit and security requirements | Nandun | Chamathka | 5 | Wed 4 Nov | Done | PR #2 approved and merged |
| CC-10 | Non-functional requirements | Chavinda | Nandun | 3 | Wed 4 Nov | Done | PR #6 approved and merged |
| CC-11 | Assumptions list | Chamathka | Chavinda | 2 | Wed 4 Nov | Done | No pull request linked in Jira (8 repository links in Jira) |

Points by owner: Nandun 8, Hirunie 8, Chamathka 7, Chavinda 6, Ruksha 5 (total 34).

### 3.3 What Sprint 1 delivered

- Requirement files for every area, merged into `develop` through pull requests: registration and access (CC-2), booking (CC-3), support, notifications and reception (CC-4), search and profiles (CC-5), administration and reports (CC-6), existing systems (CC-7), stakeholders (CC-8), security and privacy (CC-9) and non-functional requirements (CC-10).
- Totals in the files, checked on 6 Nov: 188 functional requirements (CC-2 34, CC-3 42, CC-4 43, CC-5 39, CC-6 30), 29 non-functional requirements, 41 security and privacy requirements (34 SEC and 7 PRV), 6 implicit requirements (O1 to O6) and 34 numbered assumptions (AS-01 to AS-34) in CC-11. That is 258 requirement IDs.
- A first MoSCoW table (CC-12, Draft v3) covering all 258 IDs, ready for the review on Fri 6 Nov.
- The team workflow set at the kickoff was used: branch from `develop`, a pull request with the Jira key, and one approval before merge. Pull requests #1, #2, #3, #4, #6 and #15 show an approval from another member.

### 3.4 Planned as Sprint 1 work but not finished

The Jira descriptions of CC-12, CC-13, CC-15 and CC-16 say "Sprint 1 carry-over". They are in Sprint 2 and were not part of the 11 closed Sprint 1 tickets.

| Ticket | Task | Owner | Jira status on 6 Nov | Due |
| --- | --- | --- | --- | --- |
| CC-12 | MoSCoW prioritisation | Chamathka | In Review (PR #20 open) | Thu 5 Nov |
| CC-13 | Use case diagram | Ruksha | In Progress, no pull request yet | Thu 5 Nov |
| CC-15 | Assemble Chapter 2 | Hirunie | To Do | Sat 7 Nov |
| CC-16 | Requirements review and freeze | Chamathka | To Do | Sun 8 Nov |

### 3.5 Issues found in Sprint 1 files (for the review on Fri 6 Nov)

| No. | Finding | Where | Suggested fix |
| --- | --- | --- | --- |
| F1 | Receptionist schedule rights conflict: CC-2 FR-RBAC-08, CC-3 A3 and CC-6 A3 allow editing; CC-4 A10 says view only. | CC-11 AS-13 (Open) | Decide at the review (CC-4 Q2), then update the losing files. |
| F2 | CC-4 assumptions A7, A8, A9 and A11 have no number in CC-11. FR-SUP-10 and FR-REC-09 depend on A7 and A11. | CC-11 | Chamathka adds them before the freeze. |
| F3 | The CC-7 table row for L4 is broken (the row text is repeated inside itself). | CC-7 section 5 | Fix by Sat 7 Nov (already listed in CC-16). |
| F4 | CC-12 Draft v2 said the CC-9 and CC-10 pull requests were still open on 4 Nov. GitHub shows PR #2 (CC-9) and PR #6 (CC-10) merged. Jira shows an open pull request on CC-9 only because PR #22 (CC-30 security design) mentions CC-9. | CC-12 section 4 | Corrected in CC-12 Draft v3. |
| F5 | CC-1 and CC-11 are Done but have no pull request linked in Jira. | Jira | Confirm both files are merged in `docs/requirements/`. |
| F6 | Jira descriptions use older ID names: CC-5 says FR-PROF (file uses FR-DPROF and FR-PPROF), CC-10 says NFR-01, NFR-02 (file uses NFR-PERF, NFR-SCAL and so on), CC-3 lists a no-show status (CC-3 and CC-11 use five statuses). | Jira CC-3, CC-5, CC-10 | Update after the freeze so the test plan (CC-36) uses the file IDs. |
| F7 | The date in the CC-1 description reads "October 28, 2028". | Jira CC-1 | Correct to 2026. |
| F8 | The Development panel in Jira is marked stale and does not match the pull request list (for example CC-4 shows one open pull request while PR #15 is merged). | Jira | Use the GitHub links, not the panel counts, as Chapter 6 evidence. |

## 4. Sprint 2 progress so far

**Sprint:** CC Sprint 2, board 3, started Tue 3 Nov, 21:10 (one minute after Sprint 1 was completed). **Ends:** Wed 11 Nov, 23:59.
**Goal:** "Agree the ChronoCare design and have a working code base with CI, registration, login and role-based access, so feature building starts in Sprint 3."

| Jira status on 6 Nov | Tickets | Points |
| --- | --- | --- |
| Done | 2 (CC-31 scaffold, CC-72 CI) | 8 |
| In Review | 3 (CC-12, CC-30, CC-73) | 9 |
| In Progress | 3 (CC-13, CC-26, CC-80) | 13 |
| To Do | 21 | 87 |
| **Total** | **29** | **117** |

- CC-31 (project scaffold) was merged as PR #18 and CC-72 (GitHub Actions CI) as PR #19, both approved by another member. Jira shows 1 successful build and 0 failed builds on CC-72.
- Branch rules from the kickoff (D5) and CI are now in place, so every later pull request is checked automatically.

## 5. Retrospective

The points below come from the board and GitHub. The team adds, changes or removes points at the meeting, and the final list is the one recorded in section 5.4.

### 5.1 What went well

1. All 11 tickets and all 34 points were Done, and the sprint closed before its planned end.
2. Reviews worked: every merged pull request checked (#1, #2, #3, #6, #15, #18, #19) shows an approval from a different member, and #4 shows one approval.
3. Requirements are traceable. Every file uses numbered IDs with a source, and a script check on 6 Nov found all 258 IDs in CC-12 present in the source files, with no missing and no extra.
4. The code base and CI were ready by Thu 5 Nov (PRs #18 and #19), so Sprint 2 coding does not wait for set-up.
5. Open questions were written down in each file and collected in CC-11 and CC-12, so the review on Fri 6 Nov has a clear agenda.

### 5.2 What to improve

1. **Rework through extra pull requests.** CC-4 needed three pull requests (#11 and #12 were declined, #15 merged on Tue 3 Nov). Jira links 6 pull requests to CC-2 and CC-10 and 5 to CC-3 and CC-6, some of them later pull requests that mention the key.
2. **Work finished close to the close of the sprint.** The CC-4 pull request was last updated on Tue 3 Nov at 20:08, about an hour before the sprint was completed, and the CC-4 and CC-11 tickets were still being updated at 21:03.
3. **Inconsistencies found late.** The receptionist schedule conflict (F1), the assumptions missing from CC-11 (F2), the broken CC-7 row (F3) and the wrong pull request statement in CC-12 (F4) were found after the files were marked Done.
4. **Planned work not finished in Sprint 1.** CC-12 and CC-13 were due Thu 5 Nov and are still open on Fri 6 Nov.
5. **Jira and GitHub hygiene.** F5 to F8, plus unchecked checklist boxes in some pull request descriptions (for example #12 and #20) and CC-14 (Chapter 1) with no sprint and no due date although its description says Sat 7 Nov while CC-37 says Chapter 1 is written at the end of the project.

### 5.3 Proposed actions

| No. | Action | Owner | By |
| --- | --- | --- | --- |
| R1 | Add CC-4 A7, A8, A9 and A11 to CC-11 (F2). | Chamathka | Sun 8 Nov |
| R2 | Fix the CC-7 L4 row (F3). | Hirunie | Sat 7 Nov |
| R3 | Confirm CC-1 and CC-11 are merged and link their pull requests in Jira (F5). | Chamathka | Fri 6 Nov |
| R4 | Push fixes to the same pull request instead of opening a new one; close a replaced pull request with a note naming the new one. | All | Ongoing |
| R5 | Before asking for review, check that every ID and cross-reference in your file exists in the other files (one extra line in the pull request checklist). | All | From Sprint 2 |
| R6 | Update the Jira descriptions of CC-3, CC-5 and CC-10 to the file IDs and fix the date in CC-1 (F6, F7). | Nandun | Mon 9 Nov |
| R7 | Give CC-14 a sprint and a due date, and settle whether Chapter 1 is written now or at the end. | Chamathka | Fri 6 Nov |
| R8 | Finish a ticket two days before the sprint ends, so reviewers have time. | All | From Sprint 2 |

### 5.4 Team points added at the meeting

| No. | Team point raised | Decision / action agreed |
|---|---|---|
| 1 | The team agreed that clearer communication is needed when tasks have dependencies on other members' work. | Team members will discuss dependencies early and update Jira tickets regularly. |
| 2 | The team highlighted the importance of completing pull-request reviews on time. | Reviewers will aim to review and provide feedback within the agreed timeframe. |
| 3 | The team agreed that requirements should be clearly confirmed before starting development. | Any remaining open questions will be resolved and documented before the related Sprint 2 development tasks begin. |

## 6. Sprint 2 plan

### 6.1 Tickets (29 tickets, 117 points)

Dates are due dates in Jira. Status is on 6 Nov.

**Requirements close-out**

| Ticket | Task | Owner | Reviewer | Pts | Due | Status |
| --- | --- | --- | --- | --- | --- | --- |
| CC-12 | MoSCoW prioritisation | Chamathka | Chavinda | 2 | Thu 5 Nov | In Review |
| CC-13 | Use case diagram | Ruksha | Hirunie | 3 | Thu 5 Nov | In Progress |
| CC-15 | Assemble Chapter 2 | Hirunie | Chamathka | 5 | Sat 7 Nov | To Do |
| CC-16 | Requirements review and freeze | Chamathka | Nandun | 2 | Sun 8 Nov | To Do |
| CC-37 | Finalise Chapter 2 after the freeze | Hirunie | Chamathka | 5 | Sun 8 Nov | To Do |

**Design**

| Ticket | Task | Owner | Reviewer | Pts | Due | Status | Depends on |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CC-77 | UI style guide and templates | Ruksha | Hirunie | 3 | Fri 6 Nov | To Do | none |
| CC-25 | Architecture diagram and alternatives | Ruksha | Nandun | 5 | Sat 7 Nov | To Do | none |
| CC-26 | Database design: ERD, 3NF, Prisma schema | Chavinda | Nandun | 8 | Sat 7 Nov | In Progress | frozen requirements |
| CC-30 | Security design | Nandun | Chavinda | 5 | Sun 8 Nov | In Review (PR #22 open) | frozen CC-2 and CC-9 |
| CC-27 | UML class diagram | Ruksha | Chavinda | 3 | Mon 9 Nov | To Do | CC-26 |
| CC-28 | Search and profile use cases and wireframes | Hirunie | Ruksha | 5 | Mon 9 Nov | To Do | CC-77 |
| CC-29 | Admin use cases and wireframes | Ruksha | Chamathka | 5 | Mon 9 Nov | To Do | CC-77 |
| CC-74 | Authentication use cases and login sequence | Nandun | Ruksha | 3 | Mon 9 Nov | To Do | CC-13, CC-77 |
| CC-75 | API design: REST endpoint list | Chavinda | Nandun | 3 | Mon 9 Nov | To Do | CC-30, CC-26 |
| CC-76 | Booking use cases, sequence and wireframes | Chavinda | Ruksha | 5 | Mon 9 Nov | To Do | CC-77 |
| CC-81 | Support and notification use cases and wireframes | Chamathka | Ruksha | 5 | Mon 9 Nov | To Do | CC-77 |
| CC-78 | Assemble Chapter 3 design draft | Ruksha | Nandun | 2 | Wed 11 Nov | To Do | CC-25 to CC-30, CC-75, CC-76, CC-81 |

**Code base**

| Ticket | Task | Owner | Reviewer | Pts | Due | Status | Depends on |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CC-31 | Project scaffold | Nandun | Chavinda | 5 | Fri 6 Nov | **Done** | none |
| CC-72 | CI with GitHub Actions | Nandun | Chavinda | 3 | Sat 7 Nov | **Done** | CC-31 |
| CC-73 | Laptop setup guide | Nandun | Hirunie | 2 | Sat 7 Nov | In Review | CC-31 |
| CC-32 | Patient registration with duplicate checks | Nandun | Ruksha | 8 | Wed 11 Nov | To Do | CC-31, CC-26 |
| CC-33 | Login and logout with secure sessions | Nandun | Ruksha | 5 | Wed 11 Nov | To Do | CC-31, CC-30, CC-32 |
| CC-34 | Role-based access middleware | Nandun | Ruksha | 3 | Wed 11 Nov | To Do | CC-33 |
| CC-35 | Doctor availability API with tests | Chavinda | Hirunie | 8 | Wed 11 Nov | To Do | CC-31, CC-34, CC-26 |
| CC-79 | Front-end pattern: doctor list page | Hirunie | Chavinda | 3 | Wed 11 Nov | To Do | CC-31, CC-77 |
| CC-82 | Selenium set-up and smoke test | Chamathka | Nandun | 3 | Wed 11 Nov | To Do | CC-31 |

**Quality and Scrum**

| Ticket | Task | Owner | Reviewer | Pts | Due | Status |
| --- | --- | --- | --- | --- | --- | --- |
| CC-36 | Test plan first draft | Chamathka | Nandun | 5 | Wed 11 Nov | To Do |
| CC-80 | This review, retrospective and Sprint 2 planning | Chamathka | Nandun | 2 | Thu 5 Nov | In Progress |
| CC-83 | Sprint 2 review and retrospective | Chamathka | Nandun | 1 | Wed 11 Nov | To Do |

### 6.2 Load per person (Sprint 2)

| Member | Tickets | Points in Sprint 2 | Points still open on 6 Nov |
| --- | --- | --- | --- |
| Nandun | 8 | 34 | 26 |
| Chavinda | 4 | 24 | 24 |
| Ruksha | 6 | 21 | 21 |
| Chamathka | 7 | 20 | 20 |
| Hirunie | 4 | 18 | 18 |
| **Total** | **29** | **117** | **109** |

### 6.3 Capacity check

- Sprint 1 finished 34 points in 7 days. Sprint 2 holds 117 points in 8 days, and 109 points are still open with 5 days left after today (Sat 7 to Wed 11 Nov).
- At the Sprint 1 pace of about 5 points a day, 5 days is about 25 points. Sprint 1 work was documents and Sprint 2 includes code, so the pace is not directly comparable, but the gap is large.
- Nandun holds 26 open points, and the registration, login and access chain (CC-32, CC-33, CC-34) is all his.

## 7. Risks and decisions for the meeting

| No. | Risk or decision | Evidence | Options |
| --- | --- | --- | --- |
| P1 | **Too much planned for the time left.** 109 open points against about 25 at the Sprint 1 pace. | Sections 6.2 and 6.3 | Keep all and accept carry-over, or move the tickets that are not in the sprint goal to Sprint 3 (below). |
| P2 | **CC-77 (style guide and templates) is the key dependency** and is still To Do on its due date. CC-28, 29, 74, 76, 79 and 81 all depend on it, and the plan says it is shared by "Day 2". | Jira CC-77 | Ruksha shares the narrative template today, even before the style guide is finished. |
| P3 | **Login chain.** CC-32 depends on CC-26 and CC-31. CC-33 depends on CC-30 and CC-32. CC-34 depends on CC-33. CC-35 depends on CC-34 and CC-26. The planned start dates run Sat 7 to Sun 8 Nov and all end on Wed 11 Nov. | Jira CC-26, 30, 32 to 35 | Review CC-30 now (PR #22); agree the first schema tables with Chavinda today so CC-32 can start; CC-35 moves to Sprint 3 if CC-34 is late. |
| P4 | **Tickets that need frozen requirements are due before the freeze.** CC-26 is due Sat 7 Nov and depends on frozen requirements (Sun 8 Nov). | Jira CC-26, CC-16 | Build the ERD from the current files and change it only if the review changes a decision, through a change ticket. |
| P5 | **Overdue tickets.** CC-12, CC-13 and CC-80 were due Thu 5 Nov. | Section 3.4 | Merge PR #20 today; Ruksha gives a finish date for CC-13. |
| P6 | **Open decisions from the review** affect Sprint 2 design: receptionist schedule rights, NIC/passport duplicate check, public search, email built or not, 2FA for administrators, lock-out and session numbers. | CC-12 section 8, CC-30 (10 open decisions) | Decide at the review on Fri 6 Nov so CC-26, 30, 32 and 33 are built on agreed values. |

**Candidates to move to Sprint 3 (team decision).** These four are not named in the sprint goal and total 19 points: CC-35 availability API (8), CC-36 test plan (5, Jira says the final version is due by the end of Sprint 3), CC-79 doctor list page (3) and CC-82 Selenium set-up (3). That would leave 90 open points, which is still above the Sprint 1 pace, so the team should also decide which design tickets can be shorter.

**Key dates.** Fri 6 Nov requirements review (CC-16). Sat 7 Nov owners fix files and open pull requests. Sun 8 Nov requirements frozen. Wed 11 Nov Sprint 2 ends and CC-83 review. Wed 18 Nov Chapter 3 draft due (CC-47). Sat 12 Dec final ELMS submission.

## 8. Evidence from Jira and GitHub

- **Jira:** site `chronocare.atlassian.net`, project CC. Sprint 1 (id 2) completed Tue 3 Nov at 21:09; Sprint 2 (id 3) started Tue 3 Nov at 21:10, ends Wed 11 Nov. The data was read on Fri 6 Nov.
- **GitHub:** repository `github.com/nandun-de-silva/chronocare`. The pull request data was read through Jira's GitHub connection, not directly from GitHub.

| PR | Title | State |
| --- | --- | --- |
| #1 | CC-2 Brief analysis | Merged, approved |
| #2 | CC-9 Hidden, implicit and security requirements | Merged, approved |
| #3 | CC-5 Brief analysis | Merged, approved |
| #4 | CC-6 Brief analysis | Merged, approved |
| #6 | CC-10 Non functional requirements | Merged, approved |
| #11 | CC-4 support and notification requirements | Declined |
| #12 | CC-4 brief analysis support facility notifications and reception | Declined |
| #15 | CC-4 Support and notification requirements | Merged, approved |
| #18 | CC-31 Project scaffold | Merged, approved |
| #19 | CC-72 CI with GitHub Actions | Merged, approved |
| #20 | CC-12 Add MoSCoW-prioritisation | Open, awaiting review approval |
| #22 | CC-30 Security design | Open, awaiting review approval |

Pull requests not listed here (#5, #7 to #10, #13, #14, #16, #17 and #21, plus any after #22) were not read. Take the screenshot of the sprint report, the board and the meeting for Chapter 6 from Jira and Google Meet; they cannot be taken from this file.

## 9. Actions

| No. | Action | Owner | By |
| --- | --- | --- | --- |
| A1 | Hold the meeting, record attendance and the team's retrospective points (section 5.4). | Chamathka | Fri 6 Nov |
| A2 | Take and commit the screenshot of the meeting and the Sprint 2 board. | Chamathka | Fri 6 Nov |
| A3 | Decide the Sprint 2 scope (P1, P3) and update Jira (move tickets to Sprint 3 if agreed). | All | Fri 6 Nov |
| A4 | Actions R1 to R8 from section 5.3, as agreed. | As listed | As listed |
| A5 | Open the pull request for `docs/meetings/sprint-1-retro.md`, reviewed by Nandun. | Chamathka | Sat 7 Nov |

## 10. Done when (from CC-80)

- [x] Sprint 1 completed in Jira (Tue 3 Nov, 21:09). No unfinished tickets; CC-12, CC-13, CC-15 and CC-16 were placed in Sprint 2.
- [x] Sprint 2 started in Jira (Tue 3 Nov, 21:10).
- [x] Retrospective held and the team's points recorded.
- [x] Notes and screenshot committed; pull request reviewed by Nandun.

## 11. Review

| Reviewer | Comments | Date | Result |
| --- | --- | --- | --- |
| Nandun | | | |
