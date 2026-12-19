# IncidentTracker

A MERN application that helps small engineering and DevOps teams record production incidents, assign an owner, follow each incident from report to resolution, and see how quickly the team resolves problems.

![Dashboard](docs/screenshots/dashboard.png)

## Problem

Small teams often track outages in chat threads or spreadsheets. Ownership is unclear, the history of what was tried is lost, and nobody can say how long incidents take to fix. IncidentTracker keeps one record per incident with a severity, an owner, a status and a timeline, and a dashboard shows where the team stands.

## User workflows

1. **Set up:** the first person to register becomes the admin and adds the team's services (for example "Payments API").
2. **Report:** anyone signed in reports an incident against a service, with a severity from P1 (critical) to P4 (low).
3. **Respond:** an engineer takes ownership, moves it to *investigating*, and posts updates to its timeline.
4. **Resolve:** the incident is marked *resolved* with an optional note; it can be reopened if the problem returns.
5. **Review:** the dashboard shows active and critical incidents, unowned work, and average time to resolve.

## Features

- Register and log in with JWT authentication; passwords hashed with bcrypt
- Roles: the first account becomes **admin**, later accounts are **engineers**. Admins manage services and delete incidents
- Services (the systems the team runs) with environment and owner
- Incidents with severity P1–P4, an assignee and a status workflow: `open → investigating → resolved`, with reopening. Disallowed changes (for example resolved → investigating) are rejected by the API
- An automatic timeline per incident: creation, status changes with notes, reassignment, severity changes and comments
- Incident list with filters (status, including *active* = not resolved; severity; service; assignee, including *me* and *unassigned*), full-text search and pagination. Filters are kept in the URL, so a filtered view survives a refresh and can be shared
- Dashboard: headline counts, average time to resolve, reported vs resolved per day, active incidents by severity, busiest services, time to resolve by severity, and recent activity. Each tile and bar opens the matching filtered list
- Validation on the client (Zod) and server (express-validator and Mongoose), with server errors shown next to the matching form field
- One consistent JSON error format: `{ success: false, message, details? }`
- Seed script with demo users, services and 30 back-dated incidents
- 31 automated API tests

## Screenshots

| Incidents list with filters | Incident detail and timeline |
|---|---|
| ![Incidents](docs/screenshots/incidents.png) | ![Incident detail](docs/screenshots/incident-detail.png) |

| Services (admin view) | Form validation | Login |
|---|---|---|
| ![Services](docs/screenshots/services.png) | ![Validation](docs/screenshots/validation.png) | ![Login](docs/screenshots/login.png) |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS, Axios, React Hook Form + Zod, Recharts, react-hot-toast |
| Backend | Node.js, Express 5, Mongoose, JSON Web Tokens, bcryptjs, express-validator, Helmet, CORS, Morgan |
| Database | MongoDB |
| Testing | Node.js test runner (`node:test`), Supertest, `expect`, mongodb-memory-server |

## Architecture

```
client/  React SPA ── /api (Vite proxy in development) ──▶  server/  Express REST API ──▶ MongoDB
```

```
server/src/
  config/        environment loading and validation, database connection
  models/        Mongoose schemas: User, Service, Incident (with an embedded timeline)
  validators/    express-validator rules per route
  middleware/    auth (protect, authorize), validate, error handler
  controllers/   request handlers: auth, users, services, incidents, stats
  routes/        URL → middleware → controller
  scripts/       seed.js (demo data)
  app.js         Express app (no listen, so tests can import it)
  server.js      connects to MongoDB and starts listening
server/tests/    API tests, shared setup and helpers

client/src/
  api/           Axios instance (attaches the token, normalises errors) and endpoint functions
  context/       AuthContext: current user, login, register, logout
  components/    layout, forms, badges, modal, timeline, dashboard charts
  hooks/         useLookups (services and users for dropdowns)
  pages/         Login, Register, Dashboard, Incidents, IncidentDetail, Services
  utils/         shared constants, formatting, chart colours
```

**Request flow:** route → `protect` → validation rules → `validate` → `authorize` (admin routes) → controller → model. Controllers are wrapped in `asyncHandler`, so any thrown error reaches `errorHandler`, which turns Mongoose, JWT and validation errors into the standard error response.

**Design decisions**

