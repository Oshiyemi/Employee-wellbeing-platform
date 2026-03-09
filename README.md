# Intelligent Employee Wellbeing Management System

Production-oriented MVP monorepo with:

- `backend`: Express, Prisma, JWT auth, wellbeing scoring, recommendation generation, analytics, secure development seed accounts, and a Python DeepFace bridge.
- `frontend`: React, Vite, Tailwind CSS, Framer Motion, responsive dashboards, and development-only login hints.

## Workspace structure

- `backend/`
- `frontend/`
- `Makefile`

## Local development

### 1. Install dependencies

From the repo root:

- `npm install`
- `npm --prefix backend install`
- `npm --prefix frontend install`

### 2. Configure environment

Local development now works without a populated `backend/.env` file.

- Backend development defaults:
  - `DATABASE_URL=file:./dev.db`
  - `JWT_SECRET=development-only-jwt-secret-change-me`
  - `FRONTEND_URL=http://localhost:5173`
- Optional overrides:
  - copy `backend/.env.example` to `backend/.env`
  - copy `frontend/.env.example` to `frontend/.env`

Production should still provide explicit secure environment variables.

### 3. Prepare the database

- `npm --prefix backend run prisma:generate`
- `npm --prefix backend run prisma:migrate`

### 4. Seed the default accounts

- `npm run seed`
- or `make seed`

If you want fresh local demo passwords:

- `npm run seed:regenerate`
- or `make seed-regenerate`

In development, the seed flow creates or refreshes:

- `dev-login-credentials.txt` in the repo root

That file includes:

- timestamp
- frontend URL
- backend URL
- employee login URL
- admin login URL
- seeded admin credentials
- seeded employee credentials
- exact login steps for both roles

`dev-login-credentials.txt` is gitignored and must stay local-only.

### 5. Start the backend

- `npm run dev:backend`

Backend local URL:

- `http://localhost:4000`

Health check:

- `http://localhost:4000/health`

### 6. Start the frontend

- `npm run dev:frontend`

Frontend local URL:

- `http://localhost:5173`

## Accessing the app

Employee login page:

- `http://localhost:5173/login`

Admin login page:

- `http://localhost:5173/admin-login`

Use the matching credentials written to `dev-login-credentials.txt`:

- `ADMIN ACCOUNT` is for `http://localhost:5173/admin-login`
- `EMPLOYEE ACCOUNT` is for `http://localhost:5173/login`

Expected behavior:

- admin accounts are redirected to the admin dashboard
- employee accounts are redirected to the employee dashboard
- admins cannot access employee-only wellbeing endpoints
- employees cannot access admin-only analytics endpoints

## DeepFace support

If you want local media analysis with DeepFace:

- `pip install -r backend/python/requirements.txt`

If Python or DeepFace dependencies are unavailable, check-ins still succeed and the backend falls back gracefully.

## Security notes

- `dev-login-credentials.txt` is for local development only.
- Do not commit `dev-login-credentials.txt`, populated `.env` files, or real credentials.
- Passwords are never rendered in the frontend UI.
- Passwords are never returned by public auth, wellbeing, or analytics API responses.
- Production should use explicit secure environment variables rather than generated development defaults.
