import { finished, type Run } from "./game.ts";

export type Action =
  | "start"
  | "resume"
  | "mark"
  | "erase"
  | "undo"
  | "found"
  | "miss"
  | "hint"
  | "restart"
  | "leave"
  | "pause";
export type Frame = {
  id: string;
  guest: string;
  session: string;
  attempt: string;
  scope: string;
  sequence: number;
  at: string;
  activeMs: number;
  /** Total visible puzzle time on a timed campaign win, independent of activeMs. */
  solveMs?: number;
  action: Action;
  cell?: number;
  board: Run;
  outcome: "playing" | "won" | "lost" | "restart" | "leave";
  rules: 1;
};
export type Move = Pick<
  Frame,
  | "id"
  | "at"
  | "activeMs"
  | "solveMs"
  | "action"
  | "cell"
  | "board"
  | "scope"
  | "session"
>;

/** Copy only board data. Playback needs the resulting marks, never a mutable undo stack. */
export function snapshot(run: Run): Run {
  const {
    level,
    layoutVersion,
    lives,
    mistakes,
    assisted,
    clue,
    tokens,
    misses,
    junkByCell,
    marks,
  } = run;
  return structuredClone({
    level,
    layoutVersion,
    lives,
    mistakes,
    assisted,
    clue,
    tokens,
    misses,
    junkByCell,
    marks,
    undo: [],
  });
}

/** Continue the matching saved position only. A stale tab or a changed board
 * forks into a partial attempt instead of splicing unrelated moves together. */
export function nextFrame(
  guest: string,
  last: Frame | undefined,
  move: Move,
  previous?: string,
): Frame {
  const resume = move.action === "resume";
  const match =
    last &&
    last.outcome === "playing" &&
    last.scope === move.scope &&
    (resume
      ? JSON.stringify(last.board) === JSON.stringify(move.board)
      : last.id === previous);
  const continuing = match && move.action !== "start";
  const { board, action } = move;
  const untouched =
    !board.mistakes &&
    !board.assisted &&
    !board.tokens.length &&
    !board.marks.length;
  return {
    ...move,
    guest,
    rules: 1,
    attempt: continuing ? last.attempt : crypto.randomUUID(),
    sequence: continuing ? last.sequence + 1 : 0,
    action: resume && untouched && !continuing ? "start" : action,
    outcome: finished(board)
      ? board.lives
        ? "won"
        : "lost"
      : action === "restart" || action === "leave"
        ? action
        : "playing",
  };
}

/** Order a single history by sequence, never by the player's wall clock.
 * Report partial recordings explicitly so gaps cannot look like legal moves. */
export function history(records: Frame[]) {
  const frames = records.slice().sort((a, b) => a.sequence - b.sequence);
  const incomplete =
    frames[0]?.action !== "start" ||
    frames.some((f, i) => f.sequence !== i || f.attempt !== frames[0].attempt);
  return { frames, incomplete };
}

/** Return an isolated position for stepping through a replay without running game logic. */
export function position(frames: Frame[], sequence: number) {
  const frame = frames.find((f) => f.sequence === sequence);
  return frame && structuredClone(frame);
}
