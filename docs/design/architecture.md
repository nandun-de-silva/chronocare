# ChronoCare System Architecture

| Item | Value |
| --- | --- |
| Jira ticket | CC-25 System architecture diagram and comparison of alternatives |
| Owner | Ruksha |
| Reviewer | Nandun |
| Report section | Chapter 3, 3.2.1 |
| Diagrams | `docs/design/architecture.drawio` (3 pages) and the PNG exports below |
| Related | CC-26 database design, CC-30 security design, CC-75 API list, CC-31 project scaffold |

## 1. Purpose

This document explains how ChronoCare is built and why. It shows the parts of the system, how they talk to each other, where each part runs, and which alternatives were considered. It is the reference for every feature ticket from Sprint 3: new code must fit into the structure described here.

The main requirement it answers is **CC-10 NFR-MNT-03**: *the front end and back end shall be separate applications that talk only through a documented API, and inside the back end, request handling, business rules and database access shall be kept in separate layers.* The brief also asks the team to show **separation of concerns** and to compare alternatives (section 7).

## 2. Architecture drivers

The design choices below follow from these requirements and constraints.

| Driver | Source | What it means for the architecture |
| --- | --- | --- |
| Separate front end and back end, layered back end | CC-10 NFR-MNT-03 | Two applications and a REST API; routes, controllers, services and data access in separate folders |
| Works on phones, tablets and PCs | CC-10 NFR-RESP-01 to 03 | A responsive web app in the browser, no native apps |
| No double booking, no lost bookings | CC-3 FR-BOOK-05, CC-10 NFR-AVL-02 | One relational database with transactions and unique keys |
| Security checked on the server | CC-2 FR-RBAC-03, CC-9 SEC-AC-01 | Every rule is enforced in the API; the browser only hides menus |
| Email can fail without stopping bookings | CC-4 FR-NOT-10, CC-10 NFR-AVL-04 | Email is sent after the booking is saved, and failures are recorded |
| Up to 500 users at once, about 1,500 appointments a day | CC-11 AS-30 | One API process and one database are *expected* to be enough (a design expectation, confirmed by the Sprint 5 load test) |
| 5 students, 6 short sprints, one shared stack | Project constraint | Simple, well-known tools that everyone can run on a laptop (CC-73) |
| Cloud tools for Git, CI and tracking | Brief (CC-10 S6) | GitHub, GitHub Actions and Jira |

## 3. Overview: three tiers

![ChronoCare three-tier architecture](architecture-overview.png)

*Figure 1: Overview (draw.io page "1 Overview").*

| Tier | Technology | Responsibility |
| --- | --- | --- |
| **1. Presentation** | React 19 single-page app built with Vite and styled with Tailwind (`client/`) | Screens, forms and navigation for all five actors. Shows only the menus allowed for the user's role (FR-RBAC-05). Calls the API with `fetch`, sending the session cookie. Holds no business rules and no secrets. |
| **2. Application** | Node.js **24 LTS** with Express 5, Zod and Helmet (`server/`). The scaffold was started on Node.js 20, which reached end of life on 30 April 2026 and no longer gets security fixes; moving the repository to 24 LTS (`.nvmrc`, `engines`, CI, setup guide) is a separate small ticket (section 9) | The REST API under `/api`. Checks who the user is and what they may do, applies every business rule, sends emails and runs scheduled jobs. |
| **3. Data** | MySQL 8 through the Prisma ORM | Stores all data in 32 tables (CC-26). Enforces unique keys and foreign keys. Backed up daily (NFR-AVL-03). |

**How the tiers talk**

- Browser ↔ API: HTTPS requests with JSON bodies. The session is a signed token in the HttpOnly cookie `cc_session` (CC-30 section 3). CORS lets only the ChronoCare front end read API responses in a browser, and every state-changing request (`POST`, `PUT`, `PATCH`, `DELETE`) must pass the Origin/Referer check against CSRF (CC-30 section 7). Neither is a login check: CORS does not stop non-browser clients, so every protected route still needs `requireAuth`, `requireRole` and the ownership check.
- API ↔ database: Prisma's query API, which sends values as parameters. Raw SQL is avoided; if it is ever needed, only Prisma's tagged-template `$queryRaw` / `$executeRaw` (parameterised) may be used, **never** `$queryRawUnsafe`, `$executeRawUnsafe` or SQL built by joining strings. Reviewers check this in every pull request (SEC-IN-02). Bookings and status changes run inside database transactions (NFR-AVL-02).
- The browser never connects to the database.

