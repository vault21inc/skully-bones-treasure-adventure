import { health, layoutVersion, maps, puzzleFor } from "./campaign.ts";
import { blocked, clueFor, type Clue } from "./hints.ts";
import { pickJunk } from "./junk.ts";

export const coins = [0, 30, 60, 100];
export function fresh(level = 0, puzzle = maps[level]) {
  return {
    level,
    layoutVersion,
    lives: health[puzzle.band].capacity,
    mistakes: 0,
    assisted: false,
    clue: undefined as Clue | undefined,
    tokens: [] as number[],
    misses: [] as number[],
    junkByCell: {} as Record<number, number>,
    marks: [] as number[],
    undo: [] as number[],
  };
}
export type Run = ReturnType<typeof fresh>;
export type Puzzle = (typeof maps)[number];
export function state(run: Run, i: number, puzzle = puzzleFor(run)) {
  if (run.tokens.includes(i)) return "token";
  if (run.misses.includes(i)) return "miss";
  if (run.tokens.some((t) => blocked(t, i, puzzle.regions))) return "seal";
  return run.marks.includes(i) ? "mark" : "empty";
}
export function finished(run: Run, puzzle = puzzleFor(run)) {
  return !run.lives || run.tokens.length === puzzle.solution.length;
}
function toggle(run: Run, i: number) {
  run.marks = run.marks.includes(i)
    ? run.marks.filter((m) => m !== i)
    : [...run.marks, i];
}
export function undo(run: Run, puzzle = puzzleFor(run)) {
  if (finished(run, puzzle)) return;
  const i = run.undo.pop();
  if (i !== undefined) toggle(run, i);
}
export function play(
  run: Run,
  i: number,
  dig: boolean,
  puzzle = puzzleFor(run),
) {
  const current = state(run, i, puzzle);
  if (finished(run, puzzle) || (current !== "empty" && current !== "mark"))
    return "locked";
  if (!dig) {
    toggle(run, i);
    run.undo.push(i);
    return "marked";
  }
  if (current === "mark") return "clear";
  if (!puzzle.solution.includes(i)) {
    const previous = run.misses.at(-1);
    run.junkByCell[i] = pickJunk(
      previous === undefined ? undefined : run.junkByCell[previous],
    );
    run.misses.push(i);
    run.mistakes++;
    // Prior pencil toggles must never undo a confirmed miss.
    run.undo = run.undo.filter((j) => j !== i);
    run.lives--;
    return "miss";
  }
  run.clue = undefined;
  run.tokens.push(i);
  const { capacity, refill } = health[puzzle.band];
  run.lives = Math.min(capacity, run.lives + refill);
  const allowed = (j: number) => !blocked(i, j, puzzle.regions);
  run.marks = run.marks.filter(allowed);
  run.undo = run.undo.filter(allowed);
  return "found";
}
/** Recovery protects the attempt, but only a clean solve earns three stars. */
export function rating(run: Run) {
  if (!run.lives || run.tokens.length !== puzzleFor(run).solution.length)
    return 0;
  return run.mistakes === 0 ? 3 : run.mistakes <= 2 ? 2 : 1;
}
export function record(run: Run, best: number[], solo?: number[]) {
  const stars = rating(run);
  if (!stars) return 0;
  if (solo && run.assisted === false && !solo.includes(run.level))
    solo.push(run.level);
  const old = best[run.level] ?? 0;
  best[run.level] = Math.max(old, stars);
  return coins[best[run.level]] - coins[old];
}

/** A confirmed consultation covers follow-up deductions until the next find, even after reload. */
export function consult(run: Run, puzzle = puzzleFor(run)) {
  if (finished(run, puzzle)) return;
  if (run.clue) {
    if (run.clue.family || run.clue.derived || run.clue.squares.length > 1) {
      const next = clueFor(run, puzzle.regions);
      if (!next) {
        // Keep the paid consultation if a mark is undone, but retire its highlights.
        run.clue.squares = [];
        run.clue.evidence = [];
        return;
      }
      run.clue = next;
    }
    return run.clue;
  }
  if (run.lives <= 1) return;
  const clue = clueFor(run, puzzle.regions);
  if (!clue) return;
  run.lives--;
  run.assisted = true;
  run.clue = clue;
  return clue;
}
