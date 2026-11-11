# CC-16 – Requirements Review and Freeze
## ChronoCare

| Document information | Details |
|---|---|
| Jira ticket | CC-16 – Requirements Review and Freeze |
| Project | ChronoCare |
| Sprint | Sprint 2 – Sprint 1 carry-over |
| Assignee | Chamathka |
| Reviewer | Nandun |
| Branch | `docs/CC-16-requirements-review` |
| Output | `docs/meetings/2026-11-06-requirements-review.md` and updated requirement files |
| Priority | Highest |
| Dependencies | CC-2 to CC-11 and CC-12 |
| Planned review meeting | Friday, 6 November 2026 |
| Planned corrections | Saturday, 7 November 2026 |
| Planned requirements freeze | Sunday, 8 November 2026 |
| Record preparation/reconciliation date | 11 November 2026 |
| Document status | Approval candidate – team decision verification and reviewer approval required |

> **Approval note:** This document consolidates the available CC-16 review draft, CC-11 assumption decisions, CC-12 prioritisation material and related requirements. Some entries in the earlier CC-16 draft were labelled as agreed even though its own status note says the proposed answers must be checked against the actual team decisions. Therefore, this document distinguishes recorded proposals from decisions that still require confirmation. It must not be treated as evidence of attendance, approval or a completed freeze until the relevant people verify and approve those records.

---

## 1. Purpose

The purpose of CC-16 is to review and establish a consistent requirements baseline for the ChronoCare system before implementation proceeds.

The review covers:

- CC-1: Project kickoff, team roles and development process.
- CC-2: Registration, login, roles and security.
- CC-3: Booking, rescheduling, cancellation and doctor availability.
- CC-4: Support facility, notifications and reception.
- CC-5: Search, doctor profiles, patient profiles and dashboards.
- CC-6: Administration and reports.
- CC-7: Review of existing systems.
- CC-8: Stakeholders and stakeholder requirements.
- CC-9: Hidden, implicit, security and privacy requirements.
- CC-10: Non-functional requirements.
- CC-11: Assumptions and open decisions.
- CC-12: MoSCoW prioritisation.

The review must ensure that the requirements are understandable, traceable, consistent with one another, prioritised and suitable for design, implementation and testing.

After approval, the requirements baseline is controlled. Any subsequent requirement change must be raised through a Jira change ticket labelled `change-request`, reviewed for its impact and implemented through the normal pull-request process.

## 2. Review evidence and status

### 2.1 Documents considered

The following project documents form the review baseline.

| Ticket | Requirement area | Owner identified in project records | Review coverage |
|---|---|---|---|
| CC-1 | Kickoff, roles and working process | Chamathka | Team responsibilities, workflow and review arrangements |
| CC-2 | Authentication and RBAC | Nandun | Registration, login, roles, account management and access |
| CC-3 | Booking and availability | Chavinda | Booking, rescheduling, cancellation, appointment status and schedules |
| CC-4 | Support, notifications and reception | Chamathka | Support lifecycle, communication, reminders and reception workflows |
| CC-5 | Search, profiles and dashboards | Hiruni | Doctor discovery, profiles, patient profiles and dashboards |
| CC-6 | Administration and reports | Ruksha | User, doctor, clinic and service administration; reporting |
| CC-7 | Existing systems analysis | Hiruni | Existing-system comparison and the L4 booking row |
| CC-8 | Stakeholder analysis | Ruksha | Stakeholder roles, interests and scope |
| CC-9 | Hidden and security requirements | Nandun | Authentication, password policy, sessions, access, data protection and privacy |
| CC-10 | Non-functional requirements | Chavinda | Performance, scalability, availability, usability and maintainability |
| CC-11 | Assumptions register | Chamathka | Assumptions, affected requirements and decisions |
| CC-12 | MoSCoW prioritisation | Chamathka; reviewer Chavinda | Individual requirement priorities and Won't-have scope |

### 2.2 Evidence limitations

The available CC-16 draft contains a proposed decision table and an attendance table. However, its status note explicitly states that the decisions were populated from proposed answers and must be checked against what the team actually agreed.

The available CC-12 material also contains an earlier prioritisation PDF and a later revised working version. These do not establish one verified final priority distribution.

Consequently:

1. The proposed decisions in the previous CC-16 draft are treated as decisions requiring verification, not automatically as approved meeting outcomes.
2. Attendance must be confirmed against the actual meeting record.
3. The final CC-12 priorities must be reconciled against the individual requirement rows.
4. A requirements freeze must not be announced as completed until the affected documents have been updated, reviewed and merged.

### 2.3 Meeting details

| Field | Record |
|---|---|
| Planned meeting date | Friday, 6 November 2026 |
| Actual meeting date | To be verified |
| Start time | To be confirmed |
| End time | To be confirmed |
| Location / platform | To be confirmed |
| Chair | Chamathka Ramawickrama – subject to confirmation |
| Note-taker | Chamathka Ramawickrama – subject to confirmation |
| Reviewer | Nandun De Silva |
| Decision method | To be confirmed from the actual meeting record |

### 2.4 Attendance

The earlier CC-16 draft lists the following five team members as present. This has not been independently established by the available meeting evidence.

| Team member | Project role | Attendance confirmation |
|---|---|---|
| Chamathka Ramawickrama | Team leader, Scrum Master and Jira administrator | To verify |
| Nandun De Silva | Back-end and Security lead | To verify |
| Chavinda Wijethilake | Back-end and database developer | To verify |
| Hirunie Gunawardena | Front-end and UI/UX lead | To verify |
| Ruksha Mohideen | Requirements and QA lead | To verify |

The note-taker must update the attendance column after checking the actual meeting record. A team member must not be recorded as present solely because their name appears in the kickoff document.

---

## 3. Review agenda

The review is organised around the following agenda.

