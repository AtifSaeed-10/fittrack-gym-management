# FitTrack — Relational Database Schema

**Project:** FitTrack – Smart Gym Management & Fitness Analytics System  
**Document:** Relational Database Schema  
**Version:** 1.0  
**Database:** PostgreSQL  
**Status:** Proposed – Pending Normalization Review

---

## 1. Introduction

This document describes the relational database structure of FitTrack.

The database is designed to manage gym members, trainers, membership plans, subscriptions, payments, attendance, workout plans, exercises, workout logs and fitness progress.

The system uses a relational database model with primary keys, foreign keys and integrity constraints.

## 2. Database Entities

The database consists of 12 main relations.

### 2.1 USERS

| Attribute | Data Type | Constraint |
|---|---|---|
| user_id | INTEGER | PK |
| full_name | VARCHAR(100) | NOT NULL |
| email | VARCHAR(255) | UNIQUE, NOT NULL |
| password_hash | VARCHAR(255) | NOT NULL |
| role | VARCHAR(20) | NOT NULL |
| created_at | TIMESTAMPTZ | NOT NULL |

### 2.2 MEMBERS

| Attribute | Data Type | Constraint |
|---|---|---|
| member_id | INTEGER | PK |
| user_id | INTEGER | FK, UNIQUE, NOT NULL |
| date_of_birth | DATE | NULL |
| gender | VARCHAR(20) | NULL |
| emergency_contact | VARCHAR(30) | NULL |

### 2.3 TRAINERS

| Attribute | Data Type | Constraint |
|---|---|---|
| trainer_id | INTEGER | PK |
| user_id | INTEGER | FK, UNIQUE, NOT NULL |
| specialization | VARCHAR(100) | NULL |
| hire_date | DATE | NOT NULL |

### 2.4 MEMBERSHIP_PLANS

| Attribute | Data Type | Constraint |
|---|---|---|
| plan_id | INTEGER | PK |
| plan_name | VARCHAR(100) | NOT NULL |
| price | NUMERIC(10,2) | NOT NULL |
| duration_days | INTEGER | NOT NULL |
| description | TEXT | NULL |

### 2.5 SUBSCRIPTIONS

| Attribute | Data Type | Constraint |
|---|---|---|
| subscription_id | INTEGER | PK |
| member_id | INTEGER | FK, NOT NULL |
| plan_id | INTEGER | FK, NOT NULL |
| start_date | DATE | NOT NULL |
| end_date | DATE | NOT NULL |
| status | VARCHAR(20) | NOT NULL |

### 2.6 PAYMENTS

| Attribute | Data Type | Constraint |
|---|---|---|
| payment_id | INTEGER | PK |
| subscription_id | INTEGER | FK, NOT NULL |
| amount | NUMERIC(10,2) | NOT NULL |
| payment_method | VARCHAR(30) | NOT NULL |
| payment_status | VARCHAR(20) | NOT NULL |
| paid_at | TIMESTAMPTZ | NULL |

### 2.7 ATTENDANCE

| Attribute | Data Type | Constraint |
|---|---|---|
| attendance_id | INTEGER | PK |
| member_id | INTEGER | FK, NOT NULL |
| check_in | TIMESTAMPTZ | NOT NULL |
| check_out | TIMESTAMPTZ | NULL |

### 2.8 EXERCISES

| Attribute | Data Type | Constraint |
|---|---|---|
| exercise_id | INTEGER | PK |
| exercise_name | VARCHAR(100) | NOT NULL |
| muscle_group | VARCHAR(50) | NOT NULL |
| difficulty | VARCHAR(20) | NOT NULL |
| instructions | TEXT | NULL |

### 2.9 WORKOUT_PLANS

| Attribute | Data Type | Constraint |
|---|---|---|
| workout_plan_id | INTEGER | PK |
| member_id | INTEGER | FK, NOT NULL |
| trainer_id | INTEGER | FK, NOT NULL |
| plan_name | VARCHAR(100) | NOT NULL |
| start_date | DATE | NOT NULL |
| end_date | DATE | NULL |
| status | VARCHAR(20) | NOT NULL |

### 2.10 PLAN_EXERCISES

| Attribute | Data Type | Constraint |
|---|---|---|
| plan_exercise_id | INTEGER | PK |
| workout_plan_id | INTEGER | FK, NOT NULL |
| exercise_id | INTEGER | FK, NOT NULL |
| sets | INTEGER | NOT NULL |
| repetitions | INTEGER | NOT NULL |
| rest_seconds | INTEGER | NOT NULL |
| exercise_order | INTEGER | NOT NULL |

**Additional constraint:** UNIQUE(workout_plan_id, exercise_id)

### 2.11 WORKOUT_LOGS

| Attribute | Data Type | Constraint |
|---|---|---|
| log_id | INTEGER | PK |
| plan_exercise_id | INTEGER | FK, NOT NULL |
| completed_sets | INTEGER | NOT NULL |
| completed_reps | INTEGER | NOT NULL |
| weight_used | NUMERIC(7,2) | NULL |
| performed_at | TIMESTAMPTZ | NOT NULL |

### 2.12 PROGRESS_RECORDS

| Attribute | Data Type | Constraint |
|---|---|---|
| record_id | INTEGER | PK |
| member_id | INTEGER | FK, NOT NULL |
| weight_kg | NUMERIC(6,2) | NOT NULL |
| body_fat_percentage | NUMERIC(5,2) | NULL |
| muscle_mass_kg | NUMERIC(6,2) | NULL |
| recorded_at | DATE | NOT NULL |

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

## 4. Database Design Decisions

1. Every entity has a primary key.
2. Foreign keys maintain referential integrity.
3. User authentication is separated from member and trainer profiles.
4. Membership subscriptions maintain historical records.
5. Workout plans are individually assigned to members.
6. PLAN_EXERCISES resolves the many-to-many relationship between workout plans and exercises.
7. Workout logs record actual exercise performance.
8. Progress records maintain historical fitness measurements.

## 5. Integrity Requirements

The following constraints will be implemented during PostgreSQL development:

- Email addresses must be unique.
- Prices and measurements must be non-negative or positive as appropriate.
- Subscription end dates cannot precede start dates.
- Exercise sets and repetitions must be positive.
- Attendance check-out must be later than check-in.
- Duplicate exercises within the same workout plan are not allowed.
- A member should not have multiple active subscriptions simultaneously.

## 6. Normalization

The proposed schema will undergo normalization review.

The following normal forms will be evaluated:

- First Normal Form (1NF)
- Second Normal Form (2NF)
- Third Normal Form (3NF)

Functional dependencies and candidate keys will be documented separately before final SQL implementation.

## 7. Technology Stack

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
**Schema Version:** 1.0 – Proposed
