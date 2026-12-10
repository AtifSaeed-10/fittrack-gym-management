# FitTrack Project Evaluation Guide

**Smart Gym Management & Fitness Analytics System**  
Advanced Database Management Systems (ADBMS) - BS Computer Science  
Prepared for project evaluation; December 2026

> This guide is a viva and demonstration aid based on the checked-in project and the verified database state. It contains no passwords, password hashes, JWT secrets, or database connection strings.

## 1. One-minute project explanation

FitTrack is a gym-management web application built around a PostgreSQL relational database. It stores users and their member or trainer profiles, membership plans, subscriptions, payments, attendance, workout plans, exercises, workout logs, and progress history. A React dashboard sends requests through Axios to a FastAPI backend. FastAPI authenticates users with password hashes and JWTs, applies admin authorization to management resources, and uses SQLAlchemy with the restricted `fittrack_app` PostgreSQL role. The database is the main academic focus: it demonstrates relational constraints, indexes, views, triggers, a stored procedure, transactions, a materialized view, joins, and a `LAG()` window function.

## 2. Project facts to memorize

| Topic | FitTrack answer |
|---|---|
| Database | PostgreSQL, database name `fittrack_db` |
| Backend | Python, FastAPI, SQLAlchemy, psycopg |
| Frontend | React, Vite, React Router, Axios |
| Base tables | 13: 12 application tables plus `payment_audit` |
| Reporting views | `vw_active_members`, `vw_member_subscriptions`, `vw_monthly_revenue`, `vw_payment_history` |
| Payment triggers | `trg_validate_payment_amount`, `trg_set_payment_timestamp`, `trg_payment_status_audit` |
| Stored procedure | `public.create_subscription_with_payment` |
| Materialized view | `public.mv_member_progress_trends` |
| Trend calculation | `LAG(weight_kg) OVER (PARTITION BY member_id ORDER BY recorded_at, record_id)` |
| Runtime database role | `fittrack_app`; not the `postgres` superuser |
| Authentication | Password hashing and JWT bearer tokens |
| Current UI limitation | Dashboard/resource pages read API data; management forms are not implemented. Attendance API is read-only. |

## 3. Architecture and request flow

```text
Browser (React/Vite)
  -> Axios request to FastAPI
  -> JWT bearer token in Authorization header for protected requests
  -> FastAPI router and Pydantic validation
  -> SQLAlchemy session
  -> PostgreSQL using fittrack_app
  -> JSON response to React
```

### Login flow

1. The React login form sends the email and password as an OAuth2 form request to `POST /auth/login`.
2. FastAPI finds the user by email and verifies the supplied password against the stored password hash. The plaintext password is not stored.
3. If valid, FastAPI returns a signed JWT containing the user identifier and role.
4. React stores the token in memory, then calls `GET /auth/me`. The request interceptor attaches `Authorization: Bearer <token>` to later requests.
5. FastAPI validates the token signature and expiry, retrieves the user, and checks their role. Protected resource routers require the `admin` role.
6. SQLAlchemy runs the operation with a database session. The session is closed after the request; write handlers commit or roll back as appropriate.
7. Logout clears the in-memory token and user state. Reloading the page requires signing in again.

**Important distinction:** JWT authorization is application authorization. PostgreSQL role grants separately limit what the application process can do in the database.

## 4. Data model and relationships

| Table | Primary key | Main foreign keys / purpose |
|---|---|---|
| `users` | `user_id` | Login identity, unique email, password hash, role |
| `members` | `member_id` | `user_id` references `users`; member profile |
| `trainers` | `trainer_id` | `user_id` references `users`; trainer profile |
| `membership_plans` | `plan_id` | Plan name, price, duration, description |
| `subscriptions` | `subscription_id` | References `members` and `membership_plans`; membership period/status |
| `payments` | `payment_id` | References `subscriptions`; amount, method, status, paid time |
| `attendance` | `attendance_id` | References `members`; check-in/check-out timestamps |
| `exercises` | `exercise_id` | Exercise catalogue |
| `workout_plans` | `workout_plan_id` | References `members` and `trainers`; assigned workout |
| `plan_exercises` | `plan_exercise_id` | References workout plans and exercises; resolves their many-to-many relationship |
| `workout_logs` | `log_id` | References `plan_exercises`; completed sets/reps and weight |
| `progress_records` | `record_id` | References `members`; dated fitness measurements |
| `payment_audit` | `audit_id` | Records old/new payment statuses; currently `payment_id` has no declared FK |

