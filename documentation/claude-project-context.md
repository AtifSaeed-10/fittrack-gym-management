# FitTrack Project Context for Documentation and Presentation

This handoff is intended to give another AI or project writer enough repository-grounded context to prepare project documentation, a presentation, and an ER diagram. Treat it as a description of the checked-in project, not proof that every SQL script has been applied to a particular PostgreSQL instance.

## 1. Project at a glance

**FitTrack – Smart Gym Management & Fitness Analytics System** is a gym-management web application and Advanced Database Management Systems (ADBMS) project. Its current application supports role-based access for administrators, members, and trainers, with PostgreSQL as the system of record.

The project combines:

- A React single-page application for the user interface.
- A FastAPI REST API for authentication, authorization, validation, and business workflows.
- PostgreSQL for application records, relational integrity, reporting SQL, triggers, and stored database objects.

The intended operational problem is replacing fragmented/manual gym records with a central system for member profiles, membership plans, subscriptions, payments, trainer requests, attendance, and fitness information.

Optional AI fitness assistance is a proposal idea only. It is not implemented.

## 2. Architecture and data flow

```mermaid
flowchart LR
    Browser["Browser / React + Vite"]
    Axios["Axios API client<br/>in-memory JWT"]
    API["FastAPI routers<br/>Pydantic validation<br/>role checks"]
    ORM["SQLAlchemy ORM"]
    DB[("PostgreSQL<br/>fittrack_db")]
    SQL["Views, triggers, functions,<br/>procedure, materialized view"]

    Browser --> Axios --> API --> ORM --> DB
    DB --- SQL
```

### Technology

- **Frontend:** React 19, Vite, React Router, Axios, Tailwind CSS, Recharts, and Lucide icons.
- **Backend:** Python, FastAPI, Pydantic Settings, SQLAlchemy 2, psycopg, PyJWT, and `pwdlib`.
- **Database:** PostgreSQL, administered with pgAdmin.
- **Local ports:** Vite defaults to `http://localhost:5173`; FastAPI defaults to `http://localhost:8000`.
- **API documentation:** FastAPI Swagger UI is available at `/docs`.

The frontend sends JSON requests to the API, except login, which submits OAuth2 form-encoded credentials. After login, Axios attaches the JWT as a Bearer token. The API authenticates the token, loads its user from PostgreSQL, checks the user's role, and performs database operations through SQLAlchemy.

## 3. User roles and current workflows

### Administrator

The administrator can:

- View an operational dashboard with total members, active subscriptions, current-month revenue, today's check-ins, recent payment activity, and recent activity.
- Create member accounts and profiles, and update member profile/trainer request fields.
- Create trainer accounts and update trainer profile information.
- Browse and create/update membership plans.
- View subscriptions and create or update them, including reviewing member requests.
- View and create/update payment records.
- View attendance records.

The admin dashboard's revenue and activity summaries are calculated by the frontend from API responses. The database also has reporting views, but the current dashboard does not query those views.

### Member

A person can self-register as a **member**. Registration creates both a `users` row and a linked `members` row. A member can:

- Browse the trainer directory and membership plans.
- Request a trainer.
- Request a membership plan.
- See their own subscription and payment history.
- See trainer-request status.

Member-specific subscription and payment endpoints identify the member from the authenticated user. They do not accept a client-supplied member ID to select another member's records.

### Trainer

A trainer can sign in and view their own trainer profile, including specialization and hire date. Trainers currently do not have API/UI features to manage assigned members or workout plans.

### Account provisioning

- Public registration always creates a member account; it does not allow choosing an administrator or trainer role.
- Administrators can create member and trainer accounts from the admin workspace.
- The repository includes a demo-user password-reset script. It is destructive to the listed users' existing password hashes and must not be used on a shared or production database.
- No administrator self-registration workflow is exposed in the public UI.

## 4. Membership and trainer request rules

### Membership

