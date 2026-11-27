SELECT
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name IN (
    'users',
    'members',
    'subscriptions',
    'membership_plans',
    'payments'
)
ORDER BY table_name, ordinal_position;

-- =========================================
-- 1. ACTIVE MEMBERS VIEW
-- =========================================

CREATE OR REPLACE VIEW vw_active_members AS
SELECT
    m.member_id,
    u.full_name,
    u.email,
    s.start_date,
    s.end_date,
    s.status
FROM members m
JOIN users u ON m.user_id = u.user_id
JOIN subscriptions s ON m.member_id = s.member_id
WHERE s.status = 'active';
-- =========================================
-- 2. MEMBER SUBSCRIPTION VIEW
-- =========================================

CREATE OR REPLACE VIEW vw_member_subscriptions AS
SELECT
    s.subscription_id,
    m.member_id,
    u.full_name,
    mp.plan_name,
    mp.price,
    s.start_date,
    s.end_date,
    s.status
FROM subscriptions s
JOIN members m ON s.member_id = m.member_id
JOIN users u ON m.user_id = u.user_id
JOIN membership_plans mp ON s.plan_id = mp.plan_id;

-- =========================================
-- 3. PAYMENT HISTORY VIEW
-- =========================================

CREATE OR REPLACE VIEW vw_payment_history AS
SELECT
    p.payment_id,
    u.full_name,
    p.amount,
    p.payment_method,
    p.payment_status,
    p.paid_at
FROM payments p
JOIN subscriptions s ON p.subscription_id = s.subscription_id
JOIN members m ON s.member_id = m.member_id
JOIN users u ON m.user_id = u.user_id;

-- =========================================
-- 4. MONTHLY REVENUE VIEW
-- =========================================

CREATE OR REPLACE VIEW vw_monthly_revenue AS
SELECT
    DATE_TRUNC('month', paid_at)::DATE AS revenue_month,
    COUNT(*) AS total_payments,
    SUM(amount) AS total_revenue
FROM payments
WHERE payment_status = 'completed'
  AND paid_at IS NOT NULL
GROUP BY DATE_TRUNC('month', paid_at)::DATE;