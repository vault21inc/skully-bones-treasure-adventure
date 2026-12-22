import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  mapIds,
  maps,
  play,
  fresh,
  consult,
  clueFor,
  explainClue,
  state,
  record,
} from "../src/game.ts";

// Independent enumeration. A long shared diagonal is legal.
function solutions(regions) {
  const size = Math.sqrt(regions.length);
  const answers = [],
    path = [];
  function visit(row) {
    if (row === size) {
      answers.push([...path]);
      return;
    }
    for (let col = 0; col < size; col++) {
      const cell = row * size + col;
      if (row && Math.abs((path[row - 1] % size) - col) < 2) continue;
      if (path.some((i) => i % size === col || regions[i] === regions[cell]))
        continue;
      path.push(cell);
      visit(row + 1);
      path.pop();
    }
  }
  visit(0);
  return answers;
}

test("campaign has 50 distinct, unique layouts and verified progression", () => {
  assert.deepEqual(
    maps.map((m) => m.band),
    [
      "easy",
      "easy",
      "easy",
      "medium",
      "medium",
      "medium",
      "hard",
      "hard",
      "hard",
      "master",
      ...Array(8).fill("hard"),
      ...Array(7).fill("master"),
      "hard",
      "hard",
      "master",
      "medium",
      "master",
      "hard",
      "master",
      "medium",
      "hard",
      "master",
      "hard",
      "master",
      "medium",
      "hard",
      "master",
      "hard",
      "hard",
      "medium",
      "hard",
      "master",
      "hard",
      "hard",
      "medium",
      "hard",
      "master",
    ],
  );
  const grades = ["phase-1k/resistance", "phase-2/mail"]
    .map((path) =>
      readFileSync("docs/" + path + "/report.jsonl", "utf8").trim(),
    )
    .join("\n")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  assert.deepEqual(
    grades.map((row) => row.id),
    mapIds,
  );
  const layouts = new Set();
  const best = [3, 3, 3];
  for (const [i, map] of maps.entries()) {
    assert.deepEqual(solutions(map.regions), [
      [...map.solution].sort((a, b) => a - b),
    ]);
    const ids = [...new Set(map.regions)];
    const size =
      i >= 25
        ? i === 29
          ? 12
          : 10
        : i === 9 || i >= 22
          ? 12
          : i === 8 || i >= 14
            ? 10
            : 8;
    assert.equal(ids.length, size);
    assert.equal(map.solution.length, size);
    // Compare all rotations and reflections after normalizing island IDs.
    let grid = Array.from({ length: size }, (_, r) =>
      map.regions.slice(r * size, (r + 1) * size),
    );
    const views = [];
    for (let turn = 0; turn < 4; turn++) {
      for (const view of [grid, grid.slice().reverse()]) {
        const order = [...new Set(view.flat())];
        views.push(
          view
            .flat()
            .map((id) => order.indexOf(id))
            .join(","),
        );
      }
      grid = grid[0].map((_, c) => grid.map((row) => row[c]).reverse());
    }
    layouts.add(views.sort()[0]);
    const name = "level_" + String(i + 1).padStart(4, "0") + ".json";
    const read = (dir) =>
      JSON.parse(
        readFileSync(
          (i >= 25
            ? "docs/phase-2/mail/"
            : i < 3
              ? "docs/phase-0a/"
              : i === 3
                ? "docs/phase-1f/"
                : i >= 6
                  ? "docs/phase-1k/resistance/"
                  : "docs/phase-1h/") +
            dir +
            "/" +
            name,
        ),
      );
    const level = read("levels"),
      trace = read("traces");
    // Tie the browser's actual import order to the audited files, including
    // the opening boards. A different valid board could pass uniqueness alone.
    assert.equal(level.id, mapIds[i], name);
    assert.equal(level.size, size, name);
    assert.equal(level.difficulty.band, map.band, name);
    assert.equal(grades[i].size, size, name);
    assert.equal(grades[i].band, map.band, name);
    assert.deepEqual(grades[i].bands, [map.band], name);
    assert.deepEqual(
      level.solution.map(([r, c]) => r * size + c),
      map.solution,
      name,
    );
    for (const { id, cells } of level.regions)
      for (const [r, c] of cells)
        assert.equal(map.regions[r * size + c], id, name);
    if (i < 3) continue;
    assert.equal(level.regions.flatMap((g) => g.cells).length, size * size);
    for (const { cells } of level.regions) {
      assert.ok(
        (cells.length >= 3 || (map.band === "easy" && cells.length === 1)) &&
          cells.length <= (size === 12 ? 27 : size === 10 ? 21 : 15),
      );
      const visited = new Set([cells[0]]);
      for (const [r, c] of visited)
        for (const cell of cells)
          if (Math.abs(r - cell[0]) + Math.abs(c - cell[1]) === 1)
            visited.add(cell);
      assert.equal(visited.size, cells.length);
    }
    assert.equal(
      Math.max(...trace.map((t) => t.chainDepth)),
      level.difficulty.maxChainDepth,
    );
    assert.equal(
      trace.some((t) => t.family === "higherOrderConfinement"),
      map.band === "master",
    );
    if (map.band === "hard" || map.band === "master") {
      const chains = trace
        .filter((step) => step.placed)
        .map((step) => trace[trace.indexOf(step) - 1]?.chainDepth ?? 0);
      assert.ok(chains.filter(Boolean).length >= 4);
      assert.ok(chains.at(-3) > 0);
    }
    const run = fresh(i);
    for (const step of trace) {
      for (const [r, c] of step.eliminated)
        assert.ok(!map.solution.includes(size * r + c));
      if (step.placed)
        assert.equal(
          play(run, size * step.placed[0] + step.placed[1], true),
          "found",
        );
    }
    assert.equal(record(run, best), 100);
    assert.equal(record(run, best), 0);
  }
  assert.equal(layouts.size, 50);
});

