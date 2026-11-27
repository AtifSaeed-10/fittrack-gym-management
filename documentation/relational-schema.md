
# FitTrack — Relational Database Schema

**Project:** FitTrack – Smart Gym Management & Fitness Analytics System  
**Document:** Relational Database Schema  
**Version:** 1.1  
**Database:** PostgreSQL  
**Status:** Implemented and verified against PostgreSQL

---

## 1. Introduction

This document describes the implemented relational database structure of FitTrack.

FitTrack manages gym members, trainers, membership plans, subscriptions, payments, attendance, workout plans, exercises, workout logs and fitness progress.

The database uses primary keys, foreign keys, unique constraints and check constraints to maintain data integrity.

## 2. Database Entities

The database contains 13 base tables.

### 2.1 USERS

| Attribute | Data Type | Constraint |
|---|---|---|
| user_id | INTEGER | PK |
| full_name | VARCHAR | NOT NULL |
| email | VARCHAR | UNIQUE, NOT NULL |
| password_hash | TEXT | NOT NULL |
| role | VARCHAR | NOT NULL |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

### 2.2 MEMBERS

| Attribute | Data Type | Constraint |
|---|---|---|
| member_id | INTEGER | PK |
| user_id | INTEGER | FK, UNIQUE, NOT NULL |
| date_of_birth | DATE | NULL |
| gender | VARCHAR | NULL |
| emergency_contact | VARCHAR | NULL |

### 2.3 TRAINERS

| Attribute | Data Type | Constraint |
|---|---|---|
| trainer_id | INTEGER | PK |
| user_id | INTEGER | FK, UNIQUE, NOT NULL |
| specialization | VARCHAR | NULL |
| hire_date | DATE | NULL |

### 2.4 MEMBERSHIP_PLANS

| Attribute | Data Type | Constraint |
|---|---|---|
| plan_id | INTEGER | PK |
| plan_name | VARCHAR | NOT NULL |
| price | NUMERIC | NOT NULL, CHECK |
| duration_days | INTEGER | NOT NULL, CHECK |
| description | TEXT | NULL |

### 2.5 SUBSCRIPTIONS

| Attribute | Data Type | Constraint |
|---|---|---|
| subscription_id | INTEGER | PK |
| member_id | INTEGER | FK, NOT NULL |
| plan_id | INTEGER | FK, NOT NULL |
| start_date | DATE | NOT NULL |
| end_date | DATE | NOT NULL |
| status | VARCHAR | NOT NULL, CHECK |

Additional constraint: end_date must not precede start_date.

### 2.6 PAYMENTS

| Attribute | Data Type | Constraint |
|---|---|---|
| payment_id | INTEGER | PK |
| subscription_id | INTEGER | FK, NOT NULL |
| amount | NUMERIC | NOT NULL, CHECK |
| payment_method | VARCHAR | NOT NULL |
| payment_status | VARCHAR | NOT NULL, CHECK |
| paid_at | TIMESTAMPTZ | NULL |

### 2.7 ATTENDANCE

| Attribute | Data Type | Constraint |
|---|---|---|
| attendance_id | INTEGER | PK |
| member_id | INTEGER | FK, NOT NULL |
| check_in | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| check_out | TIMESTAMPTZ | NULL |

Additional constraint: check_out must not precede check_in.

### 2.8 EXERCISES

| Attribute | Data Type | Constraint |
|---|---|---|
| exercise_id | INTEGER | PK |
| exercise_name | VARCHAR | NOT NULL |
| muscle_group | VARCHAR | NULL |
| difficulty | VARCHAR | NULL |
| instructions | TEXT | NULL |

### 2.9 WORKOUT_PLANS

| Attribute | Data Type | Constraint |
|---|---|---|
| workout_plan_id | INTEGER | PK |
| member_id | INTEGER | FK, NOT NULL |
| trainer_id | INTEGER | FK, NOT NULL |
| plan_name | VARCHAR | NOT NULL |
| start_date | DATE | NULL |
| end_date | DATE | NULL |
| status | VARCHAR | NOT NULL, DEFAULT 'active', CHECK |

### 2.10 PLAN_EXERCISES

| Attribute | Data Type | Constraint |
|---|---|---|
| plan_exercise_id | INTEGER | PK |
| workout_plan_id | INTEGER | FK, NOT NULL |
| exercise_id | INTEGER | FK, NOT NULL |
| sets | INTEGER | NOT NULL, CHECK |
| repetitions | INTEGER | NOT NULL, CHECK |
| rest_seconds | INTEGER | NULL, CHECK |
| exercise_order | INTEGER | NOT NULL, CHECK |

