-- Verify installed objects and app-role boundaries without changing data.

SELECT
    EXISTS (
        SELECT 1
        FROM pg_catalog.pg_proc AS p
        WHERE p.oid = to_regprocedure(
            'public.create_subscription_with_payment(integer,integer,date,character varying,character varying)'
        )
          AND p.prokind = 'p'
    ) AS subscription_payment_procedure_exists;

SELECT
    schemaname,
    matviewname,
    ispopulated
FROM pg_catalog.pg_matviews
WHERE schemaname = 'public'
  AND matviewname = 'mv_member_progress_trends';

SELECT
    expected.view_name,
    to_regclass('public.' || expected.view_name) IS NOT NULL AS object_exists
FROM (
    VALUES
        ('vw_active_members'),
        ('vw_member_subscriptions'),
        ('vw_monthly_revenue'),
        ('vw_payment_history')
) AS expected(view_name)
ORDER BY expected.view_name;

SELECT
    expected.function_name,
    to_regprocedure('public.' || expected.function_name || '()') IS NOT NULL
        AS object_exists
FROM (
    VALUES
        ('expire_subscriptions'),
        ('validate_payment_amount'),
        ('set_payment_timestamp'),
        ('log_payment_status_change')
) AS expected(function_name)
ORDER BY expected.function_name;

SELECT
    expected.trigger_name,
    t.tgname IS NOT NULL AS object_exists
FROM (
    VALUES
        ('trg_validate_payment_amount'),
        ('trg_set_payment_timestamp'),
        ('trg_payment_status_audit')
) AS expected(trigger_name)
LEFT JOIN pg_catalog.pg_trigger AS t
    ON t.tgname = expected.trigger_name
   AND t.tgrelid = to_regclass('public.payments')
   AND NOT t.tgisinternal
ORDER BY expected.trigger_name;

SELECT
    index_relation.oid::regclass AS index_name,
    index_definition.indisunique,
    index_definition.indisvalid,
    index_definition.indisready,
    pg_catalog.pg_get_indexdef(index_definition.indexrelid) AS definition
FROM pg_catalog.pg_index AS index_definition
JOIN pg_catalog.pg_class AS index_relation
    ON index_relation.oid = index_definition.indexrelid
WHERE index_definition.indrelid =
          to_regclass('public.mv_member_progress_trends')
  AND index_relation.relname = 'uq_mv_member_progress_trends_record';

SELECT
    record_id,
    member_id,
    full_name,
    recorded_at,
    weight_kg,
    previous_weight_kg,
    weight_change_kg
FROM public.mv_member_progress_trends
ORDER BY member_id, recorded_at, record_id
LIMIT 20;

SELECT
    rolname,
    rolsuper,
    rolcreatedb,
    rolcreaterole,
    rolreplication,
    rolbypassrls,
    rolinherit,
    rolcanlogin
FROM pg_catalog.pg_roles
WHERE rolname = 'fittrack_app';

SELECT
    has_database_privilege('fittrack_app', current_database(), 'CONNECT')
        AS can_connect,
    has_table_privilege('fittrack_app', 'public.payments', 'SELECT')
        AS can_read_payments,
    has_table_privilege('fittrack_app', 'public.payments', 'INSERT')
        AS can_insert_payments,
    has_table_privilege('fittrack_app', 'public.payments', 'DELETE')
        AS can_delete_payments,
    has_table_privilege('fittrack_app', 'public.attendance', 'INSERT')
        AS can_insert_attendance,
    has_table_privilege('fittrack_app', 'public.attendance', 'SELECT')
        AS can_read_attendance,
    has_column_privilege('fittrack_app', 'public.users', 'password_hash', 'UPDATE')
        AS can_update_password_hash,
    has_column_privilege('fittrack_app', 'public.users', 'role', 'UPDATE')
        AS can_update_user_role,
    has_table_privilege('fittrack_app', 'public.payment_audit', 'INSERT')
        AS can_insert_audit_rows,
    has_table_privilege('fittrack_app', 'public.payment_audit', 'SELECT')
        AS can_read_audit_rows,
    has_schema_privilege('fittrack_app', 'public', 'CREATE')
        AS can_create_schema_objects,
    has_table_privilege(
        'fittrack_app',
        'public.mv_member_progress_trends',
        'SELECT'
    ) AS can_read_unused_progress_view;

SELECT
    has_function_privilege(
        'fittrack_app',
        'public.create_subscription_with_payment(integer,integer,date,character varying,character varying)',
        'EXECUTE'
    ) AS can_execute_unused_subscription_payment_procedure;

SELECT
    grantee,
    table_name,
    privilege_type
FROM information_schema.role_table_grants
WHERE grantee = 'fittrack_app'
  AND table_schema = 'public'
ORDER BY table_name, privilege_type;

SELECT
    p.proacl AS procedure_acl,
    EXISTS (
        SELECT 1
        FROM pg_catalog.aclexplode(
            COALESCE(p.proacl, pg_catalog.acldefault('f', p.proowner))
        ) AS acl
        WHERE acl.grantee = 0
          AND acl.privilege_type = 'EXECUTE'
    ) AS public_can_execute_procedure
FROM pg_catalog.pg_proc AS p
WHERE p.oid = to_regprocedure(
    'public.create_subscription_with_payment(integer,integer,date,character varying,character varying)'
);

SELECT
    parent.rolname AS inherited_role
FROM pg_catalog.pg_auth_members AS membership
JOIN pg_catalog.pg_roles AS parent
    ON parent.oid = membership.roleid
JOIN pg_catalog.pg_roles AS app_role
    ON app_role.oid = membership.member
WHERE app_role.rolname = 'fittrack_app';

SELECT
    grantee,
    table_name,
    column_name,
    privilege_type
FROM information_schema.column_privileges
WHERE grantee = 'fittrack_app'
  AND table_schema = 'public'
ORDER BY table_name, column_name, privilege_type;

SELECT
    table_namespace.nspname AS sequence_schema,
    table_class.relname AS owning_table,
    sequence_class.relname AS sequence_name,
    has_sequence_privilege('fittrack_app', sequence_class.oid, 'USAGE')
        AS can_use_sequence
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
ORDER BY table_class.relname, sequence_class.relname;

-- Inspect candidate IDs before demonstrating the procedure in a transaction.
SELECT
    m.member_id,
    (SELECT MIN(plan_id) FROM public.membership_plans) AS plan_id
FROM public.members AS m
WHERE NOT EXISTS (
    SELECT 1
    FROM public.subscriptions AS s
    WHERE s.member_id = m.member_id
      AND s.status = 'active'
)
ORDER BY m.member_id
LIMIT 1;

-- On a disposable database, replace the placeholders with the returned IDs:
--
-- BEGIN;
-- CALL public.create_subscription_with_payment(
--     <member_id>, <plan_id>, CURRENT_DATE, 'Cash', 'pending', NULL, NULL
-- );
-- ROLLBACK;
--
-- The rollback removes both inserted records. Do not commit this demonstration.
