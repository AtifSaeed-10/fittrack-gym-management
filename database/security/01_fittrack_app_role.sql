-- Run as a non-superuser database operator with CREATEROLE and the required
-- object grant/ownership privileges. The role remains NOLOGIN until a password
-- is set interactively with psql's \password command.

BEGIN;

DO $role$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_roles
        WHERE rolname = 'fittrack_app'
    ) THEN
        CREATE ROLE fittrack_app
            NOLOGIN
            NOSUPERUSER
            NOCREATEDB
            NOCREATEROLE
            NOREPLICATION
            NOINHERIT;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM pg_catalog.pg_roles
        WHERE rolname = 'fittrack_app'
          AND (
              rolsuper
              OR rolcreatedb
              OR rolcreaterole
              OR rolreplication
              OR rolbypassrls
          )
    ) THEN
        RAISE EXCEPTION
            'fittrack_app already exists with elevated role attributes; inspect it before granting access';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM pg_catalog.pg_auth_members
        WHERE member = (
            SELECT oid
            FROM pg_catalog.pg_roles
            WHERE rolname = 'fittrack_app'
        )
    ) THEN
        RAISE EXCEPTION
            'fittrack_app already inherits another role; inspect memberships before granting access';
    END IF;
END;
$role$;

ALTER ROLE fittrack_app NOINHERIT;

GRANT CONNECT ON DATABASE fittrack_db TO fittrack_app;
GRANT USAGE ON SCHEMA public TO fittrack_app;

-- Only grant data access for resources currently used by FastAPI.
-- No DELETE, TRUNCATE, REFERENCES, or DDL rights are granted.
GRANT SELECT, INSERT ON TABLE public.users TO fittrack_app;
GRANT UPDATE (
    password_hash,
    reset_otp,
    otp_expires_at,
    otp_attempts,
    last_otp_requested_at
) ON TABLE public.users TO fittrack_app;

GRANT SELECT, INSERT ON TABLE public.members TO fittrack_app;
GRANT UPDATE (date_of_birth, gender, emergency_contact)
    ON TABLE public.members TO fittrack_app;

GRANT SELECT, INSERT ON TABLE public.trainers TO fittrack_app;
GRANT UPDATE (specialization, hire_date)
    ON TABLE public.trainers TO fittrack_app;

GRANT SELECT, INSERT ON TABLE public.membership_plans TO fittrack_app;
GRANT UPDATE (plan_name, price, duration_days, description)
    ON TABLE public.membership_plans TO fittrack_app;

GRANT SELECT, INSERT ON TABLE public.subscriptions TO fittrack_app;
GRANT UPDATE (plan_id, start_date, end_date, status)
    ON TABLE public.subscriptions TO fittrack_app;

GRANT SELECT, INSERT ON TABLE public.payments TO fittrack_app;
GRANT UPDATE (amount, payment_method, payment_status)
    ON TABLE public.payments TO fittrack_app;

GRANT SELECT ON TABLE public.attendance TO fittrack_app;

-- The payment status trigger inserts audit rows as the invoking role.
GRANT INSERT ON TABLE public.payment_audit TO fittrack_app;

-- Grant sequence access only for sequences owned by the application tables.
DO $sequences$
DECLARE
    sequence_row RECORD;
BEGIN
    FOR sequence_row IN
        SELECT sequence_namespace.nspname AS schema_name,
               sequence_class.relname AS sequence_name
        FROM pg_catalog.pg_class AS sequence_class
        JOIN pg_catalog.pg_namespace AS sequence_namespace
          ON sequence_namespace.oid = sequence_class.relnamespace
        JOIN pg_catalog.pg_depend AS dependency
          ON dependency.objid = sequence_class.oid
         AND dependency.deptype IN ('a', 'i')
        JOIN pg_catalog.pg_class AS table_class
          ON table_class.oid = dependency.refobjid
        JOIN pg_catalog.pg_namespace AS table_namespace
          ON table_namespace.oid = table_class.relnamespace
        WHERE sequence_class.relkind = 'S'
          AND table_namespace.nspname = 'public'
          AND table_class.relname IN (
              'users', 'members', 'trainers', 'membership_plans',
              'subscriptions', 'payments', 'payment_audit'
          )
    LOOP
        EXECUTE FORMAT(
            'GRANT USAGE ON SEQUENCE %I.%I TO fittrack_app',
            sequence_row.schema_name,
            sequence_row.sequence_name
        );
    END LOOP;
END;
$sequences$;

REVOKE ALL ON TABLE public.mv_member_progress_trends FROM fittrack_app;
REVOKE ALL ON PROCEDURE public.create_subscription_with_payment(
    INTEGER, INTEGER, DATE, VARCHAR, VARCHAR
) FROM PUBLIC;
REVOKE ALL ON PROCEDURE public.create_subscription_with_payment(
    INTEGER, INTEGER, DATE, VARCHAR, VARCHAR
) FROM fittrack_app;

COMMIT;
