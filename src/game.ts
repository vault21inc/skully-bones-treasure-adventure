import { pickJunk } from "./beachFinds.ts";
import { blocked, clueFor, type Clue } from "./hints.ts";
export { blocked, conflict, clueFor, explainClue } from "./hints.ts";
import map4 from "../docs/phase-1f/levels/level_0004.json" with { type: "json" };
import map5 from "../docs/phase-1h/levels/level_0005.json" with { type: "json" };
import map6 from "../docs/phase-1h/levels/level_0006.json" with { type: "json" };
import map7 from "../docs/phase-1k/resistance/levels/level_0007.json" with { type: "json" };
import v4Map7 from "../docs/phase-1h/levels/level_0007.json" with { type: "json" };
import map8 from "../docs/phase-1k/resistance/levels/level_0008.json" with { type: "json" };
import v4Map8 from "../docs/phase-1h/levels/level_0008.json" with { type: "json" };
import map9 from "../docs/phase-1k/resistance/levels/level_0009.json" with { type: "json" };
import v4Map9 from "../docs/phase-1j/levels/level_0009.json" with { type: "json" };
import map10 from "../docs/phase-1k/resistance/levels/level_0010.json" with { type: "json" };
import v4Map10 from "../docs/phase-1j/levels/level_0010.json" with { type: "json" };
import map11 from "../docs/phase-1k/resistance/levels/level_0011.json" with { type: "json" };
import v4Map11 from "../docs/phase-1k/levels/level_0011.json" with { type: "json" };
import map12 from "../docs/phase-1k/resistance/levels/level_0012.json" with { type: "json" };
import v4Map12 from "../docs/phase-1k/levels/level_0012.json" with { type: "json" };
import map13 from "../docs/phase-1k/resistance/levels/level_0013.json" with { type: "json" };
import v4Map13 from "../docs/phase-1k/levels/level_0013.json" with { type: "json" };
import map14 from "../docs/phase-1k/resistance/levels/level_0014.json" with { type: "json" };
import v4Map14 from "../docs/phase-1k/levels/level_0014.json" with { type: "json" };
import map15 from "../docs/phase-1k/resistance/levels/level_0015.json" with { type: "json" };
import v4Map15 from "../docs/phase-1k/levels/level_0015.json" with { type: "json" };
import map16 from "../docs/phase-1k/resistance/levels/level_0016.json" with { type: "json" };
import v4Map16 from "../docs/phase-1k/levels/level_0016.json" with { type: "json" };
import map17 from "../docs/phase-1k/resistance/levels/level_0017.json" with { type: "json" };
import v4Map17 from "../docs/phase-1k/levels/level_0017.json" with { type: "json" };
import map18 from "../docs/phase-1k/resistance/levels/level_0018.json" with { type: "json" };
import v4Map18 from "../docs/phase-1k/levels/level_0018.json" with { type: "json" };
import map19 from "../docs/phase-1k/resistance/levels/level_0019.json" with { type: "json" };
import v4Map19 from "../docs/phase-1k/levels/level_0019.json" with { type: "json" };
import map20 from "../docs/phase-1k/resistance/levels/level_0020.json" with { type: "json" };
import v4Map20 from "../docs/phase-1k/levels/level_0020.json" with { type: "json" };
import map21 from "../docs/phase-1k/resistance/levels/level_0021.json" with { type: "json" };
import v4Map21 from "../docs/phase-1k/levels/level_0021.json" with { type: "json" };
import map22 from "../docs/phase-1k/resistance/levels/level_0022.json" with { type: "json" };
import v4Map22 from "../docs/phase-1k/levels/level_0022.json" with { type: "json" };
import map23 from "../docs/phase-1k/resistance/levels/level_0023.json" with { type: "json" };
import v4Map23 from "../docs/phase-1k/levels/level_0023.json" with { type: "json" };
import map24 from "../docs/phase-1k/resistance/levels/level_0024.json" with { type: "json" };
import v4Map24 from "../docs/phase-1k/levels/level_0024.json" with { type: "json" };
import map25 from "../docs/phase-1k/resistance/levels/level_0025.json" with { type: "json" };
import v4Map25 from "../docs/phase-1k/levels/level_0025.json" with { type: "json" };
import priorHard from "../docs/phase-1h/levels/level_0009.json" with { type: "json" };
import priorMaster from "../docs/phase-1i/levels/level_0010.json" with { type: "json" };
import smallerFinale from "../docs/phase-1h/levels/level_0010.json" with { type: "json" };
import original5 from "../docs/phase-1f/levels/level_0005.json" with { type: "json" };
import original6 from "../docs/phase-1f/levels/level_0006.json" with { type: "json" };
import original7 from "../docs/phase-1f/levels/level_0007.json" with { type: "json" };
import original8 from "../docs/phase-1f/levels/level_0008.json" with { type: "json" };
import original9 from "../docs/phase-1f/levels/level_0009.json" with { type: "json" };
import original10 from "../docs/phase-1f/levels/level_0010.json" with { type: "json" };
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

