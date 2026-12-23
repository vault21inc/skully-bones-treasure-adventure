-- Local preview only. Keep bearer tokens outside the game and reporting schemas.
CREATE SCHEMA IF NOT EXISTS local_login;
CREATE TABLE IF NOT EXISTS local_login.sessions (
 digest text PRIMARY KEY,
 account_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 access_token text NOT NULL,
 refresh_token text NOT NULL,
 expires_at timestamptz NOT NULL,
 last_seen timestamptz NOT NULL DEFAULT now()
);
GRANT USAGE ON SCHEMA local_login TO skully_game;
GRANT SELECT, INSERT, UPDATE, DELETE ON local_login.sessions TO skully_game;

-- Upgrade existing local Google previews without invalidating their logins.
ALTER TABLE local_login.sessions
 ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'google'
 CHECK (provider IN ('google','apple'));
-- Check the first sign-in method without exposing email or mail state.
GRANT SELECT(provider) ON private.account_visits TO skully_game;
