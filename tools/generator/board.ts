export type Board = { size: number; regions: number[]; solution: number[] };
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const row = (x: number, n: number) => Math.floor(x / n);
export const point = (x: number, n: number) => [row(x, n), x % n];
export const touches = (x: number, y: number, n: number) =>
  Math.abs(row(x, n) - row(y, n)) <= 1 && Math.abs((x % n) - (y % n)) <= 1;
export const blocks = (x: number, y: number, n: number) =>
  row(x, n) === row(y, n) || x % n === y % n || touches(x, y, n);
export function neighbors(n: number) {
  const cells = range(n * n);
  return cells.map((x) =>
    cells.filter(
      (y) =>
        Math.abs(row(x, n) - row(y, n)) + Math.abs((x % n) - (y % n)) === 1,
    ),
  );
}
export function connected(
  grid: number[],
  id: number,
  adj: number[][],
  count: number,
) {
  const first = grid.indexOf(id);
  if (first < 0) return false;
  const seen = new Set([first]);
  for (const x of seen) for (const y of adj[x]) if (grid[y] === id) seen.add(y);
  return seen.size === count;
}
export function normalize(grid: number[]) {
  const labels = [...new Set(grid)];
  return grid.map((x) => labels.indexOf(x));
}

/** Bounded enumeration for uniqueness and search costs only. Visit small
 * regions first. Keep the answer only when exactly one placement exists. */
export function countSolutions(grid: number[], n: number, cap = 2) {
  const sets = range(n).map((): number[] => []);
  for (let x = 0; x < grid.length; x++) sets[grid[x]].push(x);
  sets.sort((a, b) => a.length - b.length);
  const path = range(n),
    forbidden = new Int32Array(n + 2);
  let count = 0,
    solution: number[] = [];
  function visit(d: number, rows: number, cols: number) {
    if (d === n) {
      if (++count === 1) solution = path.slice();
      return;
    }
    for (const x of sets[d]) {
      const r = row(x, n),
        c = 1 << (x % n);
      if (rows & (1 << r) || (cols | forbidden[r + 1]) & c) continue;
      path[r] = x;
      const a = forbidden[r],
        b = forbidden[r + 2];
      forbidden[r] |= (c << 1) | (c >> 1);
      forbidden[r + 2] |= (c << 1) | (c >> 1);
      visit(d + 1, rows | (1 << r), cols | c);
      forbidden[r] = a;
      forbidden[r + 2] = b;
      if (count >= cap) break;
    }
  }
  visit(0, 0, 0);
  return { count, solution: count === 1 ? solution : [] };
}
export function validate({ size: n, regions: g, solution }: Board) {
  if (
    ![8, 10, 12].includes(n) ||
    g.length !== n * n ||
    !g.every((x) => Number.isInteger(x) && x >= 0 && x < n)
  )
    throw Error("Invalid grid");
  const adj = neighbors(n);
  if (
    !range(n).every((i) =>
      connected(g, i, adj, g.filter((x) => x === i).length),
    )
  )
    throw Error("Disconnected or missing region");
  const result = countSolutions(g, n);
  if (result.count !== 1) throw Error("Expected one solution");
  if (
    solution.length !== n ||
    result.solution.some((x, i) => x !== solution[i])
  )
    throw Error("Incorrect answer");
}
export function views({ size: n, regions, solution }: Board) {
  return range(8).map((v) => {
    const transform = (x: number) => {
      let r = row(x, n),
        c = v < 4 ? x % n : n - 1 - (x % n);
      for (let i = 0; i < v % 4; i++) [r, c] = [c, n - 1 - r];
      return r * n + c;
    };
    const grid: number[] = [];
    regions.forEach((id, x) => (grid[transform(x)] = id));
    return {
      size: n,
      regions: normalize(grid),
      solution: solution.map(transform).sort((a, b) => a - b),
    };
  });
}
export const canonical = (b: Board) =>
  views(b)
    .map((v) => v.regions.join(","))
    .sort()[0];
