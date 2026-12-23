import assert from "node:assert/strict";
import test from "node:test";
import { fresh, play, undo, consult, mapIds, maps } from "../src/game.ts";
import { snapshot, nextFrame } from "../src/replay.ts";
import { reconstruct } from "../server/progress.ts";

test("validated saves preserve marks, undo, hints and miss artwork while rejecting invented progress", () => {
  const run = fresh(),
    frames = [];
  const guest = crypto.randomUUID(),
    session = crypto.randomUUID();
  function record(action, cell) {
    const last = frames.at(-1);
    frames.push(
      nextFrame(
        guest,
        last,
        {
          action,
          cell,
          session,
          id: crypto.randomUUID(),
          board: snapshot(run),
          at: new Date().toISOString(),
          scope: "campaign",
          activeMs: 100,
        },
        last?.id,
      ),
    );
  }
  const [a, b] = maps[0].regions
    .map((_, i) => i)
    .filter((i) => !maps[0].solution.includes(i));
  record("start");
  play(run, a, false);
  record("mark", a);
  play(run, b, false);
  record("mark", b);
  undo(run);
  record("undo", b);
  play(run, b, true);
  record("miss", b);
  consult(run);
  record("hint");
  const read = () => reconstruct(frames, mapIds[0], 6);
  assert.deepEqual(read().run, run);
  const original = frames[2].board;
  frames[2].board = { ...original, tokens: maps[0].solution };
  assert.throws(read, /consistent/);
  frames[2].board = original;
  frames.splice(1, 1);
  assert.throws(read, /consistent/);
});
