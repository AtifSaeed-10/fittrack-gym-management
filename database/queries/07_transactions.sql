
-- =========================================
-- FITTRACK: TRANSACTIONS
-- All write examples below are rolled back; run in a disposable session.
-- =========================================

-- 1. Read-only transaction committed without changing data

BEGIN READ ONLY;

SELECT payment_id, payment_status
FROM public.payments
ORDER BY payment_id
LIMIT 1;

COMMIT;

-- 2. Demonstrate an update, savepoint rollback, and full rollback.
-- The selected row and trigger-generated audit row are never committed.

BEGIN;

SAVEPOINT payment_checkpoint;

UPDATE payments
SET payment_status = CASE
    WHEN payment_status = 'completed' THEN 'pending'
    ELSE 'completed'
END
WHERE payment_id = (
    SELECT MIN(payment_id)
    FROM public.payments
)
RETURNING payment_id, payment_status;

ROLLBACK TO SAVEPOINT payment_checkpoint;

SELECT payment_id, payment_status
FROM public.payments
WHERE payment_id = (
    SELECT MIN(payment_id)
    FROM public.payments
);

ROLLBACK;
