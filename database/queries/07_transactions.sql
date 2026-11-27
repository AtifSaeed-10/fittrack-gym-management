
-- =========================================
-- FITTRACK: TRANSACTIONS
-- =========================================

-- 1. Basic transaction with ROLLBACK

BEGIN;

UPDATE payments
SET payment_status = 'completed'
WHERE payment_id = 1;

SELECT *
FROM payments
WHERE payment_id = 1;

ROLLBACK;


-- 2. Transaction with COMMIT

BEGIN;

UPDATE payments
SET payment_status = 'completed'
WHERE payment_id = 1;

SELECT *
FROM payments
WHERE payment_id = 1;

COMMIT;


-- 3. Transaction with SAVEPOINT

BEGIN;

UPDATE payments
SET payment_status = 'completed'
WHERE payment_id = 1;

SAVEPOINT payment_checkpoint;

UPDATE payments
SET payment_status = 'pending'
WHERE payment_id = 1;

ROLLBACK TO SAVEPOINT payment_checkpoint;

SELECT *
FROM payments
WHERE payment_id = 1;

COMMIT;