| No. | Review activity | Expected outcome |
|---|---|---|
| 1 | Review CC-1 to CC-10, with each owner explaining their requirements and open questions | Requirements reviewed by their responsible owners |
| 2 | Resolve cross-document conflicts | Consistent functional and non-functional requirements |
| 3 | Review all CC-11 assumptions | Each assumption marked Agreed, Changed or Dropped |
| 4 | Resolve CC-7 L4 and appointment-status inconsistency | One consistent booking lifecycle |
| 5 | Review CC-9 security and privacy decisions | Security values and priorities clarified |
| 6 | Review CC-12 MoSCoW priorities | Every individual requirement has one priority |
| 7 | Confirm the Won't-have scope | Explicit exclusions and reasons recorded |
| 8 | Allocate document corrections | Owners and affected files identified |
| 9 | Complete technical and requirements review | Reviewer comments and approval recorded |
| 10 | Confirm requirements freeze | Freeze announcement and change-control process established |

---

## 4. Cross-document decisions requiring confirmation

This section consolidates the main cross-document issues identified during the review.

The proposed outcomes are recommendations from the available review material. The team must verify that they reflect the decisions actually made.

### 4.1 Receptionist schedule permissions

**Affected sources:** CC-2, CC-3, CC-4, CC-6, CC-11 and CC-30.

The documents contain inconsistent descriptions of receptionist schedule permissions.

| Option | Description | Consequence |
|---|---|---|
| A – View only | Receptionists can view schedules and free slots but cannot edit doctor availability or schedules. | Supports least privilege and reduces the number of permissions requiring implementation and testing. |
| B – Restricted editing | Receptionists may edit schedules within their assigned clinics. | Requires additional authorisation, audit and scheduling-conflict rules. |

**Recommended decision: Option A – View only.**

Under this proposal:

- Doctors can manage their own permitted schedules.
- Administrators can manage schedules through approved administrative functions.
- Receptionists can view schedules and available slots for their assigned clinics.
- Receptionists can still book, reschedule and cancel appointments on behalf of patients within their permitted clinic scope.
- Receptionists cannot directly edit doctor schedules or availability.

Affected requirements:

- CC-2: FR-RBAC-08 and the permission matrix.
- CC-3: Assumption A3 and FR-AVL-07.
- CC-4: Reception schedule assumption and related review question.
- CC-6: Schedule-management assumption.
- CC-11: AS-13.
- CC-30: Receptionist role and permission matrix.
- CC-75: API route access requirements.

**Approval record:** Pending confirmation against the actual team decision.

### 4.2 Appointment status model and CC-7 L4

**Affected sources:** CC-3, CC-5, CC-6, CC-7, CC-11 and CC-12.

The documents must use one consistent appointment status model.

The proposed model contains five statuses:

| Status | Meaning |
|---|---|
| Pending | Temporary booking hold while the booking process is completed |
| Confirmed | Appointment successfully booked |
| Rescheduled | Appointment has been rescheduled |
| Cancelled | Appointment has been cancelled |
| Completed | Appointment has been completed |

The earlier CC-7 L4 row proposed a separate `Pending Approval` status. This conflicts with the five-status model.

**Recommended decision: Drop Pending Approval.**

The proposed interpretation is:

- Appointments are confirmed once the patient completes booking and the slot is successfully allocated.
- Pending is used for a temporary booking hold, not a manual clinic-approval stage.
- Pending Approval is not a separate appointment status.
- No-show is not added as a sixth appointment status in this release.
- Arrival is represented separately from appointment status.

The temporary hold duration and expiry behaviour must be confirmed before implementation. The ten-minute duration is a proposed rule, not a verified database or operational fact.

**CC-7 L4 correction**

The broken row must be replaced with one correctly formatted row:

| ID | Comparison area | Finding | ChronoCare implication | Related requirements |
|---|---|---|---|---|
| L4 | Booking from available sessions | Existing systems allow patients to select available sessions and book appointments. The reviewed evidence does not establish that manual clinic approval is necessary. | The proposed ChronoCare workflow confirms the appointment after successful booking and slot allocation. A temporary Pending hold, if approved, is not an approval stage. | CC-3 A1, FR-BOOK-04 and FR-STAT-02 |

**Approval record:** Pending confirmation.

### 4.3 Public doctor and service search

**Affected sources:** CC-2, CC-5, CC-7, CC-11 and CC-30.

The proposed decision is:

- Visitors may search the public doctor and service directory.
- Public doctor profiles expose only approved directory information.
- Private patient information and protected account information remain inaccessible.
- Booking requires an authenticated patient account and the required verification.
- Availability endpoints must expose only information approved for public display.

**Approval record:** Confirm the public fields and routes against CC-30 before freezing.

### 4.4 Patient registration and identity verification

**Affected sources:** CC-2, CC-4, CC-8, CC-9 and CC-11.

The proposed registration model supports:

- Patient self-registration.
- Receptionist-assisted registration for walk-in or telephone patients.
- Staff account creation through authorised administrative workflows.
- Doctor accounts created through the approved doctor-management workflow.

NIC/passport collection requires particular attention.

The earlier review proposed using NIC/passport information as an additional duplicate-account check. However, the requirement must be considered alongside data minimisation and the actual need for the identifier.

**Approval required:**

- Confirm whether NIC/passport information is mandatory, optional or excluded.
- Confirm the fallback identity fields.
- Confirm access restrictions and retention.
- Confirm that reports do not unnecessarily expose identity information.

Do not implement unconditional NIC/passport collection solely because it appears in an earlier proposed decision.

### 4.5 Doctor, clinic and service deactivation

**Affected sources:** CC-2, CC-3, CC-5, CC-6, CC-9 and CC-11.

The proposed lifecycle rule is deactivation rather than silent deletion.

Before a doctor or clinic is deactivated:

- Future appointments must be identified.
- Affected appointments must be handled through an approved reassignment or cancellation workflow.
- Patients must receive appropriate notifications.
- Historical appointment records must remain available according to the approved retention policy.
- Related schedules and availability must not continue to offer invalid slots.

