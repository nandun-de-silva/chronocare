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

**Sprint 1 (requirements) is complete.** In **Sprint 2** we are designing the system and building the foundations: the project scaffold, CI, registration, login and role-based access.

## Technology

| Part | Technology |
| --- | --- |
| Front end | React 19, Vite, Tailwind CSS, React Router |
| Back end | Node.js 20+, Express 5 REST API, Zod, Helmet |
| Database | MySQL 8 with Prisma ORM |
| Testing | Jest + Supertest (API), Selenium (end-to-end, later) |
| Code quality | ESLint, Prettier |

## Running the project

**First time on this laptop?** You need **Node.js 20 or later**, **MySQL 8** and **Git**. Follow the full [laptop setup guide](docs/setup-guide.md) (CC-73). It covers installing the tools, the settings file, the database, the checks to run before a pull request, and troubleshooting. The short version:

```
git clone https://github.com/nandun-de-silva/chronocare.git
cd chronocare
npm install
copy server\.env.example server\.env      (then put your MySQL password in server/.env)
npm run prisma:migrate -w server           (creates the chronocare database and tables)
npm run prisma:seed -w server              (adds the fictional test data)
npm run dev                                (starts the API and the website)
```

- Website: http://localhost:5173
- API health check: http://localhost:4000/api/health

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the API (port 4000) and the website (port 5173) together |
| `npm test` | Run the API tests (Jest) and the website tests (Vitest) |
| `npm run test:e2e` | Run the Selenium browser tests in `e2e/` (start the website first, see `e2e/README.md`) |
| `npm run lint` | Check both apps for code problems |
| `npm run format:check` | Check that all files follow the Prettier style (CI runs this) |
| `npm run format` | Format all code with Prettier |
| `npm run build` | Build the website for release |

Port 5000 is reserved by Windows on some laptops, so the API uses port 4000.

## Folder structure

```
chronocare/
├── client/                 React website
│   └── src/
│       ├── components/     Layout, Header, Footer (shared parts of every page)
│       └── pages/          One file per page (HomePage, NotFoundPage, ...)
├── server/                 Express REST API
│   ├── prisma/             schema.prisma (database tables, CC-26)
│   ├── src/
│   │   ├── config/         Settings from .env, checked at start-up
│   │   ├── routes/         URL -> controller
│   │   ├── controllers/    HTTP request -> service -> response
│   │   ├── services/       Business logic and database access
│   │   ├── middleware/     Security, errors, role checks
│   │   └── lib/            Shared Prisma database client
│   └── tests/              Jest + Supertest API tests
├── docs/
│   ├── requirements/       Sprint 1 requirement files (CC-1 to CC-11)
│   ├── design/             Diagrams: use cases, UML, ERD, architecture, wireframes
│   ├── documentation/      Project report and plan
│   └── setup-guide.md      Laptop setup guide (CC-73)
└── .github/
    ├── workflows/ci.yml    GitHub Actions CI: format, lint, tests, build on every PR
    └── pull_request_template.md
```

## Git workflow

1. Pick a ticket in Jira and move it to **In Progress**
2. Create a branch from `develop`: `feature/CC-xx-short-name` for code, `docs/CC-xx-short-name` for documents
3. Commit small and often, starting each message with the ticket key (`CC-xx Add ...`)
4. Run `npm run format:check`, `npm run lint`, `npm test` and `npm run build`
5. Push and open a pull request into `develop`; the CI check must be green
6. One teammate reviews and approves, then merge (GitHub blocks the merge without both)
7. At the end of each sprint, `develop` is merged into `main` and tagged (`v0.1-sprint1`, …)

Never commit `.env` files, passwords or API keys.
