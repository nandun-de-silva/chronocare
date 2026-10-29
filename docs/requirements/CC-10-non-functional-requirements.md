
# CC-10 Non-functional requirements

- **Jira ticket:** CC-10 (Sprint 1)
- **Owner:** Chavinda Wijethilake (Back-end and database developer)
- **Builds on:** CC-2 brief analysis; CC-9 hidden, implicit and security requirements
- **Reviewer:** Nandun dde Silva
- **Status:** Draft for team review review on Wed 4 Nov


## 1. Purpose

This document defines measurable non-functional requirements (NFRs) for ChronoCare. These requirements specify the expected quality, performance, compatibility, accessibility, maintainability and operational characteristics of the system.

Each requirement has a unique identifier, a source or justification, and a method for measuring whether it has been met.

The numerical targets below are proposed acceptance criteria for team review. They must not be treated as formally approved targets until agreed by the team or stakeholder.

Security NFRs are addressed in CC-9 and are referenced here rather than duplicated.

## 2. Requirement drivers

| Driver | Relevance to ChronoCare |
|---|---|
| Performance | Patients and clinic staff need timely access to pages, appointment searches and schedule information. |
| Scalability | The application should continue to function as the number of patients, appointments and concurrent users grows. |
| Availability | Users need dependable access to appointment-management functions during agreed operating periods. |
| Usability | Patients, doctors and clinic staff need to understand the interface, complete tasks and recover from input errors. |
| Mobile responsiveness | Patients may access appointment services from phones and tablets as well as desktop computers. |
| Browser compatibility | The application should behave consistently in the browsers specified for the project. |
| Accessibility | Users with disabilities should be able to access and operate the system. WCAG 2.1 AA is the proposed target. |
| Maintainability | Developers should be able to understand, test and modify the system without unnecessary regression risk. |
| Data backup and recovery | Appointment and related records should be recoverable following an appropriate data-loss or system-failure event. |
| Date and time consistency | Appointment dates and times must follow the Sri Lanka time-zone rule identified as O4 in CC-9. |

## 3. Non-functional requirements

### 3.1 Performance

| ID | Priority | Requirement | Source / justification | Measurement / acceptance criteria |
|---|---|---|---|---|
| NFR-01 | Must | ChronoCare shall load key user-facing pages within 2 seconds under the agreed normal test conditions. | Task brief: performance target; timely access is important for patients and clinic staff. | Measure page-load time in a repeatable test environment. The agreed key pages shall meet the 2-second target under the defined test conditions. |
| NFR-02 | Must | ChronoCare shall return appointment-search results within 2 seconds under the agreed normal test conditions. | Task brief: performance example; appointment searches are central to booking and schedule management. | Execute a defined set of appointment searches and measure response times. Results shall be returned within 2 seconds under the agreed test conditions. |
| NFR-03 | Should | ChronoCare should remain responsive when multiple users access appointment and schedule functions concurrently. | Scalability requirement: traffic and concurrent use may grow. | Run a concurrent-user test with a user load agreed by the team. Record response times, errors and failed requests against the agreed baseline. |

### 3.2 Availability and reliability

| ID | Priority | Requirement | Source / justification | Measurement / acceptance criteria |
|---|---|---|---|---|
| NFR-04 | Should | ChronoCare should achieve at least 99% availability during the agreed service period, excluding approved planned maintenance. | Availability is required for users to access appointment services reliably. The percentage is a proposed target, not a brief-specified value. | Calculate availability over an agreed monitoring period: available service time divided by total agreed service time, excluding approved maintenance. Confirm the monitoring period and definition of availability with the team. |
| NFR-05 | Must | ChronoCare shall preserve consistent appointment data when a booking, rescheduling or cancellation operation fails. | CC-3 booking requirements and the associated consistency business rules. | Test failed and interrupted operations. Verify that no partial update leaves an appointment duplicated, missing or in a contradictory state. |

### 3.3 Usability and mobile responsiveness

| ID | Priority | Requirement | Source / justification | Measurement / acceptance criteria |
|---|---|---|---|---|
| NFR-06 | Must | ChronoCare shall provide clear validation and error messages for invalid booking, rescheduling and cancellation requests. | Usability and the CC-3 requirement for clear outcomes when requests are invalid or not permitted. | Execute representative invalid-input and unavailable-slot scenarios. Each shall display an understandable message identifying the problem or next action. |
| NFR-07 | Should | ChronoCare should allow users to complete the core appointment tasks using a responsive layout on mobile, tablet and desktop viewport sizes. | Task brief: mobile responsiveness. | Test the agreed viewport sizes. Booking, appointment viewing and relevant schedule functions shall remain usable without unintended horizontal overflow or inaccessible controls. |
| NFR-08 | Should | ChronoCare should present consistent navigation, labels and status information across patient and doctor interfaces. | Usability: users need to understand the system and identify appointment information accurately. | Conduct a defined task-based review. Confirm that navigation, labels and appointment statuses are consistent across the relevant screens. |

