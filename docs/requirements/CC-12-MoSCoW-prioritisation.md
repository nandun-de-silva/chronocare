# CC-12 MoSCoW prioritisation (Draft v2)

Full tables, assumptions, Won't have list and open items are in the PDF. Agreed column is filled at CC-16.

## CC-2 Registration, login, roles and user management
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| FR-REG-01 | Register as a patient with email and password | Must | No registration means no patient accounts; nothing else can be used (AS-01). | |
| FR-REG-02 | Reject an invalid email format and name the wrong field | Must | Brief requires a valid email; bad data must not enter the system. | |
| FR-REG-03 | Require full name and mobile number (NIC/passport only if AS-02 is agreed) | Must | Minimum profile data from the brief. [OPEN] the NIC/passport part depends on AS-02. | |
| FR-REG-04 | Reject an invalid mobile or NIC/passport format | Must | Format checks support input validation (SEC-IN-01) and the duplicate checks. | |
| FR-REG-05 | Optional appointment preferences at registration | Should | Named in the brief, but optional and can be set later in the profile (FR-PPROF-04). | |
| FR-REG-06 | Self-registered accounts always get the Patient role | Must | Stops privilege escalation through public registration (AS-01, AS-05). | |
| FR-REG-07 | Confirm registration and direct the patient to log in | Should | Good feedback, but the account works without this screen. | |
| FR-DUP-01 | Reject a duplicate email (ignore case and spaces) | Must | Brief: duplicate patient accounts must be prevented. CC-4 FR-REC-06 reuses this check for walk-ins. | |
| FR-DUP-02 | Reject a duplicate NIC/passport number | Must | Email alone cannot stop one person registering twice. [OPEN] only if AS-02 is agreed; fallback is email plus mobile. | |
| FR-DUP-03 | Keep accounts unique when two registrations arrive together | Must | The duplicate rule must also hold under simultaneous requests. | |
| FR-DUP-04 | Rejected duplicate creates or changes nothing; direct to login or reset | Must | Prevents partial records. Message wording follows SEC-PW-04 (no email disclosure). | |
| FR-LOG-01 | Log in with email and password (all roles) | Must | Every personal or role-based function needs a logged-in user. | |
| FR-LOG-02 | Refuse wrong email or password | Must | Basic authentication rule. | |
| FR-LOG-03 | Refuse login for a deactivated account | Must | Deactivation must really remove access (FR-USR-05, FR-ADM-07, SEC-AC-04). | |
| FR-LOG-04 | After login go to the dashboard for the user's role | Must | Each role needs its starting screen (FR-PDASH-01, FR-DOC-01, FR-REC-01). | |
| FR-LOG-05 | Log out; protected pages then need login again | Must | Needed for shared reception computers; see SEC-SES-03. | |
| FR-LOG-06 | Login required except public pages (and public search if AS-04 agreed) | Must | Protects every private function. [OPEN] public doctor search depends on AS-04. | |
| FR-RBAC-01 | Support four roles: Patient, Doctor, Receptionist, Administrator | Must | Role-based access control is mandatory in the brief (AS-05). | |
| FR-RBAC-02 | Every account has exactly one role | Must | Keeps RBAC simple and auditable (AS-05). | |
| FR-RBAC-03 | Back end checks the role on every protected request | Must | Hiding buttons is not security; the brief puts authorisation in the back end. | |
| FR-RBAC-04 | Deny disallowed requests with 'access denied' and do nothing | Must | Mandatory RBAC; also logged under SEC-LOG-01. | |
| FR-RBAC-05 | Front end shows each user only the menus allowed for their role | Should | Usability on top of FR-RBAC-03. The server check is the real protection. | |
| FR-RBAC-06 | Patient can view and change only their own data | Must | Privacy rule; CC-4 FR-SUP-05 relies on it. Same as SEC-AC-02. | |
| FR-RBAC-07 | Doctor sees patient details only for their own appointments | Must | Privacy and least privilege for health data (SEC-AC-03). | |
| FR-RBAC-08 | Receptionist limited to appointments and schedules of assigned clinic(s) | Must | Clinic-only access and privacy rule used by CC-4. [OPEN] whether receptionists may edit schedules (AS-13, CC-4 Q2). | |
| FR-RBAC-09 | Only administrators manage users, doctors, services, clinics, clinic schedules and reports | Must | Keeps admin functions away from other roles; CC-4 FR-REC-14 relies on it. | |
| FR-RBAC-10 | Doctor manages only their own availability and schedule | Must | Brief gives doctors control of their own availability; blocks edits to other doctors. | |
| FR-USR-01 | Administrator creates Doctor, Receptionist and Administrator accounts | Must | Staff cannot self-register (AS-01). CC-4 FR-REC-01 depends on it. | |
| FR-USR-02 | Administrator lists, searches and filters user accounts | Should | Makes admin work practical; accounts can be created without it. | |
| FR-USR-03 | Administrator views and updates any user's account details | Should | Needed for corrections, but not for the system to run. | |
| FR-USR-04 | Administrator changes a user's role | Should | Roles can be fixed by creating a new account at first (AS-05). | |
| FR-USR-05 | Administrator deactivates and reactivates accounts, keeping history | Must | Brief says deactivate, not delete; supports FR-LOG-03 and AS-15. | |
| FR-USR-06 | Administrator assigns receptionists and doctors to clinics | Must | Clinic-only access (FR-RBAC-08) and CC-4 FR-REC rules need this link. | |
| FR-USR-07 | Cannot deactivate or demote the last active administrator | Should | Safety guard against lock-out; system runs without it (AS-06). | |

