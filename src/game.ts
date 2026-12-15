import first from "../docs/phase-0a/levels/level_0001.json" with { type: "json" };
import second from "../docs/phase-0a/levels/level_0002.json" with { type: "json" };
import third from "../docs/phase-0a/levels/level_0003.json" with { type: "json" };

const index = ([row, col]: number[]) => row * 8 + col;
export const maps = [first, second, third].map((level) => {
  const regions: number[] = [];
  for (const region of level.regions)
    for (const cell of region.cells) regions[index(cell)] = region.id;
  return { regions, solution: level.solution.map(index) };
});
export const coins = [0, 30, 60, 100];
export function fresh(level = 0) {
  return {
    level,
    lives: 3,
    tokens: [] as number[],
    marks: [] as number[],
    undo: [] as number[],
  };
}
export type Run = ReturnType<typeof fresh>;
export function blocked(a: number, b: number, regions: number[]) {
  const row = Math.abs((a >> 3) - (b >> 3)),
    col = Math.abs((a % 8) - (b % 8));
  return (
    row === 0 ||
    col === 0 ||
    Math.max(row, col) < 2 ||
    regions[a] === regions[b]
  );
}
export function state(run: Run, i: number) {
  if (run.tokens.includes(i)) return "token";
  if (run.tokens.some((t) => blocked(t, i, maps[run.level].regions)))
    return "seal";
  return run.marks.includes(i) ? "mark" : "empty";
}
export function finished(run: Run) {
  return !run.lives || run.tokens.length === 8;
}
function toggle(run: Run, i: number) {
  run.marks = run.marks.includes(i)
    ? run.marks.filter((m) => m !== i)
    : [...run.marks, i];
}
export function undo(run: Run) {
  if (finished(run)) return;
  const i = run.undo.pop();
  if (i !== undefined) toggle(run, i);
}
export function play(run: Run, i: number, dig: boolean) {
  const current = state(run, i);
  if (finished(run) || current === "token" || current === "seal")
    return "locked";
  if (!dig) {
    toggle(run, i);
    run.undo.push(i);
    return "marked";
  }
  if (current === "mark") return "clear";
  if (!maps[run.level].solution.includes(i)) {
    run.lives--;
    return "miss";
  }
  run.tokens.push(i);
  const allowed = (j: number) => !blocked(i, j, maps[run.level].regions);
  run.marks = run.marks.filter(allowed);
  run.undo = run.undo.filter(allowed);
  return "found";
}
export function record(run: Run, best: number[]) {
  if (run.tokens.length !== 8) return 0;
  const old = best[run.level];
  best[run.level] = Math.max(old, run.lives);
  return coins[best[run.level]] - coins[old];
}