Account deactivation must also revoke existing access and sessions as required by the security requirements.

**Approval record:** Confirm the detailed reassignment and notification workflow.

### 4.6 Rescheduling and cancellation

**Affected sources:** CC-3, CC-4, CC-6, CC-9, CC-11 and CC-12.

The previous review proposed:

- A two-hour online rescheduling and cancellation cutoff.
- No cancellation fee.
- Rescheduling to another slot with the same doctor.
- No fixed maximum number of reschedules in this release.
- Reception-assisted cancellation and rescheduling within the authorised clinic scope.

The two-hour cutoff is a project policy proposal, not a legal requirement.

The team must confirm:

1. Whether the two-hour restriction applies to both rescheduling and cancellation.
2. Whether receptionists may override the restriction.
3. Whether doctors have any cancellation permissions.
4. Whether a cancellation reason is required.
5. Whether patients and doctors are notified after changes.

**Approval record:** Pending confirmation.

---

## 5. CC-9 security and privacy decisions

CC-9 contains security and privacy requirements that affect authentication, account management, the database, API design and testing.

The following table consolidates the review questions and their proposed outcomes.

| No. | Decision area | Affected requirements | Proposed position | Approval status |
|---|---|---|---|---|
| 1 | Administrator second factor | SEC-AC-05 | Should priority in the earlier CC-16 proposal | Confirm priority and mechanism |
| 2 | Failed-login threshold | SEC-PW-05 | Five consecutive failed attempts | Confirm |
| 3 | Temporary lockout | SEC-PW-05 | Fifteen-minute lockout | Confirm |
| 4 | Password length | SEC-PW-01 | Minimum 15 characters; passphrases allowed; no arbitrary composition rules | Confirm |
| 5 | Session idle expiry | SEC-SES-01 | Thirty minutes of inactivity | Confirm |
| 6 | Maximum session duration | SEC-SES-01 | Eight hours | Confirm |
| 7 | Data retention | PRV-04, NFR-DATA-02 and AS-15 | Seven years was proposed as a project decision | Requires confirmation and a documented retention basis |
| 8 | Email availability | SEC-ID-01 to SEC-ID-05 and FR-NOT-11 | Email required for verification and account recovery; optional notification copies remain separate | Confirm |
| 9 | Administrator MFA mechanism | SEC-AC-05 and CC-30 | Earlier CC-16 draft proposed an email one-time code; CC-30 later proposes authenticator-app TOTP and recovery codes | Conflicting design proposals; explicit decision required |

### 5.1 Password policy

The proposed password policy is:

- Minimum length: 15 characters.
- Accept passphrases and spaces.
- Accept at least 64 characters.
- Do not impose arbitrary composition rules.
- Store passwords using an appropriate secure password-hashing algorithm.
- Reject known compromised passwords if approved and supported.
- Never expose plaintext passwords to administrators or other users.

The final policy must be consistent between CC-2, CC-9, CC-30 and the registration/login implementation.

### 5.2 Login protection and sessions

The earlier CC-16 draft proposes:

- Five consecutive failed login attempts.
- Fifteen-minute temporary lockout.
- Thirty-minute idle session expiry.
- Eight-hour maximum session duration.

These values must be explicitly confirmed and recorded in CC-9 and CC-30.

The implementation must also support:

- Generic authentication failure messages.
- Appropriate rate limiting.
- Server-side session invalidation.
- Session termination after logout, password reset, role change or account deactivation.
- Safe recovery from temporary account lockout.

### 5.3 Administrator MFA

The CC-9 requirement SEC-AC-05 requires a second authentication factor for administrator accounts.

Two different mechanisms appear in the available project material:

1. The earlier CC-16 proposal: a one-time verification code delivered by email.
2. The later CC-30 draft: authenticator-app TOTP using RFC 6238, with recovery codes.

These are not interchangeable decisions and must not be silently treated as one approved design.

The team must explicitly decide:

- Whether administrator MFA is Must or Should for the initial release.
- Which second-factor mechanism is approved.
- How recovery works.
- How challenges expire and prevent reuse.
- What happens when an administrator loses access to the authenticator.
- Which database fields and API routes are required.

Until confirmed, the MFA mechanism remains an open security-design decision.

### 5.4 Data retention and privacy

The earlier CC-16 proposal records seven years as a team decision. However, the available material does not establish that seven years is a legally required retention period.

The team must distinguish:

- Account closure.
- Withdrawal of consent.
- Erasure requests.
- Anonymisation.
- Retention of appointment and operational records where a valid basis requires it.

The approved retention schedule must identify the relevant record categories, retention periods, deletion or anonymisation process and responsible role.

### 5.5 Email and notifications

The proposed distinction is:

- Email is required for account verification and password recovery.
- In-app notifications are part of the core notification workflow.
- Email copies of key notifications are optional according to the relevant priority.
- SMS is excluded from the current release.
- Medical details must not be included in notification content.

Security emails must not be confused with optional appointment-notification emails.

---

## 6. CC-11 assumptions register review

The following table consolidates all 34 assumptions and the outcomes recorded in the earlier CC-16 draft.

The status column below represents the **previous draft's proposed or recorded outcome**, not independently verified approval. The team must confirm each item against the actual review decision.