**Outside services**

| Service | Status | How it is used |
| --- | --- | --- |
| Email (SMTP) | In scope | Verification and reset links, booking, change, cancellation and reminder emails (CC-4 FR-NOT-11). Provider chosen in Sprint 3. A failed email is stored as `FAILED` on the notification and never stops the booking (FR-NOT-10). |
| SMS gateway | Not in this version | AS-23: email is the outside channel; SMS can be added later as another notification channel. |
| Online payment | Not in this version | FR-BOOK-11 is "Won't have" in CC-12; the fee is paid at the clinic (AS-20). |
| Calendar | No service needed | The optional `.ics` download (FR-BOOK-10) is a small file generated by the API. |

**Scheduled jobs (inside the API process).** How often each job runs is *proposed* and can be tuned in Sprint 3.

| Job | Runs (*proposed*) | Requirement |
| --- | --- | --- |
| Expire Pending booking holds and free the slot (hold time 10 minutes, *proposed*: CC-3 open question 6) | Every minute | CC-3 FR-STAT-02 |
| Send appointment reminders 24 hours before | Every 15 minutes | CC-4 FR-NOT-05 |
| Close support requests Resolved more than 7 days ago | Daily | CC-4 FR-SUP-10 |
| Remove expired and revoked sessions and used tokens | Daily | CC-30 sections 3 and 4 |

## 4. Inside the API: layers

![Back-end layers](architecture-layers.png)

*Figure 2: Back-end layers (draw.io page "2 Back-end layers").*

A request passes through the layers in order. Each layer has one job and only talks to the layer below it.

| # | Layer | Job | Folder | Example for `POST /api/appointments` |
| --- | --- | --- | --- | --- |
| 1 | App setup | Every request: security headers, CORS, JSON body limit, rate limits. State-changing requests only: Origin/Referer check against CSRF | `server/src/app.js` | Refuses a `POST` sent from another website |
| 2 | Routes | Match the URL and method, attach the guards | `server/src/routes/` | `router.post('/', requireAuth, requireRole('PATIENT'), bookingController.create)` |
| 3 | Middleware | `requireAuth` loads the session, user and role from the database; `requireRole` checks the role | `server/src/middleware/` | Refuses a doctor or an expired session |
| 4 | Controllers | Validate the request with Zod, call one service, send the HTTP answer | `server/src/controllers/` | Checks `timeSlotId` is a number and the reason is at most 500 characters |
| 5 | Services | Business rules | `server/src/services/` | Slot free and in the future, no overlapping booking; in **one transaction**: create the appointment, the slot allocation, the history row and the `PENDING` notification row; send the email only after the commit |
| 6 | Data access | Database queries through one Prisma client | `server/src/lib/prisma.js`, `server/prisma/schema.prisma` | The unique key on `SlotAllocation.timeSlotId` stops a second booking of the same slot |

**Rules that keep the layers separate**

1. A controller never uses Prisma, and a service never reads `req` or `res`.
2. Services throw errors with a status (for example "slot no longer free"); `errorHandler` turns them into safe JSON answers without stack traces.
3. Shared rules (for example "is this the patient's own appointment?") live in one service, so every route uses the same check.
4. Services can be tested with Jest without starting a server; routes are tested with Supertest (NFR-MNT-02, NFR-MNT-05).

The CC-31 scaffold already follows this structure: `health.routes.js` → `health.controller.js` → `health.service.js` → `lib/prisma.js`. Feature tickets add one file per layer, for example `auth.routes.js`, `auth.controller.js`, `auth.service.js`.

**Front-end structure**

| Folder | Contents |
| --- | --- |
| `client/src/pages/` | One component per screen (from the CC-74, CC-76, CC-28, CC-29 and CC-81 wireframes) |
| `client/src/components/` | Shared parts: `Header`, `Footer`, `Layout`, buttons, form fields, status badges (CC-77 style guide) |
| `client/src/api/` (added in Sprint 3) | One small module per API area that calls `fetch('/api/...', { credentials: 'include' })` and returns data or a readable error |

## 5. Example request flow: booking an appointment