### 3.4 Browser compatibility

| ID | Priority | Requirement | Source / justification | Measurement / acceptance criteria |
|---|---|---|---|---|
| NFR-09 | Must | ChronoCare shall support the agreed current stable versions of Google Chrome, Microsoft Edge, Mozilla Firefox and Apple Safari. | Task brief: cross-browser compatibility. | Run the agreed core workflow test suite in each target browser. Booking, appointment viewing, cancellation and relevant schedule functions shall work without browser-specific blocking defects. |

### 3.5 Accessibility

| ID | Priority | Requirement | Source / justification | Measurement / acceptance criteria |
|---|---|---|---|---|
| NFR-10 | Should | ChronoCare should target WCAG 2.1 Level AA accessibility conformance for its user-facing interfaces. | Task brief: accessibility target. | Review applicable WCAG 2.1 AA success criteria using automated checks and manual keyboard, focus, form-label and contrast checks. Record and resolve identified failures or document agreed exceptions. |

### 3.6 Maintainability

| ID | Priority | Requirement | Source / justification | Measurement / acceptance criteria |
|---|---|---|---|---|
| NFR-11 | Should | ChronoCare should organise application code into clear, appropriately separated modules for user-interface, application logic and data access responsibilities. | Maintainability: separation of responsibilities makes the application easier to understand, test and modify. | Review the project structure and representative code changes. Confirm that responsibilities are separated and unrelated modules are not unnecessarily coupled. |
| NFR-12 | Should | ChronoCare should include repeatable tests for the core booking, rescheduling, cancellation and availability rules. | Maintainability and regression prevention; supports the CC-3 acceptance checks. | Run the agreed automated test suite and record results. The required core scenarios shall pass before an approved release or merge. |

### 3.7 Data backup and recovery

| ID | Priority | Requirement | Source / justification | Measurement / acceptance criteria |
|---|---|---|---|---|
| NFR-13 | Should | ChronoCare should have a documented method for backing up persistent application data and restoring it after data loss. | Task brief: data backup; appointment and related records need a recovery plan. | Review the backup procedure and perform a test restoration in a safe test environment. Verify that the restored data can be accessed and checked for consistency. |
| NFR-14 | Should | ChronoCare should define a backup frequency and acceptable recovery-point and recovery-time targets appropriate to the project scope. | Data protection and service recovery; specific targets are not provided in the task brief. | Document the agreed backup interval, maximum acceptable data loss and recovery-time target. Test or review the recovery procedure against the agreed targets. |

### 3.8 Date and time consistency

| ID | Priority | Requirement | Source / justification | Measurement / acceptance criteria |
|---|---|---|---|---|
| NFR-15 | Must | ChronoCare shall use Sri Lanka time (`Asia/Colombo`) consistently when displaying, validating and interpreting appointment dates and times. | CC-9 implicit requirement O4: all dates and times use Sri Lanka time (`Asia/Colombo`). | Test appointment creation, viewing, rescheduling, cancellation and daily doctor dashboards. Confirm that displayed dates and times follow `Asia/Colombo` consistently, including around date boundaries. |

## 4. Security requirements and relationship to CC-9

Security requirements are defined in `docs/requirements/CC-9-hidden-security-requirements.md` and are not duplicated in this document.

The CC-10 review should verify that the relevant CC-9 requirements are considered when implementing and testing these quality requirements, particularly:

- Authentication and authorisation for patient and doctor functions.
- Protection of sensitive patient and appointment data.
- Secure handling of sessions and input.
- Appropriate logging and auditability.
- Privacy requirements derived from the Sri Lankan Personal Data Protection Act, No. 9 of 2022, as documented in CC-9.

The team should confirm the exact CC-9 requirement IDs that apply to ChronoCare before adding detailed traceability links.

## 5. Assumptions requiring confirmation

