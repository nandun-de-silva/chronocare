# How to protect routes and pages (CC-34)

- **Jira ticket:** CC-34 Role-based access middleware for pages and API
- **Owner:** Nandun De Silva
- **Design:** CC-30 security design, sections 3.3, 3.4 and 5.2 (`docs/design/security-design.md`)
- **For:** everyone who adds an API route or a React page

This page belongs with the API design (CC-75, `docs/design/api.md`). It is a separate file only because CC-75 is not merged yet; once it is, `api.md` links here.

## 1. The rule in one line

Every API route needs a login **unless it is on the public list**, and every route that only some roles may use has `requireRole(...)`.

## 2. Adding an API route

### 2.1 Put your router in the protected table

Open `server/src/routes/index.js` and add your router to `PROTECTED`:

```js
const PROTECTED = [
  ['/auth', require('./session.routes')],
  ['/admin', require('./admin.routes')],
  ['/availability', require('./availability.routes')], // your new line
];
```

Everything in `PROTECTED` is mounted behind `requireAuth` in `app.js`:

```js
app.use('/api', requireAuth, protectedRouter);
```

So you do **not** add `requireAuth` to your routes yourself. A route on this router cannot be reached without a valid login, even if you forget something.

### 2.2 Limit the route to roles

In your route file, add `requireRole` with the roles from the CC-30 role matrix (section 5.3):

```js
const { Router } = require('express');
const { requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const controller = require('../controllers/availability.controller');

const router = Router();

router.get('/', requireRole('DOCTOR', 'RECEPTIONIST', 'ADMIN'), controller.list);
router.post('/', requireRole('DOCTOR', 'ADMIN'), validate(sessionSchema), controller.create);

module.exports = router;
```

If every route in the file is for the same roles, put it once at the top: `router.use(requireRole('ADMIN'));` (see `admin.routes.js`).

Role names: `PATIENT`, `DOCTOR`, `RECEPTIONIST`, `ADMIN`.

### 2.3 What the user gets

| Situation | Answer | Audit |
| --- | --- | --- |
| No login, logged out, idle 30 min, 8 h passed, account deactivated | `401 NOT_AUTHENTICATED` "Please log in." | — |
| Logged in, wrong role | `403 ACCESS_DENIED` "Access denied." | `ACCESS_DENIED` with method and path |
| Logged in, right role | your controller runs | your own events |

The `401` is the same for every reason, so it tells an attacker nothing.

### 2.4 Use `req.user` for ownership, never an ID from the request

After `requireAuth`, `req.user` holds:

| Field | Meaning | Use it for |
| --- | --- | --- |
| `req.user.userId` | `User.id` | `AuditLog`, `Notification`, `UserSession`, `PrivacyConsent` |
| `req.user.role` | `PATIENT`, `DOCTOR`, `RECEPTIONIST` or `ADMIN` | already checked by `requireRole` |
| `req.user.patientId` | `Patient.id` (patients only, otherwise `null`) | `Appointment.patientId` |
| `req.user.doctorId` | `Doctor.id` (doctors only, otherwise `null`) | `Session.doctorId` |
| `req.user.clinicIds` | active clinic IDs (receptionists only, otherwise `[]`) | `Session.clinicId` |

**Important:** appointments point to `Patient.id`, not `User.id`. Always filter with `req.user.patientId`:

```js
// Right: a patient only ever sees their own appointments
prisma.appointment.findMany({ where: { patientId: req.user.patientId } });

// Wrong: trusts an ID the browser sent, so anyone can read anyone's appointments
prisma.appointment.findMany({ where: { patientId: Number(req.params.patientId) } });
```

A record that exists but belongs to someone else returns **`404`**, not `403` (CC-30 5.2), so IDs cannot be used to discover other people's records.

### 2.5 Public routes

Public routes are only the ones the team agreed (CC-30 5.2). They are listed in `PUBLIC` and `PUBLIC_ROUTES` in `routes/index.js`:

`GET /api/health`, `GET /api/privacy-notice/current`, `POST /api/auth/register`, `POST /api/auth/login`.

Doctor search and other visitor pages (AS-04) are added here by their tickets **after a team decision**, together with the entry in `PUBLIC_ROUTES`.

## 3. The route safety test

`server/tests/route-safety.test.js` runs in CI on every pull request. It fails, and the merge is blocked, if:

- a public router has a route that is not in `PUBLIC_ROUTES`, or
- any route on the protected router answers without a login (it calls every protected route without a cookie and expects `401`), or
- a route file nests another router (list it in `routes/index.js` instead).

If it fails on your branch, do not change the test: put your router in `PROTECTED`, or ask the team before adding a public route.

## 4. Protecting a React page

Wrap the page in `RequireRole` in `client/src/App.jsx`:

```jsx
<Route
  path="my-appointments"
  element={
    <RequireRole roles={['PATIENT']}>
      <MyAppointmentsPage />
    </RequireRole>
  }
/>
```

- Not logged in: the user goes to the login page and comes back to this page after logging in.
- Wrong role: an "Access denied" message.
- `/admin` is the example: only an Administrator can open it.

**Hiding a page is only for convenience.** The real protection is on the API: every call the page makes is checked again by `requireAuth` and `requireRole`.

To show a link only to some roles, use `useAuth()`:

```jsx
const { user } = useAuth();
{user?.role === 'ADMIN' && <NavLink to="/admin">Admin</NavLink>}
```

## 5. Calling the API from React

Always use `apiFetch` from `client/src/api/client.js`, never `fetch` directly:

```js
const res = await apiFetch('/availability', { method: 'POST', body: { date, startTime } });
```

It adds the CSRF header that every `POST`, `PUT`, `PATCH` and `DELETE` needs (CC-32), sends JSON, and tells the app when the session has ended, so the user is sent to the login page with "Your session has ended".

## 6. Testing your routes

Copy the pattern in `server/tests/auth-middleware.test.js`: it makes a session cookie and fakes the session row, so you can test each role without a database:

- the allowed roles get `200`
- every other role gets `403`
- no cookie gets `401`
- a user cannot see another user's records (`404`)
