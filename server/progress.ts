import {
  fresh,
  play,
  undo,
  consult,
  rating,
  finished,
  mapIds,
  puzzleFor,
  type Run,
} from "../src/game.ts";
import type { Frame } from "../src/replay.ts";
import { one, Problem, type Db } from "./core.ts";

/** Reject partial histories for authoritative progression. They remain available for analytics. */
function requireMove(valid: unknown): asserts valid {
  if (!valid)
    throw new Problem(409, "Complete, consistent campaign history required");
}

/** Rebuild the full save (including undo and paid clues) using the game's own rules.
 * Never infer a win from the client's outcome or number of submitted tokens. */
export function reconstruct(frames: Frame[], map: string, layout: number) {
  requireMove(
    frames.length && frames.length <= 2000 && frames[0].action === "start",
  );
  const level = frames[0].board.level;
  requireMove(mapIds[level] === map);
  const puzzle = puzzleFor({ ...fresh(level), layoutVersion: layout });
  const run: Run = { ...fresh(level, puzzle), layoutVersion: layout };
  let duration = 0;
  for (const [i, f] of frames.entries()) {
    const b = f.board;
    requireMove(
      f.scope === "campaign" &&
        f.rules === 1 &&
        f.sequence === i &&
        b.level === level &&
        b.layoutVersion === layout &&
        !finished(run),
    );
    duration += f.activeMs;
    const cell = f.cell;
    switch (f.action) {
      case "start":
        requireMove(i === 0);
        break;
      case "pause":
      case "resume":
        break;
      case "hint":
        consult(run);
        break;
      case "undo":
        requireMove(cell !== undefined && run.undo.at(-1) === cell);
        undo(run);
        break;
      case "mark":
      case "erase":
        requireMove(
          cell !== undefined &&
            play(run, cell, false) === "marked" &&
            run.marks.includes(cell) === (f.action === "mark"),
        );
        break;
      case "found":
      case "miss":
        requireMove(cell !== undefined && play(run, cell, true) === f.action);
        if (f.action === "miss") {
          requireMove(Number.isInteger(b.junkByCell[cell]));
          run.junkByCell[cell] = b.junkByCell[cell];
        }
        break;
      default:
        throw new Problem(409, "Attempt already closed");
    }
    requireMove(
      run.lives === b.lives &&
        run.mistakes === b.mistakes &&
        run.assisted === b.assisted &&
        ["tokens", "marks", "misses"].every(
          (key) =>
            JSON.stringify(run[key as keyof Run]) ===
            JSON.stringify(b[key as keyof Run]),
        ),
    );
  }
  return { run, duration };
}

/** Serialize saves and completions with ingestion under the player's lock.
 * The expected final event prevents a stale tab from saving a different position. */
export async function writeRun(
  db: Db,
  pid: string,
  aid: string,
  last: string,
  revision?: number,
) {
  const attempt = await one(
    db,
    "SELECT map_id,layout_version FROM private.puzzle_attempts WHERE player_id=$1 AND id=$2 AND mode='campaign' AND rules=1",
    pid,
    aid,
  );
  const { rows } = await db.query(
    "SELECT payload FROM private.activity WHERE player_id=$1 AND attempt=$2 ORDER BY sequence LIMIT 2001",
    [pid, aid],
  );
  requireMove(rows.at(-1)?.payload.id === last);
  const { run, duration } = reconstruct(
    rows.map((r) => r.payload),
    attempt.map_id,
    attempt.layout_version,
  );
  if (revision !== undefined) {
    requireMove(!finished(run));
    // A lost response must not make an identical retry a conflicting edit.
    const [current] = (
      await db.query(
        "SELECT revision,state->>'lastEventId' AS event FROM private.active_saves WHERE player_id=$1 AND attempt=$2",
        [pid, aid],
      )
    ).rows;
    if (current?.event === last && Number(current.revision) === revision + 1)
      return { revision: revision + 1 };
    const result = await one(
      db,
      "SELECT private.save_run($1,$2,$3,$4) AS revision",
      pid,
      aid,
      revision,
      JSON.stringify({ ...run, lastEventId: last }),
    );
    if (result.revision == null)
      throw new Problem(409, "Save revision conflict");
    return { revision: Number(result.revision) };
  }
  const stars = rating(run);
  requireMove(stars > 0);
  const result = await one(
    db,
    "SELECT private.finish_run($1,$2,$3,$4,$5,now()) AS awarded",
    pid,
    aid,
    stars,
    !run.assisted,
    duration,
  );
  return { stars, awarded: result.awarded, ...(await balance(db, pid)) };
}

