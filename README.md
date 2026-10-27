# ChronoCare – Clinic Appointment & Management Platform

CI6125 Software Development Practice – group coursework (Kingston University / ESU, 2026/27).

**The name:** *Chrono* (time) + *Care*. Its letters C-H-R-N-C are the initials of the team: Chamathka, Hiruni, Ruksha, Nandun and Chavinda.

ChronoCare will let patients find doctors and book appointments across a network of private clinics, and give doctors, reception staff and administrators the tools to manage schedules, patients and reports.

## Team

| Member | Role |
| --- | --- |
| Chamathka | Team leader, Scrum master |
| Nandun | Back-end and security lead |
| Chavinda | Back-end and database developer |
| Hiruni | Front-end and UI/UX lead |
| Ruksha | Requirements and QA lead |

## Project status

We are in the **analysis phase**: gathering and agreeing the requirements. The design comes next, then the application code.

## Folder structure

```
chronocare/
├── docs/
│   ├── requirements/   Brief analysis, existing-system study, assumptions, requirements lists
│   ├── design/         Diagrams: use cases, UML, ERD, architecture, wireframes
│   └── documentation/  Project report and plan
└── .github/            Pull request template
```

## Git workflow

1. Pick a ticket in Jira and move it to **In Progress**
2. Create a branch from `develop`: `feature/<JIRA-KEY>-<number>-short-name`
3. Commit small and often, starting each message with the ticket key
4. Push and open a pull request into `develop`
5. One teammate reviews and approves, then merge
6. At the end of each sprint, `develop` is merged into `main` and tagged (`v0.1-sprint1`, …)

Never commit `.env` files, passwords or API keys.
