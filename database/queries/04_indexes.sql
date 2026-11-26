
-- FitTrack Gym Management System
-- Phase 1: Database Engineering
-- File: 04_indexes.sql

-- 1. Subscription history by member
CREATE INDEX IF NOT EXISTS idx_subscriptions_member_id
ON subscriptions(member_id);

-- 2. Payments by subscription
CREATE INDEX IF NOT EXISTS idx_payments_subscription_id
ON payments(subscription_id);

-- 3. Attendance history by member
CREATE INDEX IF NOT EXISTS idx_attendance_member_id
ON attendance(member_id);

-- 4. Workout plans by member
CREATE INDEX IF NOT EXISTS idx_workout_plans_member_id
ON workout_plans(member_id);

-- 5. Workout plans by trainer
CREATE INDEX IF NOT EXISTS idx_workout_plans_trainer_id
ON workout_plans(trainer_id);

-- 6. Progress history by member
CREATE INDEX IF NOT EXISTS idx_progress_records_member_id
ON progress_records(member_id);

-- 7. Workout logs by plan exercise
CREATE INDEX IF NOT EXISTS idx_workout_logs_plan_exercise_id
ON workout_logs(plan_exercise_id);

-- 8. Exercises used in workout plans
CREATE INDEX IF NOT EXISTS idx_plan_exercises_exercise_id
ON plan_exercises(exercise_id);
