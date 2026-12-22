import test from "node:test";
import assert from "node:assert/strict";
import { fresh, maps, play, state, undo, consult } from "../src/game.ts";
import { history, nextFrame, snapshot, position } from "../src/replay.ts";
import { recorder } from "../src/activity.ts";

/** Feed the same immutable post-action data used by the browser into the sequence logic. */
function tab() {
  const events = [];
  function start(run) {
    let previous;
    function capture(board, action, cell) {
      const frame = nextFrame(
        "guest",
        events.at(-1),
        {
          id: crypto.randomUUID(),
          board: snapshot(board),
          action,
          cell,
          scope: "campaign",
          session: "s",
          activeMs: 0,
          at: new Date().toISOString(),
        },
        previous,
      );
      previous = frame.id;
      events.push(frame);
    }
    capture(run, "resume");
    return capture;
  }
  function read() {
    const id = events.at(-1).attempt;
    return { id, ...history(events.filter((f) => f.attempt === id)) };
  }
  return { start, read, events };
}

test("recorded boards preserve sweep, undo, random miss, hint and solve independently", () => {
  const t = tab();
  const run = fresh();
  const capture = t.start(run);
  const [a, b] = maps[0].regions
    .map((_, i) => i)
    .filter((i) => !maps[0].solution.includes(i));
  for (const i of [a, b]) {
    play(run, i, false);
    capture(run, "mark", i);
  }
  undo(run);
  capture(run, "undo", b);
  assert.equal(play(run, b, true), "miss");
  capture(run, "miss", b);
  assert.ok(consult(run));
  capture(run, "hint");
  for (const i of maps[0].solution) {
    assert.equal(play(run, i, true), "found");
    capture(run, "found", i);
  }
  const history = t.read();
  assert.deepEqual(position(history.frames, 2).board.marks, [a, b]);
  assert.deepEqual(position(history.frames, 3).board.marks, [a]);
  assert.equal(
    position(history.frames, 4).board.junkByCell[b],
    run.junkByCell[b],
  );
  assert.equal(position(history.frames, 5).board.assisted, true);
  assert.equal(history.frames.at(-1).outcome, "won");
  const final = position(history.frames, 13).board;
  for (let i = 0; i < 64; i++) assert.equal(state(final, i), state(run, i));
  final.tokens.pop();
  assert.equal(position(history.frames, 13).board.tokens.length, 8);
  assert.equal(run.tokens.length, 8);
  history.frames.splice(2, 1);
  assert.equal(position(history.frames, 2), undefined);
});

test("refresh continues the same attempt and restart separates histories", () => {
  const t = tab(),
    run = fresh();
  const capture = t.start(run);
  play(run, 2, false);
  capture(run, "mark", 2);
  const id = t.read().id;
  const resume = t.start(run);
  assert.equal(t.read().id, id);
  resume(run, "restart");
  resume(fresh(), "start");
  assert.notEqual(t.read().id, id);
  assert.equal(t.events.at(-2).outcome, "restart");
  assert.equal(t.read().frames.length, 1);
  assert.equal(t.read().incomplete, false);
});

test("mismatched saved game starts a partial history, and durable history keeps earlier moves", () => {
  const t = tab(),
    run = fresh();
  t.start(run);
  play(run, 0, false);
  const capture = t.start(run);
  assert.equal(t.read().incomplete, true);
  for (let i = 0; i < 256; i++) {
    play(run, 0, false);
    capture(run, run.marks.length ? "mark" : "erase", 0);
  }
  assert.equal(t.read().frames.length, 257);
  assert.equal(position(t.read().frames, 0).action, "resume");
  assert.equal(position(t.read().frames, 256).sequence, 256);
});

test("a stale tab forks a partial attempt instead of mixing sessions", () => {
  const t = tab();
  const run = fresh(),
    other = fresh();
  const first = t.start(run),
    second = t.start(other);
  play(other, 3, false);
  second(other, "mark", 3);
  const newer = t.read().id;
  play(run, 1, false);
  first(run, "mark", 1);
  assert.notEqual(t.read().id, newer);
  assert.equal(t.read().incomplete, true);
});

test("storage failure cannot break moves", async (context) => {
  const warn = context.mock.method(console, "warn", () => {});
  const run = fresh(),
    capture = recorder("campaign");
  capture(run, "start");
  play(run, 1, false);
  capture(run, "mark", 1);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(warn.mock.callCount(), 1);
  assert.deepEqual(run.marks, [1]);
});

test("missing moves and out of order delivery are distinct", () => {
  const t = tab(),
    run = fresh(),
    capture = t.start(run);
  for (const cell of [3, 6]) {
    play(run, cell, false);
    capture(run, "mark", cell);
  }
  assert.equal(history(t.events.slice().reverse()).incomplete, false);
  assert.equal(history([t.events[0], t.events[2]]).incomplete, true);
});

test("a lost attempt stays separate when restarting the same layout", () => {
  const t = tab(),
    run = fresh(),
    capture = t.start(run);
  for (let i = 0; run.lives; i++) {
    if (maps[0].solution.includes(i)) continue;
    play(run, i, true);
    capture(run, "miss", i);
  }
  const lost = t.read();
  assert.equal(lost.frames.at(-1).outcome, "lost");
  capture(fresh(), "start");
  assert.notEqual(t.read().id, lost.id);
  assert.equal(t.read().frames[0].board.lives, 3);
});
