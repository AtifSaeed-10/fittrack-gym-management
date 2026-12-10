-- Cached member weight trends. Refresh after progress_records changes.

CREATE MATERIALIZED VIEW IF NOT EXISTS public.mv_member_progress_trends AS
WITH progress_with_previous AS (
    SELECT
        pr.record_id,
        pr.member_id,
        u.full_name,
        pr.recorded_at,
        pr.weight_kg,
        pr.body_fat_percentage,
        pr.muscle_mass_kg,
        LAG(pr.weight_kg) OVER (
            PARTITION BY pr.member_id
            ORDER BY pr.recorded_at, pr.record_id
        ) AS previous_weight_kg
    FROM public.progress_records AS pr
    JOIN public.members AS m
        ON m.member_id = pr.member_id
    JOIN public.users AS u
        ON u.user_id = m.user_id
)
SELECT
    record_id,
    member_id,
    full_name,
    recorded_at,
    weight_kg,
    previous_weight_kg,
    weight_kg - previous_weight_kg AS weight_change_kg,
    body_fat_percentage,
    muscle_mass_kg
FROM progress_with_previous
WITH DATA;

CREATE UNIQUE INDEX IF NOT EXISTS uq_mv_member_progress_trends_record
    ON public.mv_member_progress_trends (record_id);

-- Run outside an explicit transaction block; the unique index enables CONCURRENTLY.
REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_member_progress_trends;