## CC-3 Booking, rescheduling, cancellation and doctor availability
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| FR-BOOK-01 | Verified logged-in patient books a free slot from a doctor profile | Must | Core purpose of ChronoCare. Needs SEC-ID-01 (verified email). | |
| FR-BOOK-02 | Show booking summary (doctor, clinic, time, type, fee) and ask to confirm | Must | Prevents wrong bookings; shows the fee paid at the clinic (AS-20). | |
| FR-BOOK-03 | Optional reason for the visit (up to 500 characters) | Could | Optional extra; booking works without it. | |
| FR-BOOK-04 | Create appointment as Confirmed with reference number and confirmation screen | Must | Proof of booking; immediate confirmation per AS-17. | |
| FR-BOOK-05 | Only one appointment per slot, even for simultaneous bookings | Must | Double booking breaks the system (CC-9 O1). Checked on the server. | |
| FR-BOOK-06 | Reject a booking for a slot in the past | Must | Basic correctness (CC-9 O2). | |
| FR-BOOK-07 | Reject a booking overlapping the patient's other active appointment | Must | Basic correctness (CC-9 O2). | |
| FR-BOOK-08 | Reject booking with a deactivated doctor, service or clinic | Must | Stops bookings that cannot be served (AS-14). | |
| FR-BOOK-09 | Trigger the booking confirmation notification | Must | Links booking to CC-4 FR-NOT-01 (Must). | |
| FR-BOOK-10 | Add a confirmed appointment to the patient's calendar (.ics file) | Won't | Calendar integration is optional in the brief; not needed to book. Proposed, confirm (Section 7). | |
| FR-BOOK-11 | Pay the consultation fee online | Won't | Online payment is not in scope; the fee is paid at the clinic (AS-20). Proposed, confirm (Section 7). | |
| FR-BOOK-12 | Reject a booking outside the doctor's sessions or in a blocked period | Must | Server must not trust a stale screen (FR-AVL-03). | |
| FR-BOOK-13 | Clear failure message and no half-finished change | Must | Bookings must never be lost or half-saved (NFR-AVL-02). | |
| FR-STAT-01 | Every appointment has one of five statuses | Must | Single status list for CC-3, CC-5, CC-6 (AS-33). No sixth status is added here. | |
| FR-STAT-02 | Pending is a 10-minute hold while the patient books | Should | Helps the booking flow; double booking is already blocked by FR-BOOK-05. [OPEN] 10 minutes (CC-3 Q6). | |
| FR-STAT-03 | Confirmed and Rescheduled meanings | Must | Status meaning is needed for dashboards and reports. | |
| FR-STAT-04 | Cancelled records who cancelled and the reason; cannot change again | Must | Needed for notifications (FR-NOT-03) and cancellation report. | |
| FR-STAT-05 | Doctor or reception marks an appointment Completed | Must | Completed status is needed for reports and feedback. | |
| FR-STAT-06 | Record every status change with date, time and user | Must | Accountability; CC-4 FR-REC-15 relies on it. | |
| FR-STAT-07 | Patient sees the current status of each appointment | Must | Brief requires status tracking. | |
| FR-RSC-01 | Patient reschedules to another slot of the same doctor, up to 2 hours before | Must | Brief names rescheduling. [OPEN] 2-hour limit (AS-18). | |
| FR-RSC-02 | Rescheduling uses booking checks; secure new slot before releasing old | Must | Prevents losing the original appointment. | |
| FR-RSC-03 | Old slot freed immediately; reference number kept | Must | Freed slots must be reusable (CC-9 O3). | |
| FR-RSC-04 | Patient cancels own appointment up to 2 hours before, with confirmation | Must | Brief names cancellation. [OPEN] 2-hour limit (AS-18). | |
| FR-RSC-05 | Cancelled slot freed immediately | Must | CC-9 O3. | |
| FR-RSC-06 | Inside 2 hours, block online changes and show the clinic phone number | Must | Enforces AS-18; the patient must phone the clinic. [OPEN] 2 hours. | |
| FR-RSC-07 | Reschedule and cancellation notify patient and doctor | Must | CC-4 FR-NOT-02 to 04 are Must. | |
| FR-AVL-01 | Doctor creates and updates own sessions | Must | Booking cannot offer slots without availability (FR-REC-11 uses it). | |
| FR-AVL-02 | Doctor sets a repeating weekly pattern of sessions | Should | Saves effort, but sessions can be entered one by one. | |
| FR-AVL-03 | Doctor blocks a date or time range (for example leave) | Should | Important in practice, but admins can edit schedules meanwhile. | |
| FR-AVL-04 | A booked slot cannot be removed; affected appointments are listed | Must | Booked appointments are never moved or cancelled silently (AS-13). | |
| FR-AVL-05 | Availability changes update search and profiles at once | Must | Shown slots must be bookable (AS-12). | |
| FR-AVL-06 | Calendar view of the doctor's sessions | Should | Convenient; sessions can be managed in a list. | |
| FR-AVL-07 | Only the doctor, administrators and (if agreed) clinic receptionists change a doctor's sessions | Must | Controls who edits schedules. [OPEN] receptionist rights (AS-13, CC-4 Q2). | |
| FR-DOC-01 | Doctor dashboard: today's appointments in time order | Must | Doctors need to see their day (brief). Changed from the earlier group-level Should. | |
| FR-DOC-02 | Upcoming appointments with date and clinic filters | Should | Brief asks for upcoming; filters are extra. | |
| FR-DOC-03 | Open an appointment to see the patient's limited details | Should | Helps consultations; limited to own patients (FR-RBAC-07). | |
| FR-DOC-04 | Doctor marks an appointment Completed | Must | Main route to Completed (FR-STAT-05); reception is only a back-up (FR-REC-10). | |
| FR-DOC-05 | Doctor adds private consultation notes | Should | Brief mentions consultation information; adds health data risk (SEC-DATA-03). | |
| FR-DOC-06 | Doctor updates own description, consultation types and fee | Should | Improves profiles (CC-5); admins can also supply them (FR-ADM-03). | |
| FR-DOC-07 | Counts of appointments today and this week | Could | Nice summary only. | |
| FR-DOC-08 | Cancelled and rescheduled appointments clearly marked, not shown as active | Must | A doctor must not prepare for a cancelled appointment. | |

