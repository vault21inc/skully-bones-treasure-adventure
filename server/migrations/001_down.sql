-- psql only. Empty installation rollback. Never discard a populated game.
\set ON_ERROR_STOP on
BEGIN;
LOCK TABLE private.players, private.account_visits, private.puzzle_versions IN ACCESS EXCLUSIVE MODE;
DO $$
BEGIN
    IF EXISTS (SELECT FROM private.players) OR EXISTS (SELECT FROM private.account_visits)
       OR (SELECT count(*) FROM private.puzzle_versions)<>135
       OR EXISTS (SELECT FROM private.puzzle_versions WHERE layout_version>6)
    THEN RAISE EXCEPTION 'Refusing populated or upgraded rollback'; END IF;
END $$;
DROP FUNCTION private.finish_run(uuid,uuid,integer,boolean,bigint,timestamptz),
    private.link_guest(uuid,bytea,uuid,text), private.buy(uuid,uuid,text,integer),
    private.save_run(uuid,uuid,bigint,jsonb), private.heartbeat(uuid,uuid),
    private.ingest_activity(text,uuid,jsonb), private.resolve_player(text,uuid);
DROP VIEW private.balances, private.attempt_summary, private.presence;
DROP TABLE private.activity, private.active_saves, private.puzzle_attempts,
    private.play_sessions, private.player_progress, private.puzzle_versions,
    private.player_purchases, private.player_preferences, private.player_ships,
    private.player_identities, private.players, private.account_visits;
DROP SCHEMA private;
COMMIT;
