# Thrive HQ

Employee Wellbeing Intelligence Platform

Thrive HQ is a multi-tenant internal SaaS platform for workforce wellbeing intelligence. Companies use it to run structured employee check-ins, monitor wellbeing trends over time, identify burnout risk earlier, manage employee access centrally, and review actionable analytics without exposing data across tenants.

## What it does

- Structured employee check-ins with wellbeing scoring and burnout risk classification
- Multi-tenant company isolation across users, history, analytics, notifications, and audit logs
- Admin-controlled employee lifecycle management
- Employee dashboards with personal history, recommendations, and reminders
- Admin dashboards with company analytics, recent activity, alerts, search, and drill-down history
- Guest admin and guest employee demos with 7-day expiration and anti-abuse checks
- Background job processing for analytics aggregation, notifications, demo expiry, and optional experimental emotion analysis
- OpenAPI documentation served from the backend

Optional experimental emotion analysis is supported as a secondary signal only. It is not the primary product feature.

## Architecture

### Frontend

- React 19
- Vite
- Tailwind CSS
- Framer Motion
- React Query

The frontend is organized around a public landing page, role-specific login, and a protected app shell with separate admin and employee flows.

### Backend

- Express
- Prisma
- SQLite for local development
- JWT authentication
- Zod validation

The backend exposes role-scoped routes:

- `/api/auth`
- `/api/demo`
- `/api/employee`
- `/api/admin`
- `/api/notifications`
- `/api/docs`

### Background processing

Heavy or non-critical work is pushed into an asynchronous background job system backed by the database queue:

- analytics aggregation
- notification evaluation
- demo expiry enforcement
- optional experimental emotion analysis

This keeps the request-response path fast without requiring deployment-specific infrastructure in this repository.

## Multi-tenant design

Each company is isolated by `companyId`.

- Admins only see employees, history, analytics, logs, and notifications for their own company.
- Employees only see their own personal data.
- Admin employee management actions are scoped to the admin's company.
- Wellbeing entries, notifications, audit logs, analytics snapshots, and demo access records are all company-aware.

## Admin workflow

1. Sign in through `/admin-login`
2. Open the admin overview dashboard
3. Review company metrics, high-risk employees, alerts, and recent check-ins
4. Use Employee Management to:
   - create employee accounts
   - edit employee profile data
   - reset employee passwords
   - deactivate employees
   - open full employee history
5. Use the Audit Trail page to review important actions and traceability events

## Employee workflow

1. Sign in through `/login`
2. Open the employee dashboard
3. Review latest wellbeing result, personal analytics, recommendations, and reminders
4. Submit new check-ins with:
   - stress level
   - mood level
   - workload level
   - sleep hours
   - work-life balance rating
   - job satisfaction
   - support needed
   - optional notes
5. Review the full personal history page

## Guest demo access

Thrive HQ includes:

- Guest Admin
- Guest Employee

Demo characteristics:

- lasts 7 days
- persists for that duration
- expires automatically afterward
- is protected with browser token, device fingerprint, and IP association checks

The frontend can launch demo sessions from the landing page or login pages.

## Audit log and notification system

Important actions are recorded in `audit_logs`, including events such as:

- employee created
- employee updated
- employee deactivated
- password reset
- employee check-in submitted
- analytics viewed

Notifications are generated for cases such as:

- high burnout risk
- repeated high stress

Admin notifications appear in the workspace shell and dashboard. Employee notifications are also supported.

## API documentation

OpenAPI JSON:

- `http://localhost:4000/api/openapi.json`

Swagger UI:

- `http://localhost:4000/api/docs`

Key documented areas include:

- authentication
- demo access
- employee check-ins
- employee history/dashboard
- admin analytics
- employee management

## Local development

This repository is configured for `pnpm`.

### 1. Install dependencies

From the repo root:

- `pnpm install`

### 2. Prepare the backend environment

Local development works without a populated `backend/.env` file.

Default development values:

- `DATABASE_URL=file:./dev.db`
- `JWT_SECRET=development-only-jwt-secret-change-me`
- `FRONTEND_URL=http://localhost:5173,http://localhost:5174`

Optional overrides:

- copy `backend/.env.example` to `backend/.env`
- copy `frontend/.env.example` to `frontend/.env`

### 3. Prepare Prisma

- `pnpm run prisma:generate`
- `pnpm run prisma:migrate`

### 4. Seed default local accounts

- `pnpm run seed`

To regenerate fresh local passwords:

- `pnpm run seed:regenerate`

This creates `dev-login-credentials.txt` in the repo root.

The file includes:

- timestamp
- frontend URL
- backend URL
- employee login route
- admin login route
- seeded admin credentials
- seeded employee credentials
- exact access steps
- API docs URL

`dev-login-credentials.txt` is gitignored and must remain local-only.

### 5. Start the backend

- `pnpm run dev:backend`

Backend URLs:

- `http://localhost:4000`
- `http://localhost:4000/health`
- `http://localhost:4000/api/docs`

### 6. Start the frontend

- `pnpm run dev:frontend`

Frontend URL:

- Use the origin printed by Vite, typically `http://localhost:5173` or `http://localhost:5174`

## Accessing the app

Employee login:

- `<vite-origin>/login`

Admin login:

- `<vite-origin>/admin-login`

Use the credentials written to `dev-login-credentials.txt`.

- `ADMIN ACCOUNT` belongs to the admin login page
- `EMPLOYEE ACCOUNT` belongs to the employee login page

Expected behavior:

- admin users land on the admin workspace
- employee users land on the employee workspace
- admins cannot access employee-only routes
- employees cannot access admin-only routes

## Tests

Backend tests:

- `pnpm run test:backend`

Current minimal coverage includes:

- authentication for seeded accounts
- admin/employee route protection
- wellbeing scoring behavior

## Optional experimental media analysis

If you want local DeepFace support:

- `pip install -r backend/python/requirements.txt`

If Python or DeepFace is unavailable, check-ins still succeed and the platform falls back gracefully.

## Security notes

- `dev-login-credentials.txt` is for local development only
- do not commit `dev-login-credentials.txt`
- passwords are not exposed in frontend UI
- passwords are not returned in public API responses
- employees do not self-register
- development credential generation is development-only
- production should use explicit secure environment variables