| ID | Assumption / decision area | Outcome recorded in earlier CC-16 draft | Required verification |
|---|---|---|---|
| AS-01 | Patient self-registration and staff-assisted account creation; doctor account created with doctor record | Agreed | Confirm registration and staff-account workflows |
| AS-02 | NIC/passport used for duplicate checking | Agreed | Confirm necessity, fallback fields and data minimisation |
| AS-03 | One adult patient per account; dependants excluded | Agreed | Confirm account and family-booking scope |
| AS-04 | Public doctor search and profiles; login required for booking | Agreed | Confirm public fields and unauthenticated routes |
| AS-05 | One active application role per user | Agreed | Confirm against CC-30 RBAC |
| AS-06 | First administrator created during installation/setup | Agreed | Confirm secure initial administrator provisioning |
| AS-07 | One Administrator role across all clinics | Agreed | Confirm administrative permission scope |
| AS-08 | Administrators maintain doctor, service and clinic data | Agreed | Confirm permitted administrative workflows |
| AS-09 | SLMC registration number identifies a doctor | Agreed | Confirm validation and uniqueness requirements |
| AS-10 | Doctors may work at multiple clinics | Agreed | Confirm clinic-assignment model |
| AS-11 | Administrators maintain consultation types; In-person and Video proposed | Agreed | Confirm supported consultation types |
| AS-12 | Available slots derive from doctor schedules | Agreed | Confirm schedule and availability rules |
| AS-13 | Doctors and administrators edit schedules; receptionists have view-only access | Changed | Confirm against CC-2, CC-3, CC-4, CC-6 and CC-30 |
| AS-14 | Deactivation requires appropriate handling of future appointments | Agreed | Confirm reassignment, cancellation and notifications |
| AS-15 | Records are deactivated rather than silently deleted; seven-year retention proposed | Agreed in earlier draft | Confirm retention schedule and legal/operational basis |
| AS-16 | Patients can search doctors by name | Agreed | Confirm priority and search scope |
| AS-17 | Immediate confirmation; Pending is a temporary ten-minute booking hold | Agreed in earlier draft | Confirm hold duration, expiry, release and concurrency |
| AS-18 | Two-hour online rescheduling/cancellation cutoff; no fee | Agreed in earlier draft | Confirm cutoff and reception exceptions |
| AS-19 | Rescheduling is limited to another slot with the same doctor | Agreed | Confirm whether changing doctors requires cancellation and a new booking |
| AS-20 | Consultation fees are paid at the clinic; online payment excluded | Agreed | Confirm payment scope |
| AS-21 | Clinic may provide an external video link; ChronoCare does not provide its own video system | Agreed in earlier draft | Confirm whether link storage or management is required |
| AS-22 | Reception-assisted registration supports walk-in patients | Agreed | Confirm registration and booking workflow |
| AS-23 | In-app notifications are always available; email is the external channel; SMS excluded | Agreed | Confirm notification types and delivery rules |
| AS-24 | One appointment reminder 24 hours before the appointment | Agreed | Confirm whether one reminder is sufficient |
| AS-25 | Reception handles clinic support requests; administrators can handle all | Agreed | Confirm routing and clinic scope |
| AS-26 | Support-request attachments excluded | Agreed | Confirm Won't-have scope |
| AS-27 | Support is for logged-in patients; public help page is proposed | Agreed | Confirm public help content and support access |
| AS-28 | Service-demand reporting uses booked appointments | Agreed | Confirm report definition and calculation |
| AS-29 | Fictional data is used for testing and demonstrations | Agreed | Confirm no real patient data is used in test environments |
| AS-30 | Initial concurrency target is 500 simultaneous users | Agreed | Confirm load profile and acceptance test |
| AS-31 | English is the initial interface language | Agreed | Confirm initial release language scope |
| AS-32 | Internet connection required; no offline mode | Agreed | Confirm operational assumption |
| AS-33 | Five appointment statuses are used | Agreed | Confirm Pending hold and arrival-indicator distinction |
| AS-34 | Requirements derive from the brief and reviewed existing systems | Already Agreed | Retain as the requirements-analysis principle |

### 6.1 Additional CC-4 assumptions requiring register reconciliation

The available CC-12 material also identifies CC-4 assumptions that should be linked to CC-11 or explicitly retained in the CC-4 decision record.

| Source | Assumption | Required treatment |
|---|---|---|
| CC-4 A7 | Reopening a Resolved support request within seven days | Seven-day period remains provisional until confirmed |
| CC-4 A8 | Support requests are not intended for medical questions | Confirm warning text and appropriate redirection |
| CC-4 A9 | Receptionists may be assigned to one or more clinics | Confirm current assignment checks and immediate revocation |
| CC-4 A11 | Arrived is an arrival indicator, not an appointment status | Keep separate from the five appointment statuses |

### 6.2 Assumption completion criteria

The assumptions review is complete only when:

- All 34 AS identifiers have a verified decision.
- Changed assumptions identify the exact replacement wording.
- Dropped assumptions are explicitly marked and their affected requirements are updated.
- Additional CC-4 assumptions are linked to the authoritative register.
- All affected requirements and priority decisions are consistent.
- No unresolved assumption is silently treated as an implementation requirement.

---

## 7. CC-12 MoSCoW prioritisation review

### 7.1 Scope

CC-12 consolidates functional, non-functional, security and privacy requirements from:

- CC-2
- CC-3
- CC-4
- CC-5
- CC-6
- CC-9
- CC-10

CC-1, CC-7, CC-8 and CC-11 provide supporting project, existing-system, stakeholder and assumption context.

Every individual requirement ID must have one MoSCoW priority.

### 7.2 Priority definitions

| Priority | Meaning |
|---|---|
| Must | Essential for the minimum usable system, security, privacy, integrity or a mandatory project requirement |
| Should | Important and expected, but the initial release can operate without it |
| Could | Desirable if time and resources permit |
| Won't | Explicitly excluded from the current release |

A Must priority does not automatically mean every implementation detail is settled. Any dependency on an unresolved assumption must remain visible.

A Won't priority means excluded from the current release, not permanently rejected.

### 7.3 Priority distribution reconciliation

The accessible CC-12 row-level working material reports the following Draft v2 distribution:

| Priority | Draft v2 count |
|---|---:|
| Must | 173 |
| Should | 64 |
| Could | 19 |
| Won't | 2 |
| **Total** | **258** |

A later reported Draft v5 summary contains different totals:

