import {
  mapIds,
  puzzleFor,
  layoutVersion as currentVersion,
} from "../src/game.ts";

/** Validate a complete batch before storage. The authenticated owner must
 * come from a verified server session, never the body or a client-chosen ID.
 * Client histories are observations, never a source of progress or currency. */
export async function receiveActivity(db, owner, events) {
  if (!owner || !["guest", "account"].includes(owner.kind) || !uuid(owner.id))
    throw Error("Missing verified owner");
  if (!Array.isArray(events) || !events.length || events.length > 50)
    throw Error("Expected 1–50 events");
  const rows = events.map((event) => validate(event, owner));
  if (new Set(rows.map((row) => row.id)).size !== rows.length)
    throw Error("Duplicate event in batch");
  const result = await db.query(
    `SELECT id FROM private.ingest_activity($1,$2,$3::jsonb)`,
    [owner.kind, owner.id, JSON.stringify(rows)],
  );
  return result.rows.map((row) => row.id);
}

const actions = new Set([
  "start",
  "resume",
  "pause",
  "leave",
  "restart",
  "hint",
  "undo",
  "mark",
  "erase",
  "found",
  "miss",
]);
/** Reject malformed event identifiers before they reach PostgreSQL. */
function uuid(value) {
  return (
    typeof value === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value)
  );
}
/** Accept only versioned gameplay fields and bound the size of a recorded board. */
function validate(event, owner) {
  if (
    !event ||
    !uuid(event.id) ||
    !uuid(event.guest) ||
    !uuid(event.session) ||
    !uuid(event.attempt) ||
    (owner.kind === "guest" && owner.id !== event.guest)
  )
    throw Error("Invalid event identity");
  const {
    id,
    session,
    attempt,
    sequence,
    scope,
    at,
    activeMs,
    solveMs,
    action,
    cell,
    outcome,
    rules,
    board,
  } = event;
  if (
    !actions.has(action) ||
    rules !== 1 ||
    !["playing", "won", "lost", "restart", "leave"].includes(outcome) ||
    !Number.isInteger(sequence) ||
    sequence < 0 ||
    sequence > 2147483647 ||
    !Number.isInteger(activeMs) ||
    activeMs < 0 ||
    activeMs > 30000 ||
    typeof at !== "string" ||
    new Date(at).toISOString() !== at ||
    !board ||
    !Number.isInteger(board.level) ||
    board.level < 0 ||
    board.level >= mapIds.length ||
    (scope !== "campaign" && scope !== String(board.level)) ||
    (cell !== undefined && (!Number.isInteger(cell) || cell < 0 || cell >= 144))
  )
    throw Error("Invalid event");
  const {
    level,
    layoutVersion,
    lives,
    mistakes,
    assisted,
    tokens,
    misses,
    junkByCell,
    marks,
    clue,
  } = board;
  const size = puzzleFor(board)?.regions.length;
  const cells = (value) =>
    Array.isArray(value) &&
    value.length <= size &&
    value.every((n) => Number.isInteger(n) && n >= 0 && n < size);
  if (
    !size ||
    cell >= size ||
    !Number.isInteger(layoutVersion) ||
    layoutVersion < 1 ||
    layoutVersion > currentVersion ||
    !Number.isInteger(lives) ||
    lives < 0 ||
    lives > 3 ||
    !Number.isInteger(mistakes) ||
    mistakes < 0 ||
    typeof assisted !== "boolean" ||
    ![tokens, misses, marks].every(cells) ||
    !junkByCell ||
    typeof junkByCell !== "object" ||
    Object.entries(junkByCell).some(
      ([key, value]) =>
        !misses.includes(Number(key)) ||
        String(Number(key)) !== key ||
        !Number.isInteger(value) ||
        value < 0 ||
        value > 5,
    )
  )
    throw Error("Invalid board");
  // Optional for old clients and pre-timer saves. Keep this observation
  // separate from the capped active interval used by every analytics report.
  if (
    solveMs !== undefined &&
    (!Number.isSafeInteger(solveMs) ||
      solveMs <= 0 ||
      scope !== "campaign" ||
      action !== "found" ||
      outcome !== "won" ||
      tokens.length !== Math.sqrt(size) ||
      lives <= 0)
  )
    throw Error("Invalid solve time");
  if (clue && (!cells(clue.squares) || !cells(clue.evidence ?? [])))
    throw Error("Invalid clue");
  return {
    id,
    session,
    attempt,
    sequence,
    scope,
    at,
    activeMs,
    ...(solveMs === undefined ? {} : { solveMs }),
    action,
    cell,
    outcome,
    rules,
    board: {
      level,
      layoutVersion,
      lives,
      mistakes,
      assisted,
      tokens,
      misses,
      junkByCell,
      marks,
      undo: [],
      clue: clue
        ? { squares: clue.squares, evidence: clue.evidence ?? [] }
        : undefined,
    },
  };
}
