import first from "../docs/phase-0a/levels/level_0001.json" with { type: "json" };
import second from "../docs/phase-0a/levels/level_0002.json" with { type: "json" };
import third from "../docs/phase-0a/levels/level_0003.json" with { type: "json" };

export const health = {
  easy: { capacity: 3, refill: 3 },
  medium: { capacity: 3, refill: 1 },
  hard: { capacity: 3, refill: 0 },
  master: { capacity: 2, refill: 0 },
};
type Band = keyof typeof health;
function band(value: string): Band {
  if (!Object.hasOwn(health, value))
    throw new Error("Unknown difficulty " + value);
  return value as Band;
}

const index = ([row, col]: number[]) => row * 8 + col;
export const maps = [first, second, third].map((level) => {
  const regions: number[] = [];
  for (const region of level.regions)
    for (const cell of region.cells) regions[index(cell)] = region.id;
  return {
    band: band(level.difficulty.band),
    regions,
    solution: level.solution.map(index),
  };
});
export const coins = [0, 30, 60, 100];
export function fresh(level = 0, puzzle = maps[level]) {
  return {
    level,
    lives: health[puzzle.band].capacity,
    mistakes: 0,
    tokens: [] as number[],
    misses: [] as number[],
    marks: [] as number[],
    undo: [] as number[],
  };
}
export type Run = ReturnType<typeof fresh>;
export type Puzzle = (typeof maps)[number];
/** Explain exclusions from visible tokens alone, including on smaller training boards. */
export function conflict(a: number, b: number, regions: number[]) {
  const size = Math.sqrt(regions.length);
  const row = Math.abs(Math.floor(a / size) - Math.floor(b / size)),
    col = Math.abs((a % size) - (b % size));
  if (!row) return "same row";
  if (!col) return "same column";
  if (row === 1 && col === 1) return "touching corners";
  if (regions[a] === regions[b]) return "same island";
}
export function blocked(a: number, b: number, regions: number[]) {
  return !!conflict(a, b, regions);
}
export function state(run: Run, i: number, puzzle = maps[run.level]) {
  if (run.tokens.includes(i)) return "token";
  if (run.misses.includes(i)) return "miss";
  if (run.tokens.some((t) => blocked(t, i, puzzle.regions))) return "seal";
  return run.marks.includes(i) ? "mark" : "empty";
}
export function finished(run: Run, puzzle = maps[run.level]) {
  return !run.lives || run.tokens.length === puzzle.solution.length;
}
function toggle(run: Run, i: number) {
  run.marks = run.marks.includes(i)
    ? run.marks.filter((m) => m !== i)
    : [...run.marks, i];
}
export function undo(run: Run, puzzle = maps[run.level]) {
  if (finished(run, puzzle)) return;
  const i = run.undo.pop();
  if (i !== undefined) toggle(run, i);
}
export function play(
  run: Run,
  i: number,
  dig: boolean,
  puzzle = maps[run.level],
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
    run.misses.push(i);
    run.mistakes++;
    // Prior pencil toggles must never undo a confirmed miss.
    run.undo = run.undo.filter((j) => j !== i);
    run.lives--;
    return "miss";
  }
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
  if (!run.lives || run.tokens.length !== 8) return 0;
  return run.mistakes === 0 ? 3 : run.mistakes <= 2 ? 2 : 1;
}
export function record(run: Run, best: number[]) {
  const stars = rating(run);
  if (!stars) return 0;
  const old = best[run.level];
  best[run.level] = Math.max(old, stars);
  return coins[best[run.level]] - coins[old];
}
