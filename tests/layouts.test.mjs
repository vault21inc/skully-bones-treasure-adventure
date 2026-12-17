import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { highlighted } from "../src/guild.ts";
import {
  fresh,
  maps,
  puzzleFor,
  play,
  consult,
  rating,
  finished,
  record,
} from "../src/game.ts";
import { load, save } from "../src/save.ts";

test("previous layouts resume safely until replay, including reloads and paid clues", (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let raw;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => raw,
      setItem: (_, value) => {
        raw = value;
      },
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  raw = JSON.stringify({ run: fresh(9), best: Array(10).fill(3) });
  assert.deepEqual(load().best, [...Array(10).fill(3), ...Array(30).fill(0)]);
  for (let level = 25; level < 30; level++) {
    const old = JSON.parse(
      readFileSync("docs/phase-2/mail/v5/level_00" + (level + 1) + ".json"),
    );
    const solution = old.solution.map(([r, c]) => r * old.size + c);
    const run = {
      ...fresh(level),
      layoutVersion: 5,
      lives: old.difficulty.band === "master" ? 2 : 3,
    };
    const best = maps.map((_, i) => (i < level ? 3 : 0));
    raw = JSON.stringify({ run, best });
    assert.deepEqual(load().run, fresh(level));
    run.tokens.push(solution[0]);
    raw = JSON.stringify({ run, best });
    const resumed = load();
    assert.deepEqual(resumed.best, best);
    assert.deepEqual(resumed.run, JSON.parse(raw).run);
    assert.equal(puzzleFor(resumed.run).band, old.difficulty.band);
    assert.deepEqual(puzzleFor(resumed.run).solution, solution);
    for (const cell of solution.slice(1))
      assert.equal(play(resumed.run, cell, true), "found");
    save(resumed);
    assert.ok(finished(load().run));
    assert.notDeepEqual(puzzleFor(fresh(level)).solution, solution);
  }
  for (let level = 4; level < 10; level++) {
    const name = "level_" + String(level + 1).padStart(4, "0") + ".json";
    const old = JSON.parse(readFileSync("docs/phase-1f/levels/" + name));
    const solution = old.solution.map(([r, c]) => 8 * r + c);
    const run = fresh(level);
    delete run.layoutVersion;
    raw = JSON.stringify({ run });
    assert.equal(puzzleFor(load().run), maps[level]);
    run.tokens.push(solution[0]);
    raw = JSON.stringify({ run, gain: 700, best: [3, 3, 3, 3] });
    const data = load();
    assert.deepEqual(puzzleFor(data.run).solution, solution);
    const clue = consult(data.run);
    save(data);
    const again = load();
    assert.equal(again.gain, 700);
    assert.deepEqual(again.run.clue, clue);
    for (const cell of solution.slice(1))
      assert.equal(play(again.run, cell, true), "found");
    assert.equal(puzzleFor(fresh(level)), maps[level]);
    assert.notDeepEqual(maps[level].solution, solution);
  }
});

for (const [level, size] of [
  [8, 10],
  [9, 12],
]) {
  const name = "level_" + String(level + 1).padStart(4, "0") + ".json";
  for (const version of [2, 3]) {
    test(
      "Map " + (level + 1) + " resumes layout " + version + " until replay",
      () => {
        const pack = version === 3 && level === 9 ? "phase-1i" : "phase-1h";
        const old = JSON.parse(
          readFileSync("docs/" + pack + "/levels/" + name),
        );
        const prior = { ...fresh(level), layoutVersion: version };
        for (const [r, c] of old.solution)
          assert.equal(play(prior, old.size * r + c, true), "found");
        const best = Array(10).fill(0);
        assert.ok(finished(prior));
        assert.equal(record(prior, best), 100);
        const replay = fresh(level);
        assert.equal(puzzleFor(replay).regions.length, size * size);
        for (const i of maps[level].solution) {
          assert.equal(finished(replay), false);
          assert.equal(rating(replay), 0);
          assert.equal(play(replay, i, true), "found");
        }
        assert.ok(finished(replay));
        assert.equal(rating(replay), 3);
        assert.equal(record(replay, best), 0);
      },
    );
  }
  test(
    "Map " +
      (level + 1) +
      " has sustained deductions and correctly sized tools",
    () => {
      const trace = JSON.parse(
        readFileSync("docs/phase-1k/resistance/traces/" + name),
      );
      assert.equal(trace.filter((step) => step.placed).length, size);
      assert.ok(trace.filter((step) => step.chainDepth === 1).length >= 5);
      const grid = maps[level].regions;
      const last = grid.length - 1;
      for (const [i, region] of grid.entries()) {
        assert.equal(
          highlighted("Spyglass", last, i, grid),
          i % size === size - 1 || i >= grid.length - size,
        );
        assert.equal(
          highlighted("Chalk", last, i, grid),
          region === grid[last],
        );
      }
    },
  );
}
