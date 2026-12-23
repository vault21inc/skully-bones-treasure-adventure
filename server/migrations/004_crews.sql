-- Apply once as the migration owner after the runtime roles exist.
BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE SCHEMA game_crew;
REVOKE ALL ON SCHEMA game_crew FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE game_crew.crews (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 20)
);
-- One private crew per signed-in player. The nickname is deliberately
-- independent of the player's account and provider display names.
CREATE TABLE game_crew.members (
    player_id uuid PRIMARY KEY REFERENCES private.players,
    crew_id uuid NOT NULL REFERENCES game_crew.crews,
    nickname text NOT NULL CHECK (length(nickname) BETWEEN 1 AND 14),
    avatar smallint NOT NULL CHECK (avatar BETWEEN 0 AND 3),
    joined_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX crew_names ON game_crew.members(crew_id, lower(nickname));
CREATE TABLE game_crew.invites (
    issuer uuid PRIMARY KEY REFERENCES game_crew.members(player_id) ON DELETE CASCADE,
    digest bytea NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL
);

GRANT USAGE ON SCHEMA game_crew TO skully_game;
GRANT SELECT, INSERT, DELETE ON game_crew.crews TO skully_game;
GRANT SELECT, INSERT, DELETE, UPDATE(nickname,avatar) ON game_crew.members TO skully_game;
GRANT SELECT, INSERT, DELETE, UPDATE(digest,expires_at) ON game_crew.invites TO skully_game;
COMMIT;
