
-- =====================================================
-- FitTrack Gym Management System
-- File: 02_insert_sample_data.sql
-- Purpose: Populate database with sample records
-- =====================================================

-- 1. USERS
INSERT INTO users (user_id, full_name, email, password_hash, role)
OVERRIDING SYSTEM VALUE
VALUES
(1, 'FitTrack Admin', 'admin@fittrack.com', 'demo_hash_admin', 'admin'),
(2, 'Ali Khan', 'ali@fittrack.com', 'demo_hash_ali', 'member'),
(3, 'Ahmed Raza', 'ahmed@fittrack.com', 'demo_hash_ahmed', 'member'),
(4, 'Usman Malik', 'usman@fittrack.com', 'demo_hash_usman', 'member'),
(5, 'Hassan Shah', 'hassan@fittrack.com', 'demo_hash_hassan', 'member'),
(6, 'Bilal Ahmed', 'bilal@fittrack.com', 'demo_hash_bilal', 'member'),
(7, 'Sara Khan', 'sara@fittrack.com', 'demo_hash_sara', 'member'),
(8, 'Hamza Ali', 'hamza@fittrack.com', 'demo_hash_hamza', 'member'),
(9, 'Zain Abbas', 'zain@fittrack.com', 'demo_hash_zain', 'member'),
(10, 'Omar Farooq', 'omar@fittrack.com', 'demo_hash_omar', 'member'),
(11, 'Ayesha Noor', 'ayesha@fittrack.com', 'demo_hash_ayesha', 'member'),
(12, 'Usama Tariq', 'usama@fittrack.com', 'demo_hash_usama', 'member'),
(13, 'Talha Javed', 'talha@fittrack.com', 'demo_hash_talha', 'trainer'),
(14, 'Saad Iqbal', 'saad@fittrack.com', 'demo_hash_saad', 'trainer'),
(15, 'Mariam Aslam', 'mariam@fittrack.com', 'demo_hash_mariam', 'trainer');


-- 2. MEMBERS
INSERT INTO members (member_id, user_id, date_of_birth, gender, emergency_contact)
OVERRIDING SYSTEM VALUE
VALUES
(1, 2, '2002-05-12', 'Male', '03001111111'),
(2, 3, '2001-08-20', 'Male', '03002222222'),
(3, 4, '2003-02-15', 'Male', '03003333333'),
(4, 5, '2002-11-10', 'Male', '03004444444'),
(5, 6, '2001-04-25', 'Male', '03005555555'),
(6, 7, '2003-07-18', 'Female', '03006666666'),
(7, 8, '2002-09-05', 'Male', '03007777777'),
(8, 9, '2001-12-30', 'Male', '03008888888'),
(9, 10, '2003-03-22', 'Male', '03009999999'),
(10, 11, '2002-06-14', 'Female', '03001010101');


-- 3. TRAINERS
INSERT INTO trainers (trainer_id, user_id, specialization, hire_date)
OVERRIDING SYSTEM VALUE
VALUES
(1, 13, 'Strength Training', '2024-01-15'),
(2, 14, 'Weight Loss and Fitness', '2024-03-10'),
(3, 15, 'Functional Training', '2024-06-01');


-- 4. MEMBERSHIP PLANS
INSERT INTO membership_plans (plan_id, plan_name, price, duration_days, description)
OVERRIDING SYSTEM VALUE
VALUES
(1, 'Basic', 3000.00, 30, 'Basic gym access'),
(2, 'Premium', 5000.00, 30, 'Gym access with trainer support'),
(3, 'Annual', 45000.00, 365, 'Annual gym membership');


-- 5. SUBSCRIPTIONS
INSERT INTO subscriptions
(subscription_id, member_id, plan_id, start_date, end_date, status)
OVERRIDING SYSTEM VALUE
VALUES
(1, 1, 2, '2026-11-01', '2026-12-01', 'active'),
(2, 2, 1, '2026-10-01', '2026-10-31', 'expired'),
(3, 3, 3, '2026-01-01', '2027-01-01', 'active'),
(4, 4, 2, '2026-11-05', '2026-12-05', 'active'),
(5, 5, 1, '2026-09-01', '2026-09-30', 'expired'),
(6, 6, 2, '2026-11-10', '2026-12-10', 'active'),
(7, 7, 1, '2026-11-15', '2026-12-15', 'active'),
(8, 8, 3, '2025-01-01', '2026-01-01', 'expired'),
(9, 9, 2, '2026-10-20', '2026-11-20', 'expired'),
(10, 10, 1, '2026-11-20', '2026-12-20', 'active');


-- 6. PAYMENTS
INSERT INTO payments
(payment_id, subscription_id, amount, payment_method, payment_status, paid_at)
OVERRIDING SYSTEM VALUE
VALUES
(1, 1, 5000, 'Cash', 'completed', '2026-11-01 10:00:00+05'),
(2, 2, 3000, 'Card', 'completed', '2026-10-01 11:00:00+05'),
(3, 3, 45000, 'Bank Transfer', 'completed', '2026-01-01 09:00:00+05'),
(4, 4, 5000, 'Cash', 'completed', '2026-11-05 12:00:00+05'),
(5, 5, 3000, 'Cash', 'completed', '2026-09-01 10:30:00+05'),
(6, 6, 5000, 'Card', 'completed', '2026-11-10 14:00:00+05'),
(7, 7, 3000, 'Cash', 'completed', '2026-11-15 16:00:00+05'),
(8, 8, 45000, 'Bank Transfer', 'completed', '2025-01-01 09:00:00+05'),
(9, 9, 5000, 'Card', 'completed', '2026-10-20 13:00:00+05'),
(10, 10, 3000, 'Cash', 'completed', '2026-11-20 10:00:00+05');