function unpack(level: typeof map5) {
  const index = ([row, col]: number[]) => row * level.size + col;
  const regions: number[] = [];
  for (const region of level.regions)
    for (const cell of region.cells) regions[index(cell)] = region.id;
  return {
    band: band(level.difficulty.band),
    regions,
    solution: level.solution.map(index),
  };
}
import map26 from "../docs/phase-2/mail/levels/level_0026.json" with { type: "json" };
import map27 from "../docs/phase-2/mail/levels/level_0027.json" with { type: "json" };
import map28 from "../docs/phase-2/mail/levels/level_0028.json" with { type: "json" };
import map29 from "../docs/phase-2/mail/levels/level_0029.json" with { type: "json" };
import map30 from "../docs/phase-2/mail/levels/level_0030.json" with { type: "json" };
import map31 from "../docs/phase-2/mail/levels/level_0031.json" with { type: "json" };
import map32 from "../docs/phase-2/mail/levels/level_0032.json" with { type: "json" };
import map33 from "../docs/phase-2/mail/levels/level_0033.json" with { type: "json" };
import map34 from "../docs/phase-2/mail/levels/level_0034.json" with { type: "json" };
import map35 from "../docs/phase-2/mail/levels/level_0035.json" with { type: "json" };
import map36 from "../docs/phase-2/mail/levels/level_0036.json" with { type: "json" };
import map37 from "../docs/phase-2/mail/levels/level_0037.json" with { type: "json" };
import map38 from "../docs/phase-2/mail/levels/level_0038.json" with { type: "json" };
import map39 from "../docs/phase-2/mail/levels/level_0039.json" with { type: "json" };
import map40 from "../docs/phase-2/mail/levels/level_0040.json" with { type: "json" };
import map41 from "../docs/phase-2/mail/levels/level_0041.json" with { type: "json" };
import map42 from "../docs/phase-2/mail/levels/level_0042.json" with { type: "json" };
import map43 from "../docs/phase-2/mail/levels/level_0043.json" with { type: "json" };
import map44 from "../docs/phase-2/mail/levels/level_0044.json" with { type: "json" };
import map45 from "../docs/phase-2/mail/levels/level_0045.json" with { type: "json" };
import map46 from "../docs/phase-2/mail/levels/level_0046.json" with { type: "json" };
import map47 from "../docs/phase-2/mail/levels/level_0047.json" with { type: "json" };
import map48 from "../docs/phase-2/mail/levels/level_0048.json" with { type: "json" };
import map49 from "../docs/phase-2/mail/levels/level_0049.json" with { type: "json" };
import map50 from "../docs/phase-2/mail/levels/level_0050.json" with { type: "json" };

const campaign = [
  first,
  second,
  third,
  map4,
  map5,
  map6,
  map7,
  map8,
  map9,
  map10,
  map11,
  map12,
  map13,
  map14,
  map15,
  map16,
  map17,
  map18,
  map19,
  map20,
  map21,
  map22,
  map23,
  map24,
  map25,
  map26,
  map27,
  map28,
  map29,
  map30,
  map31,
  map32,
  map33,
  map34,
  map35,
  map36,
  map37,
  map38,
  map39,
  map40,
  map41,
  map42,
  map43,
  map44,
  map45,
  map46,
  map47,
  map48,
  map49,
  map50,
];
export const mapIds = campaign.map((level) => level.id);
export const maps = campaign.map(unpack);
const originalMaps = [
  original5,
  original6,
  original7,
  original8,
  original9,
  original10,
].map(unpack);

export const layoutVersion = 6;
// The first mail release used different board sizes and heart rules.
import v5Map26 from "../docs/phase-2/mail/v5/level_0026.json" with { type: "json" };
import v5Map27 from "../docs/phase-2/mail/v5/level_0027.json" with { type: "json" };
import v5Map28 from "../docs/phase-2/mail/v5/level_0028.json" with { type: "json" };
import v5Map29 from "../docs/phase-2/mail/v5/level_0029.json" with { type: "json" };
import v5Map30 from "../docs/phase-2/mail/v5/level_0030.json" with { type: "json" };
const originalMail = [v5Map26, v5Map27, v5Map28, v5Map29, v5Map30].map(unpack);
// Preserve the original Hard and Master boards for campaign saves.
const versionFour = [
  v4Map7,
  v4Map8,
  v4Map9,
  v4Map10,
  v4Map11,
  v4Map12,
  v4Map13,
  v4Map14,
  v4Map15,
  v4Map16,
  v4Map17,
  v4Map18,
  v4Map19,
  v4Map20,
  v4Map21,
  v4Map22,
  v4Map23,
  v4Map24,
  v4Map25,
].map(unpack);
const previousHard = unpack(priorHard);
const previousMaster = unpack(priorMaster);
const previousFinale = unpack(smallerFinale);
/** Keep earlier attempts on their original board until restart or replay. */
export function puzzleFor(run: Run) {
  if (run.layoutVersion === 5 && run.level >= 25 && run.level < 30)
    return originalMail[run.level - 25];
  if (run.level === 8 && (run.layoutVersion === 2 || run.layoutVersion === 3))
    return previousHard;
  if (run.level === 9 && run.layoutVersion === 3) return previousMaster;
  if (run.level === 9 && run.layoutVersion === 2) return previousFinale;
  if (run.layoutVersion === 1 && run.level >= 4 && run.level < 10)
    return originalMaps[run.level - 4];
  if (run.layoutVersion < 5 && run.level >= 6)
    return versionFour[run.level - 6];
  return maps[run.level];
}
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
