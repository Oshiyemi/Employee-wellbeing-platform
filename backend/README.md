# Thrive HQ Backend

Express + Prisma backend for Thrive HQ, the Employee Wellbeing Intelligence Platform.

## Local setup

This package is intended to be managed through the root `pnpm` workspace.

### 1. Install dependencies

```bash
pnpm install
```

Optional experimental DeepFace support:

```bash
pip install -r backend/python/requirements.txt
```

### 2. Environment

Local development can run without a populated `backend/.env` file.

Development defaults:

- `PORT=4000`
- `ENV=development`
- `DATABASE_URL=file:./dev.db`
- `JWT_SECRET=development-only-jwt-secret-change-me`
- `FRONTEND_URL=http://localhost:5173,http://localhost:5174`

Optional overrides:

- copy `backend/.env.example` to `backend/.env`
- set explicit values as needed

Useful optional development variables:

- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_FULL_NAME`
- `EMPLOYEE_EMAIL`
- `EMPLOYEE_PASSWORD`
- `EMPLOYEE_FULL_NAME`
- `DEV_SEED_TOKEN`
- `PYTHON_BIN`
- `DEEPFACE_SAMPLE_FPS`
- `DEEPFACE_MAX_FRAMES`
- `DEMO_ACCESS_DAYS`
- `BACKGROUND_JOB_POLL_MS`

## Prisma

```bash
pnpm run prisma:generate
pnpm run prisma:migrate
```

## Seed local accounts

```bash
pnpm run seed
```

To regenerate fresh local passwords:

```bash
pnpm run seed:regenerate
```

In development, the seed flow writes `dev-login-credentials.txt` to the repo root.

That file includes:

- admin credentials
- employee credentials
- frontend and backend URLs
- admin and employee login routes
- API docs URL
- exact access steps

`dev-login-credentials.txt` is local-only and must not be committed.

## Start the backend

```bash
pnpm run dev:backend
```

Important URLs:

- `http://localhost:4000`
- `http://localhost:4000/health`
- `http://localhost:4000/api/docs`
- `http://localhost:4000/api/openapi.json`

## Main capabilities

- JWT authentication
- multi-tenant company isolation
- employee wellbeing check-ins
- admin analytics
- employee management
- notifications
- audit logs
- demo access
- database-backed background job processing

## Development-only seed endpoints

When `ENV=development`, the backend exposes:

- `POST /dev/seed`
- `POST /dev/seed/regenerate`

Requirements:

- `DEV_SEED_TOKEN` must be set
- send it in `x-dev-seed-token`
- passwords are never returned in API responses

## Security notes

- passwords are hashed before storage
- passwords are not returned by auth, admin, or employee APIs
- admins and employees are restricted to role-appropriate routes
- company data is scoped by `companyId`
- do not commit populated `.env` files, real secrets, or `dev-login-credentials.txt`
