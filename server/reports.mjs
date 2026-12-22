/** Restrict each query to a server-verified administrator. The HTTP adapter
 * must construct this identity after authorization, never from request data. */
function authorize(principal) {
  if (principal?.role !== "admin" || !principal.accountId)
    throw Error("Administrator required");
}

/** Keep verified sign-ins separate from pseudonymous guest activity.
 * Results contain contact information and must stay on the private dashboard. */
export async function recentSignIns(db, principal) {
  authorize(principal);
  const result = await db.query(
    `SELECT account_id, first_seen, last_seen, provider, display_name, verified_email,
      sent_at IS NOT NULL AS notified
     FROM private.account_visits
     ORDER BY last_seen DESC,account_id LIMIT 100`,
  );
  return result.rows;
}

/** Return one player's latest attempts in order of last server receipt.
 * Event time and receipt time are separate so offline uploads never imply presence. */
export async function playerAttempts(db, principal, kind, ownerId) {
  authorize(principal);
  if (!["guest", "account"].includes(kind) || !ownerId)
    throw Error("Expected a player");
  const result = await db.query(
    `SELECT attempt, max(received_at) AS received, max(sequence) AS last_sequence,
      count(*) AS positions, sum((payload->>'activeMs')::integer) AS active_ms,
      count(*) FILTER (WHERE payload->>'action'='hint') AS hints,
      count(*) FILTER (WHERE payload->>'action'='miss') AS misses,
      count(*) FILTER (WHERE payload->>'action'='undo') AS undos,
      (array_agg(payload->>'outcome' ORDER BY sequence DESC))[1] AS outcome,
      (array_agg(payload->>'at' ORDER BY sequence DESC))[1] AS last_action,
      min((payload->'board'->>'level')::integer)+1 AS map
     FROM private.activity WHERE owner_kind=$1 AND owner_id=$2
     GROUP BY attempt ORDER BY received DESC,attempt LIMIT 100`,
    [kind, ownerId],
  );
  return result.rows;
}

/** Load only the named player's attempt. The read-only viewer checks for gaps
 * before playback and never invokes the reward or save paths. */
export async function attemptFrames(db, principal, kind, ownerId, attemptId) {
  authorize(principal);
  if (!["guest", "account"].includes(kind) || !ownerId || !attemptId)
    throw Error("Expected a player and attempt");
  const result = await db.query(
    `SELECT payload FROM private.activity
     WHERE owner_kind=$1 AND owner_id=$2 AND attempt=$3 ORDER BY sequence`,
    [kind, ownerId, attemptId],
  );
  return result.rows.map((row) => row.payload);
}