test("Clack proves each elimination without trusting guesses or exposing the Master technique", () => {
  const families = new Set();
  for (let level = 3; level < maps.length; level++) {
    const map = maps[level],
      run = fresh(level);
    if (map.band === "easy") continue;
    const first = clueFor(run, map.regions);
    assert.ok(first.family);
    assert.deepEqual(
      clueFor({ ...run, marks: map.solution }, map.regions),
      first,
    );
    const capacity = run.lives;
    assert.deepEqual(consult(run), first);
    let stalled = false;
    for (
      let steps = 0;
      steps < 110 && run.tokens.length < map.solution.length;
      steps++
    ) {
      const clue = clueFor(run, map.regions);
      if (!clue) {
        assert.equal(map.band, "master");
        const unpaid = { ...run, lives: 2, clue: undefined };
        assert.equal(consult(unpaid), undefined);
        assert.equal(unpaid.lives, 2);
        assert.equal(consult(run), undefined);
        if (run.tokens.length === 0) {
          assert.deepEqual(run.clue.squares, []);
          play(run, run.marks.at(-1), false);
          assert.ok(consult(run)?.family);
        } else {
          // The previous paid consultation expired at the first find.
          assert.equal(run.clue, undefined);
        }
        assert.equal(run.lives, 1);
        stalled = true;
        break;
      }
      if (!run.tokens.length) {
        assert.deepEqual(consult(structuredClone(run)), clue);
        assert.equal(run.lives, capacity - 1);
      }
      if (clue.family) {
        families.add(clue.family);
        assert.match(explainClue(clue, run), /coin/);
        for (const i of clue.squares) {
          assert.equal(state(run, i), "empty");
          assert.ok(!map.solution.includes(i));
          play(run, i, false);
        }
      } else {
        const open = clue.squares.filter((i) => state(run, i) === "empty");
        assert.equal(open.length, 1);
        assert.equal(play(run, open[0], true), "found");
        assert.equal(run.clue, undefined);
      }
    }
    if (map.band === "master") assert.ok(stalled);
    else assert.equal(run.tokens.length, map.solution.length);
  }
  assert.deepEqual(families, new Set(["Confinement", "Touch-all", "Blocking"]));
});

import { advancedLesson } from "../src/practice.ts";
test("advanced practice has one solution and five proven marks before digging", () => {
  const { regions, solution } = advancedLesson;
  const answers = [];
  for (let n = 0; n < 256; n++) {
    const cols = [0, 1, 2, 3].map((r) => (n >> (2 * r)) & 3);
    const cells = cols.map((c, r) => 4 * r + c);
    if (
      new Set(cols).size === 4 &&
      cols.every((c, r) => !r || Math.abs(c - cols[r - 1]) > 1) &&
      new Set(cells.map((i) => regions[i])).size === 4
    )
      answers.push(cells);
  }
  assert.deepEqual(answers, [solution]);
  const run = fresh(0, advancedLesson);
  for (const i of [1, 8, 10, 6, 14]) {
    const clue = clueFor(run, regions);
    assert.ok(clue.family);
    assert.deepEqual(clue.squares, [i]);
    assert.ok(!solution.includes(i));
    play(run, i, false, advancedLesson);
  }
  const safe = clueFor(run, regions);
  assert.deepEqual(safe.squares, [2]);
  assert.equal(play(run, 2, true, advancedLesson), "found");
});

test("Phase 1H requires further eliminations after the opening", () => {
  for (let n = 5; n <= 10; n++) {
    const file = "level_" + String(n).padStart(4, "0") + ".json";
    const trace = JSON.parse(readFileSync("docs/phase-1h/traces/" + file));
    const chains = [];
    let depth = 0;
    for (const step of trace) {
      if (step.placed) {
        chains.push(depth);
        depth = 0;
      } else depth++;
    }
    assert.equal(chains.length, 8);
    assert.ok(chains.filter(Boolean).length >= (n === 10 ? 3 : 4));
    assert.ok(chains.slice(1).reduce((a, b) => a + b, 0) >= (n < 7 ? 5 : 8));
    if (n === 10) {
      assert.ok(
        trace.filter((s) => s.family === "higherOrderConfinement").length >= 4,
      );
      assert.ok(chains[2] >= 6);
    }
  }
});