| Priority | Later reported count |
|---|---:|
| Must | 175 |
| Should | 63 |
| Could | 18 |
| Won't | 2 |
| **Total** | **258** |

Both totals add up to 258, but they do not represent the same prioritisation.

**The final distribution is not approved by this meeting record.**

Before CC-12 is approved, the team must:

1. Identify the exact Draft v5 file and version.
2. Compare every requirement ID against the previous row-level version.
3. Verify each changed priority against the recorded team decision.
4. Check that all source requirements are represented.
5. Remove unresolved `[OPEN]` markers only after a decision is recorded.
6. Recalculate the priority totals from the final rows.
7. Confirm that the summary and detailed tables match.

### 7.4 Previously identified priority changes

The earlier CC-16 and CC-12 material identifies the following changes for verification.

| Requirement IDs | Previous priority / issue | Proposed final treatment |
|---|---|---|
| FR-REC-06 | Should | Must – walk-in registration is included in the proposed assisted-registration workflow |
| FR-DOC-01, FR-DOC-04, FR-DOC-08 | Earlier priorities require reconciliation | Must in the later reported changes |
| FR-PDASH-01, FR-PDASH-02, FR-PDASH-04, FR-PDASH-05, FR-PDASH-08 | Earlier priorities require reconciliation | Must in the later reported changes |
| FR-PPROF-02, FR-PPROF-03 | Earlier priorities require reconciliation | Must in the later reported changes |
| FR-RPT-01, FR-RPT-02, FR-RPT-04, FR-RPT-05 | Earlier priorities require reconciliation | Should in the later reported changes |
| NFR-SCAL-01, NFR-SCAL-02, NFR-SCAL-03 | Earlier priorities require reconciliation | Should in the later reported changes |
| NFR-RESP-01, NFR-RESP-03 | Earlier priorities require reconciliation | Must in the later reported changes |
| SEC-AC-05 | Administrator second factor | Should in the earlier CC-16 proposal; confirm against the approved security decision |

These changes must not be considered approved solely because they appear in a later summary. Their individual rows and decision evidence must be checked.

### 7.5 Non-functional requirements requiring particular attention

The review must explicitly cover the following NFR areas.

| Area | Candidate target or requirement | Review action |
|---|---|---|
| Search performance | 95% of searches within 2 seconds | Confirm test conditions and priority |
| Booking performance | 95% of booking, rescheduling and cancellation operations within 3 seconds | Confirm test conditions and priority |
| Page performance | Usable within 3 seconds on 4G | Confirm measurement method |
| Reporting performance | Twelve-month reports within 5 seconds | Confirm whether this remains a Could target |
| Scalability | 500 simultaneous users | Confirm load profile and priority |
| Availability | 99.5% monthly availability | Confirm measurement and priority |
| Backup | Daily database backup | Confirm backup and restoration tests |
| Recovery | Restore within four hours and no more than one day of data loss | Confirm RTO/RPO and test evidence |
| Usability | First-time patient booking within the proposed usability target | Confirm acceptance method |
| Accessibility | WCAG 2.1 AA target in the earlier prioritisation material | Confirm scope and testing expectation |
| Compatibility | Main supported desktop and mobile browsers | Confirm browser list |
| Timezone | Asia/Colombo for user-facing dates and times | Preserve consistency across the application |
| Language | English for the initial release | Confirm future language support is excluded |
| Test coverage | 70% back-end coverage proposed in earlier review material | Confirm whether this is a target or acceptance threshold |
| Data protection | Daily backups and tested restoration | Keep linked to CC-9 SEC-DATA-04 |

These are candidate values from the available project material. The final CC-10 and CC-12 documents must contain the authoritative approved wording.

### 7.6 Won't-have scope

The earlier CC-12 material identifies five exclusions for the current release.

| Item | Proposed decision | Reason |
|---|---|---|
| SMS notifications | Won't | In-app notifications and email provide the planned communication channels |
| Online consultation payments | Won't | Consultation fees are paid at the clinic in the proposed release |
| ChronoCare's own video consultation system | Won't | An internally hosted video service is outside the current scope |
| External calendar integration and `.ics` download | Won't | Optional integration not needed for core appointment booking |
| Support-request file attachments | Won't | Text-based requests are sufficient for the current scope and avoid additional upload/storage risks |

The five scope exclusions must remain separate from the 258 requirement IDs.

The two Won't requirement IDs reported in the 258-row register are FR-BOOK-10 and FR-BOOK-11. They must not be counted again as additional scope exclusions.

**Approval record:** Confirm all five exclusions and their reasons.

---

## 8. Review of each requirement area

### 8.1 CC-1 – Kickoff and development process

The review must confirm that:

- Team roles and responsibilities remain accurate.
- Requirement owners and reviewers are identifiable.
- The pull-request and review workflow is followed.
- Jira reflects the current state of each requirement ticket.
- Decisions and changes are communicated to all relevant team members.
- The requirements freeze and change-request process are understood.

**Proposed outcome:** Retain the existing team workflow and update any review or role-play decisions that were agreed during the requirements review.

**Owner:** Chamathka.

### 8.2 CC-2 – Registration, login, roles and security

The review must confirm:

- Patient registration and verification.
- Staff account creation and setup.
- Login, logout and password recovery.
- Account deactivation and reactivation.
- Patient ownership restrictions.
- Doctor access restrictions.
- Receptionist clinic-level access.
- Administrator permissions.
- NIC/passport collection and duplicate prevention.
- Public search and profile visibility.

**Proposed outcome:** Align the role matrix with CC-30 and use the confirmed CC-11 assumptions.

**Owner:** Nandun.

### 8.3 CC-3 – Booking, rescheduling, cancellation and availability

The review must confirm:

