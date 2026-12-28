BEGIN;
SET LOCAL search_path = pg_catalog, public;
SET LOCAL lock_timeout = '10s';
SET LOCAL password_encryption = 'scram-sha-256';
SELECT pg_advisory_xact_lock(81740362);
SELECT current_database() AS db,
       NOT EXISTS (SELECT FROM pg_class WHERE relnamespace = 'public'::regnamespace) AS fresh
\gset

-- Detect changes to table layouts, constraints and indexes on a retry.
CREATE TEMP VIEW pilot_signature AS
SELECT 'cidadezinha-pilot-001:' || md5(string_agg(item, '|' ORDER BY item)) AS marker
FROM (
  SELECT concat_ws(':', c.relname, c.relkind, c.relowner, c.relrowsecurity,
                   a.attname, a.attnum, a.atttypid, a.attnotnull,
                   pg_get_expr(d.adbin, d.adrelid)) AS item
  FROM pg_class c
  LEFT JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0
  LEFT JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
  WHERE c.relnamespace = 'public'::regnamespace
  UNION ALL
  SELECT concat_ws(':', conrelid::regclass, conname, pg_get_constraintdef(oid))
  FROM pg_constraint WHERE connamespace = 'public'::regnamespace
  UNION ALL
  SELECT indexdef FROM pg_indexes WHERE schemaname = 'public'
) AS objects;

\if :fresh
  SET LOCAL search_path = public;
  \i :foundation
  SET LOCAL search_path = pg_catalog, public;
  -- A conflicting login aborts the transaction rather than resetting its password.
  CREATE ROLE cz_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
  \password cz_app
  GRANT CONNECT ON DATABASE :"db" TO cz_app;
  GRANT USAGE ON SCHEMA public TO cz_app;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO cz_app;
  SELECT format('COMMENT ON TABLE public.guests IS %L', marker) FROM pilot_signature
  \gexec
\endif

DO $$
BEGIN
  IF (SELECT marker FROM pilot_signature) IS DISTINCT FROM
       obj_description('public.guests'::regclass, 'pg_class')
     OR NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'cz_app' AND rolcanlogin
       AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
     OR has_schema_privilege('cz_app', 'public', 'CREATE')
     OR EXISTS (SELECT FROM pg_tables, unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) p
       WHERE schemaname = 'public' AND NOT has_table_privilege('cz_app', format('public.%I', tablename), p))
  THEN RAISE EXCEPTION 'Unexpected pilot schema or access'; END IF;
END $$;
COMMIT;
