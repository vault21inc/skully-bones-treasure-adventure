import { random } from "./random.ts";
import {
  type Board,
  range,
  row,
  neighbors,
  connected,
  normalize,
  countSolutions,
  blocks,
} from "./board.ts";

// Match the lexicographic order of the Python opening generator.
function openings() {
  const options: number[][] = [];
  function visit(path: number[]) {
    if (path.length === 8) {
      options.push(path);
      return;
    }
    for (let c = 0; c < 8; c++) {
      const x = path.length * 8 + c;
      if (!path.some((y) => blocks(x, y, 8))) visit([...path, x]);
    }
  }
  visit([]);
  return options;
}
let options: number[][] | undefined;
function grow(seed: number): Board | undefined {
  const rng = random(seed, true),
    adj = neighbors(8);
  options ??= openings();
  const solution = options[rng.index(options.length)];
  const tokens = solution.slice();
  for (let i = 7; i > 0; i--) {
    const j = rng.index(i + 1);
    [tokens[i], tokens[j]] = [tokens[j], tokens[i]];
  }
  const grid = range(64).map((x) => tokens.indexOf(x));
  const fronts = tokens.map(() => new Set<number>()),
    sizes = tokens.map(() => 1);
  function expand(i: number, x: number) {
    for (const y of adj[x])
      if (grid[y] < 0 && tokens.some((t, k) => k < i && blocks(t, y, 8)))
        fronts[i].add(y);
  }
  tokens.forEach((x, i) => expand(i, x));
  for (let left = 56; left; left--) {
    let best = Infinity,
      chosen = -1;
    for (let i = 0; i < 8; i++) {
      if (!fronts[i].size || sizes[i] >= 15) continue;
      const score = sizes[i] + 4 * rng.fraction();
      if (score < best) {
        best = score;
        chosen = i;
      }
    }
    if (chosen < 0) return;
    const cells = [...fronts[chosen]].sort((a, b) => a - b);
    const x = cells[rng.index(cells.length)];
    grid[x] = chosen;
    sizes[chosen]++;
    for (const front of fronts) front.delete(x);
    expand(chosen, x);
  }
  if (sizes.slice(1).some((s) => s < 3)) return;
  return { size: 8, regions: normalize(grid), solution: solution.slice() };
}

export type Recipe = { size: number; seed: number; minimum: number };
/** A minimum of one selects Easy growth. Other searches move connected
 * boundaries, retaining the reference warm-up and solution count limits. */
export function search({ size: n, seed, minimum }: Recipe): Board | undefined {
  if (n === 8 && minimum === 1) return grow(seed);
  if (![8, 10, 12].includes(n) || ![3, 4, 5].includes(minimum))
    throw Error("Unsupported size or minimum");
  const rng = random(seed),
    adj = neighbors(n);
  const grid = range(n * n).map(
    (x) => 2 * Math.floor(row(x, n) / 2) + Math.floor((x % n) / (n / 2)),
  );
  const [limit, warmup, max] =
    n === 8 ? [1800, 350, 15] : n === 10 ? [4500, 650, 21] : [7000, 1000, 27];
  let best = n === 8 ? 10000 : 80;
  const sizes = range(n).map(() => n);
  for (let step = 0; step < limit; step++) {
    const x = rng.index(n * n),
      a = grid[x],
      b = grid[adj[x][rng.index(adj[x].length)]];
    if (a === b || sizes[a] <= minimum || sizes[b] >= max) continue;
    grid[x] = b;
    if (!connected(grid, a, adj, sizes[a] - 1)) {
      grid[x] = a;
      continue;
    }
    if (step >= warmup) {
      const { count, solution } = countSolutions(grid, n, best + 1);
      if (count === 1) return { size: n, regions: normalize(grid), solution };
      if (!count || (count > best && (n === 8 || best < 80))) {
        grid[x] = a;
        continue;
      }
      best = Math.min(best, count);
    }
    sizes[a]--;
    sizes[b]++;
  }
}