- Only available slots can be booked.
- The server prevents duplicate slot allocation.
- Patients cannot book appointments in the past.
- A patient cannot have overlapping active appointments.
- Rescheduling releases the old slot safely.
- Cancellation releases the allocation without deleting history.
- Appointment statuses remain consistent.
- Doctor schedule editing is separated from receptionist schedule viewing.
- Any temporary booking hold has an agreed duration and expiry process.

**Proposed outcome:** Keep one consistent booking lifecycle and resolve the CC-7 Pending Approval conflict.

**Owner:** Chavinda.

### 8.4 CC-4 – Support, notifications and reception

The review must confirm:

- Support request creation and status tracking.
- Patient access restricted to their own requests.
- Clinic-level request routing.
- Receptionist and administrator response permissions.
- Notification channels and delivery behaviour.
- Reminder timing.
- Support reopening policy.
- Receptionist access to assigned clinics.
- Arrival indicator behaviour.
- Reception-assisted registration and booking.

**Proposed outcome:** In-app notifications plus approved email workflows; SMS and attachments excluded from the current release; reception access restricted to assigned clinics.

**Owner:** Chamathka.

### 8.5 CC-5 – Search, profiles and dashboards

The review must confirm:

- Public doctor search and profile visibility.
- Service and consultation-type search.
- Available-slot display.
- Patient profile information.
- Doctor dashboards.
- Patient dashboards.
- Appointment status consistency.
- Deactivated doctor and service visibility.

**Proposed outcome:** Use the five-status model and expose only approved public information.

**Owner:** Hiruni.

### 8.6 CC-6 – Administration and reports

The review must confirm:

- User and staff management.
- Doctor and clinic management.
- Service and consultation-type management.
- Doctor and clinic deactivation.
- Future appointment handling.
- Schedule management permissions.
- Report definitions and priorities.
- Audit requirements.
- Administrative access boundaries.

**Proposed outcome:** Administrative workflows must respect the approved role matrix and must not silently invalidate future appointments.

**Owner:** Ruksha.

### 8.7 CC-7 – Existing systems

The review must confirm:

- Existing-system findings are relevant and supported.
- The L4 booking comparison row is corrected.
- The comparison does not claim that manual booking approval is required without evidence.
- Any proposed features such as a live queue number or book-again convenience feature are treated according to the approved scope.

**Proposed outcome:** Correct L4 and align the booking comparison with the approved five-status and booking model.

**Owner:** Hiruni.

### 8.8 CC-8 – Stakeholder analysis

The review must confirm:

- Patient and animal owner responsibilities are clear.
- The Administrator role represents the agreed administrative stakeholders.
- Doctors and receptionists have clearly defined interests and permissions.
- Any missing stakeholders are either included or explicitly excluded with reasons.
- Pharmacies and laboratories remain outside the current scope unless the team approves a change.

**Proposed outcome:** Keep the stakeholder scope consistent with the system's agreed user roles and release scope.

**Owner:** Ruksha.

### 8.9 CC-9 – Security and privacy

The review must confirm:

- Email verification.
- Password policy and secure storage.
- Password reset and account recovery.
- Login protection and session expiry.
- Role-based access and ownership checks.
- Administrator second factor.
- Secure data handling and backups.
- Audit logging.
- Privacy notice and data minimisation.
- Data retention, account closure and erasure handling.
- Fictional test data.

**Proposed outcome:** Confirm all security values and explicitly resolve the conflict between the email-code and TOTP proposals for administrator MFA.

**Owner:** Nandun.

### 8.10 CC-10 – Non-functional requirements

The review must confirm:

- Performance targets.
- Scalability and concurrency.
- Availability.
- Backup and recovery.
- Usability.
- Accessibility.
- Browser compatibility.
- Maintainability.
- Data protection.
- Timezone and language.

**Proposed outcome:** Ensure every NFR has a measurable or otherwise testable acceptance criterion and an agreed priority.

**Owner:** Chavinda.

### 8.11 CC-11 – Assumptions

The review must confirm all 34 assumptions and reconcile the additional CC-4 assumptions.

**Proposed outcome:** Maintain one authoritative register with a clear decision, rationale and affected requirement references for each assumption.

**Owner:** Chamathka.

### 8.12 CC-12 – MoSCoW priorities

The review must confirm every individual requirement priority and the five Won't-have exclusions.

**Proposed outcome:** Reconcile the 258 requirement rows and publish one final priority distribution.

**Owner:** Chamathka.  
**Reviewer:** Chavinda.

---

## 9. Required document corrections

The following correction list is based on the earlier CC-16 review draft.

| Owner | Files | Required corrections |
|---|---|---|
| Nandun | CC-2 and CC-9 | Align the RBAC matrix with receptionist view-only permissions if approved; resolve NIC/passport wording; record password, lockout, session, MFA, retention and email decisions; remove provisional wording only where approval evidence exists |
| Chavinda | CC-3 and CC-10 | Align schedule permissions; clarify appointment statuses and temporary holds; record cancellation/rescheduling policy; reconcile NFR targets and retention-related requirements |
| Chamathka | CC-4, CC-11, CC-12 and CC-1 | Align reception permissions, support and notification rules; record every assumption decision; reconcile individual priorities; update workflow and role-play outcomes where applicable |
| Hiruni | CC-5 and CC-7 | Align search visibility and appointment statuses; correct the broken CC-7 L4 row; align profile and dashboard wording |
| Ruksha | CC-6 and CC-8 | Align schedule and deactivation workflows; confirm report definitions and priorities; update stakeholder analysis if required |

Every affected document must be updated through its own appropriate pull request or approved combined change.

A correction is not complete merely because it appears in this meeting record. The relevant source file must be updated and merged.

---

## 10. Decisions register

The following table is the consolidated decision register for reviewer confirmation.