1. A member selects a plan.
2. The API creates a `subscriptions` row with `status = 'pending'`, a start date of today, and an end date calculated from the plan's `duration_days`.
3. A member cannot create another request while they already have a pending request or active subscription.
4. An administrator reviews the row and changes its status to `active` to approve or `cancelled` to decline.
5. Active subscriptions are limited to one per member by the partial unique index `uq_one_active_subscription_per_member`.

Approving a subscription is **not a payment**. The app has no payment processor or online checkout flow. Administrators manage payment records separately.

### Trainer

1. A member chooses a trainer.
2. The selected trainer ID and `trainer_status = 'pending'` are saved on that member's row.
3. An administrator reviews the request by updating the member's trainer fields. Approval uses `assigned`; decline uses `declined`.
4. A member cannot submit another request while their status is `pending` or `assigned`. A declined member may request again.

This is a current assignment/request state on `members`, not a separate request-history table. There is no trainer appointment booking or capacity/scheduling feature.

## 5. Backend and API surface

All API routes are registered in `backend/app/main.py`. Protected endpoints use JWT authentication and the `require_role` dependency. The important routers and role access are:

| Area | Routes and access |
|---|---|
| Authentication | `POST /auth/login`; `POST /auth/register`; `POST /auth/forgot-password`; `POST /auth/reset-password`; `GET /auth/me`; `GET /auth/admin-check` (admin only) |
| Members | Admin: `GET/POST /members/`, `POST /members/accounts`, `GET/PUT /members/{member_id}`. Member: `GET /members/me`, `POST /members/me/trainer-request` |
| Trainers | Admin: `GET/POST /trainers/`, `POST /trainers/accounts`, `GET/PUT /trainers/{trainer_id}`. Admin/member: `GET /trainers/directory`. Trainer: `GET /trainers/me` |
| Membership plans | Admin/member: `GET /membership-plans/`, `GET /membership-plans/{plan_id}`. Admin: `POST /membership-plans/`, `PUT /membership-plans/{plan_id}` |
| Subscriptions | Admin: `GET/POST /subscriptions/`, `GET/PUT /subscriptions/{subscription_id}`. Member: `GET /subscriptions/mine`, `POST /subscriptions/request` |
| Payments | Admin: `GET/POST /payments/`, `GET/PUT /payments/{payment_id}`. Member: `GET /payments/mine` |
| Attendance | Admin: `GET /attendance/` |

Important backend behavior:

- Passwords are stored as hashes; login issues a signed JWT with a user ID and role claim.
- Password reset uses a hashed one-time passcode, a ten-minute expiry, a 60-second request cooldown, and a five-attempt limit. Email delivery uses SMTP settings.
- Public member registration and admin account creation insert the user and matching profile in the same database transaction.
- The trainer directory returns names and public trainer details without exposing trainer email addresses.
- Subscription request/create/update schemas accept `pending`, `active`, `expired`, and `cancelled`.
- Attendance is read-only through this API.
- There are no workout-plan, exercise, workout-log, progress-record, or materialized-view API routes.

## 6. Frontend

The app renders different workspaces based on the authenticated user's role:

- **Admin:** Overview; Members; Trainers; Membership Plans; Subscriptions; Payments; Attendance.
- **Member:** My dashboard; Trainers; Membership plans; My membership.
- **Trainer:** My profile.

The admin resource screens provide create/update forms and searchable tables for supported resources; there is no delete workflow. The member workspace contains the plan/trainer discovery and membership-request flows. The trainer workspace currently displays profile data only.

The frontend API base URL is configurable through `VITE_API_BASE_URL`; its default is `http://localhost:8000`. The access token is held in JavaScript memory and is not persisted to local or session storage. Consequently, refreshing the browser clears the session and requires signing in again.

Currency is displayed as PKR. This is formatting in the UI and is not a currency-conversion/payment feature.

## 7. Database entities and ER diagram

The repository describes 13 base tables: 12 represented by SQLAlchemy application models plus `payment_audit`, which is created by SQL and has no SQLAlchemy model in the current backend.

The diagram below reflects relationships represented by declared foreign keys. `payment_audit.payment_id` is deliberately shown without a relationship line: the SQL table does not declare a foreign key for it, even though its value identifies the payment whose status changed.