Additional constraint: UNIQUE(workout_plan_id, exercise_id).

### 2.11 WORKOUT_LOGS

| Attribute | Data Type | Constraint |
|---|---|---|
| log_id | INTEGER | PK |
| plan_exercise_id | INTEGER | FK, NOT NULL |
| completed_sets | INTEGER | NOT NULL, CHECK |
| completed_reps | INTEGER | NOT NULL, CHECK |
| weight_used | NUMERIC | NULL, CHECK |
| performed_at | TIMESTAMPTZ | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

### 2.12 PROGRESS_RECORDS

| Attribute | Data Type | Constraint |
|---|---|---|
| record_id | INTEGER | PK |
| member_id | INTEGER | FK, NOT NULL |
| weight_kg | NUMERIC | NOT NULL, CHECK |
| body_fat_percentage | NUMERIC | NULL, CHECK |
| muscle_mass_kg | NUMERIC | NULL, CHECK |
| recorded_at | DATE | NOT NULL |

### 2.13 PAYMENT_AUDIT

| Attribute | Data Type | Constraint |
|---|---|---|
| audit_id | INTEGER | PK |
| payment_id | INTEGER | NOT NULL |
| old_status | VARCHAR | NULL |
| new_status | VARCHAR | NULL |
| changed_at | TIMESTAMPTZ | DEFAULT CURRENT_TIMESTAMP |

Note: payment_id currently has no declared foreign key constraint.

---

## 3. Foreign Key Relationships

| Child Table | Foreign Key | References |
|---|---|---|
| MEMBERS | user_id | USERS(user_id) |
| TRAINERS | user_id | USERS(user_id) |
| SUBSCRIPTIONS | member_id | MEMBERS(member_id) |
| SUBSCRIPTIONS | plan_id | MEMBERSHIP_PLANS(plan_id) |
| PAYMENTS | subscription_id | SUBSCRIPTIONS(subscription_id) |
| ATTENDANCE | member_id | MEMBERS(member_id) |
| WORKOUT_PLANS | member_id | MEMBERS(member_id) |
| WORKOUT_PLANS | trainer_id | TRAINERS(trainer_id) |
| PLAN_EXERCISES | workout_plan_id | WORKOUT_PLANS(workout_plan_id) |
| PLAN_EXERCISES | exercise_id | EXERCISES(exercise_id) |
| WORKOUT_LOGS | plan_exercise_id | PLAN_EXERCISES(plan_exercise_id) |
| PROGRESS_RECORDS | member_id | MEMBERS(member_id) |

---

## 4. Database Design Decisions

1. Every base table has a primary key.
2. Foreign keys maintain referential integrity between related tables.
3. User authentication is separated from member and trainer profiles.
4. Membership subscriptions maintain historical records.
5. Workout plans are assigned to individual members and trainers.
6. PLAN_EXERCISES resolves the many-to-many relationship between workout plans and exercises.
7. WORKOUT_LOGS records actual exercise performance.
8. PROGRESS_RECORDS maintains historical fitness measurements.
9. PAYMENT_AUDIT stores payment status change information.

## 5. Integrity Constraints

The implemented database includes:

- Primary key constraints.
- Foreign key constraints.
- Unique constraints on user emails and profile user IDs.
- Check constraints for payment amounts and statuses.
- Check constraints for subscription dates and statuses.
- Check constraints for workout and progress measurements.
- Attendance time validation.
- Unique exercise assignments within a workout plan.

## 6. Normalization

The database design uses separate relations for users, members, trainers, subscriptions, payments, exercises and workout records.

The PLAN_EXERCISES table resolves the many-to-many relationship between workout plans and exercises.

A formal 1NF, 2NF and 3NF analysis should be documented alongside the functional dependencies and candidate keys.

## 7. Database Objects

The database also includes:

- SQL functions and trigger functions.
- Triggers for automated database operations.
- Views for reporting and data retrieval.
- Indexes for query performance.
- Transactions for controlled data modification.

These objects are documented as part of the database engineering deliverables.

## 8. Views

The database contains four views:

1. vw_active_members
2. vw_member_subscriptions
3. vw_monthly_revenue
4. vw_payment_history

## 9. Technology Stack

| Component | Technology |
|---|---|
| Database | PostgreSQL |
| Database Administration | pgAdmin |
| Backend | Python / FastAPI |
| ORM | SQLAlchemy |
| Frontend | React |
| Version Control | Git / GitHub |

---

**Prepared by:** Atif Saeed – Project Leader  
**Collaborator:** M. Talha  
**Project:** FitTrack  
**Schema Version:** 1.1