## CC-5 Search, doctor profiles, patient profile and dashboard
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| FR-SRCH-01 | Central directory of active doctors and services | Must | Patients must find a doctor before they can book. | |
| FR-SRCH-02 | Search doctors by specialisation | Must | Named in the brief. | |
| FR-SRCH-03 | Search services by name | Must | Named in the brief. | |
| FR-SRCH-04 | Filter doctors by clinic | Must | Named in the brief; AS-10. | |
| FR-SRCH-05 | Filter doctors by availability | Must | Named in the brief; uses live schedules (AS-12). | |
| FR-SRCH-06 | Filter doctors by consultation type | Must | Named in the brief; AS-11 (type list still open). | |
| FR-SRCH-07 | Combine several filters at once | Should | Makes search practical; single filters still work. | |
| FR-SRCH-08 | Search a doctor by name (partial, any case) | Could | Not in the brief (AS-16, easy to drop at review). | |
| FR-SRCH-09 | Result shows name, specialisation, clinic, types, next slot | Should | Helps choice; the profile has the details. | |
| FR-SRCH-10 | 'No results' message with option to clear filters | Should | Good usability only. | |
| FR-SRCH-11 | Select a doctor in results to open the profile | Must | Link between search and booking. | |
| FR-SRCH-12 | Deactivated doctors, services and clinics excluded from search | Must | Brief allows deactivation; CC-9 O5; booking them must be impossible. | |
| FR-SRCH-13 | A booked slot is never shown as available | Must | Protects booking integrity (FR-BOOK-05). | |
| FR-DPROF-01 | Profile page for each active doctor | Must | Brief requires doctor profiles. | |
| FR-DPROF-02 | Show name and specialisation | Must | Named in the brief. | |
| FR-DPROF-03 | Show clinic locations of the doctor | Must | Named in the brief (AS-10). | |
| FR-DPROF-04 | Show consultation types offered | Must | Named in the brief (AS-11). | |
| FR-DPROF-05 | Show dates with free slots | Should | Convenience; FR-DPROF-06 gives the slots themselves. | |
| FR-DPROF-06 | Show free slots for a chosen date, with clinic and type | Must | Patients must see slots to book (brief S2, S3). | |
| FR-DPROF-07 | Select a slot and continue to booking; login/register first if needed | Must | Hand-over to booking (CC-3). [OPEN] public access (AS-04). | |
| FR-DPROF-08 | Deactivated doctor's profile hidden; old link shows a message | Must | Same reason as FR-SRCH-12. | |
| FR-PPROF-01 | Keep one profile per patient: name, contact, preferences | Must | Created at registration (FR-REG-03, 05); stored patient data. | |
| FR-PPROF-02 | Patient views own profile | Must | PDPA right of access (CC-9 PRV-03). | |
| FR-PPROF-03 | Patient updates name and contact details | Must | PDPA right to correct data (CC-9 PRV-03). | |
| FR-PPROF-04 | Patient sets and changes appointment preferences | Should | Preferences improve service; booking works without them. | |
| FR-PPROF-05 | Validate profile fields before saving | Must | Input validation (SEC-IN-01). | |
| FR-PPROF-06 | Confirm that profile changes were saved | Should | Usability (NFR-USE-03). | |
| FR-PPROF-07 | Patient cannot change email or NIC/passport on the profile page | Must | Protects the duplicate-account checks (FR-DUP). | |
| FR-PPROF-08 | Pre-select preferred clinic and type as search filters | Could | Convenience; open question 4 in CC-5. | |
| FR-PDASH-01 | Patient dashboard after login | Must | Starting screen for patients. Changed from the earlier group-level Should. | |
| FR-PDASH-02 | List upcoming appointments, soonest first | Must | Patients must see what they booked. Changed from Should. | |
| FR-PDASH-03 | List previous appointments, most recent first | Should | Brief asks for it; history is not needed to book. | |
| FR-PDASH-04 | Each appointment shows doctor, clinic, date, time, type, status | Must | Details needed to use the appointment. | |
| FR-PDASH-05 | Status shown is one of the five agreed statuses | Must | Consistency with AS-33 and FR-STAT-01. | |
| FR-PDASH-06 | Dashboard shows notifications, unread marked | Should | The notification list itself is Must in FR-NOT-09. | |
| FR-PDASH-07 | Show active services, each opening the filtered directory | Could | Brief wording unclear (CC-5 question 5). | |
| FR-PDASH-08 | Open an appointment for details and reschedule/cancel options | Must | The place where patients use FR-RSC. | |
| FR-PDASH-09 | Message when there are no upcoming appointments | Could | Polish only. | |
| FR-PDASH-10 | Links to directory and profile | Should | Navigation help. | |

