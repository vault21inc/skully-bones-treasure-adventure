import test from "node:test";
import assert from "node:assert/strict";
import { boardTouch } from "../apps/mobile/touch.ts";
import { advance, newVoyage, restore } from "../apps/mobile/voyage.ts";
import { previews } from "../apps/mobile/preview.ts";
import { finished, maps, rating, state } from "../src/game.ts";

function harness(map = previews[0]) {
  let voyage = { ...newVoyage(), active: map.id };
  const attempt = () => voyage.attempts[voyage.active];
  const run = () => attempt().run;
  let pending;
  let fire;
  const cues = [];
  const move = (input) => {
    const result = advance(voyage, input);
    voyage = result.voyage;
    if (result.cue) cues.push(result.cue);
  };
  const touch = boardTouch(
    (cell) => state(run(), cell),
    move,
    (cell) => {
      pending = cell;
    },
    (callback, ms) => {
      assert.equal(ms, 300);
      fire = callback;
      return () => {
        fire = undefined;
      };
    },
  );
  touch.resize(40 * map.size, map.size);
  function point(cell) {
    return {
      x: (cell % map.size) * 40 + 20,
      y: Math.floor(cell / map.size) * 40 + 20,
    };
  }
  function tap(cell, at = 0) {
    touch.start(point(cell), at);
    touch.end(point(cell), at + 45);
  }
  return {
    run,
    attempt,
    cues,
    move,
    touch,
    tap,
    point,
    pending: () => pending,
    expire: () => fire?.(),
    resume: () => {
      voyage = restore(JSON.stringify(voyage));
    },
  };
}

test("native single taps preview before committing, erase immediately and flush in order", () => {
  const h = harness();
  h.tap(1);
  assert.equal(h.pending(), 1);
  assert.deepEqual(h.run().undo, []);
  assert.deepEqual(h.cues, []);
  h.tap(2, 120);
  assert.deepEqual(h.run().marks, [1]);
  h.expire();
  assert.deepEqual(h.run().marks, [1, 2]);
  h.tap(1, 500);
  assert.deepEqual(h.run().marks, [2]);
  h.tap(3, 600);
  h.touch.interrupt();
  h.move({ type: "undo" });
  h.expire();
  assert.deepEqual(h.run().marks, [2]);
  assert.equal(h.run().lives, 3);
});

test("a second press within 300 ms reserves a dig even if release comes later", () => {
  const h = harness();
  const point = h.point(7);
  // Reproduce the iPhone trace that used to mark and erase the same cell.
  h.touch.start(point, 63432);
  h.touch.end(point, 63469);
  h.touch.start(point, 63582);
  h.expire();
  assert.deepEqual(h.run().marks, []);
  h.touch.end(point, 63870);
  assert.deepEqual(h.cues, ["found"]);
  assert.deepEqual(h.run().tokens, [7]);
  assert.deepEqual(h.run().undo, []);
  assert.equal(h.pending(), undefined);
});

test("late taps, second-finger interruptions, long holds and drags never dig", () => {
  for (const action of ["late", "cancel", "hold", "swipe", "rotate"]) {
    const h = harness();
    h.tap(0);
    h.touch.start(h.point(0), action === "late" ? 380 : 125);
    if (action === "cancel") h.touch.interrupt();
    if (action === "rotate") h.touch.resize(280, 8);
    if (action === "swipe") h.touch.move(h.point(5));
    h.touch.end(h.point(0), action === "hold" ? 730 : 425);
    h.expire();
    assert.equal(h.run().lives, 3, action);
    assert.equal(h.pending(), undefined);
    assert.ok(!h.cues.includes("miss"));
  }
});

