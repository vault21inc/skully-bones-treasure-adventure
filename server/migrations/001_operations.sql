-- Only trusted backend code may supply a verified ownership key.
CREATE FUNCTION private.resolve_player(kind text, subject uuid) RETURNS uuid
LANGUAGE sql STABLE AS $$
    SELECT p.id FROM private.players p WHERE p.status='active' AND
      ((kind='account' AND p.auth_user_id=subject) OR
       (kind='guest' AND p.auth_user_id IS NULL AND EXISTS (
         SELECT FROM private.player_identities i WHERE i.player_id=p.id
           AND i.guest_id=subject AND i.revoked_at IS NULL)))
$$;

-- Presence uses only live requests. Historical uploads never set heartbeat_at.
CREATE VIEW private.presence AS
SELECT p.id AS player_id, max(s.heartbeat_at) AS heartbeat_at,
    CASE WHEN max(s.heartbeat_at)>=now()-interval '2 minutes' THEN 'playing'
         WHEN max(s.heartbeat_at)>=now()-interval '15 minutes' THEN 'recent'
         ELSE 'offline' END AS presence
FROM private.players p LEFT JOIN private.play_sessions s
ON s.player_id=p.id AND s.ended_at IS NULL AND s.heartbeat_at IS NOT NULL
WHERE p.status='active' GROUP BY p.id;

CREATE FUNCTION private.heartbeat(pid uuid, sid uuid) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE private.players SET last_seen=greatest(last_seen,now()) WHERE id=pid AND status='active';
    IF NOT FOUND THEN RAISE EXCEPTION 'Inactive player'; END IF;
    INSERT INTO private.play_sessions AS s(id,player_id,started_at,heartbeat_at)
    VALUES(sid,pid,now(),now()) ON CONFLICT(id) DO UPDATE
      SET heartbeat_at=greatest(s.heartbeat_at,now()) WHERE s.player_id=pid AND s.ended_at IS NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid live session'; END IF;
END $$;

-- Allow late and identical retries. Refuse changed frames and cross-player IDs atomically.
CREATE FUNCTION private.ingest_activity(kind text, subject uuid, batch jsonb)
RETURNS TABLE(id uuid) LANGUAGE plpgsql AS $$
#variable_conflict use_column
DECLARE
    pid uuid := private.resolve_player(kind,subject);
    f jsonb; sid uuid; aid uuid; eid uuid; played timestamptz;
    puzzle private.puzzle_versions%ROWTYPE; play_mode text;
