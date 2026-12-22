-- Source for review only. Apply separately after approval using a trusted backend role.
CREATE SCHEMA IF NOT EXISTS private;
CREATE TABLE private.activity (
    owner_kind text NOT NULL CHECK (owner_kind IN ('account','guest')),
    owner_id uuid NOT NULL,
    id uuid NOT NULL,
    attempt uuid NOT NULL,
    sequence integer NOT NULL CHECK (sequence >= 0),
    payload jsonb NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (owner_kind, owner_id, id),
    UNIQUE (owner_kind, owner_id, attempt, sequence)
);

CREATE TABLE private.account_visits (
    account_id uuid PRIMARY KEY,
    first_seen timestamptz NOT NULL,
    last_seen timestamptz NOT NULL,
    provider text NOT NULL,
    display_name text,
    verified_email text,
    retry_at timestamptz NOT NULL DEFAULT now(),
    lease uuid,
    sent_at timestamptz
);
REVOKE ALL ON private.activity, private.account_visits FROM PUBLIC, anon, authenticated;
