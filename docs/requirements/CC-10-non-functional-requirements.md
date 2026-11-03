# CC-10 Non-functional requirements

- **Jira ticket:** CC-10 (Sprint 1)
- **Owner:** Chavinda
- **Reviewer:** Nandun
- **Source:** CI6125 Software Development Practice coursework brief 2026-27
- **Status:** Draft for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

## 1. Purpose and scope

Functional requirements (CC-2 to CC-6) say *what* ChronoCare does. Non-functional requirements say
*how well* it must do it: speed, growth, availability, ease of use, mobile and browser support,
accessibility, reliability and maintainability. Each requirement has a measurable target and a way
to test it, so it can be checked in the testing sprints.

Security and privacy are non-functional too, but they are the top priority in the brief and are
written in full in **CC-9** (Nandun). Section 5 links to them.

## 2. Source statements from the brief

| Ref | Brief statement | Section of the brief |
| --- | --- | --- |
| S1 | "Front-end client application: responsive, accessible on web and mobile devices, and offering a smooth user experience." | System components |
| S2 | "The platform must support mobile responsiveness, cross-browser compatibility, and scalability for growing traffic." | Mandatory requirements |
| S3 | "The system must ensure data security and privacy protection." | Mandatory requirements |
| S4 | "... with the aim of improving service efficiency and the overall patient experience." | Scenario |
| S5 | "Back-end server application: responsible for ... persistent data storage." | System components |
| S6 | "Cloud tools such as Git, Bitbucket, JIRA and Selenium are to be used, as appropriate to their purposes." | Deliverables (Task 6) |

## 3. Analysis of the statements

- **S2** names three things that *must* be met: mobile responsiveness, cross-browser compatibility and
  scalability. These are mandatory, so they get firm targets.
- **S1** adds *accessible* and *smooth user experience*. "Accessible" is read in two ways: usable on
  web and mobile, and usable by people with disabilities. The second is measured against WCAG 2.1
  level AA, the usual standard for web accessibility.
- *Smooth* and *efficiency* (S4) are measured as response times and the number of steps to book.
- **S5** requires stored data to last, so confirmed bookings must never be lost.
- **S6** names Selenium, which suggests automated browser tests. These are used to check the browser
  and usability targets.
- All clinics are in Sri Lanka, so all times use Sri Lanka time (CC-9 O4).

## 4. Non-functional requirements

Each target is checked in the test environment with test data of at least 50 doctors, 5 clinics,
1,000 patients and 10,000 appointments (assumption A1).

Type (same as CC-2):

- **E** = the whole requirement is stated in the brief.
- **E/D** = the core is stated in the brief, but the target or details are the team's decision. The
  derived part is shown in *italics*.
- **D** = derived from a brief statement (the reasoning is in section 3).

### 4.1 Performance (NFR-PERF)

| ID | Requirement | How it will be tested | Source | Type |
| --- | --- | --- | --- | --- |
| NFR-PERF-01 | Search results shall be shown within 2 seconds for 95% of searches. | Load test with 100 simultaneous users (for example with JMeter or k6). | S1, S4 | D |
| NFR-PERF-02 | Booking, rescheduling and cancelling shall complete within 3 seconds for 95% of requests. | Same load test. | S1, S4 | D |
| NFR-PERF-03 | Any page shall load and become usable within 3 seconds on a 4G mobile connection. | Browser developer tools with network set to "Fast 4G" on a mid-range phone profile. | S1 | D |
| NFR-PERF-04 | Reports for a 12-month period shall be generated within 5 seconds. | Generate each report in CC-6 with the full test data. | S4 | D |

### 4.2 Scalability (NFR-SCAL)