```mermaid
erDiagram
    USERS {
        int user_id PK
        varchar full_name
        varchar email UK
        text password_hash
        varchar role
        text reset_otp "nullable"
        timestamptz otp_expires_at "nullable"
        int otp_attempts
        timestamptz last_otp_requested_at "nullable"
        timestamptz created_at
    }

    MEMBERS {
        int member_id PK
        int user_id FK,UK
        int trainer_id FK "nullable"
        varchar trainer_status
        date date_of_birth "nullable"
        varchar gender "nullable"
        varchar emergency_contact "nullable"
    }

    TRAINERS {
        int trainer_id PK
        int user_id FK,UK
        varchar specialization "nullable"
        date hire_date "nullable"
    }

    MEMBERSHIP_PLANS {
        int plan_id PK
        varchar plan_name
        numeric price
        int duration_days
        text description "nullable"
    }

    SUBSCRIPTIONS {
        int subscription_id PK
        int member_id FK
        int plan_id FK
        date start_date
        date end_date
        varchar status
    }

    PAYMENTS {
        int payment_id PK
        int subscription_id FK
        numeric amount
        varchar payment_method
        varchar payment_status
        timestamptz paid_at "nullable"
    }

    ATTENDANCE {
        int attendance_id PK
        int member_id FK
        timestamptz check_in
        timestamptz check_out "nullable"
    }

    EXERCISES {
        int exercise_id PK
        varchar exercise_name
        varchar muscle_group "nullable"
        varchar difficulty "nullable"
        text instructions "nullable"
    }

    WORKOUT_PLANS {
        int workout_plan_id PK
        int member_id FK
        int trainer_id FK
        varchar plan_name
        date start_date "nullable"
        date end_date "nullable"
        varchar status
    }

    PLAN_EXERCISES {
        int plan_exercise_id PK
        int workout_plan_id FK
        int exercise_id FK
        int sets
        int repetitions
        int rest_seconds "nullable"
        int exercise_order
    }

    WORKOUT_LOGS {
        int log_id PK
        int plan_exercise_id FK
        int completed_sets
        int completed_reps
        numeric weight_used "nullable"
        timestamptz performed_at
    }

    PROGRESS_RECORDS {
        int record_id PK
        int member_id FK
        numeric weight_kg
        numeric body_fat_percentage "nullable"
        numeric muscle_mass_kg "nullable"
        date recorded_at
    }

    PAYMENT_AUDIT {
        int audit_id PK
        int payment_id "no declared FK"
        varchar old_status "nullable"
        varchar new_status "nullable"
        timestamptz changed_at
    }

    USERS ||--o| MEMBERS : "member profile"
    USERS ||--o| TRAINERS : "trainer profile"
    TRAINERS o|--o{ MEMBERS : "optional member trainer"
    MEMBERS ||--o{ SUBSCRIPTIONS : "has"
    MEMBERSHIP_PLANS ||--o{ SUBSCRIPTIONS : "chosen for"
    SUBSCRIPTIONS ||--o{ PAYMENTS : "has"
    MEMBERS ||--o{ ATTENDANCE : "records"
    MEMBERS ||--o{ WORKOUT_PLANS : "receives"
    TRAINERS ||--o{ WORKOUT_PLANS : "creates"
    WORKOUT_PLANS ||--o{ PLAN_EXERCISES : "contains"
    EXERCISES ||--o{ PLAN_EXERCISES : "included in"
    PLAN_EXERCISES ||--o{ WORKOUT_LOGS : "logged as"
    MEMBERS ||--o{ PROGRESS_RECORDS : "records"
```

### Entity notes

