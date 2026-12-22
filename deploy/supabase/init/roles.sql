-- Match the upstream self-hosted roles. Passwords are hex, never in the release.
\set pgpass `printenv POSTGRES_PASSWORD`
ALTER ROLE authenticator PASSWORD :'pgpass';
ALTER ROLE supabase_auth_admin PASSWORD :'pgpass';