## CC-6 Administration and reports
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| FR-ADM-01 | Add a doctor (name, specialisation, SLMC no., email, mobile) | Must | Administrator supplies all doctor data (AS-08, AS-09). | |
| FR-ADM-02 | Assign a doctor to one or more clinics | Must | Schedules cannot exist without a clinic (AS-10). | |
| FR-ADM-03 | Set services and consultation types of each doctor | Must | Needed for search and profiles (AS-11). | |
| FR-ADM-04 | Create the doctor's login account in the same step | Must | Doctors cannot log in otherwise (AS-01). | |
| FR-ADM-05 | Update a doctor's details, clinics, services, types | Must | Records must be kept correct. | |
| FR-ADM-06 | Searchable, filterable list of all doctors | Should | Practical for admins; add and edit work without it. | |
| FR-ADM-07 | Deactivate and reactivate a doctor | Must | Brief names deactivation; records kept (AS-15). | |
| FR-ADM-08 | Handle future appointments before deactivation (reassign or cancel, notify) | Must | Protects patients (AS-14, CC-9 O5). Cites FR-NOT-08 (Should). | |
| FR-ADM-09 | Maintain lists of specialisations and consultation types | Should | Lists could be seeded first; needed for filters (AS-11). | |
| FR-ADM-10 | Add a service | Must | Administrator supplies service data (AS-08). | |
| FR-ADM-11 | Update a service and list services by status | Must | Records must be kept correct. | |
| FR-ADM-12 | Deactivate and reactivate a service | Must | Brief names deactivation (AS-14, AS-15). | |
| FR-ADM-13 | Add a clinic with address, contact and opening hours | Must | Administrator supplies clinic data (AS-08). | |
| FR-ADM-14 | Update a clinic and list clinics by status | Must | Records must be kept correct. | |
| FR-ADM-15 | Deactivate and reactivate a clinic | Must | Brief names deactivation (AS-14, AS-15). | |
| FR-ADM-16 | Create and update a doctor's schedule as sessions | Must | Booking needs schedules; CC-4 FR-REC-11 uses them. [OPEN] who else may edit (AS-13). | |
| FR-ADM-17 | Reject overlapping sessions or sessions outside clinic hours | Must | Data integrity of schedules. | |
| FR-ADM-18 | Schedule changes update bookable slots immediately | Must | Slots shown must be real (AS-12). | |
| FR-ADM-19 | Schedule change removing booked slots: handle affected appointments first | Must | Booked appointments are never lost silently (AS-13). | |
| FR-RPT-01 | Choose and generate the five reports | Should | Named in the brief (S3, S4) but the system runs without it. Changed from the earlier group-level Could. | |
| FR-RPT-02 | Date range and clinic filters (default last 30 days) | Should | Makes reports usable; part of the reporting core. | |
| FR-RPT-03 | Totals plus a chart over time (day, week, month) | Could | Charts are polish; totals are enough at first. | |
| FR-RPT-04 | Appointment activity report by status, clinic, doctor | Should | Brief names appointment activity. | |
| FR-RPT-05 | Cancellations report with defined cancellation rate | Should | Brief names cancellations; formula is already defined. | |
| FR-RPT-06 | Clinic activity report | Could | Management value only. | |
| FR-RPT-07 | Service demand report and trend | Could | Management value only (AS-28). | |
| FR-RPT-08 | User activity report (registrations, logins, failed logins) | Could | Management value only; needs the audit log. | |
| FR-RPT-09 | Reports show totals only, no identifiable patients | Must | Privacy rule (CC-9 PRV-05); applies to every report built. | |
| FR-RPT-10 | Say so when a report has no data | Could | Polish only. | |
| FR-RPT-11 | Download a report as PDF or CSV | Could | Convenience; screen view is enough (CC-6 question 6). | |