```mermaid
sequenceDiagram
  actor P as Patient
  participant R as React app
  participant A as Express API
  participant S as Booking service
  participant D as MySQL
  participant E as Email
  P->>R: Choose a slot and confirm
  R->>A: POST /api/appointments (cookie)
  A->>A: requireAuth, requireRole('PATIENT'), validate
  A->>S: book(patient, slot, service, type)
  S->>D: One transaction: check slot, create Appointment + SlotAllocation + history + Notification (PENDING)
  D-->>S: All saved together (or nothing saved; unique key error = slot taken)
  S-->>A: Appointment with reference
  A-->>R: 201 Created
  R-->>P: Confirmation screen
  S--)E: Send the email after the commit (a failure only marks the notification FAILED; the booking stays)
```

The detailed sequence diagrams for each feature are in CC-74, CC-76, CC-28, CC-29 and CC-81.

## 6. Deployment: where each part runs

![Deployment view](architecture-deployment.png)

*Figure 3: Deployment (draw.io page "3 Deployment").*

| Environment | What runs where | Notes |
| --- | --- | --- |
| **Development** (each team laptop) | Vite dev server on `localhost:5173`, API on `localhost:4000`, MySQL 8 on `localhost:3306` with fictional seed data | Set up with `docs/setup-guide.md` (CC-73). Secrets only in `server/.env`, never in Git. |
| **GitHub** | Repository with `main`, `develop` and one branch per ticket; GitHub Actions runs format, lint, tests and build on every pull request | Merging needs one approval and a green check (NFR-MNT-01, CC-72). |
| **Demo / production** (*proposed*, decided in Sprint 4) | One server behind HTTPS: a web server serves the built React files and forwards `/api` to one Node.js process; MySQL on the same server or a managed database; email through an SMTP provider | One server is enough for AS-30. If the system is not deployed online, the same layout runs on the test machine (NFR-AVL-01). Daily backups and a 4-hour restore (NFR-AVL-03). |

Port 4000 is used for the API because Windows reserves port 5000 on some laptops (CC-31).

## 7. Alternatives considered

### 7.1 Overall structure: monolith, microservices or serverless

| Criterion | **Modular monolith** (one API, separate modules) | Microservices (one service per feature: booking, auth, notifications …) | Serverless functions (one cloud function per endpoint) |
| --- | --- | --- | --- |
| Fits our size (5 students, 6 sprints) | ✅ One codebase everyone can run | ❌ Many services, ports and deployments to manage | ⚠️ Needs a cloud account and cloud-specific tools |
| No double booking (FR-BOOK-05) | ✅ One database transaction | ❌ Booking and availability in different services need distributed transactions | ⚠️ Possible, but cold starts and connection limits with MySQL |
| Runs on a laptop for development and testing | ✅ `npm run dev` | ❌ Needs Docker or many terminals | ❌ Needs emulators |
| Performance for AS-30 (500 users) | ✅ Enough | ✅ Scales further than we need | ✅ Scales further than we need |
| Separation of concerns | ✅ By folders and layers (section 4) | ✅ By service | ⚠️ Logic spread over many small functions |
| Testing with Jest and Supertest | ✅ Straightforward | ❌ Needs contract tests between services | ⚠️ Needs extra mocking |

**Choice: modular monolith.** It gives clear separation of concerns through modules and layers, keeps booking rules in one transaction, and is realistic for our team and timeline. The modules (auth, booking, availability, support, notifications, admin, reports) have clear boundaries, so one of them, for example notifications, could later become a separate service if the system grew far beyond AS-30.

### 7.2 Inside the back end: layered, MVC with server pages, or "fat" routes

| Criterion | **Layered REST API** (routes → controllers → services → data access) | MVC with server-rendered views (Express + EJS templates) | Everything in the route handlers |
| --- | --- | --- | --- |
| NFR-MNT-03 (separate front end, separate layers) | ✅ Meets both parts | ❌ Front end and back end in one app | ❌ No layers |
| Works with the React front end | ✅ JSON API | ❌ Pages are made on the server | ✅ JSON API |
| Business rules in one place | ✅ Services | ⚠️ Often mixed into controllers | ❌ Repeated in many routes |
| Easy to test | ✅ Services without HTTP | ⚠️ Needs HTML checks | ❌ Only through HTTP |
| Effort to start | ⚠️ More files per feature | ✅ Quick | ✅ Quickest |

