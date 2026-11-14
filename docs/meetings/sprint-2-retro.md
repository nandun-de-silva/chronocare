# CC-83 Sprint 2 review and retrospective

- **Jira ticket:** CC-83 (Sprint 2, epic CC-71 Scrum and project management)
- **Notes by:** Chamathka (assignee)
- **Reviewer:** Nandun
- **Output:** `docs/meetings/sprint-2-retro.md` + screenshot of the meeting
- **Date, time and place:** to be recorded at the meeting
- **Status:** Draft prepared from the Jira board and the GitHub repository (`nandun-de-silva/chronocare`) on Sat 14 Nov 2026. The review and retrospective points in sections 3 and 4 come from Jira and pull request evidence. The team adds its own points at the meeting (section 4.4), and nothing in this file is recorded as said by a named person.

## 1. Attendance

| Name | Role in the team | Present |
| --- | --- | --- |
| Chamathka Ramawickrama | Team leader, QA | |
| Nandun De Silva | Back-end and Security lead | |
| Chavinda Wijethilake | Back-end and database developer | |
| Hirunie Gunawardena | Front-end and UI/UX lead, Scrum Master for Sprint 2 | |
| Ruksha Mohideen | Design lead (UML, wireframes) | |

## 2. Purpose and agenda

- Show what Sprint 2 (design and foundations, Tue 3 Nov to Wed 11 Nov 2026) delivered.
- Agree what went well, what to improve and the actions for Sprint 3.
- Close Sprint 2 in Jira once its last tickets are done.

## 3. Sprint 2 review

### 3.1 Result (Jira, read on Sat 14 Nov 2026)

| | Tickets | Story points |
| --- | --- | --- |
| Planned in Sprint 2 | 31 | 122 |
| Done on Sat 14 Nov | 24 | 99 |
| Finished on Sat 14 Nov, waiting for review or merge | 7 | 23 |

| Member | Tickets | Done | Points | Points done |
| --- | --- | --- | --- | --- |
| Nandun | 8 | 8 | 34 | 34 |
| Chavinda | 4 | 4 | 24 | 24 |
| Ruksha | 7 | 5 | 23 | 19 |
| Hirunie | 5 | 3 | 21 | 11 |
| Chamathka | 7 | 4 | 20 | 11 |

The 7 tickets that were still open after the planned end (CC-15, CC-37, CC-78, CC-81, CC-82, CC-83, CC-85) were finished on Sat 14 Nov instead of being moved to Sprint 3. CC-81, CC-82 and CC-85 are pull requests #49, #48 and #47. CC-15, CC-37 and CC-78 are report chapters in the shared document.

### 3.2 What Sprint 2 delivered (demo)

| Area | Delivered | Evidence |
| --- | --- | --- |
| Foundations | Project scaffold (React, Express, MySQL with Prisma), CI with GitHub Actions and a protected `develop` branch, laptop setup guide | #18, #19, #21 |
| Design | Database design and ERD (CC-26), architecture (CC-25), security design (CC-30), API design (CC-75), use case diagram (CC-13), class diagram (CC-27), activity diagrams (CC-84), component diagram (CC-85), style guide and templates (CC-77) | #25, #27, #22, #37, #24, #44, #40, #47, #26 |
| Use cases and wireframes | Auth (CC-74), booking (CC-76), search and profile (CC-28), admin (CC-29), support and reception (CC-81) | #29, #32, #30, #33, #49 |
| Working features | Patient registration (CC-32), login, logout and current user (CC-33), auth middleware and route safety test (CC-34), doctor availability API (CC-35), doctor list page (CC-79) | #31, #38, #39, #43, #41 |
| Testing | Test plan (CC-36), 196 API tests (Jest, Supertest) and 6 website tests (Vitest) run in CI, Selenium smoke test in Chrome, Edge and Firefox (CC-82) | #42, #45, #48 |
| Requirements | MoSCoW (CC-12) and the requirements review and freeze record (CC-16) | #35, #34 |

**Demo order (10 minutes):** home page and system status → register a patient → log in and see the name in the header → `/admin` refused for a patient → Find a doctor page → CI run on a pull request → one design document (CC-76 booking wireframes).

## 4. Retrospective

The points below come from Jira and GitHub. The team adds, changes or removes points at the meeting, and the final list is the one recorded in section 4.4.

### 4.1 What went well