| ID | Topic | Decision required |
|---|---|---|
| A-01 | Performance conditions | Define the test environment, network assumptions, page list and data volume for the 2-second targets. |
| A-02 | Concurrent-user load | Agree the expected number of simultaneous users and the test data volume for scalability testing. |
| A-03 | Availability | Agree the service period, measurement window, planned-maintenance treatment and whether a percentage target is appropriate for the coursework deployment. |
| A-04 | Browser versions | Define what counts as a supported current stable browser version and how compatibility will be retested. |
| A-05 | Accessibility scope | Confirm whether WCAG 2.1 AA is an intended target for all user-facing pages or a selected set of core workflows. |
| A-06 | Backup environment | Confirm where backups are stored, who can access them and whether backup automation is in scope. |
| A-07 | Recovery targets | Agree backup frequency, acceptable data loss and recovery-time targets appropriate to the application. |
| A-08 | Maintainability | Confirm any coding standards, required test coverage or code-review expectations for the coursework. |
| A-09 | Time handling | Confirm that `Asia/Colombo` is the required time zone for all appointment-related dates and times, as stated by CC-9 O4. |

## 6. Questions for the review meeting

| Question ID | Question |
|---|---|
| RQ-01 | Which pages and appointment searches must meet the 2-second performance target, and under what test conditions? |
| RQ-02 | What concurrent-user load should be used to assess scalability? |
| RQ-03 | What availability target and monitoring period are appropriate for the project? |
| RQ-04 | Which stable versions of Chrome, Edge, Firefox and Safari should be included in compatibility testing? |
| RQ-05 | Is WCAG 2.1 AA an intended target for all pages or only the core patient and doctor workflows? |
| RQ-06 | How frequently should persistent data be backed up, and who is responsible for checking the backups? |
| RQ-07 | What data-loss and recovery-time limits are acceptable? |
| RQ-08 | Which code structure, testing and review practices are required for maintainability? |
| RQ-09 | Should all appointment dates and times be displayed and validated using `Asia/Colombo`, including on devices configured for another time zone? |

## 7. Traceability and verification guide

| Requirement area | Related IDs | Verification evidence |
|---|---|---|
| Page performance | NFR-01 | Recorded page-load timings under agreed conditions. |
| Appointment search performance | NFR-02 | Search response-time results for representative queries. |
| Scalability | NFR-03 | Concurrent-user test results, response times and error counts. |
| Availability | NFR-04 | Availability calculation and monitoring evidence for the agreed period. |
| Data consistency | NFR-05 | Tests demonstrating that failed operations do not leave partial or contradictory appointment updates. |
| Usability | NFR-06, NFR-08 | Validation-message checks and a task-based interface review. |
| Mobile responsiveness | NFR-07 | Results from the agreed mobile, tablet and desktop viewport checks. |
| Browser compatibility | NFR-09 | Core workflow test results for each supported browser. |
| Accessibility | NFR-10 | Automated and manual accessibility review results. |
| Maintainability | NFR-11, NFR-12 | Code-structure review and repeatable test results. |
| Backup and recovery | NFR-13, NFR-14 | Documented backup procedure and test-restoration evidence. |
| Sri Lanka time | NFR-15 | Date/time tests confirming consistent `Asia/Colombo` handling. |
| Security and privacy | CC-9 requirements | Verification against the applicable security and privacy requirements documented in CC-9. |

## 8. Completion checklist

- [ ] All non-functional requirements have unique IDs using the `NFR-01` onwards convention.
- [ ] Each requirement includes a source/justification and a measurable verification method.
- [ ] Performance, scalability, availability, usability, mobile responsiveness, browser compatibility, accessibility, maintainability and data backup are covered.
- [ ] CC-9 implicit requirement O4 is included for `Asia/Colombo`.
- [ ] Security requirements are referenced from CC-9 rather than duplicated.
- [ ] Proposed targets and unresolved assumptions have been reviewed with the team.
- [ ] Verification methods have been checked for practicality and testability.
- [ ] The document has been reviewed locally and committed on the agreed branch.
- [ ] The pull request has been reviewed and approved before merging into `develop`.

## 9. Version and implementation note

**Version 1.0** – draft non-functional requirements for team review. Numerical targets, priorities and assumptions are proposals unless confirmed by the team. This document does not claim that the targets have already been achieved.

Performance and availability should be measured under documented conditions. Accessibility should be assessed with both automated and manual checks. Backup requirements should be verified through restoration testing rather than by confirming that a backup file merely exists.

Security and privacy requirements remain defined in CC-9. Any change to those requirements should be made in the relevant source document and reflected here through traceability.
