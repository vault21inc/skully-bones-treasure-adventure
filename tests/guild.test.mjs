import { test } from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../src/practice.ts";
import { blocked, conflict, play, fresh, state } from "../src/game.ts";
import { guild, highlighted } from "../src/guild.ts";

for (const [index, puzzle] of lessons.entries()) {
  test(
    "Training " +
      index +
      " has one solution and needs only single remaining squares",
    () => {
      const solutions = [];
      for (let n = 0; n < 256; n++) {
        const cells = [0, 1, 2, 3].map(
          (row) => 4 * row + ((n >> (row * 2)) & 3),
        );
        if (
          cells.every((cell, i) =>
            cells.slice(0, i).every((t) => !blocked(t, cell, puzzle.regions)),
          )
        )
          solutions.push(cells);
      }
      assert.deepEqual(solutions, [puzzle.solution]);
      const run = fresh();
      for (let k = 0; k < 4; k++) {
        const open = puzzle.regions
          .map((_, i) => i)
          .filter((i) => state(run, i, puzzle) === "empty");
        const unit = [(i) => i >> 2, (i) => i % 4, (i) => puzzle.regions[i]]
          .flatMap((f) =>
            [0, 1, 2, 3].map((x) => open.filter((i) => f(i) === x)),
          )
          .find((a) => a.length === 1);
        assert.ok(unit);
        assert.equal(play(run, unit[0], true, puzzle), "found");
      }
    },
  );
}
test("The first training coin rules out a row, column and two corners", () => {
  const r = lessons[0].regions;
  for (const [reason, expected] of [
    ["same row", [0, 2, 3]],
    ["same column", [5, 9, 13]],
    ["touching corners", [4, 6]],
  ])
    assert.deepEqual(
      r.map((_, i) => i).filter((i) => i !== 1 && conflict(1, i, r) === reason),
      expected,
    );
});
test("Ranks use map count, independent of score and replay", () => {
  for (const [n, index] of [
    [0, 0],
    [1, 1],
    [2, 1],
    [3, 2],
    [9, 2],
    [10, 3],
    [24, 3],
    [25, 4],
    [500, 4],
  ]) {
    const best = Array(n).fill(1).concat([0, 0]);
    assert.equal(guild(best).index, index);
    assert.equal(guild(best.map((x) => 3 * x)).index, index);
  }
});
test("Tools only trace the selected visible group", () => {
  const regions = Array.from({ length: 64 }, (_, i) => i % 5);
  for (const [tool, count] of [
    ["Spyglass", 15],
    ["Chalk", 13],
    ["Ledger", 13],
  ]) {
    assert.equal(
      regions.filter((_, i) => highlighted(tool, 1, i, regions)).length,
      count,
    );
    assert.equal(highlighted(tool, -1, 0, regions), false);
  }
});