## CC-4 FR-SUP
| ID | Short name | In file | MoSCoW | Why | Agreed |
|---|---|---|---|---|---|
| FR-SUP-01 | Submit a support request (type, subject, description) | Must | Must | The brief asks for a dedicated support facility; without submitting there is no facility. | |
| FR-SUP-02 | Unique reference number, status Open | Must | Must | Every request must be traceable. | |
| FR-SUP-03 | Validate a request before saving | Must | Must | Input validation is a security rule (SEC-IN-01). | |
| FR-SUP-04 | Statuses Open, In Progress, Resolved, Closed, visible to patient | Must | Must | Patients must see progress (CC-9 O6). | |
| FR-SUP-05 | Patient sees own requests only | Must | Must | Privacy rule (CC-2 FR-RBAC-06). | |
| FR-SUP-06 | Routing to clinic reception or administrators, filtering | Must | Must | Requests need a receiver (AS-25). | |
| FR-SUP-07 | Staff reply and change status | Must | Must | Without replies there is no support. | |
| FR-SUP-08 | Patient replies while not Closed, one conversation | Must | Must | Two-way communication. | |
| FR-SUP-09 | Link a request to the patient's own appointment | Should | Should | Gives staff context, but a request works without it. | |
| FR-SUP-10 | Reopen a Resolved request within 7 days | Should | Should | Convenience only; depends on unconfirmed CC-4 A7. | |
| FR-SUP-11 | Feedback invitation after a Completed appointment (rating 1 to 5) | Should | Should | Feedback can already be sent as a request type. | |
| FR-SUP-12 | Public help page (FAQ, contact details, opening hours) | Should | Should | Helpful, but the core facility works without it (AS-27, CC-4 Q1 open). | |
| FR-SUP-13 | Escalate a request to administrators | Could | Could | Administrators already see all requests (FR-SUP-06). | |
| FR-SUP-14 | Administrator manages FAQ entries | Could | Could | Only needed if the FAQ exists. | |
| FR-SUP-15 | Audit record of who created, replied or changed a request | Must | Must | Accountability under CC-9. | |

