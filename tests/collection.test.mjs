import { guild } from "../src/guild.ts";
import { vessel, inspectAt } from "../src/ship.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { mapIds, maps, fresh, play, record } from "../src/game.ts";
import { collection, finds, sets, repairText } from "../src/collection.ts";

test("every campaign chest has a distinct find and a shelf", () => {
  assert.equal(new Set(mapIds).size, 50);
  assert.equal(new Set(finds.map((f) => f.name)).size, 50);
  assert.equal(sets.length, 10);
  assert.deepEqual(
    collection(maps.map(() => 3)).counts,
    [5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
  );
  assert.deepEqual(
    finds.filter((f) => f.art).map((f) => f.art.number),
    [1, 2, 3, 25],
  );
  for (const find of finds)
    assert.ok(find.stamp && find.use && find.note && find.rarity);
});
test("a missed dig gives no treasure, assisted clears count and replays only pay improvements", () => {
  const best = maps.map(() => 0);
  const solo = [];
  const run = fresh();
  run.assisted = true;
  play(
    run,
    maps[0].regions.findIndex((_, i) => !maps[0].solution.includes(i)),
    true,
  );
  assert.equal(record(run, best, solo), 0);
  assert.equal(collection(best).seals, 0);
  for (const i of maps[0].solution) play(run, i, true);
  assert.equal(record(run, best, solo), 60);
  assert.deepEqual(solo, []);
  assert.equal(collection(best).owned[0], true);
  assert.equal(record(run, best, solo), 0);
  const replay = fresh();
  for (const i of maps[0].solution) play(replay, i, true);
  assert.equal(record(replay, best, solo), 40);
  const fleet = collection(best);
  assert.equal(fleet.earned, 100);
  assert.equal(fleet.seals, 1);
  assert.deepEqual(fleet.counts, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(solo, [0]);
});
test("each campaign clear restores the right drawing and the next ship milestone", () => {
  const progression = [
    [0, "Shipwreck"],
    [1, "Patched wreck"],
    [3, "Makeshift raft"],
    [5, "Sailing raft"],
    [10, "Fishing boat"],
    [15, "Coastal cutter"],
    [20, "Small pirate ship"],
    [25, "Captain’s sloop"],
  ];
  for (let n = 0; n <= 50; n++) {
    const saved = Array.from({ length: n }, (_, i) => (i < 6 ? 3 : 2));
    const fleet = collection(saved);
    const stage = progression.findLastIndex(([min]) => n >= min);
    assert.equal(fleet.hull, progression[stage][1]);
    assert.equal(fleet.stage, stage);
    assert.equal(fleet.next?.seals, progression[stage + 1]?.[0]);
    assert.equal(fleet.owned.filter(Boolean).length, n);
    assert.equal(
      fleet.drawing,
      [0, 1, 3, 5, 6, 10, 11, 15, 20, 21, 25].findLast((i) => n >= i),
    );
    assert.equal(
      guild(saved).rank.seals,
      [0, 1, 3, 10, 25].findLast((i) => n >= i),
    );
    assert.deepEqual(
      fleet.completed,
      [17, 22, 23, 24, 25, 30, 35, 40, 45, 50].map((i) => n >= i),
    );
    if (n === 10) assert.equal(fleet.earned, 840);
    for (let i = 0; i < n; i++) {
      assert.match(vessel(fleet, [], i), /class="inspection"/);
      assert.ok(repairText(fleet, i));
    }
    const ship = vessel(fleet, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.equal(
      (ship.match(/data-decoration=/g) || []).length,
      fleet.completed.filter(Boolean).length,
    );
    assert.doesNotMatch(vessel(fleet, []), /data-decoration=/);
    assert.equal(inspectAt(fleet, 0, 0), -1);
  }
  const sparse = collection([0, 0, 2]);
  assert.deepEqual(sparse.owned.slice(0, 3), [false, false, true]);
  assert.deepEqual(sparse.counts, [0, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
});
test("later repairs change the ship while preserving the original finds", () => {
  const at = (n) => collection(Array(n).fill(2));
  assert.equal(inspectAt(at(0), 169, 151), -1);
  assert.equal(inspectAt(at(1), 169, 151), 0);
  assert.match(repairText(at(1), 0), /plugs the leak/);
  assert.match(repairText(at(3), 0), /Twine/);
  assert.match(repairText(at(20), 0), /sealed glass/);
  assert.equal(inspectAt(at(25), 222, 147), 0);
  assert.match(repairText(at(25), 0), /better view/);
  assert.match(repairText(at(10), 5), /polka-dot patch/);
  assert.equal(repairText(at(20), 13), finds[13].use);
  assert.match(repairText(at(21), 13), /crow’s nest/);
  assert.equal(repairText(at(24), 23), finds[23].use);
  assert.match(repairText(at(25), 23), /staying/);
  assert.match(finds[23].use, /first fold/);
});
