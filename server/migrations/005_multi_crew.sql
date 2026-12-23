-- Upgrade app-005 in place. An existing invite belongs to its issuer's
-- only membership at the time of the migration.
BEGIN;
SET LOCAL lock_timeout = '5s';
LOCK TABLE game_crew.members, game_crew.invites IN ACCESS EXCLUSIVE MODE;

ALTER TABLE game_crew.invites ADD COLUMN crew_id uuid;
UPDATE game_crew.invites i SET crew_id=m.crew_id
FROM game_crew.members m WHERE m.player_id=i.issuer;

ALTER TABLE game_crew.invites
    ALTER COLUMN crew_id SET NOT NULL,
    DROP CONSTRAINT invites_issuer_fkey,
    DROP CONSTRAINT invites_pkey,
    ADD PRIMARY KEY (issuer,crew_id);

-- A single-crew process must never run its player-wide UPDATE or DELETE
-- against the new data, even if an old web image is started by mistake.
ALTER TABLE game_crew.members RENAME TO memberships;
ALTER TABLE game_crew.memberships
    DROP CONSTRAINT members_pkey,
    ADD PRIMARY KEY (player_id,crew_id);
ALTER TABLE game_crew.invites ADD FOREIGN KEY (issuer,crew_id)
    REFERENCES game_crew.memberships(player_id,crew_id) ON DELETE CASCADE;
COMMIT;