- `users` stores login identity and role data. `members` and `trainers` store role-specific profile data; their `user_id` columns are unique.
- The current application expects roles `admin`, `member`, and `trainer`. Role is a string in the ORM, not a database enum.
- `members.trainer_id` is nullable and references a trainer. `trainer_status` is used by the member-request/admin-review workflow.
- `subscriptions` records membership history and references both a member and a plan.
- `payments` records payment details against a subscription. Payment processing is manual; no external payment gateway is integrated.
- `workout_plans`, `plan_exercises`, `workout_logs`, and `progress_records` describe fitness workflows in the database design but are not exposed through current API/UI features.
- `plan_exercises` is the join/association table between workout plans and exercises; it also stores sets, repetitions, rest, and ordering.
- `payment_audit` receives payment status changes via a trigger. Its `payment_id` does not have a declared database foreign key.

## 8. Database engineering objects

The checked-in SQL describes these database features:

- **Reporting views:** `vw_active_members`, `vw_member_subscriptions`, `vw_monthly_revenue`, and `vw_payment_history`.
- **Payment triggers/functions:** reject non-positive payment amounts; fill `paid_at` when a payment becomes `completed` and has no timestamp; write status changes to `payment_audit`.
- **Subscription expiry function:** `expire_subscriptions()` changes past-due active subscriptions to `expired`. It is a callable function, not an automatically scheduled job or trigger.
- **Stored procedure:** `create_subscription_with_payment` validates member, plan, start date, payment method, and positive plan price, then inserts an active subscription and its initial payment within the caller's transaction. The current FastAPI subscription-request workflow does not call this procedure.
- **Materialized view:** `mv_member_progress_trends` computes member weight changes using `LAG()` and includes a unique index used for concurrent refresh. It is not used by the current API/UI.
- **Indexes:** include indexes for subscriptions by member, payments by subscription, attendance by member, workout plans by member/trainer, progress by member, workout logs by plan exercise, and plan exercises by exercise. There is also a partial unique index limiting each member to one active subscription.
- **Restricted DB role:** `database/security/01_fittrack_app_role.sql` grants the application role limited table/column access rather than broad DDL or delete privileges. Migration 10 adds the specific update permission required for trainer-request fields.

The evaluation guide also discusses normalization, transactions, indexes, query plans, triggers, procedures, views, and database security as ADBMS topics. Refer to the SQL scripts and evaluation guide before presenting these as tested demonstrations.

## 9. Migrations, database setup, and known deployment state

Important repository limitation: `database/schema/01_create_tables.sql` is empty. This checkout does not provide a complete base-schema installer. The application assumes an existing `fittrack_db` schema. A fresh installation needs an authorized schema export/backup or a separately prepared base-schema DDL.

Relevant migrations:

1. `database/schema/07_add_otp_columns.sql` adds the OTP/password-reset columns to `users`.
2. `database/schema/10_member_trainer_requests.sql` adds nullable `members.trainer_id`, `members.trainer_status`, grants the application role update permission for those fields, and backfills missing profiles for existing member-role users.
3. `database/schema/11_subscription_request_status.sql` recreates `subscriptions_status_check` so `pending`, `active`, `expired`, and `cancelled` are allowed while retaining existing status values. This addresses the reported PostgreSQL error when inserting a pending request.

The repository contains these scripts, but this handoff cannot confirm whether they have been run against the user's live database. Apply migrations 10 and 11 to the relevant existing database before using trainer requests and membership requests if they have not already been applied. Use an authorized database owner/operator and take an appropriate backup first. Do not treat seed SQL as a migration or rerun it on a populated database.

## 10. Local development and verification

The detailed Windows PowerShell setup is in `README.md`. In brief:

1. Configure PostgreSQL and the application's restricted `fittrack_app` role.
2. Configure `backend/.env` with `DATABASE_URL`, a strong `SECRET_KEY`, and optional SMTP values. Keep environment files private.
3. Install backend requirements and run Uvicorn from the `backend` directory.
4. Configure `frontend/.env` with `VITE_API_BASE_URL`, install frontend dependencies, and run Vite.
5. Use `/health`, `/health/db`, and `/docs` to check the API and database connection.

Useful repository checks are `python -m pytest -q` from `backend`, and `npm run lint` plus `npm run build` from `frontend`. Use a disposable test database for tests that write database records; do not point write tests at a shared/live database.

