-- =========================================
-- FITTRACK: TRIGGERS AND FUNCTIONS
-- =========================================

-- 1. Function to expire subscriptions

CREATE OR REPLACE FUNCTION expire_subscriptions()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN

    UPDATE subscriptions
    SET status = 'expired'
    WHERE end_date < CURRENT_DATE
      AND status = 'active';

END;
$$;
-- =========================================
-- 2. PAYMENT VALIDATION FUNCTION
-- =========================================

CREATE OR REPLACE FUNCTION validate_payment_amount()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN

    IF NEW.amount <= 0 THEN
        RAISE EXCEPTION 'Payment amount must be greater than zero';
    END IF;

    RETURN NEW;

END;
$$;
-- =========================================
-- 3. PAYMENT VALIDATION TRIGGER
-- =========================================

CREATE TRIGGER trg_validate_payment_amount
BEFORE INSERT OR UPDATE OF amount
ON payments
FOR EACH ROW
EXECUTE FUNCTION validate_payment_amount();

-- =========================================
-- 4. AUTOMATIC PAYMENT TIMESTAMP FUNCTION
-- =========================================

CREATE OR REPLACE FUNCTION set_payment_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN

    IF NEW.payment_status = 'completed'
       AND NEW.paid_at IS NULL THEN

        NEW.paid_at = CURRENT_TIMESTAMP;

    END IF;

    RETURN NEW;

END;
$$;
-- =========================================
-- 5. AUTOMATIC PAYMENT TIMESTAMP TRIGGER
-- =========================================

CREATE TRIGGER trg_set_payment_timestamp
BEFORE INSERT OR UPDATE
ON payments
FOR EACH ROW
EXECUTE FUNCTION set_payment_timestamp();

-- =========================================
-- 6. PAYMENT AUDIT TABLE
-- =========================================

CREATE TABLE payment_audit (
    audit_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    payment_id INTEGER NOT NULL,
    old_status VARCHAR(50),
    new_status VARCHAR(50),
    changed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
-- =========================================
-- 7. PAYMENT AUDIT FUNCTION
-- =========================================

CREATE OR REPLACE FUNCTION log_payment_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN

    IF OLD.payment_status IS DISTINCT FROM NEW.payment_status THEN

        INSERT INTO payment_audit (
            payment_id,
            old_status,
            new_status,
            changed_at
        )
        VALUES (
            OLD.payment_id,
            OLD.payment_status,
            NEW.payment_status,
            CURRENT_TIMESTAMP
        );

    END IF;

    RETURN NEW;

END;
$$;
-- =========================================
-- 8. PAYMENT AUDIT TRIGGER
-- =========================================

CREATE TRIGGER trg_payment_status_audit
AFTER UPDATE OF payment_status
ON payments
FOR EACH ROW
EXECUTE FUNCTION log_payment_status_change();