| ID | Decision | Proposed outcome | Confirmation required |
|---|---|---|---|
| D-01 | Receptionist schedule permissions | View only | Yes |
| D-02 | Pending Approval appointment status | Dropped | Yes |
| D-03 | Appointment statuses | Five statuses | Yes |
| D-04 | Temporary Pending hold | Ten-minute hold proposed | Yes |
| D-05 | No-show status | Excluded from current model | Yes |
| D-06 | Public doctor search | Public directory with restricted fields | Yes |
| D-07 | Patient identity fields | NIC/passport decision required | Yes |
| D-08 | Assisted patient registration | Supported through reception | Yes |
| D-09 | Rescheduling/cancellation cutoff | Two hours proposed | Yes |
| D-10 | Rescheduling doctor restriction | Same doctor proposed | Yes |
| D-11 | Online payment | Excluded | Yes |
| D-12 | SMS | Excluded | Yes |
| D-13 | Email | Required for security workflows; optional notification copies | Yes |
| D-14 | Appointment reminder | One reminder 24 hours before | Yes |
| D-15 | Support attachments | Excluded | Yes |
| D-16 | Support reopening | Seven days proposed | Yes |
| D-17 | Doctor/clinic deactivation | Future appointments must be handled | Yes |
| D-18 | Administrator MFA priority | Should in earlier proposal | Yes |
| D-19 | Administrator MFA mechanism | Email code and TOTP proposals conflict | Yes |
| D-20 | Password minimum | 15 characters proposed | Yes |
| D-21 | Login lockout | Five failures and 15 minutes proposed | Yes |
| D-22 | Session expiry | 30-minute idle and eight-hour maximum proposed | Yes |
| D-23 | Retention | Seven years proposed as a project decision | Yes |
| D-24 | Initial language | English | Yes |
| D-25 | Initial concurrency target | 500 simultaneous users | Yes |
| D-26 | Report scope | Exact first-release reports to be confirmed | Yes |
| D-27 | Video consultation | No internally hosted video system | Yes |
| D-28 | External calendar integration | Excluded | Yes |

The reviewer must record the actual decision, the date and any conditions. If the team rejects a proposal, the alternative decision and affected requirements must be recorded.

---

## 11. Action register

| ID | Action | Owner | Required evidence |
|---|---|---|---|
| A-01 | Verify actual CC-16 meeting date, time, location and attendance | Chamathka | Meeting record |
| A-02 | Confirm every decision in Section 10 against team evidence | Chamathka and team | Decision register |
| A-03 | Complete all 34 CC-11 assumption decisions | Chamathka | Updated CC-11 |
| A-04 | Reconcile additional CC-4 assumptions with CC-11 | Chamathka | Updated assumptions register |
| A-05 | Resolve receptionist schedule permissions | Nandun, Chavinda and Chamathka | Updated CC-2, CC-3, CC-4 and CC-6 |
| A-06 | Correct CC-7 L4 and resolve Pending Approval | Hiruni | Updated CC-7 |
| A-07 | Confirm the five appointment statuses and hold workflow | Chavinda | Updated CC-3 and related documents |
| A-08 | Resolve CC-9 security values and administrator MFA | Nandun | Updated CC-9 and approved CC-30 decision |
| A-09 | Confirm the retention schedule and its basis | Nandun and team | Updated CC-9, CC-10 and CC-11 |
| A-10 | Confirm notification and reminder decisions | Chamathka | Updated CC-4 |
| A-11 | Reconcile every CC-12 requirement ID and priority | Chamathka | Final CC-12 row-level table |
| A-12 | Verify all five Won't-have exclusions and reasons | Chamathka and Chavinda | Final CC-12 |
| A-13 | Align the requirements and permission matrix | All relevant owners | Updated source documents |
| A-14 | Review and approve affected pull requests | Assigned reviewers | Merged PRs |
| A-15 | Verify all requirements and priorities are consistent | Nandun and Chavinda | Final review record |
| A-16 | Confirm the requirements freeze and publish the announcement | Chamathka | Jira update and group announcement |
| A-17 | Close CC-16 after all completion criteria are met | Chamathka | Updated Jira ticket |

The original plan assigned owner corrections for Saturday, 7 November and the freeze for Sunday, 8 November. Those dates have passed. Any incomplete action must be given a realistic revised completion date in Jira rather than being marked complete retrospectively.

---

## 12. Requirements freeze and change control

### 12.1 Freeze conditions

The requirements baseline may be declared frozen only when all of the following conditions are satisfied:

- [ ] CC-1 to CC-11 have been reviewed.
- [ ] Every CC-11 assumption has a verified decision.
- [ ] All affected requirements have been updated.
- [ ] CC-7 L4 has been corrected.
- [ ] The appointment status model is consistent across CC-3, CC-5 and CC-6.
- [ ] CC-9 security and privacy decisions are recorded.
- [ ] CC-30 security design reflects the approved CC-9 decisions.
- [ ] Every individual CC-12 requirement has one agreed priority.
- [ ] The CC-12 totals have been recalculated from the final rows.
- [ ] All five Won't-have exclusions have been confirmed.
- [ ] All required document pull requests have been reviewed and merged.
- [ ] The final requirements reviewer has recorded an approval outcome.
- [ ] The freeze announcement has been issued.
- [ ] Jira CC-16 reflects the actual completion status.

### 12.2 Change-control procedure

After the freeze, any change to an approved requirement must follow the change-control process.

The requester must:

1. Create a Jira change ticket labelled `change-request`.
2. Identify the affected requirement ID or IDs.
3. Explain the requested change and its reason.
4. Identify affected documents, designs, API contracts, database structures and tests.
5. Explain the impact on scope, priority, schedule and implementation.
6. Obtain the required team and reviewer decision.
7. Update the source requirement document through a pull request.
8. Update linked design and test artefacts where necessary.
9. Merge the approved change and preserve its traceability.

An implementation suggestion or informal discussion does not automatically change the frozen requirements baseline.

### 12.3 Suggested freeze announcement

The following message may be sent only after the freeze conditions have been satisfied.

