-- Local extension for bounded retries. Keep the game role's grants unchanged.
BEGIN;
ALTER TABLE private.account_visits
  ADD COLUMN IF NOT EXISTS mail_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mail_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS mail_error text,
  ADD COLUMN IF NOT EXISTS provider_id text;
GRANT UPDATE(mail_attempts,mail_started_at,mail_error,provider_id)
  ON private.account_visits TO skully_mail;
CREATE SCHEMA IF NOT EXISTS local_mail;
GRANT USAGE ON SCHEMA local_mail TO skully_mail;
CREATE OR REPLACE VIEW local_mail.mail_review AS
 SELECT account_id,mail_attempts,mail_error,retry_at
 FROM private.account_visits WHERE sent_at IS NULL AND retry_at<=now()
 AND (mail_attempts>=5 OR mail_started_at<=now()-interval '23 hours');
GRANT SELECT ON local_mail.mail_review TO skully_mail;
COMMIT;
