import {
  type Board,
  canonical,
  range,
  point,
  validate,
  views,
} from "./board.ts";
import { grade, pacing, resistance } from "./grade.ts";
import { solve } from "./proof.ts";
import { type Recipe, search } from "./search.ts";

export function evaluate(board: Board, id: string) {
  validate(board);
  const { size, regions, solution } = board;
  const results: (ReturnType<typeof pacing> & {
    trace: NonNullable<ReturnType<typeof solve>>;
    difficulty: ReturnType<typeof grade>;
  })[] = [];
  for (const view of views(board)) {
    const trace = solve(size, view.regions);
    if (!trace) return "stalled";
    const answer = trace
      .flatMap((t) => (t.placed ? [t.placed[0] * size + t.placed[1]] : []))
      .sort((a, b) => a - b);
    if (answer.some((x, i) => x !== view.solution[i]))
      throw Error("Proof disagrees with solution");
    results.push({ trace, difficulty: grade(trace), ...pacing(trace) });
  }
  const { trace, difficulty, chains } = results[0];
  const bands = [...new Set(results.map((r) => r.difficulty.band))].sort();
  if (bands.length !== 1) return "unstable";
  const band = bands[0];
  const peaks = results.map((r) => r.difficulty.maxChainDepth);
  function median(
    key: "score" | "opening" | "sustained" | "variety" | "late" | "cascade",
  ) {
    const values = results.map((r) => r[key]).sort((a, b) => a - b);
    return (values[3] + values[4]) / 2;
  }
  const late = median("late");
  const odds =
    band === "hard" || band === "master"
      ? resistance(board, band === "master")
      : undefined;
  if (odds && !odds.resistant) return "resistance";
  if (
    odds &&
    (late < 1 || chains.filter(Boolean).length < 4 || !chains[size - 3])
  )
    return "pacing";
  const report = {
    id,
    size,
    band,
    bands,
    score: median("score"),
    opening: median("opening"),
    sustained: median("sustained"),
    variety: median("variety"),
    late,
    cascade: median("cascade"),
    peakRange: [Math.min(...peaks), Math.max(...peaks)],
    ...odds,
  };
  const level = {
    id,
    version: 1,
    size,
    regions: range(size).map((i) => ({
      id: i,
      cells: regions.flatMap((r, x) => (r === i ? [point(x, size)] : [])),
    })),
    solution: solution.map((x) => point(x, size)),
    difficulty,
  };
  return { level, trace, report };
}

export function generate(recipes: Recipe[]) {
  const counts = {
    search: 0,
    duplicate: 0,
    stalled: 0,
    unstable: 0,
    resistance: 0,
    pacing: 0,
    accepted: 0,
  };
  const seen = new Set<string>();
  const entries = [];
  for (const recipe of recipes) {
    const board = search(recipe);
    if (!board) {
      counts.search++;
      continue;
    }
    const key = canonical(board);
    if (seen.has(key)) {
      counts.duplicate++;
      continue;
    }
    const result = evaluate(
      board,
      "level_" + String(entries.length + 1).padStart(4, "0"),
    );
    if (typeof result === "string") {
      counts[result]++;
      continue;
    }
    seen.add(key);
    entries.push({ recipe, ...result });
    counts.accepted++;
  }
  return { counts, entries };
}