### Cardinalities

- A user may have a member profile or trainer profile; each profile's `user_id` is unique.
- A member can have many historical subscriptions, attendance records, workout plans, and progress records.
- A membership plan can be referenced by many subscriptions.
- A subscription can have payment records.
- A trainer can be assigned many workout plans.
- Workout plans and exercises are many-to-many through `plan_exercises`.
- A payment status change can create a row in `payment_audit`.
- A partial unique index enforces at most one subscription with status `active` per member.

### Keys, constraints, and normalization

Primary keys identify rows. Foreign keys maintain references between core entities. Unique constraints protect values such as user email and one-to-one profile links. Check constraints validate business ranges/statuses and date ordering. The partial unique index handles the conditional rule "one active subscription per member," which an ordinary unique constraint over `member_id` would not model correctly while retaining history.

The design separates concepts that would otherwise be repeated. For example, member identity is stored in `users` and member-specific details in `members`; plan details are stored once in `membership_plans`; a subscription references its member and plan rather than copying all plan fields; and `plan_exercises` avoids repeating exercise lists inside a workout plan. These choices support 1NF/2NF/3NF. If asked to prove 3NF formally, explain the functional dependencies and candidate keys for each relation; a full dependency-by-dependency proof is not currently included in the repository documentation.

## 5. Advanced DBMS concepts: what to say and show

| Concept | FitTrack implementation | Demonstration |
|---|---|---|
| Normalization | Separate user/profile, plan/subscription/payment, and workout relations; bridge table `plan_exercises` | Explain the dependencies and why plan/exercise lists are not stored as repeating columns |
| Stored procedure | `public.create_subscription_with_payment` validates member, plan, price, date, and method; inserts subscription and initial payment | Call inside `BEGIN`, inspect returned IDs, then `ROLLBACK` |
| Triggers | Three payment triggers call validation, timestamp, and audit functions | Show trigger/function definitions; use a transaction and roll back any update demo |
| ACID transactions | PostgreSQL transaction control and application commit/rollback | Run `database/queries/07_transactions.sql`; compare the payment before/after rollback |
| Views | Four normal reporting views | `SELECT * FROM public.vw_member_subscriptions LIMIT 5;` |
| Materialized view | `mv_member_progress_trends` stores progress trends computed with joins and `LAG()` | Show its unique index; run concurrent refresh as owner/admin outside an explicit transaction |
| Indexing | Primary/unique/FK indexes and a partial unique index for active subscriptions | Inspect indexes in pgAdmin or run `database/queries/04_indexes.sql` |
| Complex joins | Reporting views join users, members, subscriptions, plans, and payments | Open `database/schema/06_views.sql` and explain the join path |
| Window functions | `LAG()` compares each member's weight with their preceding measurement | Query `progress_records` ordered by member and recorded date |
| Query-plan analysis | PostgreSQL `EXPLAIN` and `EXPLAIN ANALYZE` | Analyze a read-only `SELECT`; remember `EXPLAIN ANALYZE` executes the query |
| Roles/security | Restricted `fittrack_app` login for FastAPI; owner/admin operations stay separate | Show role attributes/grants; demonstrate the app role cannot create tables |
| Constraints/RI | PK, FK, unique, check, and partial unique constraints/index | Inspect table definitions and explain an invalid value/reference rejection |

### Procedure: safe demonstration

The procedure does not issue `COMMIT`; its caller controls the transaction. Its OUT parameters return the generated subscription and payment IDs. Use a member with no active subscription and a positive-price plan. Candidate data can change, so check eligibility first.

```sql
-- Run in pgAdmin as an authorized owner/operator.
BEGIN;
CALL public.create_subscription_with_payment(
    5, 1, CURRENT_DATE, 'Cash', 'pending', NULL, NULL
);
ROLLBACK;
```

Confirm pgAdmin displays both OUT values from `CALL`, then confirm no test subscription or payment was committed. Do not remove the `ROLLBACK` or commit this demonstration. The application role intentionally has no `EXECUTE` permission on this procedure.

### Materialized-view refresh

The unique index `uq_mv_member_progress_trends_record` on `record_id` enables concurrent refresh. Run the refresh as the materialized-view owner or an authorized administrator, outside an explicit transaction block:

```sql
REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_member_progress_trends;
```