## CC-4 FR-NOT
| ID | Short name | In file | MoSCoW | Why | Agreed |
|---|---|---|---|---|---|
| FR-NOT-01 | Booking confirmation to the patient | Must | Must | The brief names booked appointments. | |
| FR-NOT-02 | Reschedule notification (old and new time) | Must | Must | A missed change means a missed visit. | |
| FR-NOT-03 | Cancellation notification (who cancelled) | Must | Must | The patient must know the slot is gone. | |
| FR-NOT-04 | Notify the doctor of booked, rescheduled, cancelled appointments | Must | Must | Doctors must know their schedule changes. | |
| FR-NOT-05 | Reminder 24 hours before the appointment | Must | Must | The brief names approaching appointments. [OPEN] timing and a second reminder (AS-24, CC-4 Q3). | |
| FR-NOT-06 | Notify the patient of a support reply or status change | Must | Must | Without it the patient does not know a reply exists. | |
| FR-NOT-07 | Notify reception or administrators of a new request | Should | Should | Staff can find requests in their list. | |
| FR-NOT-08 | Notify patients when a doctor, service or clinic is deactivated | Should | Should | Staff can contact them; FR-NOT-02 to 04 already notify each reassigned or cancelled appointment. FR-ADM-08 cites this row, so confirm. | |
| FR-NOT-09 | In-app notification list with unread count | Must | Must | In-app is always shown (AS-23). | |
| FR-NOT-10 | A failed notification must not block the action | Must | Must | Availability rule (NFR-AVL-04). | |
| FR-NOT-11 | Email copies of key notifications | Should | Should | In-app covers the need. [OPEN] email is the main outside channel in AS-23 and CC-9 needs email for SEC-ID-01 and SEC-ID-03 (CC-9 question 5). | |
| FR-NOT-12 | No medical details in email or SMS | Must | Must | Privacy rule (CC-9 PRV-06). | |
| FR-NOT-13 | User chooses optional notifications (turn off email copies) | Could | Could | The system works with fixed settings (AS-23). | |

## CC-4 FR-REC
| ID | Short name | In file | MoSCoW | Why | Agreed |
|---|---|---|---|---|---|
| FR-REC-01 | Reception login and dashboard | Must | Must | Reception is a role of the brief and needs a starting screen. | |
| FR-REC-02 | View and filter appointments of the clinic | Must | Must | The daily work of reception. | |
| FR-REC-03 | Search a registered patient | Must | Must | Staff cannot serve a patient they cannot find. | |
| FR-REC-04 | Book on behalf of a registered patient | Must | Must | Many patients book by phone or at the desk. | |
| FR-REC-05 | Prevent double booking for reception | Must | Must | Data integrity rule shared with CC-3. | |
| FR-REC-06 | Register a walk-in patient without an account | Should | Must | [CHANGED, was Should] AS-01 and AS-22 make desk registration one of two accepted routes, and reception books only for registered patients. Without it a walk-in cannot be booked. Confirm at CC-16. | |
| FR-REC-07 | Reschedule on behalf of a patient | Must | Must | Reception handles affected appointments and calls inside the 2-hour limit (AS-13, AS-18). | |
| FR-REC-08 | Cancel on behalf of a patient with a reason | Must | Must | Same reason as FR-REC-07. | |
| FR-REC-09 | Arrival indicator and undo | Should | Should | Helps the day's flow; an indicator, not a sixth status (CC-4 A11). | |
| FR-REC-10 | Mark an appointment Completed if the doctor has not | Should | Should | Doctor can do this (FR-STAT-05); reception is a back-up. | |
| FR-REC-11 | View (not change) doctors' schedules and free slots | Must | Must | Needed to book and answer patients. [OPEN] view only vs edit (AS-13, CC-4 Q2). | |
| FR-REC-12 | Handle support requests of the clinic | Must | Must | Reception is the first responder (AS-25). | |
| FR-REC-13 | Print or export the day's appointment list | Could | Could | Convenience; the screen already shows the list. | |
| FR-REC-14 | No administrator functions, limited patient details | Must | Must | Access and privacy rule (FR-RBAC-09, PRV-02). | |
| FR-REC-15 | Record every reception action with user, date, time | Must | Must | Accountability (FR-STAT-06, SEC-LOG-02). | |

