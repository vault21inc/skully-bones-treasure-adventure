-- Require a fresh namespace. Never adopt unknown tables or overwrite a prior release.
CREATE SCHEMA private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE private.players (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE RESTRICT,
    display_name text NOT NULL CHECK (length(btrim(display_name)) BETWEEN 1 AND 80),
    created_at timestamptz NOT NULL DEFAULT now(),
    registered_at timestamptz,
    last_seen timestamptz,
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled','merged')),
    CHECK ((registered_at IS NULL) = (auth_user_id IS NULL))
);

CREATE TABLE private.player_identities (
    guest_id uuid PRIMARY KEY,
    player_id uuid NOT NULL REFERENCES private.players,
    credential_digest bytea NOT NULL UNIQUE CHECK (octet_length(credential_digest)=32),
    created_at timestamptz NOT NULL DEFAULT now(),
    linked_at timestamptz,
    revoked_at timestamptz,
    CHECK (linked_at IS NULL OR revoked_at IS NOT NULL)
);
CREATE INDEX identities_player ON private.player_identities(player_id);

CREATE TABLE private.play_sessions (
    id uuid PRIMARY KEY,
    player_id uuid NOT NULL REFERENCES private.players,
    started_at timestamptz NOT NULL,
    ended_at timestamptz,
    heartbeat_at timestamptz,
    device text, browser text, os text, game_version text,
    UNIQUE (player_id,id),
    CHECK (ended_at >= started_at)
);
CREATE INDEX sessions_live ON private.play_sessions(player_id, heartbeat_at DESC)
    WHERE ended_at IS NULL AND heartbeat_at IS NOT NULL;

CREATE TABLE private.puzzle_versions (
    map_id text NOT NULL,
    layout_version integer NOT NULL CHECK (layout_version > 0),
    map_number integer NOT NULL CHECK (map_number > 0),
    grid_size integer NOT NULL CHECK (grid_size IN (8,10,12)),
    difficulty text NOT NULL CHECK (difficulty IN ('easy','medium','hard','master')),
    definition jsonb NOT NULL,
    recorded_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (map_id,layout_version),
    UNIQUE (layout_version,map_number),
    CHECK ((jsonb_typeof(definition->'regions')='array'
        AND jsonb_array_length(definition->'regions')=grid_size*grid_size
        AND jsonb_typeof(definition->'solution')='array'
        AND jsonb_array_length(definition->'solution')=grid_size) IS TRUE)
);

CREATE TABLE private.puzzle_attempts (
    id uuid PRIMARY KEY,
    player_id uuid NOT NULL REFERENCES private.players,
    map_id text NOT NULL,
    layout_version integer NOT NULL,
    rules integer NOT NULL CHECK (rules > 0),
    mode text NOT NULL CHECK (mode IN ('campaign','playtest')),
    stars smallint CHECK (stars BETWEEN 0 AND 3),
    coins_awarded smallint CHECK (coins_awarded BETWEEN 0 AND 100),
    UNIQUE (player_id,id),
    FOREIGN KEY (map_id,layout_version) REFERENCES private.puzzle_versions,
    CHECK (mode='campaign' OR coalesce(coins_awarded,0)=0)
);
CREATE INDEX attempts_map ON private.puzzle_attempts(map_id,layout_version,mode);

-- Project the indexed fields from the single validated frame.
CREATE TABLE private.activity (
    id uuid PRIMARY KEY,
    player_id uuid NOT NULL,
    session_id uuid NOT NULL,
    attempt uuid NOT NULL,
    sequence integer NOT NULL CHECK (sequence >= 0),
    occurred_at timestamptz NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now(),
    payload jsonb NOT NULL CHECK (jsonb_typeof(payload)='object'),
    action text GENERATED ALWAYS AS (payload->>'action') STORED NOT NULL,
    cell integer GENERATED ALWAYS AS ((payload->>'cell')::integer) STORED,
    active_ms integer GENERATED ALWAYS AS ((payload->>'activeMs')::integer) STORED NOT NULL,
    CHECK (active_ms BETWEEN 0 AND 30000),
    CHECK (cell BETWEEN 0 AND 143),
    UNIQUE (attempt,sequence),
    FOREIGN KEY (player_id,session_id) REFERENCES private.play_sessions(player_id,id) ON UPDATE CASCADE,
    FOREIGN KEY (player_id,attempt) REFERENCES private.puzzle_attempts(player_id,id) ON UPDATE CASCADE
        DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX activity_recent ON private.activity(player_id,received_at DESC);
CREATE INDEX activity_session ON private.activity(session_id);

CREATE TABLE private.player_progress (
    player_id uuid NOT NULL REFERENCES private.players,
    map_id text NOT NULL,
    best_layout integer NOT NULL,
    best_stars smallint NOT NULL CHECK (best_stars BETWEEN 1 AND 3),
    unassisted boolean NOT NULL,
    first_win timestamptz NOT NULL,
    last_win timestamptz NOT NULL CHECK (last_win >= first_win),
    best_ms bigint CHECK (best_ms >= 0),
    PRIMARY KEY (player_id,map_id),
    FOREIGN KEY (map_id,best_layout) REFERENCES private.puzzle_versions
);
CREATE TABLE private.active_saves (
    attempt uuid PRIMARY KEY,
    player_id uuid NOT NULL,
    revision bigint NOT NULL DEFAULT 1 CHECK (revision > 0),
    state jsonb NOT NULL CHECK ((jsonb_typeof(state->'undo')='array') IS TRUE),
    updated_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (player_id,attempt) REFERENCES private.puzzle_attempts(player_id,id) ON UPDATE CASCADE
);
CREATE INDEX saves_player ON private.active_saves(player_id,updated_at DESC);

CREATE TABLE private.player_purchases (
    operation_id uuid PRIMARY KEY,
    player_id uuid NOT NULL REFERENCES private.players,
    item_id text NOT NULL CHECK (length(item_id)>0),
    price_paid integer NOT NULL CHECK (price_paid >= 0),
    purchased_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (player_id,item_id)
);
CREATE TABLE private.player_ships (
    player_id uuid NOT NULL REFERENCES private.players,
    ship_id text NOT NULL,
    name text,
    equipped_items jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(equipped_items)='object'),
    decorations jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(decorations)='array'),
    PRIMARY KEY (player_id,ship_id)
);
CREATE TABLE private.player_preferences (
    player_id uuid PRIMARY KEY REFERENCES private.players,
    chatter boolean NOT NULL DEFAULT true,
    tutorials jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(tutorials)='object'),
    selected_ship text,
    FOREIGN KEY (player_id,selected_ship) REFERENCES private.player_ships
);

CREATE TABLE private.account_visits (
    account_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    first_seen timestamptz NOT NULL,
    last_seen timestamptz NOT NULL CHECK (last_seen >= first_seen),
    provider text NOT NULL CHECK (provider IN ('apple','google')),
    display_name text,
    verified_email text,
    retry_at timestamptz NOT NULL DEFAULT now(),
    lease uuid,
    sent_at timestamptz
);
CREATE INDEX pending_alerts ON private.account_visits(retry_at,account_id) WHERE sent_at IS NULL;
CREATE INDEX recent_visits ON private.account_visits(last_seen DESC);