## 11. Implemented scope versus gaps

### Implemented in the current app

- Admin/member/trainer login and role-specific frontend workspaces.
- Member self-registration and linked member profile creation.
- Admin creation of member and trainer accounts.
- Admin management of member/trainer profiles, plans, subscriptions, and payments.
- Member trainer directory and plan catalog.
- Member trainer requests with administrator review.
- Member pending membership requests with administrator approval/decline.
- Member-scoped subscription/payment history.
- Admin attendance read view.
- PostgreSQL views, triggers/functions, procedure, indexes, and progress materialized view in the checked-in SQL/documented database design.

### Database-only, partial, or not implemented through the app

- Workout plan authoring, exercise assignment, workout logging, and progress recording have database entities but no current API or UI workflows.
- Trainer UI shows only the trainer profile; trainer tools for working with members are not implemented.
- Attendance has no API/UI check-in or check-out creation flow.
- Membership approval does not charge a payment; payment entry is separate and manual.
- No payment-provider integration, appointment booking, trainer schedule, notifications, or AI fitness assistant is implemented.
- Trainer request state is stored on the member row; there is no request history/audit table for trainer assignments.
- JWT persistence is intentionally limited to in-memory state, so refresh requires login.
- `PaymentAudit` and the reporting views/materialized view are not mapped/exposed as API resources.
- The base-schema SQL installer is missing from this checkout.

Keep these categories separate in any generated report or slides. In particular, do not claim that every database capability is available in the frontend.

## 12. Suggested documentation and presentation outputs

Use the project context above to prepare:

1. **Formal project documentation:** problem statement, objectives, scope, user roles, functional requirements, architecture, API summary, database design, constraints, security, testing, deployment, limitations, and future work.
2. **ADBMS/database chapter:** relational model, ER diagram, normalization and functional dependencies (derive these from the actual schema rather than inventing them), constraints, indexes, transaction examples, trigger/function behavior, stored procedure, views, materialized view, and role-based database grants.
3. **Presentation:** problem/motivation; solution and architecture; role-specific user journeys; ERD; important database engineering features; live app capabilities; limitations; conclusion/future work.
4. **ER diagram:** use the diagram in this document as the current relationship baseline. Preserve the distinction between declared foreign keys and the logical but unenforced `payment_audit.payment_id`.

### Prompt to reuse with Claude

> Use `documentation/claude-project-context.md` and the linked source files in this repository as the evidence base for FitTrack documentation, a presentation, and an ER diagram. Clearly distinguish working frontend/backend workflows from database-only features and future work. Do not invent payment integration, trainer scheduling, workout APIs, live database migration state, or unverified deployment behavior. If a source file conflicts with this handoff, inspect the source and explain the discrepancy. Preserve the `payment_audit.payment_id` caveat and the missing base-table DDL installer. Produce polished, technically accurate deliverables and flag assumptions that require confirmation.

## 13. Source files to consult

- `README.md` — setup, API overview, migration notes, testing, project summary.
- `backend/app/main.py` — API application configuration and router registration.
- `backend/app/routers/` — implemented authentication and resource workflows.
- `backend/app/models/models.py` — SQLAlchemy table mappings.
- `backend/app/schemas/` — API validation and response models.
- `backend/app/utils/dependencies.py` and `backend/app/utils/security.py` — JWT and role enforcement.
- `frontend/src/App.jsx`, `frontend/src/config/navigation.js`, and `frontend/src/pages/` — role-specific frontend routes and screens.
- `database/schema/` — checked-in schema migrations, trigger/function SQL, views, procedure, and materialized view.
- `database/security/01_fittrack_app_role.sql` — restricted DB grants.
- `database/queries/` — index, transaction, and database-feature verification examples.
- `database/seeds/02_insert_sample_data.sql` — sample relational data; not an upgrade script.
- `documentation/relational-schema.md` and `documentation/project-evaluation-guide.md` — existing database/evaluation notes. The relational-schema document predates the trainer-request and subscription-status migrations, so consult this handoff and current migration/ORM files for those changes.