**Choice: layered REST API.** It is the only option that meets both parts of NFR-MNT-03. The extra files per feature are small, and the CC-31 scaffold already gives the pattern to copy.

### 7.3 Front end: single-page app or server-rendered pages

| Criterion | **React single-page app (Vite)** | Server-rendered pages with Express + EJS | Next.js (React framework) |
| --- | --- | --- |
| Separate front-end app (NFR-MNT-03) | ✅ | ❌ Pages come from the back end | ✅ Possible with a separate REST API, but its own server and API routes make it easy to put back-end logic in the front end by mistake |
| Fast, app-like booking flow on phones (NFR-PERF-03, NFR-RESP-01) | ✅ Only data is reloaded | ⚠️ Full page loads | ✅ |
| Team knowledge and course stack | ✅ React is the agreed stack | ⚠️ Different way of building pages | ⚠️ Extra concepts to learn (server components, routing, rendering modes) |
| Search-engine visibility | ⚠️ Lower, but not needed: most screens are behind login | ✅ | ✅ |
| What has to run in production | Only static files, served by any web server | The Express server | A Node.js server for the front end as well as the API |

**Choice: React single-page app with Vite.** Next.js could also be used with our separate API, but its main benefits (server-side rendering and search visibility) do not matter for a mostly login-protected booking app, while it would add a second server to run and blur the front-end / back-end boundary that NFR-MNT-03 asks us to keep. Vite builds plain static files, keeps the React app a pure client of the documented API, and matches the agreed stack.

### 7.4 Data: relational database or document database

| Criterion | **MySQL 8 (relational) + Prisma** | MongoDB (document) |
| --- | --- | --- |
| Many related records (patient, doctor, clinic, slot, appointment) | ✅ Foreign keys and joins | ⚠️ Links must be kept by the app |
| No double booking and no half-finished changes | ✅ Unique keys and transactions | ⚠️ Possible, but more care needed |
| Normalised design for the report (3NF, CC-26) | ✅ | ❌ Not the model |
| Reports with counts and filters (CC-6) | ✅ SQL | ⚠️ Aggregation pipelines |

**Choice: MySQL 8 with Prisma**, which also gives migrations and a type-checked client.

## 8. How the architecture meets the requirements

| Requirement | Where it is met |
| --- | --- |
| NFR-MNT-03 separate apps and layers | Sections 3 and 4 |
| NFR-MNT-01 Git and pull requests | Section 6 (GitHub, branch protection) |
| NFR-MNT-02, 05 automated tests | Section 4 rules (services and routes testable) and CI in section 6 |
| NFR-AVL-02 no lost bookings, FR-BOOK-05 no double booking | Transactions and unique keys (sections 4 and 5, CC-26) |
| NFR-AVL-03 backups and restore | Section 6 |
| NFR-AVL-04, FR-NOT-10 email failure does not stop the system | Section 3 (outside services) and 5 |
| NFR-RESP-01 to 03 any device | React app in the browser (section 3) |
| FR-RBAC-03, SEC-AC-01 security on the server | Middleware layer (section 4) and CC-30 |
| SEC-DATA-01 HTTPS, SEC-IN-04, 05 headers, CORS, CSRF | App setup layer (section 4) and deployment (section 6) |
| AS-30 load | Section 6 (one server expected to be enough; Sprint 5 load test decides) |

## 9. Open decisions

| # | Decision | Proposal | When |
| --- | --- | --- | --- |
| 1 | Hosting for the demo / production version | One server or a simple platform service with managed MySQL; or the test machine only | Sprint 4 |
| 2 | Email provider | Any SMTP provider with a free student tier; settings in `server/.env` | Sprint 3 (first email feature) |
| 3 | Library for scheduled jobs | A small in-process scheduler (for example `node-cron`) | Sprint 3 (booking holds) |
| 4 | Move from Node.js 20 (end of life 30 April 2026) to Node.js 24 LTS | Change `.nvmrc`, `engines` in `package.json`, the setup guide (CC-73) and let CI run on 24; check Prisma, Vite and Jest still pass | Separate small ticket, owner Nandun, before Sprint 3 coding |
| 5 | Booking hold time | 10 minutes (CC-3 FR-STAT-02 open question 6) | CC-16 sign-off |