test("sparse strokes interpolate in both directions, skipping Xs, borders and ruled-out squares", () => {
  const h = harness();
  h.move({ type: "mark", cells: [2] });
  h.touch.start(h.point(0), 0);
  h.touch.move({ x: 350, y: 20 });
  h.touch.end(h.point(1), 290);
  assert.deepEqual(h.run().undo, [2, 0, 1, 3, 4, 5, 6, 7]);
  h.move({ type: "undo" });
  h.touch.start(h.point(6), 440);
  h.touch.end(h.point(1), 600);
  assert.deepEqual(h.run().marks, [0]);
  h.move({ type: "dig", cell: 7 });
  assert.deepEqual(h.run().marks, []);
  h.touch.start(h.point(8), 700);
  h.touch.end(h.point(15), 900);
  assert.deepEqual(h.run().marks, [8, 9, 10, 11, 12, 13]);
  h.tap(15, 950);
  h.tap(15, 1050);
  assert.deepEqual(h.run().tokens, [7]);
  assert.equal(h.run().lives, 3);
});

test("Clack charges once, saves deductions and follows each map’s refill rules", () => {
  for (const map of previews) {
    const h = harness(map);
    h.move({ type: "hint" });
    const paid = h.run();
    assert.equal(paid.lives, map.hearts - 1);
    assert.equal(paid.assisted, true);
    assert.ok(paid.clue);
    if (paid.clue.family) h.move({ type: "mark", cells: paid.clue.squares });
    h.resume();
    h.move({ type: "hint" });
    assert.equal(h.run().lives, map.hearts - 1);
    assert.ok(h.run().clue);
    h.move({ type: "dig", cell: maps[h.run().level].solution[0] });
    assert.equal(h.run().lives, map.number === "01" ? 3 : map.hearts - 1);
    assert.equal(h.run().clue, undefined);
    if (h.run().lives === 1) {
      h.move({ type: "hint" });
      assert.equal(h.run().lives, 1);
      assert.equal(h.run().clue, undefined);
    }
  }
});

test("a loss freezes the map and a new attempt only pays improvements, even after reload", () => {
  const h = harness(previews[2]);
  const dig = (cell) => h.move({ type: "dig", cell });
  const solve = () => maps[h.run().level].solution.forEach(dig);
  dig(0);
  h.resume();
  assert.equal(h.run().lives, 1);
  dig(1);
  assert.ok(finished(h.run()));
  solve();
  assert.equal(rating(h.run()), 0);
  assert.equal(h.attempt().gain, 0);
  for (const [miss, best, gain] of [
    [true, 2, 60],
    [false, 3, 40],
    [false, 3, 0],
  ]) {
    h.move({ type: "restart" });
    if (miss) dig(0);
    solve();
    h.resume();
    assert.equal(h.attempt().best, best);
    assert.equal(h.attempt().gain, gain);
    assert.equal(h.cues.at(-1), "win");
  }
});

test("independent maps, undo history, junk and settings survive a serialized mobile save", () => {
  const voyage = newVoyage();
  const first = advance(voyage, { type: "mark", cells: [1, 3] }).voyage;
  assert.deepEqual(voyage.attempts[voyage.active].run.marks, []);
  const second = advance(
    { ...first, active: previews[1].id, sound: false, haptics: false },
    { type: "dig", cell: 0 },
  ).voyage;
  const saved = restore(JSON.stringify(second));
  assert.equal(saved.active, previews[1].id);
  assert.equal(saved.sound, false);
  assert.equal(saved.haptics, false);
  assert.deepEqual(saved.attempts[voyage.active].run.undo, [1, 3]);
  assert.deepEqual(
    saved.attempts[saved.active].run.junkByCell,
    second.attempts[second.active].run.junkByCell,
  );
  assert.equal(saved.attempts[previews[2].id].run.lives, 2);
});

test("damaged or incompatible saves fail closed before entering gameplay", () => {
  assert.deepEqual(restore(null), newVoyage());
  for (const invalid of ["{", "null", "{}"])
    assert.throws(() => restore(invalid));
  for (const change of [
    { level: 24 },
    { marks: [64] },
    { lives: -1 },
    { layoutVersion: 0 },
    { tokens: [7, 7] },
    { clue: {} },
  ]) {
    const v = newVoyage();
    Object.assign(v.attempts[v.active].run, change);
    assert.throws(() => restore(JSON.stringify(v)));
  }
});