1. **Every merge went through review and CI.** All 24 pull requests merged into `develop` in Sprint 2 (#18 to #45) had an approval from another member and a green `CI / build-and-test` check, with no bypass. The 25th, #39 (CC-34), was merged into the CC-33 branch and reached `develop` through #38, which was reviewed.
2. **Everyone delivered through Git.** Each of the five members has merged pull requests from their own account in Sprint 2.
3. **The design is complete for Chapter 3.** Use case, class, ER, activity, sequence and component diagrams, the architecture, security and API design, and wireframes at three fidelity levels all exist and are merged or in review.
4. **The first features work end to end** (registration, login, role checks, availability API) and are covered by 196 API tests and 6 website tests that run on every pull request.
5. **Reviews found real problems before merging,** for example the CSRF check and the breached-password list in CC-32, and the hold-expiry design in CC-76.

### 4.2 What to improve

1. **Reviews and merges waited too long.** Many pull requests were opened between 7 and 11 Nov but merged only on Sat 14 Nov: 18 merges happened on that one day (#22 to #45).
2. **"Request changes" stayed open after the fixes.** #27 (CC-25) and #33 (CC-29) were fixed on 10 Nov, but the old "Request changes" still blocked them on 14 Nov until it was dismissed.
3. **The sprint was not closed on its end date.** Sprint 2 was planned to end on Wed 11 Nov but was still active on Sat 14 Nov, and Sprint 3 had not been started.
4. **Branch mix-ups.** Files ended up on the wrong branch (CC-12 and CC-80; the CC-13 update committed on the CC-27 branch), one file was committed twice under two names with spaces (CC-16), and CC-75 and CC-35 both created `docs/design/api.md` with different content.
5. **Many review rounds on some tickets.** CC-30 had five rounds and CC-32 three, partly because points were raised one round at a time.
6. **Report chapters lag behind the repository.** Chapter 2 (CC-15, CC-37) and Chapter 3 (CC-78) were still open at the end of the sprint.

### 4.3 Proposed actions for Sprint 3

| No. | Action | Owner | By |
| --- | --- | --- | --- |
| R1 | Review a pull request within 24 hours of the request; if you can't, say so in the team chat so someone else reviews it. | All | From Sprint 3 |
| R2 | After pushing fixes, re-request review; the reviewer re-reviews within 24 hours and approves or lists **all** remaining points in one round. | All | From Sprint 3 |
| R3 | Merge a pull request as soon as it is approved and CI is green (Update branch first if GitHub asks). | Ticket owner | From Sprint 3 |
| R4 | Start every branch from an up-to-date `develop` (`git checkout develop`, `git pull`, then `git checkout -b ...`); one ticket per branch; check `git status` before every commit. | All | From Sprint 3 |
| R5 | File names: lower case, dashes, no spaces (CC-77). One document per topic: before adding a file, search the repository for an existing one. | All | From Sprint 3 |
| R6 | The Scrum Master completes the sprint in Jira on its last day and starts the next one, moving only agreed tickets. | Scrum Master | End of Sprint 3 |
| R7 | Copy each merged design document into the report the same week (Chapter 3), so the report keeps up with the repository. | Ruksha, Hirunie | Weekly |
| R8 | Add real-MySQL integration tests and a MySQL service to CI before the booking rules are built (CC-36 open item). | Nandun | Sprint 3 |

### 4.4 Team points added at the meeting

*(To be filled in at the meeting: went well, to improve, agreed actions.)*

## 5. Evidence from Jira and GitHub

- **Jira:** site `chronocare.atlassian.net`, project CC, board 3. Sprint 2 (id 3), planned Tue 3 Nov to Wed 11 Nov 2026. Data read on Sat 14 Nov.
- **GitHub:** `github.com/nandun-de-silva/chronocare`. Merged pull requests in Sprint 2: #18, #19, #21, #22, #24 to #27, #29 to #45 (#39 into the CC-33 branch, all others into `develop`). Open on Sat 14 Nov: #46 to #49. Merged pull requests per account since 3 Nov: Chamathka 9, Nandun 9, Ruksha 7, Chavinda 6, Hirunie 4 (this count includes the Sprint 1 pull requests merged on 3 Nov).
- Take the screenshots of the Sprint 2 report, the board and the meeting for Chapter 6 from Jira and Google Meet; they cannot be taken from this file.

## 6. Actions

| No. | Action | Owner | By |
| --- | --- | --- | --- |
| A1 | Hold the meeting, record attendance and the team's points (section 4.4). | Chamathka | Next team meeting |
| A2 | Take and commit the screenshot of the meeting and the Sprint 2 report. | Chamathka | Next team meeting |
| A3 | Merge #46 to #49 and complete Sprint 2 in Jira; start Sprint 3. | Hirunie (Scrum Master), Nandun | Next team meeting |
| A4 | Actions R1 to R8 from section 4.3, as agreed. | As listed | As listed |

## 7. Done when (from CC-83)

- [x] Sprint 2 demo content and results prepared (section 3).
- [ ] Retrospective held and the team's points recorded (section 4.4).
- [ ] Notes and screenshot committed; pull request reviewed by Nandun.
- [ ] Sprint 2 completed in Jira.

## 8. Review

| Reviewer | Comments | Date | Result |
| --- | --- | --- | --- |
| Nandun | | | |
