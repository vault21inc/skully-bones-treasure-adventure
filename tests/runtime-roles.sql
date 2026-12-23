-- Disposable database fixture only. No logins, secrets or production changes.
CREATE ROLE skully_game NOLOGIN;
CREATE ROLE skully_reports NOLOGIN;
CREATE ROLE skully_mail NOLOGIN;
GRANT USAGE ON SCHEMA private TO skully_game, skully_reports, skully_mail;

GRANT EXECUTE ON FUNCTION private.resolve_player(text,uuid), private.heartbeat(uuid,uuid),
 private.ingest_activity(text,uuid,jsonb), private.save_run(uuid,uuid,bigint,jsonb),
 private.finish_run(uuid,uuid,integer,boolean,bigint,timestamptz),
 private.buy(uuid,uuid,text,integer), private.link_guest(uuid,bytea,uuid,text) TO skully_game;
GRANT SELECT ON private.puzzle_versions, private.balances TO skully_game;
GRANT SELECT, INSERT ON private.activity, private.player_ships TO skully_game;
GRANT SELECT, INSERT, UPDATE ON private.players, private.player_identities,
 private.play_sessions, private.puzzle_attempts, private.player_preferences TO skully_game;
GRANT SELECT, INSERT, UPDATE(player_id) ON private.player_purchases TO skully_game;
GRANT SELECT, INSERT, UPDATE, DELETE ON private.player_progress, private.active_saves TO skully_game;
GRANT SELECT(account_id,last_seen), INSERT(account_id,first_seen,last_seen,provider,display_name,verified_email),
 UPDATE(last_seen) ON private.account_visits TO skully_game;

GRANT SELECT ON private.players, private.play_sessions, private.activity,
 private.player_progress, private.puzzle_attempts, private.attempt_summary, private.presence TO skully_reports;
GRANT SELECT(account_id,first_seen,last_seen,provider,display_name,verified_email,sent_at)
 ON private.account_visits TO skully_reports;
GRANT SELECT, UPDATE(lease,retry_at,sent_at) ON private.account_visits TO skully_mail;