| ID | Requirement | How it will be tested | Source | Type |
| --- | --- | --- | --- | --- |
| NFR-SCAL-01 | The system shall support *500* users at the same time without breaking the performance targets in 4.1. | Load test increasing to 500 virtual users. | S2 | E/D |
| NFR-SCAL-02 | The back end shall keep no user session data in the memory of one server. Session records (CC-9 SEC-SES-03) shall be kept in the database, so more server copies can be added when traffic grows. | Design review; run two back-end copies behind a load balancer and check that login still works. | S2 | D |
| NFR-SCAL-03 | Adding a new clinic, doctor or service shall need no change to the code, only data entered by an administrator. | Add a clinic in the admin screens (CC-6) and book with it. | S2 | D |

### 4.3 Availability and reliability (NFR-AVL)

| ID | Requirement | How it will be tested | Source | Type |
| --- | --- | --- | --- | --- |
| NFR-AVL-01 | The system shall be available 99.5% of the time each month, not counting planned maintenance announced 24 hours ahead. | Uptime monitoring after deployment. If the system is not deployed online, measure it on the test server over the testing sprints. | S2, S4 | D |
| NFR-AVL-02 | A confirmed booking shall never be lost. A booking, reschedule or cancellation is reported as successful only after it has been saved, and a failed one leaves no duplicate, missing or half-changed appointment (CC-3 FR-BOOK-13). | Stop the server during a booking, a reschedule and a cancellation; check each is either fully saved or not saved at all. | S5 | D |
| NFR-AVL-03 | The database shall be backed up daily (CC-9 SEC-DATA-04). After a failure, the system shall be restored from the latest backup within 4 hours, losing at most one day's data. | Restore a backup into a test environment before release, time it, and check that the restored appointments are complete and correct. | S5 | D |
| NFR-AVL-04 | If email or SMS is down, the rest of the system shall keep working (CC-4 FR-NOT-10). | Disable the email service in testing and book an appointment. | S5 | D |

### 4.4 Usability (NFR-USE)

| ID | Requirement | How it will be tested | Source | Type |
| --- | --- | --- | --- | --- |
| NFR-USE-01 | A first-time patient shall be able to find a doctor and book an appointment in 5 steps or fewer, and within 3 minutes. | Timed task with at least 3 people who have not used the system. | S1, S4 | D |
| NFR-USE-02 | Every form error shall be shown next to the field, in plain language, saying how to fix it. When a slot is no longer free or a change is not allowed, the message shall say why and what the user can do next. | Review all forms; submit each with wrong data; try to book a taken slot and to cancel inside the 2-hour limit. | S1 | D |
| NFR-USE-03 | Every action that changes data (book, cancel, deactivate) shall show a clear success or failure message. | Check each action in acceptance testing. | S1 | D |
| NFR-USE-04 | All screens shall use the same layout, colours, buttons and wording for the same actions. | Design review against the UI style guide (Sprint 2). | S1 | D |
| NFR-USE-05 | The user interface shall be in English. Dates shall be shown as DD/MM/YYYY, times in 12-hour format, and fees in Sri Lankan rupees (LKR). | Review screens. | S1 | D |

### 4.5 Mobile and browser support (NFR-RESP)

| ID | Requirement | How it will be tested | Source | Type |
| --- | --- | --- | --- | --- |
| NFR-RESP-01 | Every screen shall work on screen widths *from 360 px (small phone) to 1920 px (desktop)* with no sideways scrolling and no cut-off content. | Check each screen at 360, 768, 1280 and 1920 px. | S1, S2 | E/D |
| NFR-RESP-02 | Buttons and links on mobile shall be at least 44 × 44 px so they are easy to tap. | Measure in browser developer tools. | S1, S2 | D |
| NFR-RESP-03 | The system shall work correctly in *the latest two versions of Chrome, Edge and Firefox on Windows, Chrome on Android, and Safari on iOS*. | Run the Selenium test suite in Chrome, Edge and Firefox on Windows. Check Android and iOS by hand on real phones (or in browser device mode if no iPhone is available), using the same test cases. | S2, S6 | E/D |

### 4.6 Accessibility (NFR-ACC)