`fittrack_app` is not granted materialized-view access because the current API does not use it.

### Window-function example

```sql
SELECT
    member_id,
    recorded_at,
    weight_kg,
    LAG(weight_kg) OVER (
        PARTITION BY member_id
        ORDER BY recorded_at, record_id
    ) AS previous_weight_kg
FROM public.progress_records
ORDER BY member_id, recorded_at, record_id;
```

### Safe query-plan example

```sql
EXPLAIN ANALYZE
SELECT s.subscription_id, m.member_id, p.plan_name
FROM public.subscriptions AS s
JOIN public.members AS m ON m.member_id = s.member_id
JOIN public.membership_plans AS p ON p.plan_id = s.plan_id
WHERE s.status = 'active';
```

This is a read-only `SELECT`. Do not use `EXPLAIN ANALYZE` with an `UPDATE`, `DELETE`, or other modifying statement as a harmless preview: it executes the statement.

## 6. PostgreSQL security

- FastAPI connects using the restricted `fittrack_app` role, not the PostgreSQL `postgres` superuser.
- The role has no superuser, database-creation, role-creation, replication, or RLS-bypass attributes and has no inherited role memberships.
- It receives only application table/column grants and sequence usage needed by current routes. It cannot create schema objects or delete application rows.
- The payment audit table allows the trigger to insert audit rows; the application role is not granted audit-row read access.
- The stored procedure is not executable by `PUBLIC` or by `fittrack_app`; the materialized view is not granted to the app role.
- Database URL, JWT signing key, and optional SMTP settings belong in local environment files. Never commit `.env` files or paste secrets into a report/demo.
- `backend/app/database.py` uses SQLAlchemy with SQL echo disabled.

## 7. API and frontend

| Area | Routes |
|---|---|
| Authentication | `POST /auth/login`, `POST /auth/register`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me`, `GET /auth/admin-check` |
| Members | `GET/POST /members/`, `GET/PUT /members/{member_id}` |
| Trainers | `GET/POST /trainers/`, `GET/PUT /trainers/{trainer_id}` |
| Plans | `GET/POST /membership-plans/`, `GET/PUT /membership-plans/{plan_id}` |
| Subscriptions | `GET/POST /subscriptions/`, `GET/PUT /subscriptions/{subscription_id}` |
| Payments | `GET/POST /payments/`, `GET/PUT /payments/{payment_id}` |
| Attendance | `GET /attendance/` |

All resource routes are admin-protected. Registration creates a member-role user; it does not grant administrator access. API documentation is available at `/docs` when the backend is running.

The React UI contains Dashboard, Members, Trainers, Membership Plans, Subscriptions, Payments, and Attendance screens. It obtains resource data through the API. Management forms are not implemented, and attendance currently has a GET route only.

## 8. Run and verify locally

### Backend

From `backend`, create/activate the virtual environment, install `requirements.txt`, and copy `.env.example` to `.env` only if a local `.env` does not already exist. Set a valid `DATABASE_URL` for `fittrack_app` and a private random `SECRET_KEY`. Then run:

```powershell
.\venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Check `http://127.0.0.1:8000/health/db` and `http://127.0.0.1:8000/docs`.

### Frontend

From `frontend`, copy `.env.example` to `.env` if needed, ensure `VITE_API_BASE_URL` points to FastAPI, install locked dependencies, and run:

```powershell
npm ci
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173`.

### Tests

Backend tests:

```powershell
python -m pytest -q
```

Frontend checks:

```powershell
npm run lint
npm run build
```

Run database-writing tests only with a disposable test database. OTP/auth tests can change user records. The recorded backend result is 35 passing tests on an isolated temporary SQLite database; this is not a claim that the full suite was run against PostgreSQL.

## 9. Database scripts and operational cautions

- `database/schema/05_triggers_functions.sql`: payment trigger functions and triggers.
- `database/schema/06_views.sql`: reporting views.
- `database/schema/07_add_otp_columns.sql`: OTP-related columns.
- `database/schema/08_subscription_payment_procedure.sql`: procedure definition.
- `database/schema/09_member_progress_materialized_view.sql`: materialized view, unique index, and concurrent refresh.
- `database/queries/07_transactions.sql`: read-only transaction and rollback demonstration.
- `database/queries/08_verify_adbms_features.sql`: read-only catalog/privilege checks.
- `database/security/01_fittrack_app_role.sql`: least-privilege app-role grants; requires an authorized database operator.
- `database/seeds/02_insert_sample_data.sql`: sample seed, not an upgrade script.

