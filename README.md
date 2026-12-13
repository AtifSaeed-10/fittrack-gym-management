# FitTrack – Smart Gym Management & Fitness Analytics System

FitTrack is a gym-management web application for handling member and trainer records, membership plans, subscriptions, payments, attendance, and fitness progress. It combines a React dashboard, a FastAPI service, and a PostgreSQL database for an Advanced Database Management Systems (ADBMS) semester project.

> **Project note:** This README describes the current repository and its setup. Optional AI-based fitness assistance is a proposal idea, not an implemented feature.

## Project team

| Student | Registration number | Role |
|---|---|---|
| Atif Saeed | 23-ARID-639 | Group leader; database design, schema, and project integration |
| M Talha | 24-ARID-971 | Database implementation; application development, testing, and documentation |

## Features

- Role-aware authentication for administrators, members, and trainers using password hashes and JWT bearer tokens.
- An admin dashboard for gym-wide metrics and create/update workflows for members, trainers, plans, subscriptions, and payments.
- A member workspace for trainer and plan discovery, membership requests, and personal subscription/payment history.
- A trainer profile workspace.
- PostgreSQL-backed React pages that retrieve and update data through the FastAPI API.
- PostgreSQL constraints, indexes, reporting views, payment triggers, and trigger functions.
- A subscription-and-payment procedure and a member progress materialized view.
- SQL examples for transactions, indexes, reporting queries, and feature verification.

Attendance is currently read-only. Membership requests are recorded as pending for administrator review; the app does not process payments or assign trainers/workout plans.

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
| `database/schema/10_member_trainer_requests.sql` | Adds nullable trainer request/assignment fields to existing members |
| `database/schema/11_subscription_request_status.sql` | Allows pending membership requests and admin decisions while retaining existing status values |
| `database/queries/03_basic_queries.sql` | Example SQL queries |
| `database/queries/04_indexes.sql` | Index definitions |
| `database/queries/07_transactions.sql` | Commit, savepoint, and rollback demonstration |
| `database/queries/08_verify_adbms_features.sql` | Read-only object and permission checks |
| `database/security/01_fittrack_app_role.sql` | Restricted application-role grants |
| `database/seeds/02_insert_sample_data.sql` | Sample data for a new, empty database |

**Important:** `database/schema/01_create_tables.sql` is currently empty. This checkout does not contain a complete base-table DDL installer. The application expects the existing `fittrack_db` schema; for a fresh database, use an authorized schema export or backup rather than assuming that file creates the tables.

Apply `10_member_trainer_requests.sql` to the existing database before using trainer requests or the updated member endpoints. It adds nullable/defaulted columns, preserves existing member rows, and creates profiles for any pre-existing member accounts that were registered without one. Apply `11_subscription_request_status.sql` before members submit membership requests; it preserves existing subscription statuses and adds the pending/approval states.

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

Access is role-scoped. The resources below require an administrator token unless a member-facing route is explicitly listed.

| Resource | Endpoints |
|---|---|
| Authentication | `POST /auth/login`, `POST /auth/register` (creates a member account/profile), password reset routes, `GET /auth/me`, `GET /auth/admin-check` |
| Members | Admin: `GET/POST /members/`, `POST /members/accounts`, `GET/PUT /members/{member_id}`. Member: `GET /members/me`, `POST /members/me/trainer-request` |
| Trainers | Admin: `GET/POST /trainers/`, `POST /trainers/accounts`, `GET/PUT /trainers/{trainer_id}`. Member: `GET /trainers/directory`. Trainer: `GET /trainers/me` |
| Membership plans | Member/admin: `GET /membership-plans/`, `GET /membership-plans/{plan_id}`. Admin: `POST/PUT` |
| Subscriptions | Admin: `GET/POST /subscriptions/`, `GET/PUT /subscriptions/{subscription_id}`. Member: `GET /subscriptions/mine`, `POST /subscriptions/request` |
| Payments | Admin: `GET/POST /payments/`, `GET/PUT /payments/{payment_id}`. Member: `GET /payments/mine` |
| Attendance | Admin: `GET /attendance/` |

Member subscription and trainer requests are stored with `pending` status. Administrators review them; payment processing and trainer appointment booking are not integrated.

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
