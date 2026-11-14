# CC-85 – ChronoCare Component Diagram

![ChronoCare UML component diagram](component-diagram.png)

*Source: `component-diagram.drawio` (open it in draw.io to edit, then export the PNG again).*

## 1. Purpose

The component diagram shows the software parts of ChronoCare and how they depend on each other. It is a required design model (Lecture 4, System modelling) and supports report sections 3.2.1 (Architectural design) and 3.3.4 (Component communication and separation of concerns). It matches the architecture (CC-25), the database design (CC-26) and the API list (CC-75).

## 2. Components

| Component | Where in the code | Job |
|---|---|---|
| Pages | `client/src/pages/` | The screens (Register, Log in, Find a doctor, Admin, ...), chosen by React Router |
| Auth context | `client/src/auth/` | Knows who is logged in and their role; `RequireRole` hides pages from other roles |
| API client | `client/src/api/client.js` | The only place the website calls the API (`apiFetch`); sends the session cookie and the `X-ChronoCare-Request` header |
| Routes and middleware | `server/src/app.js`, `routes/`, `middleware/` | Security headers, CORS, CSRF check, rate limits, the public and protected route tables, `requireAuth`, `requireRole`, Zod validation and safe error answers |
| Auth, Booking, Availability, Search and profile, Support, Notification, Admin and reports | `server/src/routes`, `controllers`, `services` (one file each per feature) | The feature components. Each one has its routes, a controller and a service with the business rules (CC-25 section 4) |
| Scheduled jobs | started from `server/src/server.js` | Expire booking holds, send reminders, close old support requests, remove ended sessions (CC-25 section 3) |
| Data access (Prisma) | `server/src/lib/prisma.js`, `server/prisma/schema.prisma` | The one Prisma client: parameterised queries and transactions |
| MySQL 8 database | outside the API | Stores the 32 tables (CC-26) |
| Email service | outside the API (SMTP; Mailpit in development) | Sends verification, reset and appointment emails |

## 3. Interfaces

| Interface | Provided by | Required by |
|---|---|---|
| REST API `/api` (JSON over HTTPS) | Routes and middleware | API client |
| Data access (Prisma query API) | Data access (Prisma) | Every feature component |
| SQL (TCP 3306) | MySQL 8 database | Data access (Prisma) |
| SMTP | Email service | Notification |

## 4. How this shows separation of concerns (CC-10 NFR-MNT-03)

- The website talks to the server **only** through the REST API. It never connects to the database.
- Only the Data access component talks to MySQL, so no feature writes SQL or opens its own connection.
- Every request passes Routes and middleware first, so login, role and CSRF checks happen in one place before any feature code runs.
- Only Notification talks to the email service, and a failed email never undoes a booking (CC-4 FR-NOT-10).
- Scheduled jobs reuse the feature services (for example Booking's `expireHolds()`), so they follow the same rules as the API.

## 5. Status on 14 Nov 2026

Built so far: Pages, Auth context and API client on the website; Routes and middleware, Auth (CC-32, CC-33, CC-34) and Availability (CC-35) on the server; Data access and the database (CC-26). Booking, Search and profile, Support, Notification, Admin and reports and the scheduled jobs are designed (CC-25, CC-75, CC-76, CC-28, CC-29) and are built from Sprint 3.
