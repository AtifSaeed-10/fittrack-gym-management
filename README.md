# FitTrack – Smart Gym Management & Fitness Analytics System

FitTrack is a gym-management web application for handling member and trainer records, membership plans, subscriptions, payments, attendance, and fitness progress. It combines a React dashboard, a FastAPI service, and a PostgreSQL database for an Advanced Database Management Systems (ADBMS) semester project.

> **Project note:** This README describes the current repository and its setup. Optional AI-based fitness assistance is a proposal idea, not an implemented feature.

## Project team

| Student | Registration number | Role |
|---|---|---|
| Atif Saeed | 23-ARID-639 | Group leader; database design, schema, and project integration |
| M Talha | 24-ARID-971 | Database implementation; application development, testing, and documentation |

## Features

- Admin authentication using password hashes and JWT bearer tokens.
- Admin-protected API access to members, trainers, membership plans, subscriptions, payments, and attendance.
- React dashboard and resource pages that retrieve data from the FastAPI API.
- PostgreSQL constraints, indexes, reporting views, payment triggers, and trigger functions.
- A subscription-and-payment procedure and a member progress materialized view.
- SQL examples for transactions, indexes, reporting queries, and feature verification.

The dashboard's resource pages are for viewing data; management forms are not implemented. Attendance is currently read-only through the API.

## Architecture

```text
React + Vite
  └── Axios requests with JWT bearer token
      └── FastAPI routers and Pydantic schemas
          └── SQLAlchemy + psycopg
              └── PostgreSQL database: fittrack_db
```

- **Frontend:** React, Vite, React Router, Axios, Tailwind CSS, Recharts, and Lucide icons.
- **Backend:** Python, FastAPI, Pydantic Settings, SQLAlchemy, psycopg, and JWT authentication.
- **Database:** PostgreSQL, administered with pgAdmin.

The frontend defaults to `http://localhost:8000` for the API. FastAPI's default CORS configuration allows the Vite development origin on port `5173`.

## Database

The database has 13 base tables: the 12 application entities (`users`, `members`, `trainers`, `membership_plans`, `subscriptions`, `payments`, `attendance`, `exercises`, `workout_plans`, `plan_exercises`, `workout_logs`, and `progress_records`) plus `payment_audit`.

The current PostgreSQL installation also contains four reporting views, payment triggers and functions, the `create_subscription_with_payment` procedure, and `mv_member_progress_trends` with a unique index. See the [relational schema documentation](./documentation/relational-schema.md) for entities and relationships.

### SQL files

| Path | Purpose |
|---|---|
| `database/schema/05_triggers_functions.sql` | Payment-related functions and triggers |
| `database/schema/06_views.sql` | Reporting views |
| `database/schema/07_add_otp_columns.sql` | Authentication password-reset fields |
| `database/schema/08_subscription_payment_procedure.sql` | Creates subscription and initial payment in the caller's transaction |
| `database/schema/09_member_progress_materialized_view.sql` | Creates and refreshes the progress-trend materialized view |
| `database/queries/03_basic_queries.sql` | Example SQL queries |
| `database/queries/04_indexes.sql` | Index definitions |
| `database/queries/07_transactions.sql` | Commit, savepoint, and rollback demonstration |
| `database/queries/08_verify_adbms_features.sql` | Read-only object and permission checks |
| `database/security/01_fittrack_app_role.sql` | Restricted application-role grants |
| `database/seeds/02_insert_sample_data.sql` | Sample data for a new, empty database |

**Important:** `database/schema/01_create_tables.sql` is currently empty. This checkout does not contain a complete base-table DDL installer. The application expects the existing `fittrack_db` schema; for a fresh database, use an authorized schema export or backup rather than assuming that file creates the tables.

Do not rerun the sample-data seed against an existing database; it is not an upgrade script. `backend/scripts/seed_users.py` resets the passwords for its listed demo users, so do not run it against a shared or production database.

## Run locally (Windows PowerShell)

### 1. Configure and start FastAPI

Prerequisites: PostgreSQL with the project database and restricted `fittrack_app` role, plus Python.

```powershell
Set-Location C:\Projects\fittrack-gym-management\backend
py -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `backend\.env` locally. Set `DATABASE_URL` to the existing database using the `fittrack_app` account, and set a strong random `SECRET_KEY`. Keep `.env` private; it is excluded by `backend\.gitignore`. Do not run FastAPI as the PostgreSQL `postgres` superuser.

```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Useful backend URLs:

- Health: `http://127.0.0.1:8000/health`
- Database health: `http://127.0.0.1:8000/health/db`
- Interactive API documentation: `http://127.0.0.1:8000/docs`

### 2. Start the React frontend

In a second terminal:

```powershell
Set-Location C:\Projects\fittrack-gym-management\frontend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm ci
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173`. If FastAPI is running on a different URL, update `VITE_API_BASE_URL` in `frontend\.env` and add the frontend origin to `FITTRACK_CORS_ORIGINS` in the backend environment.

## API overview

All resource endpoints below require an administrator bearer token unless otherwise noted.

| Resource | Endpoints |
|---|---|
| Authentication | `POST /auth/login`, `POST /auth/register`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me`, `GET /auth/admin-check` |
| Members | `GET/POST /members/`, `GET/PUT /members/{member_id}` |
| Trainers | `GET/POST /trainers/`, `GET/PUT /trainers/{trainer_id}` |
| Membership plans | `GET/POST /membership-plans/`, `GET/PUT /membership-plans/{plan_id}` |
| Subscriptions | `GET/POST /subscriptions/`, `GET/PUT /subscriptions/{subscription_id}` |
| Payments | `GET/POST /payments/`, `GET/PUT /payments/{payment_id}` |
| Attendance | `GET /attendance/` |

The React app keeps its access token in memory; refreshing the page requires signing in again.

## Testing and quality checks

Run backend tests from `backend`:

```powershell
.\venv\Scripts\Activate.ps1
python -m pytest -q
```

Run frontend checks from `frontend`:

```powershell
npm run lint
npm run build
```

Use a **disposable test database**, not the live `fittrack_db`, for tests that exercise database writes. The OTP/authentication tests can update user records.

## Proposal summary

The project is intended to reduce manual gym record-keeping and improve access to accurate member and operational data. Its planned database concepts include normalization, constraints, transactions, stored procedures, triggers, views, materialized views, indexing, joins, window functions, query-plan analysis, and database security. The estimated project schedule is three weeks: design (4 days), database implementation (7 days), application integration (6 days), and testing/documentation (4 days).
