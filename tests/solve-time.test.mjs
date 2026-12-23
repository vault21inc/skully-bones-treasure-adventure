import test from "node:test";
import assert from "node:assert/strict";
import { mapIds, fresh } from "../src/game.ts";
import { load, save, savePausedTime } from "../src/save.ts";
import { solveClock, keepBest, formatSolveTime } from "../src/solveTime.ts";

test("solve time counts long gaps, excludes pauses and resumes from elapsed time", () => {
  let now = 500;
  const clock = solveClock(0, () => now);
  now += 800;
  clock.resume();
  now += 90500;
  clock.resume();
  now += 400;
  assert.equal(clock.read(), 90900);
  assert.equal(clock.pause(), true);
  now += 80000;
  assert.equal(clock.pause(), false);
  const resumed = solveClock(clock.read(), () => now);
  resumed.resume();
  now += 1105;
  assert.equal(resumed.read(), 92005);
  assert.equal(formatSolveTime(resumed.read()), "1:32.005");
  assert.equal(formatSolveTime(3600000), "60:00.000");
  const legacy = solveClock(null);
  legacy.resume();
  assert.equal(legacy.read(), null);
});

test("keep the shortest valid solve per map across restores and replays", () => {
  const times = {};
  for (const ms of [70000, 67000, 80000, 0, undefined, -10, null, NaN, 2.3])
    keepBest(times, mapIds[0], ms);
  keepBest(times, "other", 1234);
  keepBest(times, mapIds[1], 12345);
  assert.deepEqual(times, { [mapIds[0]]: 67000, [mapIds[1]]: 12345 });
});

test("only the first timed win and strict improvements set a new personal best", () => {
  const times = {};
  const record = (ms) => keepBest(times, mapIds[0], ms);
  assert.equal(record(null), false);
  assert.equal(record(0), false);
  assert.equal(record(60000), true);
  assert.equal(record(60000), false);
  assert.equal(record(61234), false);
  assert.equal(record(59999), true);
  assert.equal(times[mapIds[0]], 59999);
});

test("old partial saves stay untimed and pausing cannot replace another tab's record", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const run = fresh();
  run.marks.push(0);
  let raw = JSON.stringify({ run, best: [3] });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => raw,
      setItem: (_, value) => {
        raw = value;
      },
    },
  });
  try {
    const data = load();
    assert.equal(data.solveMs, null);
    assert.deepEqual(data.solveBests, {});
    save(data);
    assert.equal(load().solveMs, null);
    const oldBoard = fresh();
    delete oldBoard.mistakes;
    oldBoard.lives--;
    raw = JSON.stringify({ run: oldBoard });
    assert.equal(load().solveMs, null);
    raw = JSON.stringify({
      run: fresh(),
      best: [3],
      solveBests: { [mapIds[0]]: 35000 },
    });
    savePausedTime(data);
    assert.equal(load().solveBests[mapIds[0]], 35000);
    assert.equal(load().solveMs, 0);
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  }
});
