-- Run once as the Skully migration owner with ON_ERROR_STOP.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
DO $$
BEGIN
 IF (SELECT count(*) FROM private.puzzle_versions) <> 135
 OR (SELECT count(*) FROM pg_tables WHERE schemaname='private') <> 12
 THEN RAISE EXCEPTION 'Expected migration 001'; END IF;
END $$;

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

CREATE SCHEMA game_login;
CREATE TABLE game_login.sessions (
 digest text PRIMARY KEY,
 account_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 access_token text NOT NULL,
 refresh_token text NOT NULL,
 expires_at timestamptz NOT NULL,
 last_seen timestamptz NOT NULL DEFAULT now()
);
GRANT USAGE ON SCHEMA game_login TO skully_game;
GRANT SELECT, INSERT, UPDATE, DELETE ON game_login.sessions TO skully_game;

ALTER TABLE private.account_visits
  ADD COLUMN mail_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN mail_started_at timestamptz,
  ADD COLUMN mail_error text,
  ADD COLUMN provider_id text;
GRANT UPDATE(mail_attempts,mail_started_at,mail_error,provider_id)
  ON private.account_visits TO skully_mail;
CREATE SCHEMA game_mail;
GRANT USAGE ON SCHEMA game_mail TO skully_mail;
CREATE VIEW game_mail.mail_review AS
 SELECT account_id,mail_attempts,mail_error,retry_at
 FROM private.account_visits WHERE sent_at IS NULL AND retry_at<=now()
 AND (mail_attempts>=5 OR mail_started_at<=now()-interval '23 hours');
GRANT SELECT ON game_mail.mail_review TO skully_mail;

GRANT SELECT(mail_attempts,mail_started_at,mail_error,retry_at)
  ON private.account_visits TO skully_reports;

REVOKE ALL ON SCHEMA game_login, game_mail FROM PUBLIC, anon, authenticated, service_role;
CREATE INDEX sessions_last_seen ON game_login.sessions(last_seen);
ALTER ROLE skully_game CONNECTION LIMIT 6;
ALTER ROLE skully_reports CONNECTION LIMIT 2;
ALTER ROLE skully_reports SET default_transaction_read_only = on;
ALTER ROLE skully_mail CONNECTION LIMIT 2;
-- Logins remain disabled until separately provisioned.
COMMIT;