**Fresh-install caveat:** `database/schema/01_create_tables.sql` is empty in this checkout, so the repository does not currently have a complete base-table DDL installer. The project uses an existing database; do not claim that this file initializes a clean database. Use an authorized schema export/backup for a fresh environment.

## 10. Likely evaluator questions and concise answers

### Project and architecture

**Q: What problem does FitTrack solve?**  
A: It centralizes gym records that would otherwise be maintained manually: members, trainers, plans, subscriptions, payments, attendance, workouts, and progress.

**Q: Why is this an ADBMS project rather than only a CRUD website?**  
A: The application is the interface, but the project demonstrates database design and behavior: constraints, relational modeling, transactions, stored procedure, triggers, views, materialized view, indexes, window functions, query plans, and role-based database access.

**Q: Explain the request path from clicking the dashboard to seeing data.**  
A: React calls an Axios API function; FastAPI checks the bearer token and role, validates the request, obtains a SQLAlchemy session, queries PostgreSQL as `fittrack_app`, and returns JSON for React to render.

**Q: Why separate users from members and trainers?**  
A: Login identity and shared user fields belong in `users`; member- and trainer-specific attributes belong in their own relations. This avoids repeating authentication fields and lets a user profile be joined to the relevant role-specific data.

### Relational design and normalization

**Q: What is a primary key?**  
A: A minimal, unique, non-null identifier for each row, such as `member_id`.

**Q: What is a foreign key?**  
A: A constraint that requires a referencing value to correspond to a row in another relation, such as `subscriptions.member_id` referencing `members.member_id`.

**Q: How does `plan_exercises` help normalize the design?**  
A: A workout plan can contain many exercises and an exercise can appear in many plans. The bridge table stores each plan/exercise association and its sets, repetitions, order, and rest information without a repeating list in one column.

**Q: Explain 1NF, 2NF, and 3NF in this project.**  
A: 1NF means each field holds an atomic value rather than a list. 2NF means non-key attributes depend on the whole key; workout exercise prescriptions belong to a plan/exercise association. 3NF means non-key attributes depend on the key, not another non-key attribute; plan details are stored in `membership_plans`, not repeated on every subscription. The schema follows these design principles; a formal FD proof should be explained relation by relation.

**Q: Why keep old subscriptions if only one active subscription is allowed?**  
A: Historical rows preserve membership history. A partial unique index enforces only the conditional rule that a member cannot have two rows whose status is `active`.

**Q: Is `payment_audit.payment_id` protected by a foreign key?**  
A: No. The current schema documentation notes that it has no declared FK, so that is a known referential-integrity limitation.

### PostgreSQL / advanced DBMS

**Q: What is the difference between a view and a materialized view?**  
A: A normal view stores a query definition and computes rows when queried. A materialized view stores a snapshot of results and must be refreshed to reflect source changes.

**Q: Why can `REFRESH MATERIALIZED VIEW CONCURRENTLY` work here?**  
A: PostgreSQL requires a qualifying unique index on the materialized view. FitTrack has a unique index on `record_id`. Concurrent refresh must run outside an explicit transaction and as an authorized owner/operator.

**Q: What does `LAG()` do in the progress view?**  
A: It returns a value from a preceding row in the same member's ordered history. Here it supplies the previous weight so the next expression can calculate weight change.

**Q: What does a trigger do?**  
A: It runs automatically when a table event occurs. FitTrack uses triggers to reject non-positive payment amounts, set `paid_at` when a payment becomes completed, and audit payment-status changes.

**Q: Is `expire_subscriptions()` a trigger?**  
A: No. It is an ordinary PostgreSQL function that updates expired subscriptions. The other payment functions return `TRIGGER` and are invoked by triggers.

**Q: What makes the procedure atomic?**  
A: It inserts the subscription and payment in one caller-controlled transaction. If an insert fails, the transaction can roll back both. The procedure intentionally does not commit internally.

**Q: What are ACID properties?**  
A: Atomicity: all or none; Consistency: constraints and rules remain satisfied; Isolation: concurrent transactions do not see partial work; Durability: committed work survives failure. FitTrack demonstrates commit and rollback using PostgreSQL transactions.