## CC-10 Non-functional requirements
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| NFR-PERF-01 | Search results within 2 seconds for 95% of searches | Should | Measurable target that improves use; the system works if slower. [OPEN] target (CC-10 Q1). | |
| NFR-PERF-02 | Booking, rescheduling, cancelling within 3 seconds for 95% | Should | Same reason as NFR-PERF-01. | |
| NFR-PERF-03 | Any page usable within 3 seconds on 4G | Should | Supports mobile use. | |
| NFR-PERF-04 | 12-month reports generated within 5 seconds | Could | Reports are not core (FR-RPT is Should or Could). | |
| NFR-SCAL-01 | Support 500 users at the same time | Should | Brief makes scalability mandatory, so raised from the earlier Could. [OPEN] 500 users (AS-30). | |
| NFR-SCAL-02 | No session data kept in one server's memory | Should | Cheap if designed early, costly to retrofit; works with SEC-SES-03. | |
| NFR-SCAL-03 | New clinic, doctor or service needs no code change | Should | Already met by FR-ADM-10 to 15 if data-driven. | |
| NFR-AVL-01 | 99.5% monthly availability | Should | Patients book at any time. [OPEN] target (CC-10 Q6). | |
| NFR-AVL-02 | A confirmed booking is never lost; no half-saved changes | Must | Losing bookings is not acceptable (FR-BOOK-13). | |
| NFR-AVL-03 | Daily backup; restore within 4 hours, at most one day lost | Must | Losing patient data is not acceptable (SEC-DATA-04). Replaces the earlier 'NFR-DATA backup' row. [OPEN] 4 hours (CC-10 Q6). | |
| NFR-AVL-04 | Email or SMS failure must not stop the system | Must | CC-4 FR-NOT-10 depends on it. Text verified in CC-10. | |
| NFR-USE-01 | First-time patient books in 5 steps or fewer, within 3 minutes | Should | Core usability goal of the brief; system works without the target. | |
| NFR-USE-02 | Form errors beside the field, in plain language | Should | Usability. | |
| NFR-USE-03 | Clear success or failure message for data-changing actions | Should | Usability. | |
| NFR-USE-04 | Consistent layout, colours, buttons, wording | Could | Polish; style guide comes in Sprint 2. | |
| NFR-USE-05 | English UI; DD/MM/YYYY, 12-hour time, LKR | Should | Defines display formats. [OPEN] languages (AS-31, CC-7 question 3). | |
| NFR-RESP-01 | Every screen works from 360 px to 1920 px | Must | Brief: mobile responsiveness is mandatory. Raised from the earlier Should. | |
| NFR-RESP-02 | Tap targets at least 44 x 44 px on mobile | Should | Supports NFR-RESP-01; a miss does not stop use. | |
| NFR-RESP-03 | Works in latest two versions of Chrome, Edge, Firefox; Chrome on Android; Safari on iOS | Must | Brief: cross-browser compatibility is mandatory. Raised from the earlier Should. | |
| NFR-ACC-01 | Meet WCAG 2.1 level AA | Should | Kept as a target for this version, not a hard gate. | |
| NFR-ACC-02 | Every function usable by keyboard only | Should | Part of the accessibility target. | |
| NFR-ACC-03 | Contrast ratio 4.5:1 and text alternatives | Should | Part of the accessibility target. | |
| NFR-MNT-01 | All code in Git; every change by reviewed pull request | Must | Brief requires Git; develop and main are protected (CC-1 D5). | |
| NFR-MNT-02 | Automated tests cover at least 70% of back-end code | Should | Quality aim. [OPEN] achievability (CC-10 Q4). | |
| NFR-MNT-03 | Separate front end and back end with a documented API; layered back end | Must | The brief defines these as separate system components. | |
| NFR-MNT-04 | One agreed code style, checked by a linter | Could | Helpful but does not change what users get. | |
| NFR-MNT-05 | Core booking rules have automated tests that pass before merge | Should | Protects the most important rules (FR-BOOK-05 to 07, FR-RSC). | |
| NFR-DATA-01 | All times in Sri Lanka time (Asia/Colombo), stored in UTC | Must | A wrong time zone breaks bookings and reminders (CC-9 O4). Replaces the earlier time-zone row. | |
| NFR-DATA-02 | Keep appointment and audit records at least 7 years, except removed or anonymised data | Must | A retention rule is needed for the PDPA (PRV-04). [OPEN] 7 years is only proposed (AS-15, CC-9 question 4). | |

## CC-9 Account and identity (SEC-ID)
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| SEC-ID-01 | Verification email; unverified patients cannot book | Must | Proves the patient owns the address; needed for FR-BOOK-01. Needs email sending (CC-9 question 5). | |
| SEC-ID-02 | Verification links single-use, expire after 24 hours | Must | Part of a safe verification flow. | |
| SEC-ID-03 | Password reset by single-use link valid for 30 minutes | Must | Users must be able to recover accounts; locked users need it (SEC-PW-05). | |
| SEC-ID-04 | End other sessions after password reset or change | Should | Important, but depends on session records (SEC-SES-03). | |
| SEC-ID-05 | Staff and desk-registered patients get a one-time setup link; admins never see passwords | Must | Needed for FR-USR-01 and walk-in registration (AS-22). | |

## CC-9 Passwords and login (SEC-PW)
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| SEC-PW-01 | Passwords at least 15 characters, passphrases allowed, no composition rules | Must | Basic password protection. [OPEN] 15 characters (CC-9 question 3). | |
| SEC-PW-02 | Reject common or breached passwords | Should | Strong extra protection; system runs without it. | |
| SEC-PW-03 | Passwords stored only as bcrypt or Argon2id hash | Must | Stolen database must not reveal passwords. | |
| SEC-PW-04 | Generic login and registration messages | Must | Stops attackers learning who is a patient; privacy. | |
| SEC-PW-05 | Lock account for 15 minutes after 5 failed logins and tell the owner | Must | Brute-force protection. [OPEN] numbers 5 and 15 minutes are proposed (CC-9 question 2). | |
| SEC-PW-06 | Limit login, registration and reset requests per IP address | Should | Defence against automated attacks across accounts. | |