BEGIN
    PERFORM FROM private.players p WHERE p.id=pid AND status='active' FOR UPDATE;
    IF NOT FOUND OR private.resolve_player(kind,subject) IS DISTINCT FROM pid THEN
        RAISE EXCEPTION 'Unknown player';
    END IF;
    IF batch IS NULL OR jsonb_array_length(batch) NOT BETWEEN 1 AND 50 THEN
        RAISE EXCEPTION 'Invalid batch';
    END IF;
    FOR f IN SELECT value FROM jsonb_array_elements(batch) LOOP
        sid := (f->>'session')::uuid;
        aid := (f->>'attempt')::uuid;
        eid := (f->>'id')::uuid;
        played := (f->>'at')::timestamptz;
        play_mode := CASE WHEN f->>'scope'='campaign' THEN 'campaign' ELSE 'playtest' END;
        SELECT * INTO STRICT puzzle FROM private.puzzle_versions
          WHERE layout_version=(f#>>'{board,layoutVersion}')::integer
          AND map_number=(f#>>'{board,level}')::integer+1;
        INSERT INTO private.play_sessions AS s(id,player_id,started_at)
        VALUES(sid,pid,played) ON CONFLICT(id) DO UPDATE SET started_at=least(s.started_at,played)
          WHERE s.player_id=pid;
        IF NOT FOUND THEN RAISE EXCEPTION 'Session conflict'; END IF;
        INSERT INTO private.puzzle_attempts(id,player_id,map_id,layout_version,rules,mode)
        VALUES(aid,pid,puzzle.map_id,puzzle.layout_version,(f->>'rules')::integer,play_mode)
        ON CONFLICT(id) DO NOTHING;
        PERFORM FROM private.puzzle_attempts a WHERE a.id=aid AND a.player_id=pid
          AND a.map_id=puzzle.map_id AND a.layout_version=puzzle.layout_version
          AND a.rules=(f->>'rules')::integer AND a.mode=play_mode;
        IF NOT FOUND THEN RAISE EXCEPTION 'Attempt conflict'; END IF;
        INSERT INTO private.activity(id,player_id,session_id,attempt,sequence,occurred_at,payload)
        VALUES(eid,pid,sid,aid,(f->>'sequence')::integer,played,f) ON CONFLICT(id) DO NOTHING;
        IF NOT FOUND AND NOT EXISTS (SELECT FROM private.activity e
            WHERE e.id=eid AND e.player_id=pid AND e.payload=f) THEN
            RAISE EXCEPTION 'Event conflict';
        END IF;
        RETURN QUERY SELECT eid;
    END LOOP;
END $$;

-- A gap means the prior heart count is unknown. Count only observable drops.
CREATE VIEW private.attempt_summary AS
WITH frames AS (
    SELECT e.*, (payload#>>'{board,lives}')::integer AS lives,
      lag((payload#>>'{board,lives}')::integer) OVER w AS previous_lives,
      lag(sequence) OVER w AS previous_sequence
    FROM private.activity e WINDOW w AS (PARTITION BY player_id,attempt ORDER BY sequence)
)
SELECT player_id,attempt,max(received_at) AS received,max(sequence) AS last_sequence,
    count(*) AS positions,sum(active_ms) AS active_ms,
    count(*) FILTER (WHERE action='hint') AS hints,
    count(*) FILTER (WHERE action='hint' AND previous_sequence=sequence-1 AND lives<previous_lives) AS paid_hints,
    count(*) FILTER (WHERE action='miss') AS misses,
    count(*) FILTER (WHERE action='mark') AS marks,
    count(*) FILTER (WHERE action='undo') AS undos,
    (array_agg(payload->>'outcome' ORDER BY sequence DESC))[1] AS outcome,
    (array_agg(payload->>'at' ORDER BY sequence DESC))[1] AS last_action,
    (array_agg(occurred_at ORDER BY sequence))[1] AS started_at,
    min((payload#>>'{board,level}')::integer)+1 AS map
FROM frames GROUP BY player_id,attempt;

-- Expected revision zero creates a branch. A stale write returns no revision.
CREATE FUNCTION private.save_run(pid uuid, aid uuid, expected bigint, snapshot jsonb)
RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE result bigint;
BEGIN
    PERFORM FROM private.puzzle_attempts WHERE player_id=pid AND id=aid AND stars IS NULL FOR UPDATE;
    IF NOT FOUND THEN RETURN NULL; END IF;
    IF expected=0 THEN
        INSERT INTO private.active_saves(player_id,attempt,state) VALUES(pid,aid,snapshot)
        ON CONFLICT DO NOTHING RETURNING revision INTO result;
    ELSE
        UPDATE private.active_saves SET state=snapshot,revision=revision+1,updated_at=now()
        WHERE player_id=pid AND attempt=aid AND revision=expected RETURNING revision INTO result;
    END IF;
    RETURN result;
END $$;

CREATE VIEW private.balances AS
SELECT p.id AS player_id,
    coalesce((SELECT sum((ARRAY[0,30,60,100])[best_stars+1])
      FROM private.player_progress WHERE player_id=p.id),0)
    - coalesce((SELECT sum(price_paid) FROM private.player_purchases WHERE player_id=p.id),0) AS coins
FROM private.players p;

-- Only after server validation of the completed campaign run. Never call from replay ingestion.
CREATE FUNCTION private.finish_run(pid uuid, aid uuid, rating integer, solo boolean,
    duration_ms bigint, won_at timestamptz) RETURNS integer LANGUAGE plpgsql AS $$
DECLARE run private.puzzle_attempts%ROWTYPE; previous integer; gain integer;
BEGIN
    PERFORM FROM private.players WHERE id=pid AND status='active' FOR UPDATE;
    IF NOT FOUND OR rating IS NULL OR rating NOT BETWEEN 1 AND 3 OR duration_ms<0 THEN
        RAISE EXCEPTION 'Invalid completion';
    END IF;
    SELECT * INTO STRICT run FROM private.puzzle_attempts
      WHERE player_id=pid AND id=aid AND mode='campaign' FOR UPDATE;
    IF run.stars IS NOT NULL THEN
        IF run.stars<>rating THEN RAISE EXCEPTION 'Completion conflict'; END IF;
        RETURN run.coins_awarded;
    END IF;
    SELECT best_stars INTO previous FROM private.player_progress
      WHERE player_id=pid AND map_id=run.map_id;
    gain := greatest(0,(ARRAY[0,30,60,100])[rating+1] -
        (ARRAY[0,30,60,100])[coalesce(previous,0)+1]);
    INSERT INTO private.player_progress AS old
    VALUES(pid,run.map_id,run.layout_version,rating,solo,won_at,won_at,duration_ms)
    ON CONFLICT(player_id,map_id) DO UPDATE SET
      best_layout=CASE WHEN excluded.best_stars>old.best_stars THEN excluded.best_layout ELSE old.best_layout END,
      best_stars=greatest(old.best_stars,excluded.best_stars),
      unassisted=old.unassisted OR excluded.unassisted,
      first_win=least(old.first_win,excluded.first_win), last_win=greatest(old.last_win,excluded.last_win),
      best_ms=least(old.best_ms,excluded.best_ms);
    UPDATE private.puzzle_attempts SET stars=rating,coins_awarded=gain WHERE id=aid;
    DELETE FROM private.active_saves WHERE attempt=aid;
    RETURN gain;
END $$;

-- Trusted server supplies the catalogue price. Serialize all spending and imports per player.
CREATE FUNCTION private.buy(pid uuid, operation uuid, item text, cost integer)
RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE receipt private.player_purchases%ROWTYPE;
BEGIN
    PERFORM FROM private.players WHERE id=pid AND status='active' AND auth_user_id IS NOT NULL FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Active account required'; END IF;
    SELECT * INTO receipt FROM private.player_purchases WHERE operation_id=operation;
    IF FOUND THEN
        IF receipt.player_id<>pid OR receipt.item_id<>item THEN RAISE EXCEPTION 'Operation conflict'; END IF;
        RETURN operation;
    END IF;
    IF cost<=0 OR cost>(SELECT coins FROM private.balances WHERE player_id=pid) THEN
        RAISE EXCEPTION 'Invalid cost or insufficient coins';
    END IF;
    INSERT INTO private.player_purchases(operation_id,player_id,item_id,price_paid)
      VALUES(operation,pid,item,cost);
    RETURN operation;
END $$;

-- Caller verifies both credentials and explicit consent before invoking this operation.
-- No account yet means promotion in place. Existing accounts keep their ship settings.
CREATE FUNCTION private.link_guest(guest uuid, digest bytea, account uuid, provider_name text)
RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE source_id uuid; target_id uuid;
BEGIN
    SELECT player_id INTO source_id FROM private.player_identities
      WHERE guest_id=guest AND credential_digest=digest AND revoked_at IS NULL;
    IF source_id IS NULL OR account IS NULL THEN RAISE EXCEPTION 'Invalid link'; END IF;
    SELECT id INTO target_id FROM private.players WHERE auth_user_id=account;
    PERFORM FROM private.players WHERE id IN (source_id,target_id) ORDER BY id FOR UPDATE;
    IF private.resolve_player('guest',guest) IS DISTINCT FROM source_id
       OR (target_id IS NOT NULL AND private.resolve_player('account',account) IS DISTINCT FROM target_id)
    THEN RAISE EXCEPTION 'Inactive link'; END IF;
    UPDATE private.player_identities SET revoked_at=now(),linked_at=now()
      WHERE player_id=source_id AND revoked_at IS NULL;
    IF target_id IS NULL THEN
        UPDATE private.players SET auth_user_id=account,registered_at=now(),
          display_name=coalesce(nullif(btrim(provider_name),''),display_name) WHERE id=source_id;
        target_id := source_id;
    ELSE
        INSERT INTO private.player_progress AS old
        SELECT target_id,map_id,best_layout,best_stars,unassisted,first_win,last_win,best_ms
          FROM private.player_progress WHERE player_id=source_id
        ON CONFLICT(player_id,map_id) DO UPDATE SET
          best_layout=CASE WHEN excluded.best_stars>old.best_stars THEN excluded.best_layout ELSE old.best_layout END,
          best_stars=greatest(old.best_stars,excluded.best_stars),
          unassisted=old.unassisted OR excluded.unassisted,
          first_win=least(old.first_win,excluded.first_win), last_win=greatest(old.last_win,excluded.last_win),
          best_ms=least(old.best_ms,excluded.best_ms);
        DELETE FROM private.player_progress WHERE player_id=source_id;
        -- Keep the account receipt for duplicates. Original duplicate remains on the archived guest.
        UPDATE private.player_purchases g SET player_id=target_id WHERE player_id=source_id
          AND NOT EXISTS (SELECT FROM private.player_purchases a WHERE a.player_id=target_id AND a.item_id=g.item_id);
        UPDATE private.play_sessions SET player_id=target_id WHERE player_id=source_id;
        UPDATE private.puzzle_attempts SET player_id=target_id WHERE player_id=source_id;
        INSERT INTO private.player_ships SELECT target_id,ship_id,name,equipped_items,decorations
          FROM private.player_ships WHERE player_id=source_id ON CONFLICT DO NOTHING;
        INSERT INTO private.player_preferences SELECT target_id,chatter,tutorials,selected_ship
          FROM private.player_preferences WHERE player_id=source_id ON CONFLICT DO NOTHING;
        UPDATE private.player_identities SET player_id=target_id WHERE player_id=source_id;
        UPDATE private.players SET status='merged' WHERE id=source_id;
    END IF;
    IF (SELECT coins FROM private.balances WHERE player_id=target_id)<0 THEN
        RAISE EXCEPTION 'Purchase conflict requires review';
    END IF;
    RETURN target_id;
END $$;

REVOKE ALL ON ALL TABLES IN SCHEMA private FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated, service_role;
