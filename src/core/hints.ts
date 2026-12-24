import type { Run } from "./rules.ts";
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

export type Clue = {
  group: string;
  squares: number[];
  family?: "Confinement" | "Touch-all" | "Blocking";
  target?: string;
  evidence?: number[];
  derived?: boolean;
};
type Group = {
  name: string;
  island: boolean;
  squares: number[];
  open: number[];
};

// A hypothetical coin satisfies its own groups. Only an *other* group
// losing every candidate can prove that a square must be marked.
function elimination(
  groups: Group[],
  open: number[],
  regions: number[],
  size: number,
): Clue | undefined {
  for (const source of groups) {
    for (const target of groups) {
      if (
        source.island === target.island ||
        !source.open.every((i) => target.open.includes(i))
      )
        continue;
      const squares = target.open.filter((i) => !source.open.includes(i));
      if (squares.length)
        return {
          family: "Confinement",
          group: source.name,
          target: target.name,
          squares,
        };
    }
  }
  for (const group of groups) {
    if (!group.island) continue;
    for (const i of open) {
      if (group.squares.includes(i)) continue;
      if (
        group.open.every(
          (j) =>
            Math.abs(Math.floor(i / size) - Math.floor(j / size)) <= 1 &&
            Math.abs((i % size) - (j % size)) <= 1,
        )
      )
        return { family: "Touch-all", group: group.name, squares: [i] };
    }
  }
  for (const i of open) {
    for (const group of groups) {
      if (
        !group.squares.includes(i) &&
        group.open.every((j) => blocked(i, j, regions))
      )
        return { family: "Blocking", group: group.name, squares: [i] };
    }
  }
}

// Rebuild the proof on request. Player Xs only acknowledge proven removals.
// Neither the answer nor the grader's Master-only technique is available here.
export function clueFor(
  run: Pick<Run, "tokens" | "misses" | "marks">,
  regions: number[],
): Clue | undefined {
  const size = Math.sqrt(regions.length);
  const indices = regions.map((_, i) => i);
  const groups: Group[] = [];
  for (const [name, ids] of [
    ["Island", regions],
    ["Row", indices.map((i) => Math.floor(i / size))],
    ["Column", indices.map((i) => i % size)],
  ] as const) {
    for (const id of new Set(ids)) {
      if (run.tokens.some((i) => ids[i] === id)) continue;
      const island = name === "Island";
      groups.push({
        island,
        name: name + " " + (island ? "ABCDEFGHIJKL"[id] : id + 1),
        squares: indices.filter((i) => ids[i] === id),
        open: [],
      });
    }
  }
  let open = indices.filter(
    (i) =>
      !run.misses.includes(i) &&
      !run.tokens.some((t) => blocked(t, i, regions)),
  );
  let derived = false;
  while (open.length) {
    for (const group of groups) {
      group.open = group.squares.filter((i) => open.includes(i));
      if (group.open.length === 1)
        return { group: group.name, squares: group.open, derived };
    }
    const step = elimination(groups, open, regions, size);
    if (!step) return;
    const pending = step.squares.filter((i) => !run.marks.includes(i));
    if (pending.length)
      return {
        ...step,
        squares: pending,
        evidence: groups.find((g) => g.name === step.group)!.open,
      };
    open = open.filter((i) => !step.squares.includes(i));
    derived = true;
  }
}

export function explainClue(clue: Clue, run: Run) {
  const { family, group, target } = clue;
  if (family === "Confinement")
    return `${group} has ${clue.evidence!.length} possible spots, all in ${target}. Only one coin fits in ${target}. Mark ${clue.squares.length === 1 ? "the yellow square" : "the yellow squares"} outside ${group}. We’ll come back for the coin.`;
  if (family === "Touch-all")
    return `A coin in the yellow square would touch every possible coin in ${group}, even counting corners. Mark it to keep ${group} open.`;
  if (family === "Blocking")
    return `Imagine a coin in the yellow square. Its row, column, island and neighbors would be blocked. That leaves no room for a coin in ${group}. Mark the yellow square.`;
  if (run.marks.includes(clue.squares[0]))
    return (
      group +
      " has only one possible spot. Erase the X in the green ring, then double-tap or left-click to dig."
    );
  return (
    group +
    " needs one coin. " +
    (clue.derived ? "Our marks leave" : "The rules leave") +
    " just one possible square. Double-tap or left-click the green ring to dig."
  );
}
