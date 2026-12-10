-- Atomically create an active subscription and its initial payment.
-- The caller controls the transaction; this procedure does not COMMIT.

BEGIN;

CREATE OR REPLACE PROCEDURE public.create_subscription_with_payment(
    IN p_member_id INTEGER,
    IN p_plan_id INTEGER,
    IN p_start_date DATE,
    IN p_payment_method VARCHAR,
    IN p_payment_status VARCHAR,
    OUT p_subscription_id INTEGER,
    OUT p_payment_id INTEGER
)
LANGUAGE plpgsql
AS $procedure$
DECLARE
    v_plan_price NUMERIC;
    v_duration_days INTEGER;
BEGIN
    IF p_start_date IS NULL THEN
        RAISE EXCEPTION 'Subscription start date is required'
            USING ERRCODE = '22004';
    END IF;

    IF p_payment_method IS NULL OR BTRIM(p_payment_method) = '' THEN
        RAISE EXCEPTION 'Payment method is required'
            USING ERRCODE = '22023';
    END IF;

    PERFORM 1
    FROM public.members
    WHERE member_id = p_member_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Member % does not exist', p_member_id
            USING ERRCODE = '23503';
    END IF;

    SELECT price, duration_days
    INTO v_plan_price, v_duration_days
    FROM public.membership_plans
    WHERE plan_id = p_plan_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Membership plan % does not exist', p_plan_id
            USING ERRCODE = '23503';
    END IF;

    IF v_plan_price <= 0 THEN
        RAISE EXCEPTION 'A subscription payment requires a positive plan price'
            USING ERRCODE = '23514';
    END IF;

    INSERT INTO public.subscriptions (
        member_id,
        plan_id,
        start_date,
        end_date,
        status
    )
    VALUES (
        p_member_id,
        p_plan_id,
        p_start_date,
        p_start_date + v_duration_days,
        'active'
    )
    RETURNING subscription_id INTO p_subscription_id;

    INSERT INTO public.payments (
        subscription_id,
        amount,
        payment_method,
        payment_status
    )
    VALUES (
        p_subscription_id,
        v_plan_price,
        p_payment_method,
        p_payment_status
    )
    RETURNING payment_id INTO p_payment_id;
END;
$procedure$;

-- PostgreSQL grants EXECUTE on new procedures to PUBLIC by default.
REVOKE ALL ON PROCEDURE public.create_subscription_with_payment(
    INTEGER, INTEGER, DATE, VARCHAR, VARCHAR
) FROM PUBLIC;

COMMIT;