- **Embedded timeline:** timeline entries are stored inside each incident, because they are always read with the incident and never on their own.
- **Status rules in the model:** `Incident.canTransition()` holds the allowed status changes in one place; the API, the UI buttons and the tests all follow the same table.
- **One aggregation for the dashboard:** `/api/stats/overview` uses `$facet` to compute every figure in a single database query, grouping days in the caller's time zone.
- **Services cannot be deleted while incidents reference them**, so no incident is left pointing at nothing.

## API

All routes except register, login and health require `Authorization: Bearer <token>`.

| Method | Route | Who | Purpose |
|---|---|---|---|
| GET | `/api/health` | anyone | Health check |
| POST | `/api/auth/register` | anyone | Create an account |
| POST | `/api/auth/login` | anyone | Get a token |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/users` | user | Users, for assignee dropdowns |
| GET / POST | `/api/services` | user / admin | List / create services |
| GET / PATCH / DELETE | `/api/services/:id` | user / admin / admin | Read / update / delete (blocked while incidents reference it) |
| GET | `/api/stats/overview?tz=<IANA zone>` | user | Dashboard statistics |
| GET / POST | `/api/incidents` | user | List (filters: `status` = `open`, `investigating`, `resolved` or `active`; `severity`; `service`; `assignee` = `me`, `none` or a user id; `q`; `page`; `limit`) / create |
| GET / PATCH / DELETE | `/api/incidents/:id` | user / user / admin | Read / edit title, description, severity, assignee / delete |
| PATCH | `/api/incidents/:id/status` | user | Change status `{ status, note? }`, enforcing allowed transitions |
| POST | `/api/incidents/:id/comments` | user | Add a comment to the timeline |

## Setup

Requirements: Node.js 20 or later, and MongoDB running locally or a MongoDB Atlas connection string.

```bash
git clone https://github.com/Zakwan09/incident-tracker.git
cd incident-tracker
cp .env.example .env          # then set MONGODB_URI and a long random JWT_SECRET
cd server && npm install
cd ../client && npm install
```

## Running

In two terminals:

```bash
cd server && npm run dev      # API on http://localhost:5000
cd client && npm run dev      # app on http://localhost:5173
```

Register the first account: it becomes the admin.

Optional demo data (adds data, never deletes; running it twice does nothing):

```bash
cd server && npm run seed     # logins: zakwan@demo.local, arjun@demo.local, sara@demo.local / password123
```

## Testing

```bash
cd server && npm test
```

The suite has **31 API tests across 5 areas**: authentication, services, incidents, list filters and dashboard statistics. Each test file starts its own throwaway MongoDB with mongodb-memory-server on a random port and a temporary data folder, so tests never touch a real database. A safety check in `tests/setup.js` stops the run if the connection is not that throwaway server. Data is cleared after every test.

On the first run, mongodb-memory-server downloads a MongoDB binary (about 900 MB). To reuse a MongoDB you already have installed, set `MONGOMS_SYSTEM_BINARY` to its `mongod` path in `.env`.

What the tests cover:

- **Auth:** first user becomes admin, duplicate email (409), field-level validation errors (400), wrong password and unknown email (same 401 message), token required for `/me`
- **Services:** admin create, update and delete; engineers get 403; duplicate name (409); delete blocked while incidents exist (409)
- **Incidents:** creation and timeline, unknown service (400), every allowed status change setting and clearing `resolvedAt`, disallowed and no-op changes (400), status cannot be changed through the general update route, assignment and severity changes on the timeline, comments, admin-only delete
- **List filters:** `active`, severity, service, `assignee=me` and `none`, text search, pagination numbers, invalid values (400)
- **Stats:** totals and per-severity counts match the data, "assigned to me" depends on the caller, 14-day trend totals, unknown time zone falls back to UTC

**Checking the tests can fail:** I temporarily allowed `resolved → investigating` in `models/Incident.js`; the incident suite failed on exactly that rule (13 passed, 1 failed). Then I restored it.

**Bugs found and fixed during development**

- Express 5 makes `req.query` read-only, so express-validator's `toInt()` did nothing and `page` / `limit` stayed strings. They are now parsed in the controller.
- `normalizeEmail()` removes dots from Gmail addresses (`john.doe@gmail.com` became `johndoe@gmail.com`); replaced with lowercasing.
- After an edit or status change, timeline entries came back without author names; every incident response now includes them.
- Changing incident filters quickly could let an older, slower response overwrite newer results; the list now ignores out-of-date responses.
- The dashboard linked "7 active incidents" to a list showing only 5 (it left out *investigating*); an `active` status filter fixed the mismatch.
- The first dashboard trend chart drew two lines that hid each other when values were equal; it is now a grouped bar chart.
- Tests: under Jest, the MongoDB driver's connection handshake failed with "Missing required sub-document 'driver' in the client metadata document", although the same connection worked in plain Node. The suite now runs on Node's built-in test runner, keeping Jest's `expect` assertions.

## AI development experience: Code0

I used the Code0 (CodeZero) VS Code extension with OpenRouter's free models. For each activity: what I asked, how it helped, what I verified myself, and the outcome.

### 1. Understanding the codebase: tracing a request

**Asked:** trace `PATCH /api/incidents/:id/status` from route to database, naming every file and function, and explain how invalid status changes are rejected.

**How it helped:** in about a minute it found the route, validator, `validate` middleware, controller and `Incident.canTransition()`, and explained the flow in the right order.

**What I verified:** I checked its answer against the source files and found five problems. It said `protect` was on the route line, but it is applied to all incident routes with `router.use(protect)`. It used `42` as an example id, which the ObjectId validator would reject. It rearranged code in one snippet and cited the wrong file for `findIncidentOr404`. It missed two of the four guards (the "already in this status" check and the Mongoose `enum`), and never mentioned `errorHandler.js`.

**Outcome:** a useful map of the code, but the details needed checking against the files.

### 2. Planning the test suite: Test Writer agent in Planned mode

**Asked:** plan API integration tests with an in-memory MongoDB, covering auth, services, incidents, filters and stats. Show the plan before writing anything.

**How it helped:** it produced a clear structure: one shared setup file, one test file per area, and cleanup between tests.

**What I verified:** the plan took three rounds.

- **Round 1:** it did not stop the tests from loading my real database settings from `.env`, so a mistake could have pointed the "delete everything after each test" cleanup at my real data. It also missed that MongoDB builds unique and text indexes in the background, which would make the duplicate-name and search tests fail at random. And it said to run the tests from the repository root, which has no `package.json`.
- **Round 2:** it accepted my corrections but used APIs that don't exist (`new MemoryServer()`, `mongoose.MongoClient`), and **its safety check was backwards**: it would throw unless connected to `127.0.0.1:27017`, which is my *real* MongoDB. It would have required the real database instead of rejecting it.
- **Round 3:** correct. I approved it.

**Outcome:** a sound plan, but only after I reviewed every code snippet in it.

### 3. Writing the tests: Test Writer agent running the approved plan

**Asked:** run the approved six-task plan. Code0 created a working branch (`code0/incident-tracker-api-tests-plan`) and a task note in `.code0/tasks/`.

**How it helped:** it wrote the first drafts of `tests/setup.js` and `tests/auth.test.js`.

**What I verified:** after 1½ of the 6 tasks it stopped, having reached OpenRouter's free limit of 50 requests a day. It had **marked the setup task done although it was not**: the Jest configuration it planned was never added to `package.json`. Reviewing the two files, I found seven bugs that would have stopped every test:

1. The setup hooks were exported instead of called, so they never ran.
2. The setup file was never registered with the test runner.
3. `const app = global.testApp` was read before setup had created the app.
4. It imported `JWT_SECRET` from the config, which exports `jwtSecret`.
5. Error assertions read `body.data.message`, but the API returns `body.message`.
6. The "second user is an engineer" test could never pass, because the database is cleared between tests.
7. It read `user.id`, but the API returns `_id`.

**Outcome:** I kept its structure (setup file, one file per area, the safety-check idea), fixed the seven bugs, and completed the remaining tests. The full suite is 31 tests, all passing.

### What I learned

Code0 was fastest at structure: finding the relevant files, outlining a test suite, and producing a first draft. It was least reliable on exact details such as API names, response shapes and test isolation, and it once reported a task as complete when it was not. Reviewing its plan before approving, and its code before running it, caught every problem above, including one that could have deleted real data.

*Other tools:* <!-- Be honest here: name any other AI assistants you used while building this project, and what for. -->

## Known limitations

- Reopening an incident clears its resolved time, so the "resolved per day" chart counts only incidents that are still resolved.
- Time to resolve is measured from when the incident was reported, not from when the problem started.
- The JWT is stored in `localStorage`, which a cross-site scripting bug could read. An httpOnly cookie would be safer for production.
- There is no rate limiting on login, no password reset and no email verification.
- Users cannot change roles from the UI; the first account is the only admin unless the database is edited.
- No real-time updates: other people's changes appear after a refresh.
- No dark mode.
- Frontend components have no automated tests; the UI was checked manually and with screenshots.