| ID | Requirement | How it will be tested | Source | Type |
| --- | --- | --- | --- | --- |
| NFR-ACC-01 | The front end shall be accessible and *meet WCAG 2.1 level AA*. | Automated check (for example Lighthouse or axe) on every screen, with no serious errors, plus a manual check. | S1 | E/D |
| NFR-ACC-02 | Every function shall be usable with the keyboard only. | Complete a booking using only the keyboard. | S1 | D |
| NFR-ACC-03 | Text shall have a contrast ratio of at least 4.5:1 with its background, and all images and icons shall have text alternatives. | Contrast checker and automated check. | S1 | D |

### 4.7 Maintainability (NFR-MNT)

| ID | Requirement | How it will be tested | Source | Type |
| --- | --- | --- | --- | --- |
| NFR-MNT-01 | All code shall be kept in the team's Git repository, *and every change shall go through a pull request reviewed by another team member*. | Repository settings and pull request history. | S6 | E/D |
| NFR-MNT-02 | Automated tests shall cover at least 70% of the back-end code. | Coverage report in Sprint 5. | S6 | D |
| NFR-MNT-03 | The front end and back end shall be separate applications that talk only through a documented API. Inside the back end, request handling, business rules and database access shall be kept in separate layers. | Design review; API documentation and code structure review (Sprint 2). | S1, S5 | D |
| NFR-MNT-04 | Code shall follow one agreed style for each language, checked automatically by a linter. | Linter runs with no errors before merge. | S6 | D |
| NFR-MNT-05 | The core booking rules (double booking, past and overlapping bookings, rescheduling and cancelling, CC-3 FR-BOOK-05 to 07 and FR-RSC) shall have automated tests that must pass before any merge to develop. | Test results attached to each pull request. | S6 | D |

### 4.8 Time and data (NFR-DATA)

| ID | Requirement | How it will be tested | Source | Type |
| --- | --- | --- | --- | --- |
| NFR-DATA-01 | All dates and times shall be shown and entered in Sri Lanka time (Asia/Colombo, UTC+5:30) (CC-9 O4). They shall be stored in one fixed standard (UTC) and converted to Sri Lanka time only for display and input, so the times never depend on the server's or the user's computer settings. | Book from a computer set to another time zone; check the time stays correct. Also test bookings just before and after midnight so they appear on the right day on the doctor dashboard. | S5 | D |
| NFR-DATA-02 | Appointment and audit records shall be kept for at least 7 years, except where a patient's data must be removed or anonymised (CC-9 PRV-04). | Design review; check retention settings. | S3, S5 | D |

## 5. Security and privacy (in CC-9)

The security and privacy quality requirements are in **CC-9**: identity and passwords (SEC-ID,
SEC-PW), sessions (SEC-SES), access control (SEC-AC), data protection (SEC-DATA), input handling
(SEC-IN), audit logging (SEC-LOG) and privacy (PRV).

## 6. Assumptions (for the CC-11 list)

| ID | Assumption | Reason |
| --- | --- | --- |
| A1 | Targets are tested in the team's test environment with the test data size in section 4, not a real clinic network. | We have no real traffic data. The figures are realistic for a small private clinic network. |
| A2 | 500 users at the same time is enough for the first release. | A network of a few clinics with about 50 doctors. To be reviewed if more clinics join. |
| A3 | English only in this version. | Keeps the scope manageable. Sinhala and Tamil are a review question (CC-7 L10). |
| A4 | The system is used with an internet connection; no offline mode. | Booking needs live slot data. |

## 7. Questions for the review meeting (Fri 6 Nov)

1. Are the performance targets (2 seconds for search, 3 seconds for booking) right?
2. Is 500 users at the same time a sensible scalability target (A2)?
3. Do we need Sinhala and Tamil (A3)?
4. Is 70% back-end test coverage achievable in our time (NFR-MNT-02)?
5. How long should records be kept: 7 years, or another period (NFR-DATA-02)?
6. Is 99.5% availability and a 4-hour restore right for our deployment (NFR-AVL-01, NFR-AVL-03)?
