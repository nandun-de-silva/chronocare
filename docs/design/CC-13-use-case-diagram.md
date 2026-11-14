# CC-13 – ChronoCare Use Case Diagram

## 1. Overview

This document describes the overall use-case diagram for the ChronoCare system. The diagram provides a visual representation of the system's main functionalities, the external actors who interact with the system, and the relationships between individual use cases.

The diagram consolidates the major functional areas identified in the project's requirements into one overall UML use-case diagram.

## 2. Purpose

The purpose of this diagram is to:

- Identify the main actors interacting with ChronoCare.
- Represent the key functionalities available to each actor.
- Show how actors interact with individual system functions.
- Illustrate dependencies and optional behaviour using UML use-case relationships.
- Provide an overview of the system's functional scope.

## 3. Actors

The diagram identifies the following six actors:

| Actor | Description |
|---|---|
| Visitor | An unauthenticated user who can access permitted public functionality and register for an account. |
| Patient | A registered user who can manage their account and interact with appointment-related functionality. |
| Doctor | A healthcare professional who manages their availability and interacts with assigned appointments. |
| Receptionist | A staff member who assists with patient records, reception bookings and appointment schedules. |
| Administrator | A privileged user responsible for managing system users, doctors, services, clinics and administrative functions. |
| Email Service | An external system that supports email notification delivery. |

Patient is modelled as a specialised actor of Visitor through UML generalisation.

## 4. Use Cases

The diagram groups the system's use cases into the following functional areas:

- **Accounts and Security:** Account registration, authentication and account-related functionality.
- **Search and Profiles:** Searching for doctors and accessing relevant profile information.
- **Appointments:** Booking, rescheduling, cancelling and checking appointment availability.
- **Support Requests:** Submitting and managing support-related requests.
- **Administration and Reports:** Managing administrative information and accessing reports.
- **Email Notifications and Reception:** Sending email notifications, creating reception bookings, managing reception bookings, finding patient records and viewing reception schedules.

The individual use-case names and identifiers are maintained in the editable diagram.

## 5. UML Relationships

The diagram uses the following UML relationships:

### 5.1 Association

Association relationships connect actors to the use cases with which they interact. These are represented by solid lines.

### 5.2 Include

The `<<include>>` relationship represents required shared behaviour incorporated into another use case.

The diagram contains these relationships:

| Source use case | Included use case |
|---|---|
| UC-12 – Book Appointment | UC-02 – Log In |
| UC-12 – Book Appointment | UC-15 – Check Availability |
| UC-13 – Reschedule Appointment | UC-15 – Check Availability |
| UC-29 – Create Reception Booking | UC-15 – Check Availability |

### 5.3 Extend

The `<<extend>>` relationship represents additional behaviour that extends a base use case under applicable conditions.

The diagram contains these relationships:

| Extending use case | Base use case |
|---|---|
| UC-28 – Send Email Notification | UC-12 – Book Appointment |
| UC-28 – Send Email Notification | UC-13 – Reschedule Appointment |
| UC-28 – Send Email Notification | UC-14 – Cancel Appointment |

### 5.4 Generalisation

Generalisation represents inheritance between actors. Patient is modelled as a specialised form of Visitor, inheriting the general interactions available to the parent actor.

## 6. Diagram Files

The following files are maintained as the deliverables for CC-13:

| File | Purpose |
|---|---|
| `use-case-diagram.drawio` | Editable source diagram. |
| `use-case-diagram.png` | Exported diagram for viewing and inclusion in the project report. |
| `use-case-diagram-accounts.png` | Close-up of the Accounts and Security area. |
| `use-case-diagram-search.png` | Close-up of the Search and Profiles area. |
| `use-case-diagram-appointments.png` | Close-up of the Appointments area. |
| `use-case-diagram-support.png` | Close-up of the Support Requests area. |
| `use-case-diagram-admin.png` | Close-up of the Administration and Reports area. |
| `CC-13-use-case-diagram.md` | Supporting documentation describing the diagram. |

The close-ups are easier to read than the full diagram and can be used next to the use case narratives (CC-28, CC-29, CC-74, CC-76).

### 6.1 Full diagram

![ChronoCare use case diagram](use-case-diagram.png)

### 6.2 Close-ups by area

![Accounts and Security](use-case-diagram-accounts.png)

![Search and Profiles](use-case-diagram-search.png)

![Appointments](use-case-diagram-appointments.png)

![Support Requests](use-case-diagram-support.png)

![Administration and Reports](use-case-diagram-admin.png)

## 7. Report Integration

The exported use-case diagram should be included in Section 3.2.2 of the ChronoCare project report.

The report should include an appropriate figure number and caption, together with a short explanation of the actors, main functional areas and UML relationships represented in the diagram.

## 8. Scope and Limitations

This diagram provides a high-level functional overview of ChronoCare. It does not describe detailed user-interface behaviour, internal implementation logic, database structures or the complete sequence of interactions for each use case.

Detailed use-case narratives, sequence diagrams and other supporting design artefacts should be maintained separately where required by the relevant project tasks.

---

**Task:** CC-13 – Use Case Diagram  
**Output directory:** `docs/design/`  
**Editable format:** Draw.io  
**Export format:** PNG