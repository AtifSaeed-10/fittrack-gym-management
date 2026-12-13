-- Allow the subscription states used by member requests and admin review.
-- Existing status values are retained so the migration preserves legacy data.

DO $migration$
DECLARE
    allowed_statuses TEXT;
BEGIN
    SELECT string_agg(quote_literal(status), ', ' ORDER BY status)
    INTO allowed_statuses
    FROM (
        SELECT status::TEXT AS status
        FROM public.subscriptions
        WHERE status IS NOT NULL
        UNION
        SELECT unnest(ARRAY['pending', 'active', 'expired', 'cancelled'])
    ) AS statuses;

    ALTER TABLE public.subscriptions
        DROP CONSTRAINT IF EXISTS subscriptions_status_check;

    EXECUTE format(
        'ALTER TABLE public.subscriptions '
        'ADD CONSTRAINT subscriptions_status_check '
        'CHECK (status IN (%s))',
        allowed_statuses
    );
END;
$migration$;