**Q: What is an index and what is the trade-off?**  
A: An index can reduce lookup/sort cost, but consumes storage and adds work to writes. Index keys should align with query predicates and joins; indexes should be justified with plans and measurements.

**Q: What does `EXPLAIN ANALYZE` add over `EXPLAIN`?**  
A: `EXPLAIN` estimates a plan. `EXPLAIN ANALYZE` runs the statement and reports actual timing/row counts as well as plan details; use a read-only SELECT for a safe demo.

**Q: How do constraints differ from application validation?**  
A: Application validation gives user-friendly early errors. Database constraints are the final integrity boundary and protect data regardless of which client writes it.

### Security and integration

**Q: Why not connect the app as `postgres`?**  
A: `postgres` is an administrative superuser. A compromised application should not inherit database-administration powers; `fittrack_app` has only the required application grants.

**Q: How are passwords stored?**  
A: The API hashes passwords using `pwdlib`'s recommended password-hash implementation and verifies submitted passwords against the hash. It does not need to store plaintext passwords.

**Q: How does JWT authorization work?**  
A: FastAPI signs a token using a secret from the environment. Protected dependencies validate signature and expiry, load the user, and check the role. Resource routers require `admin`.

**Q: Is the token persisted in the browser?**  
A: No. React keeps it in memory, so a page reload clears the session and requires login again.

**Q: How is SQL injection mitigated?**  
A: The application uses SQLAlchemy's parameterized ORM/query expressions for request values rather than concatenating user input into SQL strings.

**Q: Does the frontend implement all CRUD operations?**  
A: No. The current resource pages read API data; management forms are not implemented. Several backend resources have GET/POST/PUT routes, while attendance is GET-only.

### Testing and limitations

**Q: What have the backend tests established?**  
A: The recorded suite run had 35 passing tests on a temporary SQLite database. This verifies tested backend behavior in that environment, not full PostgreSQL-specific behavior.

**Q: Which live checks were verified?**  
A: The FastAPI database health endpoint connected using `fittrack_app`; invalid login and unauthenticated protected requests returned 401. A successful admin dashboard/logout/relogin flow was not verified.

**Q: Is the fresh database setup fully automated?**  
A: No. `database/schema/01_create_tables.sql` is empty in this checkout. The current system uses an existing PostgreSQL schema; a clean install needs an authorized schema export/DDL.

**Q: Is the AI assistant implemented?**  
A: No. It is an optional proposal idea, not part of the current application.

**Q: What would you improve next?**  
A: Add and test complete base-schema migrations, add a foreign key for `payment_audit.payment_id` after checking existing rows, complete management UI forms, run PostgreSQL integration tests on a disposable database, and maintain formal normalization/query-plan evidence.

## 11. Suggested evaluation demonstration

1. Start PostgreSQL, FastAPI, and Vite; show `/health/db` and `/docs`.
2. Sign in as an authorized admin without displaying credentials.
3. Show the dashboard and one or two database-backed resource pages.
4. Open pgAdmin and show the 13 base tables and key relationships.
5. Show a reporting view and explain the joins.
6. Show a payment trigger/function and explain the automatic behavior.
7. Run the rollback transaction demonstration and verify the row is unchanged.
8. Show the stored procedure definition and perform its test with `BEGIN ... CALL ... ROLLBACK` as an authorized operator.
9. Show the materialized view, unique index, `LAG()` calculation, and refresh as an authorized owner.
10. Show `EXPLAIN ANALYZE` for a read-only query and explain the plan at a high level.
11. Show the `fittrack_app` role's restricted attributes and explain why it is separate from the admin account.

### Be precise about these claims

- Say the procedure is **installed**; say it **executed successfully** only after seeing the `CALL` result in pgAdmin.
- Say the materialized view is **populated and has a valid unique index**; say a **concurrent refresh was tested** only after the standalone refresh succeeds.
- State whether a test used PostgreSQL or isolated SQLite.
- Do not claim the dashboard, login, logout, or relogin passed unless you demonstrate each with the running application.
- Never run the seed script or commit a transaction against the existing database during the demonstration.

## 12. Proposal details

- **Project title:** FitTrack - Smart Gym Management & Fitness Analytics System.
- **DBMS:** PostgreSQL.
- **Estimated schedule:** 21 days: design (4), database implementation (7), integration (6), and testing/documentation (4).
- **Expected result:** A database-backed gym-management system demonstrating relational design, advanced SQL, and reliable data-integrity workflows.