/** Return a fresh total even after retrying an already accepted command. */
export async function balance(db: Db, pid: string) {
  return one(
    db,
    "SELECT coins::integer FROM private.balances WHERE player_id=$1",
    pid,
  );
}

/** Read only the verified player's data. Keep local device settings out of cloud state. */
export async function gameState(db: Db, pid: string) {
  const read = async (table: string, fields: string) =>
    (
      await db.query(
        "SELECT " + fields + " FROM private." + table + " WHERE player_id=$1",
        [pid],
      )
    ).rows;
  return {
    ...(await balance(db, pid)),
    // The existing best_ms measures active time. Read solve times only from
    // the first completed board of each awarded attempt, so later uploads
    // cannot change an already recorded time. Guest links move these rows too.
    progress: (
      await db.query(
        `SELECT p.map_id,p.best_layout,p.best_stars,p.unassisted,p.best_ms,p.first_win,p.last_win,
          (SELECT min((win.payload->>'solveMs')::bigint)::float8
           FROM private.puzzle_attempts a
           JOIN private.puzzle_versions v USING (map_id,layout_version)
           CROSS JOIN LATERAL (
             SELECT e.payload FROM private.activity e
             WHERE e.attempt=a.id AND e.player_id=a.player_id AND e.action='found'
               AND jsonb_array_length(e.payload#>'{board,tokens}')=v.grid_size
             ORDER BY e.sequence LIMIT 1
           ) win
           WHERE a.player_id=p.player_id AND a.map_id=p.map_id
             AND a.mode='campaign' AND a.stars>0) AS best_solve_ms
         FROM private.player_progress p WHERE p.player_id=$1`,
        [pid],
      )
    ).rows,
    saves: await read(
      "active_saves",
      "attempt,revision::integer,state - 'lastEventId' AS state,updated_at",
    ),
    purchases: await read(
      "player_purchases",
      "item_id,price_paid,purchased_at",
    ),
    ships: await read(
      "player_ships",
      "ship_id,name,decorations,equipped_items",
    ),
    preferences:
      (
        await read("player_preferences", "chatter,tutorials,selected_ship")
      )[0] ?? null,
  };
}

/** Retire only the verified player's saved branch after a terminal move.
 * A retry after deletion succeeds. Stale positions cannot remove a newer save. */
export async function closeRun(
  db: Db,
  pid: string,
  aid: string,
  last: string,
  revision: number,
) {
  const row = await one(
    db,
    `SELECT e.id,e.action,e.payload->>'outcome' AS outcome,s.revision
 FROM private.activity e JOIN private.puzzle_attempts a ON e.attempt=a.id
 LEFT JOIN private.active_saves s ON s.attempt=e.attempt
 WHERE e.player_id=$1 AND e.attempt=$2 AND a.mode='campaign' AND a.stars IS NULL
 ORDER BY e.sequence DESC LIMIT 1`,
    pid,
    aid,
  );
  if (
    row.id !== last ||
    !(
      row.action === "restart" ||
      row.action === "leave" ||
      (row.action === "miss" && row.outcome === "lost")
    ) ||
    (row.revision != null && Number(row.revision) !== revision)
  )
    throw new Problem(409, "Save conflict");
  await db.query(
    "DELETE FROM private.active_saves WHERE player_id=$1 AND attempt=$2 AND revision=$3",
    [pid, aid, revision],
  );
  return { closed: true };
}
