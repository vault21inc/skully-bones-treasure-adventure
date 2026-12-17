import { range, row, point, touches, blocks } from "./board.ts";

type Family =
  | "giveawayCell"
  | "confinement"
  | "touchAllElimination"
  | "contradictionElimination"
  | "higherOrderConfinement";
export type Step = {
  family: Family;
  placed: number[] | null;
  eliminated: number[][];
  candidatesBefore: number;
  candidatesAfter: number;
  chainDepth: number;
};

// Preserve the reference solver's lexicographic tie breaks.
function* combinations(
  groups: number[][],
  k: number,
  start = 0,
): Generator<number[]> {
  if (!k) {
    yield [];
    return;
  }
  for (let i = start; i <= groups.length - k; i++) {
    if (!groups[i].length) continue;
    for (const rest of combinations(groups, k - 1, i + 1)) yield [i, ...rest];
  }
}

function deduction(n: number, g: number[], open: number[]) {
  const keys = [
    (x: number) => row(x, n),
    (x: number) => x % n,
    (x: number) => g[x],
  ];
  const groups = keys.map((key) =>
    range(n).map((i) => open.filter((x) => key(x) === i)),
  );
  const units = groups.flat().filter((list) => list.length);
  const single = units.find((list) => list.length === 1);
  if (single)
    return { family: "giveawayCell" as const, removed: [], token: single[0] };
  // K islands occupy K lines or vice versa. K=1 is ordinary confinement.
  function confined(k: number) {
    for (const source of [2, 0, 1]) {
      for (const ids of combinations(groups[source], k)) {
        const cells = ids.flatMap((i) => groups[source][i]);
        for (const target of source === 2 ? [0, 1] : [2]) {
          const occupied = new Set(cells.map(keys[target]));
          if (occupied.size !== k) continue;
          const removed = open.filter(
            (x) =>
              occupied.has(keys[target](x)) && !ids.includes(keys[source](x)),
          );
          if (removed.length) return removed;
        }
      }
    }
  }
  const simple = confined(1);
  if (simple) return { family: "confinement" as const, removed: simple };
  for (const island of groups[2]) {
    if (island.length < 2) continue;
    const removed = open.filter(
      (x) => g[x] !== g[island[0]] && island.every((y) => touches(x, y, n)),
    );
    if (removed.length)
      return { family: "touchAllElimination" as const, removed };
  }
  for (const x of open) {
    if (
      units.some(
        (list) =>
          !list.includes(x) &&
          list.every((y) => blocks(x, y, n) || g[x] === g[y]),
      )
    )
      return { family: "contradictionElimination" as const, removed: [x] };
  }
  const higher = confined(2) ?? confined(3);
  if (higher)
    return { family: "higherOrderConfinement" as const, removed: higher };
}

// The proof never sees the answer or calls the uniqueness search.
export function solve(n: number, g: number[]) {
  let open = range(n * n),
    placed = 0,
    depth = 0;
  const trace: Step[] = [];
  while (placed < n) {
    const move = deduction(n, g, open);
    if (!move) return;
    const before = open.length;
    const { token, removed, family } = move;
    if (token !== undefined) {
      placed++;
      depth = 0;
      open = open.filter((x) => !blocks(x, token, n) && g[x] !== g[token]);
    } else {
      depth++;
      open = open.filter((x) => !removed.includes(x));
    }
    trace.push({
      family,
      placed: token === undefined ? null : point(token, n),
      eliminated: removed.map((x) => point(x, n)),
      candidatesBefore: before,
      candidatesAfter: open.length,
      chainDepth: depth,
    });
  }
  return trace;
}
