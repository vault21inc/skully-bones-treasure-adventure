import test from "node:test";
import assert from "node:assert/strict";
import {
  record,
  maps,
  fresh,
  play,
  clueFor,
  consult,
  state,
  explainClue,
} from "../src/game.ts";
import { lessons } from "../src/practice.ts";

test("Clack finds a forced group from every incomplete subset of the five boards", () => {
  for (const puzzle of [...lessons, ...maps.slice(0, 3)]) {
    const { regions, solution } = puzzle;
    for (let mask = 0; mask < (1 << solution.length) - 1; mask++) {
      const run = fresh(0, puzzle);
      run.tokens = solution.filter((_, i) => mask & (1 << i));
      const clue = clueFor(run, regions);
      assert.ok(clue);
      const open = clue.squares.filter(
        (i) => state(run, i, puzzle) === "empty",
      );
      assert.equal(open.length, 1);
      assert.ok(solution.includes(open[0]));
      play(run, open[0], false, puzzle);
      assert.deepEqual(clueFor(run, regions), clue);
      assert.match(explainClue(clue, run), /Erase/);
    }
  }
});

test("consultations only charge once and never cost a mistake or the last heart", () => {
  const run = fresh();
  run.lives = 1;
  assert.equal(consult(run), undefined);
  assert.equal(run.lives, 1);
  run.lives = 2;
  const clue = consult(run);
  assert.ok(clue);
  assert.deepEqual(consult(JSON.parse(JSON.stringify(run))), clue);
  assert.equal(consult(run), clue);
  assert.equal(run.lives, 1);
  assert.equal(run.mistakes, 0);
  play(run, clue.squares[0], true);
  assert.equal(run.lives, 3);
  assert.equal(run.clue, undefined);
  assert.ok(consult(run));
  assert.equal(run.lives, 2);
});

test("no charge without a forced group", () => {
  const run = fresh();
  assert.equal(
    consult(run, {
      ...lessons[0],
      regions: Array.from({ length: 16 }, (_, i) => i % 4),
    }),
    undefined,
  );
  assert.equal(run.lives, 3);
});

test("a purchased hint survives recovery without reducing stars or duplicating rewards", () => {
  const best = [0, 0, 0],
    solo = [];
  for (const helped of [true, false, false, true]) {
    let run = fresh();
    if (helped) consult(run);
    for (const i of maps[0].solution) {
      play(run, i, true);
      run = JSON.parse(JSON.stringify(run));
    }
    assert.equal(run.assisted, helped);
    assert.equal(run.lives, 3);
    const first = best[0] === 0;
    assert.equal(record(run, best, solo), first ? 100 : 0);
    assert.equal(best[0], 3);
    assert.deepEqual(solo, first ? [] : [0]);
  }
});