## CC-9 Sessions (SEC-SES)
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| SEC-SES-01 | Session ends after 30 minutes idle and 8 hours total, enforced on the server | Must | Reception computers are shared. [OPEN] values are proposed (CC-9 question 2). | |
| SEC-SES-02 | Session cookie HttpOnly, Secure, SameSite; not in local storage or URL | Must | Prevents session theft. | |
| SEC-SES-03 | Logout, reset, role change or deactivation end the session on the server | Must | Logout must really end access (FR-LOG-05, SEC-AC-04). | |
| SEC-SES-04 | New session identifier after login and privilege change | Should | Prevents session fixation; usually provided by frameworks. | |

## CC-9 Access control (SEC-AC)
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| SEC-AC-01 | Deny by default; every route states its allowed roles | Must | Missing route protection is the most common access-control flaw. | |
| SEC-AC-02 | Check record ownership on every request | Must | Stops reading other patients' data by changing an ID. | |
| SEC-AC-03 | Least privilege for each role | Must | Limits damage from misused accounts. | |
| SEC-AC-04 | Role change or deactivation takes effect immediately, including open sessions | Must | A dismissed staff member must lose access at once. | |
| SEC-AC-05 | Administrator accounts need a second login factor (2FA) | Should | [OPEN] Must or Should (CC-9 question 1). Proposed Should because SEC-PW, SEC-LOG and SEC-AC-04 reduce the risk; raise to Must if the team will not accept single-factor admin accounts. | |

## CC-9 Data protection (SEC-DATA)
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| SEC-DATA-01 | HTTPS (TLS 1.2+) for all traffic; HTTP redirected | Must | Protects passwords and health data in transit. | |
| SEC-DATA-02 | Secrets kept outside source code, never in Git | Must | Code is shared on GitHub. | |
| SEC-DATA-03 | Consultation notes limited to treating doctor, patient and admins where needed | Must | Health data is special category under the PDPA. Applies when FR-DOC-05 is built. | |
| SEC-DATA-04 | Daily database backup; restore tested before release | Must | Same as NFR-AVL-03. | |
| SEC-DATA-05 | Error messages show no technical details | Should | Reduces information leaks; low effort. | |

## CC-9 Input handling (SEC-IN)
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| SEC-IN-01 | Validate all input on the server | Must | Browser checks can be bypassed. | |
| SEC-IN-02 | Parameterised queries or ORM only | Must | Prevents SQL injection. | |
| SEC-IN-03 | Encode user text before display | Must | Prevents cross-site scripting (for example support messages read by staff). | |
| SEC-IN-04 | Security headers and a strict CORS policy | Should | Defence in depth; real protection is SEC-AC-01 and SEC-AC-02. | |
| SEC-IN-05 | CSRF protection on data-changing requests | Must | Session cookies are sent automatically, so forged bookings are possible. | |

## CC-9 Logging and auditing (SEC-LOG)
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| SEC-LOG-01 | Audit log of security events | Must | Misuse must be detectable; FR-RPT-08 uses it. | |
| SEC-LOG-02 | Log when staff view or change a patient record | Must | Accountability for health data (FR-REC-15). | |
| SEC-LOG-03 | Audit entries hold no passwords, tokens or medical details | Must | The log must not become a new leak. | |
| SEC-LOG-04 | Audit log cannot be edited or deleted; admin-only view | Should | Protects log integrity; log works without it at first. | |

## CC-9 Privacy (PRV)
| ID | Short name | MoSCoW | Why | Agreed |
|---|---|---|---|---|
| PRV-01 | Privacy notice and explicit consent at registration, with date and version | Must | PDPA consent basis. | |
| PRV-02 | Collect only the data needed | Must | Data minimisation. Interacts with the NIC question (AS-02). | |
| PRV-03 | Patient can view and correct own personal data | Must | PDPA rights; delivered by FR-PPROF-02 and 03. | |
| PRV-04 | Patient can withdraw consent; data erased or anonymised except retained records | Must | PDPA right. An administrator-run closure is acceptable at first. [OPEN] retention period (AS-15). | |
| PRV-05 | Reports show totals and trends only | Must | Same as FR-RPT-09. | |
| PRV-06 | No medical details in email or SMS | Must | Same as FR-NOT-12. | |
| PRV-07 | Test data is fictional | Must | Real patient data must never be used for testing (AS-29). | |
