import test from "node:test";
import assert from "node:assert/strict";
import { personalRecord, recordText } from "../src/record.ts";
import { maps } from "../src/game.ts";

test("an empty or short legacy record only credits completed campaign maps", () => {
  assert.deepEqual(personalRecord({ best: [], solo: [] }), {
    rank: "Apprentice",
    uniform: 0,
    level: 1,
    xp: 0,
    earned: 0,
    cleared: 0,
    stars: 0,
    perfect: 0,
    unassisted: 0,
  });
  const result = personalRecord({ best: [1, 0, 4], solo: [0, 0, 1, 2, 999] });
  assert.equal(result.cleared, 1);
  assert.equal(result.unassisted, 1);
  assert.equal(result.earned, 30);
  assert.equal(result.xp, 15);
});

test("a better replay and an Unassisted seal can arrive in either order", () => {
  const best = [2];
  const solo = [];
  const read = () => personalRecord({ best, solo });
  const original = read();
  assert.equal(original.xp, 15);
  solo.push(0);
  assert.equal(read().xp, 20);
  assert.equal(read().perfect, 0);
  best[0] = 3;
  const improved = read();
  assert.equal(improved.earned - original.earned, 40);
  assert.equal(improved.xp, 25);
  assert.equal(improved.perfect, 1);
  assert.equal(improved.cleared, 1);
  solo.pop();
  assert.equal(read().perfect, 1);
  assert.equal(read().unassisted, 0);
  solo.push(0);
  assert.deepEqual(read(), improved);
});

test("the approved 35-map example gives Level 8 and shares only the displayed totals", () => {
  const campaign = {
    best: maps.map((_, i) => (i < 28 ? 3 : i < 35 ? 2 : 0)),
    solo: Array.from({ length: 29 }, (_, i) => i),
    shipName: "Private ship name",
    shop: { paid: { flag: 60 } },
  };
  const before = structuredClone(campaign);
  const record = personalRecord(campaign);
  assert.equal(record.xp, 1165);
  assert.equal(record.uniform, 4);
  assert.equal(
    recordText(record),
    [
      "Skully Bones Treasure Adventure",
      "Captain · Level 8",
      "3,220 lifetime coins",
      "35 / " + maps.length + " maps cleared",
      "Stars · 98",
      "Perfect solves · 28",
      "Unassisted · 29",
    ].join("\n"),
  );
  assert.deepEqual(campaign, before);
});
