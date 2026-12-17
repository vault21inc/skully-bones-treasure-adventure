import type { Step } from "./proof.ts";
import { blocks, range, type Board } from "./board.ts";

export function grade(trace: Step[]) {
  const families = [...new Set(trace.map((t) => t.family))];
  const maxChainDepth = Math.max(...trace.map((t) => t.chainDepth));
  const firstPlacementDepth = trace.findIndex((t) => t.placed);
  const touch = trace.filter((t) => t.family === "touchAllElimination").length;
  const band = families.includes("higherOrderConfinement")
    ? "master"
    : families.includes("contradictionElimination") ||
        maxChainDepth >= 7 ||
        touch >= 2
      ? "hard"
      : families.includes("confinement") ||
          touch ||
          maxChainDepth >= 3 ||
          firstPlacementDepth > 2
        ? "medium"
        : "easy";
  const steps = trace.reduce(
    (s, t) => s + (t.placed ? 1 : t.eliminated.length),
    0,
  );
  const minCandidateDensity =
    Math.min(...trace.map((t) => t.candidatesAfter)) /
    trace[0].candidatesBefore;
  return {
    band,
    steps,
    maxChainDepth,
    families,
    firstPlacementDepth,
    minCandidateDensity,
  };
}

export function pacing(trace: Step[]) {
  const chains = trace.flatMap((t, i) =>
    t.placed ? [trace[i - 1]?.chainDepth ?? 0] : [],
  );
  const n = chains.length,
    opening = chains[0];
  const sustained = chains.slice(1).filter(Boolean).length;
  const variety = new Set(trace.map((t) => t.family)).size - 1;
  const late = chains.slice(Math.floor((2 * n) / 3)).filter(Boolean).length;
  let cascade = 0;
  while (cascade < n && !chains[n - 1 - cascade]) cascade++;
  const follow = chains.slice(1).reduce((s, d) => s + Math.min(d, 7), 0);
  const score = Math.round(
    (15 * Math.min(opening, 7)) / 7 +
      (25 * sustained) / (n - 1) +
      (10 * follow) / (7 * (n - 1)) +
      (20 * variety) / 4 +
      (20 * late) / Math.ceil(n / 3) +
      10 * (1 - cascade / n),
  );
  return { chains, score, opening, sustained, variety, late, cascade };
}

// Exact one-attempt odds for uniform guesses among the smallest remaining islands.
export function resistance(
  { size: n, regions: g, solution }: Board,
  master: boolean,
) {
  const floor = master ? 5 : 4;
  const masks = range(n).map(() => [] as number[]);
  g.forEach((id, x) =>
    masks[id].push(
      solution.reduce(
        (bits, y, i) =>
          blocks(x, y, n) || g[y] === id ? bits | (1 << i) : bits,
        0,
      ),
    ),
  );
  const memo = new Map<number, number[]>();
  function visit(found: number, count: number, lives: number): number[] {
    if (count === n) return [1, 1];
    const key = found * 4 + lives;
    const cached = memo.get(key);
    if (cached) return cached;
    const sizes = solution.map(
      (x) => masks[g[x]].filter((mask) => !(mask & found)).length,
    );
    const fewest = Math.min(...sizes.filter(Boolean));
    const tied = range(n).filter((i) => sizes[i] === fewest);
    let five = 0,
      win = 0;
    for (const i of tied) {
      for (let misses = 0; misses < Math.min(lives, fewest); misses++) {
        const next = visit(found | (1 << i), count + 1, lives - misses);
        five += next[0];
        win += next[1];
      }
    }
    const total = tied.length * fewest;
    const result = [count >= 5 ? 1 : five / total, win / total];
    memo.set(key, result);
    return result;
  }
  const minIsland = Math.min(...masks.map((m) => m.length)),
    atFloor = masks.filter((m) => m.length === floor).length;
  const [five, win] = visit(0, 0, master ? 2 : 3);
  return {
    minIsland,
    atFloor,
    reachFive: Number(five.toFixed(12)),
    clear: Number(win.toFixed(12)),
    resistant:
      minIsland >= floor &&
      atFloor <= 3 &&
      five <= (master ? 0.08 : 0.3) &&
      win <= (master ? 0.03 : 0.2),
  };
}
