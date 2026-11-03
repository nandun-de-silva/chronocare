# CC-8 Stakeholders and their needs

- **Jira ticket:** CC-8 (Sprint 1)
- **Owner:** Ruksha
- **Reviewer:** Hiruni
- **Source:** CI6125 Software Development Practice coursework brief 2026-27
- **Status:** Draft for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

## 1. Purpose

A stakeholder is anyone who uses, pays for, builds, checks or is affected by ChronoCare. This document
lists every stakeholder, what they need from the system and how much influence they have, so that the
requirements in CC-2 to CC-6 and CC-9 to CC-10 cover all of them.

## 2. Source statements from the brief

| Ref | Brief statement | Section of the brief |
| --- | --- | --- |
| S1 | "Your software development company has been contracted to design and implement a comprehensive digital healthcare appointment and clinic management platform for a network of private medical clinics." | Scenario |
| S2 | "The system is intended to provide patients with a convenient way to find healthcare services, book and manage appointments, communicate with clinics, and access relevant appointment information." | Scenario |
| S3 | "... the platform should enable doctors, reception staff, and administrators to manage appointments, patient information, clinic schedules, and operational activities efficiently." | Scenario |
| S4 | "The system may optionally integrate with email/SMS notification services, online payment gateways, and external calendar services." | Expected features |
| S5 | "The system must ensure data security and privacy protection." | Mandatory requirements |

## 3. Stakeholder list

Type: **Primary** = uses the system directly, **Secondary** = affected by it or pays for it,
**External** = outside organisation that sets rules or provides a service.

| ID | Stakeholder | Type | Interest in ChronoCare | Source |
| --- | --- | --- | --- | --- |
| SH-01 | Patients | Primary | Find a doctor, book and manage appointments, get reminders, contact the clinic. | S2 |
| SH-02 | Doctors | Primary | See daily and upcoming appointments, manage their availability and consultation information. | S3 |
| SH-03 | Reception staff | Primary | Manage the clinic's appointments and schedules, help patients, answer support requests. | S3 |
| SH-04 | Clinic administrators | Primary | Manage doctors, services, clinics, schedules and users; see reports. | S3 |
| SH-05 | Clinic network owners and management (the client) | Secondary | Pay for the system; want efficient clinics, more bookings and happy patients. | S1 |
| SH-06 | Patients' family members and carers | Secondary | Sometimes book or attend for an older or ill person. | S2 |
| SH-07 | Development team (our group) | Secondary | Build, test and deliver the system on time, using Scrum, GitHub and Jira. | S1 |
| SH-08 | Module tutor and assessor | Secondary | Assess whether the system and documentation meet the brief. | Brief |
| SH-09 | Data Protection Authority of Sri Lanka | External | Makes sure personal and health data is processed under the Personal Data Protection Act No. 9 of 2022. | S5 |
| SH-10 | Sri Lanka Medical Council (SLMC) | External | Registers doctors; ChronoCare should list only registered doctors. | CC-6 A2 |
| SH-11 | Email and SMS service providers | External | Deliver notifications (optional integration). | S4 |
| SH-12 | Payment gateway provider | External | Process online payments (optional integration). | S4 |
| SH-13 | IT support and hosting provider | Secondary | Run, back up and maintain the system after delivery. | S1 |

## 4. Needs and concerns of each stakeholder

| ID | Stakeholder | Main needs | Main concerns | Covered by |
| --- | --- | --- | --- | --- |
| SH-01 | Patients | Easy search; quick booking from a phone; confirmations and reminders; see past and upcoming appointments; contact the clinic. | Privacy of health data; double booking; wasted trips when a doctor cancels. | CC-2, CC-3, CC-4, CC-5, CC-9, CC-10 |
| SH-02 | Doctors | Clear daily list; control over own availability; patient details for their own appointments; consultation notes. | Overbooking; changes to their schedule without notice. | CC-3, CC-4 |
| SH-03 | Reception staff | Fast view of today's appointments; book and change for phone and walk-in patients; register patients at the desk; answer requests. | Duplicate patients; a slow system at busy times; shared computers. | CC-4, CC-2, CC-9 SEC-SES-01 |
| SH-04 | Clinic administrators | Manage all records; deactivate safely without losing history; reports with filters and charts. | Mistakes affecting booked patients; misuse of admin accounts. | CC-6, CC-2, CC-9 SEC-AC-05 |
| SH-05 | Clinic owners and management | Fewer missed appointments; reports on demand and cancellations; a reliable, secure system that can grow. | Cost; data breaches damaging their reputation; downtime. | CC-6 FR-RPT, CC-9, CC-10 |
| SH-06 | Family members and carers | Book for someone else. | Not supported in this version (CC-2 A3). | CC-11 |
| SH-07 | Development team | Clear, frozen requirements; fair task split; working tools. | Changing requirements late; unclear ownership. | CC-1, Jira, GitHub |
| SH-08 | Module tutor and assessor | Evidence of analysis, design, implementation, testing and tool use; requirements traced to tests. | Missing evidence or traceability. | All tickets |
| SH-09 | Data Protection Authority | Lawful, minimal, secure processing; patient rights to access and correct data. | Health data leaks. | CC-9 PRV-01 to 07 |
| SH-10 | SLMC | Only registered doctors offer consultations. | Unregistered practitioners. | CC-6 FR-ADM-01 |
| SH-11 | Email and SMS providers | Correct use of their service and limits. | Spam; misuse. | CC-4 FR-NOT |
| SH-12 | Payment gateway provider | Secure integration; ChronoCare never stores card details. | Fraud. | CC-3 FR-BOOK-11 |
| SH-13 | IT support and hosting | Clear setup, backups, logs and maintainable code. | Hard-to-maintain code; no backups. | CC-9 SEC-DATA-04, CC-10 |

## 5. Influence and interest

| Group | Stakeholders | How we treat them |
| --- | --- | --- |
| High influence, high interest (manage closely) | SH-05 clinic owners, SH-04 administrators, SH-08 module tutor | Their needs decide priorities in MoSCoW (CC-12). Requirements and the demo are checked against what they expect. |
| High influence, lower interest (keep satisfied) | SH-09 Data Protection Authority, SH-10 SLMC | Their rules are written as requirements (CC-9 PRV, CC-6 FR-ADM-01) and must be met. |
| Lower influence, high interest (keep informed) | SH-01 patients, SH-02 doctors, SH-03 reception staff, SH-06 carers | Their daily needs drive the use cases (CC-13) and usability requirements (CC-10). |
| Lower influence, lower interest (monitor) | SH-11 email and SMS providers, SH-12 payment gateway, SH-13 IT support | Considered in design and deployment in later sprints. |

SH-07 (our team) is not placed on the grid because we build the system rather than ask for it.

## 6. Questions for the review meeting (Fri 6 Nov)

1. Do we support booking for family members or carers (SH-06), or keep CC-2 assumption A3 (one adult per account)?
2. Should clinic owners (SH-05) have their own role, or use the administrator role (CC-6 A1)?
3. Are any stakeholders missing, for example pharmacies or laboratories (out of scope for this version)?
