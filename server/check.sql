-- Read-only structural checks. Run as the migration owner.
\set ON_ERROR_STOP on
BEGIN READ ONLY;
DO $$
DECLARE api_role text;
BEGIN
    IF (SELECT count(*) FROM pg_tables WHERE schemaname='private')<>12
       OR (SELECT count(*) FROM pg_views WHERE schemaname='private')<>3
       OR (SELECT count(*) FROM private.puzzle_versions)<>135
       OR (SELECT count(*) FROM private.puzzle_versions WHERE layout_version=6)<>50
    THEN RAISE EXCEPTION 'Unexpected game schema'; END IF;
    FOREACH api_role IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
        IF has_schema_privilege(api_role,'private','USAGE')
           OR EXISTS (SELECT FROM pg_proc WHERE pronamespace='private'::regnamespace
             AND has_function_privilege(api_role,oid,'EXECUTE'))
        THEN RAISE EXCEPTION 'Unexpected privileges for %',api_role; END IF;
    END LOOP;
    IF EXISTS (SELECT FROM private.balances b JOIN private.players p ON p.id=b.player_id
        WHERE p.status='active' AND b.coins<0)
    THEN RAISE EXCEPTION 'Negative player balance'; END IF;
END $$;
SELECT layout_version,count(*) AS maps FROM private.puzzle_versions GROUP BY layout_version ORDER BY layout_version;
COMMIT;
