import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  maps,
  blocked,
  play,
  record,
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
    play(r, 0, true);
    undo(r);
  }
  assert.ok(finished(r));
  assert.equal(play(r, 53, true), "locked");
  assert.equal(record(r, [0, 0, 0]), 0);
  assert.equal(fresh().lives, 3);
});
maps.forEach((map, i) =>
  test("verified trace, best score and replay " + i, () => {
    const trace = JSON.parse(
      readFileSync("docs/phase-0a/traces/level_000" + (i + 1) + ".json"),
    );
    const best = [0, 0, 0];
    for (const [lives, gain] of [
      [1, 30],
      [2, 30],
      [3, 40],
      [1, 0],
    ]) {
      const r = fresh(i);
      while (r.lives > lives)
        play(
          r,
          map.regions.findIndex((_, j) => !map.solution.includes(j)),
          true,
        );
      for (const {
        placed: [a, b],
        candidatesAfter,
      } of trace) {
        assert.equal(play(r, a * 8 + b, true), "found");
        assert.equal(
          map.regions.filter((_, j) => state(r, j) === "empty").length,
          candidatesAfter,
        );
      }
      assert.ok(finished(r));
      assert.equal(record(r, best), gain);
      assert.equal(record(r, best), 0);
    }
  }),
);
