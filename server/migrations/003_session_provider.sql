-- Apply once after 002. Sessions predating Apple support are Google sessions.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE game_login.sessions
  ADD COLUMN provider text NOT NULL DEFAULT 'google'
  CHECK (provider IN ('google','apple'));
-- Check the first sign-in method without exposing email or mail state.
GRANT SELECT(provider) ON private.account_visits TO skully_game;
COMMIT;
