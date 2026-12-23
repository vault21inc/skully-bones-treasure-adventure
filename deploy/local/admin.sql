-- Mail status only. The reporting role cannot lease, acknowledge or send.
GRANT SELECT(mail_attempts,mail_started_at,mail_error,retry_at)
  ON private.account_visits TO skully_reports;
