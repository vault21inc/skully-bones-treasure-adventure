import type { Db } from "./core.ts";

/** Small playtest summary. Only send per-attempt and per-session statistics.
 * Leave board payloads and individual moves behind separate on-demand routes. */
export async function snapshot(db: Db, owner: string) {
  const players = (
    await db.query(
      `SELECT p.id,p.display_name AS name,p.auth_user_id AS account,
 coalesce(p.auth_user_id=$1,false) AS owner,p.created_at,p.last_seen,s.presence,s.heartbeat_at,
 v.verified_email AS email,v.first_seen AS first_login,v.last_seen AS login,v.provider
 FROM private.players p JOIN private.presence s ON s.player_id=p.id
 LEFT JOIN private.account_visits v ON v.account_id=p.auth_user_id
 ORDER BY p.last_seen DESC NULLS LAST,p.created_at DESC`,
      [owner],
    )
  ).rows;
  const sessions = (
    await db.query(`SELECT s.id,s.player_id,s.device,s.os,s.browser,s.started_at,s.ended_at,
 s.heartbeat_at, max(e.occurred_at) AS last_action, coalesce(sum(e.active_ms),0)::float8 AS ms,
 array_agg(DISTINCT e.attempt) FILTER(WHERE e.attempt IS NOT NULL) AS attempts
 FROM private.play_sessions s LEFT JOIN private.activity e ON e.session_id=s.id
 GROUP BY s.id ORDER BY s.started_at DESC`)
  ).rows;
  const attempts = (
    await db.query(`SELECT s.attempt AS id,s.player_id,s.started_at,s.last_action,s.received,
 s.map,s.outcome,s.hints::int,s.paid_hints::int,s.misses::int,s.undos::int,s.marks::int,s.active_ms::float8 AS ms,
 a.layout_version AS version,a.mode,a.stars,e.action,e.session_id,
 (e.payload#>>'{board,assisted}')::boolean AS assisted,
 (e.payload#>>'{board,lives}')::int AS lives,jsonb_array_length(e.payload#>'{board,tokens}') AS finds
 FROM private.attempt_summary s JOIN private.puzzle_attempts a ON a.id=s.attempt
 JOIN private.activity e ON e.attempt=s.attempt AND e.sequence=s.last_sequence
 ORDER BY e.occurred_at DESC,s.received DESC`)
  ).rows;
  const notifications = (
    await db.query(`SELECT account_id,first_seen,verified_email AS email,display_name AS name,mail_attempts,mail_error,retry_at,sent_at,
 CASE WHEN sent_at IS NOT NULL THEN 'Accepted'
 WHEN retry_at<=now() AND (mail_attempts>=5 OR mail_started_at<=now()-interval '23 hours') THEN 'Review'
 WHEN mail_error IS NOT NULL AND mail_error<>'No receipt' THEN 'Retry'
 ELSE 'Pending' END AS status FROM private.account_visits ORDER BY first_seen DESC`)
  ).rows;
  return { players, sessions, attempts, notifications };
}

/** A sample attempt selects the exact layout and game mode. Only adjacent frames
 * can establish which action came before a hint. Client filters by attempt IDs. */
export async function heat(db: Db, id: string) {
  return (
    await db.query(
      `WITH moves AS (
 SELECT e.attempt,e.action,e.cell,e.sequence,
 lag(e.sequence) OVER w AS prev,lag(e.cell) OVER w AS prior_cell,
 count(*) FILTER(WHERE e.action='found') OVER w AS finds
 FROM private.puzzle_attempts sample JOIN private.puzzle_attempts a USING(map_id,layout_version,mode)
 JOIN private.activity e ON e.attempt=a.id WHERE sample.id=$1
 WINDOW w AS (PARTITION BY e.attempt ORDER BY e.sequence))
 SELECT attempt,action,CASE WHEN action='hint' THEN prior_cell ELSE cell END AS cell
 FROM moves WHERE action IN ('miss','mark') OR (action='found' AND finds=1)
 OR (action='hint' AND prev=sequence-1 AND prior_cell IS NOT NULL)`,
      [id],
    )
  ).rows;
}
