# Backend Setup

Express + Prisma backend for the Intelligent Employee Wellbeing Management System.

## 1. Configure environment

Local development can now start without a populated `backend/.env` file.

Development defaults:

- `PORT=4000`
- `ENV=development`
- `DATABASE_URL=file:./dev.db`
- `JWT_SECRET=development-only-jwt-secret-change-me`
- `FRONTEND_URL=http://localhost:5173`

If you want to override them:

1. Copy `backend/.env.example` to `backend/.env`
2. Set any values you want to replace

Optional but recommended in development:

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

Production should always supply secure explicit values before startup or seeding.

Never commit real credentials, `dev-login-credentials.txt`, or your populated `.env` file.

## 2. Install dependencies

From the repo root:

```bash
npm --prefix backend install
```

If you want DeepFace media analysis locally, install Python dependencies too:

```bash
pip install -r backend/python/requirements.txt
```

## 3. Run migrations

```bash
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:migrate
```

## 4. Seed the demo accounts

Create or verify the demo accounts:

```bash
npm --prefix backend run seed
```

If the credentials file is missing, stale, or you want fresh development passwords:

```bash
npm --prefix backend run seed:regenerate
```

In development, the seed flow writes `dev-login-credentials.txt` to the repo root. That file is the local source of truth for the generated admin and employee passwords.

The file includes:

- frontend URL
- backend URL
- employee login URL
- admin login URL
- seeded admin credentials
- seeded employee credentials
- exact local access steps for both roles

## 5. Start the server

```bash
npm --prefix backend run dev
```

Local backend URL:

- `http://localhost:4000`

Health check:

- `GET /health`

## Development-only seed endpoint

When `ENV=development`, the backend exposes:

```bash
POST /dev/seed
POST /dev/seed/regenerate
```

Requirements:

- `DEV_SEED_TOKEN` must be set
- send the token in the `x-dev-seed-token` header
- neither endpoint returns passwords in the API response

If `ENV` is not `development`, the route is not mounted and returns `404`.

## Auth and access rules

- employee logins can access the wellbeing overview, history, recommendations, and check-in routes
- admin logins can access the admin analytics routes
- admin accounts are blocked from employee-only wellbeing endpoints
- employee accounts are blocked from admin-only analytics endpoints

## Security notes

- Development passwords come from environment variables when supplied, or from secure local generation when running in `ENV=development`.
- Passwords are hashed with the same logic used by registration and login.
- Passwords are never returned from public API endpoints and are not logged by the normal app runtime.
- Do not commit real seed credentials, production secrets, populated `.env` files, or `dev-login-credentials.txt`.
