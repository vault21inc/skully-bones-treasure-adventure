import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  maps,
  blocked,
  play,
  record,
  rating,
  undo,
  fresh,
  state,
  finished,
} from "../src/game.ts";
test("legal distant diagonals and adjacent corners", () => {
  const cols = [0, 2, 4, 6, 1, 3, 5, 7],
    regions = Array.from({ length: 64 }, (_, i) => i >> 3);
  cols.forEach((c, i) =>
    cols
      .slice(0, i)
      .forEach((d, j) =>
        assert.equal(blocked(8 * i + c, 8 * j + d, regions), false),
      ),
  );
  assert.ok(blocked(0, 9, regions));
});
test("erase before digging, automatic seals override history", () => {
  const r = fresh();
  for (const i of [0, 48, 53]) play(r, i, false);
  assert.equal(play(r, 53, true), "clear");
  undo(r);
  assert.equal(play(r, 53, true), "found");
  assert.equal(state(r, 48), "seal");
  for (const i of [48, 53])
    for (const dig of [true, false]) assert.equal(play(r, i, dig), "locked");
  undo(r);
  assert.deepEqual(r.marks, []);
  assert.equal(r.lives, 3);
  assert.equal(state(r, 48), "seal");
});
test("lives cannot be undone, failure never pays and restart resets", () => {
  const r = fresh();
  for (let i = 0; i < 3; i++) {
    play(r, i, true);
    undo(r);
  }
  assert.ok(finished(r));
  assert.equal(play(r, 53, true), "locked");
  assert.equal(record(r, [0, 0, 0]), 0);
  assert.equal(fresh().lives, 3);
});
test("a miss is locked until restart, survives later exclusions and cannot be undone", () => {
  const r = fresh();
  play(r, 2, false);
  play(r, 0, false);
  play(r, 0, false);
  assert.equal(play(r, 0, true), "miss");
  for (const dig of [true, false]) assert.equal(play(r, 0, dig), "locked");
  assert.equal(r.lives, 2);
  undo(r);
  assert.deepEqual(r.marks, []);
  assert.equal(play(r, 7, true), "found");
  assert.equal(state(r, 0), "miss");
  assert.equal(state(r, 1), "seal");
  assert.equal(state(fresh(), 0), "empty");
});
maps.slice(0, 3).forEach((map, i) =>
  test("verified trace, best score and replay " + i, () => {
    const trace = JSON.parse(
      readFileSync("docs/phase-0a/traces/level_000" + (i + 1) + ".json"),
    );
    const best = [0, 0, 0];
    for (const [mistakes, stars, gain] of [
      [3, 1, 30],
      [2, 2, 30],
      [1, 2, 0],
      [0, 3, 40],
      [4, 1, 0],
    ]) {
      const r = fresh(i);
      // Simulate up to two mistakes in each upcoming find's row. That row
      // is fully excluded on the next step of the original solution trace.
      for (const {
        placed: [a, b],
        candidatesAfter,
      } of trace) {
        const wrong = map.regions
          .map((_, j) => j)
          .filter(
            (j) => j >> 3 === a && j % 8 !== b && state(r, j) === "empty",
          );
        for (const j of wrong.slice(0, Math.min(2, mistakes - r.mistakes)))
          assert.equal(play(r, j, true), "miss");
        assert.equal(play(r, a * 8 + b, true), "found");
        assert.equal(r.lives, 3);
        assert.equal(
          map.regions.filter((_, j) => state(r, j) === "empty").length,
          candidatesAfter,
        );
      }
      assert.ok(finished(r));
      assert.equal(r.mistakes, mistakes);
      assert.equal(rating(r), stars);
      assert.equal(record(r, best), gain);
      assert.equal(record(r, best), 0);
    }
  }),
);

for (const [band, capacity, after] of [
  ["easy", 3, 3],
  ["medium", 3, 2],
  ["hard", 3, 1],
  ["master", 2, 1],
]) {
  test(band + " starts at capacity, recovers correctly and caps hearts", () => {
    const puzzle = { ...maps[0], band };
    const r = fresh(0, puzzle);
    assert.equal(r.lives, capacity);
    for (let i = 0; i < capacity - 1; i++) {
      assert.equal(play(r, i, true, puzzle), "miss");
      assert.equal(play(r, i, true, puzzle), "locked");
    }
    assert.equal(r.lives, 1);
    assert.equal(play(r, 7, true, puzzle), "found");
    assert.equal(r.lives, after);
    for (const i of puzzle.solution.slice(1)) play(r, i, true, puzzle);
    assert.equal(r.mistakes, capacity - 1);
    assert.equal(r.lives, band === "medium" ? 3 : after);
    assert.equal(rating(r), 2);
    const perfect = fresh(0, puzzle);
    for (const i of puzzle.solution) play(perfect, i, true, puzzle);
    assert.equal(perfect.lives, capacity);
    assert.equal(rating(perfect), 3);
  });
}

test("junk is rolled once per miss, survives undo and clears on restart", () => {
  const run = fresh();
  for (const i of [0, 1, 2]) {
    assert.equal(play(run, i, false), "marked");
    assert.equal(run.junkByCell[i], undefined);
    assert.equal(play(run, i, false), "marked");
    assert.equal(play(run, i, true), "miss");
    const item = run.junkByCell[i];
    assert.ok(Number.isInteger(item));
    assert.notEqual(item, run.junkByCell[i - 1]);
    undo(run);
    assert.equal(play(run, i, true), "locked");
    assert.equal(run.junkByCell[i], item);
  }
  assert.deepEqual(fresh().junkByCell, {});
});