> ChronoCare requirements have been reviewed and the approved requirements baseline is now frozen.
>
> The agreed versions of CC-1 to CC-11 and the final CC-12 MoSCoW prioritisation table are available in the project repository.
>
> From this point onwards, any proposed requirements change must be raised through a Jira ticket labelled `change-request`. The ticket must identify the affected requirement IDs, reason for the change and its impact on the project.
>
> Please use the approved requirements as the baseline for design, implementation and testing. Thank you, everyone.

---

## 13. Reviewer assessment

The reviewer should assess the following before approving CC-16.

| Review criterion | Acceptance requirement | Result |
|---|---|---|
| Completeness | All required Sprint 1 documents have been reviewed | Pending |
| Consistency | Conflicting requirements and assumptions have been resolved | Pending |
| Assumptions | All 34 assumptions have verified outcomes | Pending |
| Security | CC-9 decisions are consistent with CC-2 and CC-30 | Pending |
| Functional scope | Booking, reception, administration, support and reporting are consistent | Pending |
| Existing systems | CC-7 L4 is corrected and its conclusions are supported | Pending |
| Stakeholders | CC-8 accurately reflects the agreed stakeholder scope | Pending |
| Non-functional requirements | CC-10 contains testable and prioritised NFRs | Pending |
| Prioritisation | All individual CC-12 priorities are verified and totals reconcile | Pending |
| Exclusions | Five Won't-have scope items have confirmed reasons | Pending |
| Traceability | Requirements, assumptions and priorities remain linked | Pending |
| Document updates | Required pull requests have been merged | Pending |
| Freeze | Freeze conditions and announcement are evidenced | Pending |

### 13.1 Outstanding approval blockers

The following issues must be resolved before an unconditional approval or freeze:

1. Verify actual meeting attendance and session details.
2. Verify that the proposed CC-16 decisions reflect actual team decisions.
3. Reconcile the CC-12 Draft v2 and later Draft v5 priority distributions.
4. Confirm the administrator MFA priority and mechanism.
5. Confirm the retention period and its project/legal basis.
6. Confirm the receptionist schedule permission decision.
7. Confirm the Pending hold duration and expiry behaviour.
8. Verify that the affected requirements and CC-30 have been updated.
9. Confirm that the freeze was actually announced and the relevant files merged.

Items may be formally deferred only where the team explicitly accepts the deferral, records its impact and identifies the responsible owner and due date. A deferred decision must not be described as an approved implementation rule.

---

## 14. Review and approval record

### 14.1 Reviewer

| Field | Record |
|---|---|
| Reviewer | Nandun De Silva |
| Review date | To be completed |
| Comments | To be completed by reviewer |
| Result | Pending |

### 14.2 Team decision confirmation

| Team member | Confirmation of meeting decisions | Date |
|---|---|---|
| Chamathka Ramawickrama | Pending | |
| Nandun De Silva | Pending | |
| Chavinda Wijethilake | Pending | |
| Hirunie Gunawardena | Pending | |
| Ruksha Mohideen | Pending | |

### 14.3 Final approval

| Approval field | Record |
|---|---|
| Requirements review completed | Pending |
| CC-11 assumptions confirmed | Pending |
| CC-12 priorities reconciled | Pending |
| Affected requirement files merged | Pending |
| CC-16 reviewer approval | Pending |
| Requirements freeze approved | Pending |
| Freeze announcement issued | Pending |
| Jira CC-16 closure | Pending |

**Approval outcome:** Not yet recorded.

The reviewer should update this section only after checking the completed documents, actual decision evidence and merged pull requests.

---

## 15. Source documents and traceability

The following project documents provide the basis for this review.

| Source | Project path / reference |
|---|---|
| CC-1 | Project kickoff and team responsibilities documentation |
| CC-2 | `docs/requirements/CC-2-auth-requirements.md` |
| CC-3 | `docs/requirements/CC-3-booking-requirements.md` |
| CC-4 | `docs/requirements/CC-4-support-notifications-requirements.md` |
| CC-5 | `docs/requirements/CC-5-search-profile-requirements.md` |
| CC-6 | `docs/requirements/CC-6-admin-reports-requirements.md` |
| CC-7 | Existing-systems analysis document |
| CC-8 | Stakeholder analysis document |
| CC-9 | `docs/requirements/CC-9-hidden-security-requirements.md` |
| CC-10 | `docs/requirements/CC-10-non-functional-requirements.md` |
| CC-11 | Assumptions and open-decisions register |
| CC-12 | `docs/requirements/CC-12-moscow.md` |
| CC-16 | This requirements review and freeze record |
| CC-26 | Database design |
| CC-30 | Security design: authentication, role matrix and data protection |
| CC-75 | API design documentation |

### 15.1 Related requirement and design dependencies

The approved requirements baseline must remain consistent with the following downstream work:

- CC-26 database design.
- CC-30 security design.
- CC-75 API design.
- Registration, authentication and authorisation implementation.
- Booking, availability and appointment-management implementation.
- Reception, support and notification implementation.
- Administrative and reporting implementation.
- Integration and security testing.

Downstream documents must follow the approved requirements. They must not silently introduce new scope or treat unresolved proposals as approved requirements.

---

## 16. Completion statement

CC-16 provides the consolidated review record for the ChronoCare Sprint 1 requirements and the CC-12 prioritisation exercise.

It records the areas reviewed, proposed cross-document decisions, all 34 CC-11 assumptions, security and privacy questions, MoSCoW reconciliation, Won't-have scope, document corrections, responsibilities and freeze-control process.

The requirements baseline is considered approved and frozen only after:

1. The team verifies the decisions.
2. The outstanding priority and security conflicts are resolved.
3. The affected requirement files are updated and merged.
4. The reviewer records approval.
5. The freeze announcement is evidenced.

**Current document outcome: Approval candidate – awaiting verification and formal approval.**

---

**End of CC-16 Requirements Review and Freeze**