-- 7. ATTENDANCE
INSERT INTO attendance (attendance_id, member_id, check_in, check_out)
OVERRIDING SYSTEM VALUE
VALUES
(1, 1, '2026-11-20 08:00:00+05', '2026-11-20 09:30:00+05'),
(2, 2, '2026-11-20 09:00:00+05', '2026-11-20 10:15:00+05'),
(3, 3, '2026-11-20 17:00:00+05', '2026-11-20 18:30:00+05'),
(4, 4, '2026-11-21 08:30:00+05', '2026-11-21 10:00:00+05'),
(5, 5, '2026-11-21 10:00:00+05', '2026-11-21 11:00:00+05'),
(6, 6, '2026-11-21 16:00:00+05', '2026-11-21 17:30:00+05'),
(7, 7, '2026-11-22 07:30:00+05', '2026-11-22 09:00:00+05'),
(8, 8, '2026-11-22 18:00:00+05', '2026-11-22 19:15:00+05'),
(9, 9, '2026-11-23 08:00:00+05', '2026-11-23 09:00:00+05'),
(10, 10, '2026-11-23 17:00:00+05', NULL);


-- 8. EXERCISES
INSERT INTO exercises (exercise_id, exercise_name, muscle_group, difficulty, instructions)
OVERRIDING SYSTEM VALUE
VALUES
(1, 'Bench Press', 'Chest', 'Intermediate', 'Press barbell upward'),
(2, 'Squat', 'Legs', 'Intermediate', 'Perform a controlled squat'),
(3, 'Deadlift', 'Back', 'Advanced', 'Lift barbell from floor'),
(4, 'Lat Pulldown', 'Back', 'Beginner', 'Pull cable toward upper chest'),
(5, 'Shoulder Press', 'Shoulders', 'Intermediate', 'Press weights overhead'),
(6, 'Bicep Curl', 'Arms', 'Beginner', 'Curl dumbbells upward'),
(7, 'Tricep Pushdown', 'Arms', 'Beginner', 'Push cable downward'),
(8, 'Plank', 'Core', 'Beginner', 'Hold a straight body position'),
(9, 'Leg Press', 'Legs', 'Beginner', 'Push platform away'),
(10, 'Lateral Raise', 'Shoulders', 'Beginner', 'Raise dumbbells sideways');


-- 9. WORKOUT PLANS
INSERT INTO workout_plans
(workout_plan_id, member_id, trainer_id, plan_name, start_date, end_date, status)
OVERRIDING SYSTEM VALUE
VALUES
(1, 1, 1, 'Upper Body Strength', '2026-11-01', NULL, 'active'),
(2, 2, 2, 'Weight Loss Program', '2026-10-01', '2026-11-01', 'completed'),
(3, 3, 1, 'Full Body Strength', '2026-01-01', NULL, 'active'),
(4, 4, 3, 'Functional Fitness', '2026-11-05', NULL, 'active'),
(5, 5, 2, 'Fat Loss Program', '2026-09-01', '2026-10-01', 'completed');


-- 10. PLAN EXERCISES
INSERT INTO plan_exercises
(plan_exercise_id, workout_plan_id, exercise_id, sets, repetitions, rest_seconds, exercise_order)
OVERRIDING SYSTEM VALUE
VALUES
(1, 1, 1, 3, 12, 90, 1),
(2, 1, 4, 3, 12, 60, 2),
(3, 1, 5, 3, 10, 90, 3),
(4, 1, 6, 3, 12, 60, 4),
(5, 2, 2, 3, 15, 60, 1),
(6, 2, 9, 3, 15, 60, 2),
(7, 3, 3, 4, 8, 120, 1),
(8, 3, 2, 4, 10, 120, 2),
(9, 4, 8, 3, 1, 45, 1),
(10, 4, 10, 3, 15, 60, 2);


-- 11. WORKOUT LOGS
INSERT INTO workout_logs
(log_id, plan_exercise_id, completed_sets, completed_reps, weight_used, performed_at)
OVERRIDING SYSTEM VALUE
VALUES
(1, 1, 3, 12, 40, '2026-11-20 08:30:00+05'),
(2, 2, 3, 12, 35, '2026-11-20 08:45:00+05'),
(3, 3, 3, 10, 15, '2026-11-20 09:00:00+05'),
(4, 4, 3, 12, 10, '2026-11-20 09:15:00+05'),
(5, 5, 3, 15, 60, '2026-11-20 10:00:00+05'),
(6, 7, 4, 8, 80, '2026-11-21 08:00:00+05');


-- 12. PROGRESS RECORDS
INSERT INTO progress_records
(record_id, member_id, weight_kg, body_fat_percentage, muscle_mass_kg, recorded_at)
OVERRIDING SYSTEM VALUE
VALUES
(1, 1, 78.5, 20.5, 34.2, '2026-11-01'),
(2, 1, 77.8, 20.0, 34.5, '2026-11-15'),
(3, 2, 85.0, 24.0, 35.0, '2026-11-01'),
(4, 3, 72.5, 16.5, 33.0, '2026-11-10'),
(5, 4, 90.0, 26.0, 36.0, '2026-11-15'),
(6, 6, 65.0, 22.0, 27.0, '2026-11-20');


-- =====================================================
-- END OF SAMPLE DATA
-- =====================================================
