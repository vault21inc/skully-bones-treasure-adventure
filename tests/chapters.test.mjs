import test from "node:test";
import assert from "node:assert/strict";
import { accessSync } from "node:fs";
import { scores, pitch } from "../src/scores.ts";
import { chapters } from "../src/chapters.ts";
import { maps, health } from "../src/game.ts";

test("saved map indices retain their chapter and heart rules", () => {
  const itinerary = [
    ["Biscuit Beach", 3, 3],
    ["Shipwreck Shore", 3, 1],
    ["Crooked Cove", 3, 0],
    ["Dead Man’s Lagoon", 2, 0],
  ];
  assert.equal(maps.length, 40);
  maps.slice(0, 25).forEach(({ band }, index) => {
    const chapter = index < 10 ? Math.floor(index / 3) : index < 18 ? 2 : 3;
    const [name, capacity, refill] = itinerary[chapter];
    assert.equal(chapters[band].number, chapter + 1);
    assert.equal(chapters[band].name, name);
    assert.deepEqual(health[band], { capacity, refill });
  });
});

test("each chapter has its own local scene", () => {
  const voyage = Object.values(chapters);
  assert.equal(new Set(voyage.map((c) => c.image)).size, 4);
  for (const { image } of voyage)
    accessSync(new URL("../public/" + image + ".webp", import.meta.url));
});

test("each playable map has a complete original score and distinct cues", () => {
  assert.equal(scores.length, maps.length);
  for (const field of [
    "melody",
    "bass",
    "coin",
    "mark",
    "sand",
    "miss",
    "tide",
  ]) {
    assert.equal(
      new Set(scores.map((s) => String(s[field]))).size,
      maps.length,
      field,
    );
  }
  for (const score of scores) {
    const bars = score.melody.split(" ");
    assert.equal(bars.length, score.bass.length);
    for (const bar of bars) {
      assert.equal(bar.length, bars[0].length, score.title);
      assert.match(bar, /^[1-8.]+$/);
    }
    for (const degree of score.bass + score.coin)
      assert.ok(pitch(score, degree) > 0);
  }
});
