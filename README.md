# IncidentTracker

A MERN application that helps small engineering and DevOps teams record production incidents, assign an owner, follow each incident from report to resolution, and see how quickly the team resolves problems.

> Status: in development. Sections marked *TODO* are filled in as features land.

## Problem

Small teams often track outages in chat threads or spreadsheets. Ownership is unclear, the history of what was tried is lost, and nobody can say how long incidents take to fix. IncidentTracker keeps one record per incident with a severity, an owner, a status and a timeline.

## Features

- Register and log in with JWT authentication; passwords hashed with bcrypt
- Roles: the first account becomes **admin**, later accounts are **engineers**
- Services (the systems the team runs): admins create, edit and delete them
- Incidents with severity P1–P4, an assignee and a status: `open → investigating → resolved` (resolved incidents can be reopened)
- An automatic timeline per incident: creation, status changes, reassignment and comments
- Filtering by status, severity, service and assignee, full-text search and pagination
- Validation on both client (Zod) and server (express-validator, Mongoose), with one consistent error format
- Dashboard: active, critical, unassigned and assigned-to-you counts, average time to resolve, reported vs resolved per day (14 days), active incidents by severity, busiest services, time to resolve by severity, and recent activity. Every tile and severity/service bar opens the matching filtered list. Statistics come from one MongoDB aggregation using `$facet`; daily buckets use the browser time zone
- Charts use a colour-blind-checked palette, a legend, hover tooltips and a "View as table" option, so colour never carries meaning alone
- Seed script with demo users, services and 30 back-dated incidents
- *TODO:* tests, screenshots

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS, Axios, React Hook Form + Zod, Recharts |
| Backend | Node.js, Express 5, Mongoose, JWT, bcryptjs, express-validator, Helmet, CORS, Morgan |
| Database | MongoDB |
| Testing | Jest, Supertest, mongodb-memory-server |

## Architecture

```
client/  React SPA ── /api (Vite proxy in dev) ──▶  server/  Express REST API ──▶ MongoDB
```

```
server/src/
  config/        environment loading, database connection
  models/        Mongoose schemas: User, Service, Incident (with embedded timeline)
  validators/    express-validator rules per route
  middleware/    auth (protect, authorize), validate, error handler
  controllers/   request handlers
  routes/        URL → middleware → controller
  app.js         Express app (no listen, so tests can import it)
  server.js      connects to MongoDB and starts listening

client/src/
  api/           Axios instance (token + error handling) and endpoint functions
  context/       AuthContext: current user, login, register, logout
  components/    Layout, ProtectedRoute, FormField, Spinner
  pages/         Login, Register, Dashboard, Incidents, IncidentDetail, Services
```

**Request flow:** route → validation rules → `validate` → `protect` / `authorize` → controller → model. Any thrown error reaches `errorHandler`, which returns `{ success: false, message, details? }`.

## API

All routes except register, login and health need `Authorization: Bearer <token>`.

| Method | Route | Who | Purpose |
|---|---|---|---|
| GET | `/api/health` | anyone | Health check |
| POST | `/api/auth/register` | anyone | Create account |
| POST | `/api/auth/login` | anyone | Get a token |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/users` | user | Users, for assignee dropdowns |
| GET / POST | `/api/services` | user / admin | List / create services |
| GET / PATCH / DELETE | `/api/services/:id` | user / admin / admin | Read / update / delete (blocked while incidents reference it) |
| GET | `/api/stats/overview?tz=<IANA zone>` | user | Dashboard statistics |
| GET / POST | `/api/incidents` | user | List (filters: `status` (`open`, `investigating`, `resolved`, or `active` = not resolved), `severity`, `service`, `assignee=me\|none\|<id>`, `q`, `page`, `limit`) / create |
| GET / PATCH / DELETE | `/api/incidents/:id` | user / user / admin | Read / edit details / delete |
| PATCH | `/api/incidents/:id/status` | user | Change status `{ status, note? }`, enforcing allowed transitions |
| POST | `/api/incidents/:id/comments` | user | Add a comment to the timeline |

## Setup

Requirements: Node.js 20+, and MongoDB running locally or a MongoDB Atlas connection string.

```bash
git clone <repo-url>
cd <repo>
cp .env.example .env          # then set MONGODB_URI and JWT_SECRET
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

Optional demo data (adds data, never deletes; safe to run twice):

```bash
cd server && npm run seed     # logins: priya@demo.local, arjun@demo.local, sara@demo.local / password123
```

## Testing

*TODO*

## Screenshots

*TODO*

## AI development experience: Code0

*TODO: 3–5 tasks where Code0 was used, how it helped, what was verified independently, and the outcome.*

## Known limitations

- Reopening an incident clears its resolved time, so the "resolved per day" chart counts only incidents that are still resolved.
- Time to resolve is measured from when the incident was reported, not from when the problem started.
- No dark mode yet.
- *TODO*
