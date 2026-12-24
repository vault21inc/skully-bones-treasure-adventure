import assert from "node:assert/strict";
import test from "node:test";
import { previewLayout, previews } from "../apps/mobile/preview.ts";
import { junk } from "../src/beachFinds.ts";
import { fresh, mapIds, maps, play, record } from "../src/game.ts";
import { islandColors } from "../src/islandColors.ts";
import { nextFrame, snapshot } from "../src/replay.ts";
import { reconstruct } from "../server/progress.ts";

test("the preview leaves room for controls and fits every row in landscape", () => {
  for (const [width, height] of [
    [740, 350],
    [660, 304],
    [560, 320],
    [1180, 800],
  ]) {
    const { sideBySide, chartWidth, padding, gap } = previewLayout(
      width,
      height,
    );
    assert.equal(sideBySide, true);
    assert.ok(chartWidth + 2 * padding <= height);
    assert.ok(width - 2 * padding - chartWidth - gap >= 264);
    assert.ok(chartWidth >= 250);
  }
  for (const width of [320, 402, 768]) {
    const { sideBySide, chartWidth, padding } = previewLayout(width, 850);
    assert.equal(sideBySide, false);
    assert.ok(chartWidth + 2 * padding <= width);
  }
});

test("native previews use the actual three campaign layouts without exposing answers", () => {
  assert.deepEqual(
    previews.map(({ id, number, size, hearts, band }) => [
      id,
      number,
      size,
      hearts,
      band,
    ]),
    [
      ["level_0001", "01", 8, 3, "easy"],
      ["level_0015", "15", 10, 3, "hard"],
      ["level_0025", "25", 12, 2, "master"],
    ],
  );
  for (const preview of previews) {
    const { rows, size, id } = preview;
    assert.equal("solution" in preview, false);
    assert.equal(rows.length, size);
    assert.ok(rows.every((row) => row.length === size));
    assert.deepEqual(rows.flat(), maps[mapIds.indexOf(id)].regions);
    assert.ok(rows.flat().every((island) => islandColors[island]));
  }
});

test("saved miss IDs still select the original artwork in order", () => {
  assert.deepEqual(
    junk.map(({ name }) => name),
    [
      "leaky boot",
      "rusty can",
      "fish skeleton",
      "smelly sock",
      "empty bottle",
      "banana peel",
    ],
  );
  for (const item of junk)
    assert.ok(item.svg.includes(`data-junk="${item.name}"`));
});

test("the server can replay a perfect solve on every preview map without duplicate pay", () => {
  for (const { id } of previews) {
    const level = mapIds.indexOf(id);
    const run = fresh(level);
    const frames = [];
    function capture(action, cell) {
      const last = frames.at(-1);
      frames.push(
        nextFrame(
          "guest",
          last,
          {
            id: crypto.randomUUID(),
            session: "preview",
            at: new Date().toISOString(),
            activeMs: 100,
            scope: "campaign",
            action,
            cell,
            board: snapshot(run),
          },
          last?.id,
        ),
      );
    }
    capture("start");
    for (const cell of maps[level].solution) {
      assert.equal(play(run, cell, true), "found");
      capture("found", cell);
    }
    const verified = reconstruct(frames, id, run.layoutVersion).run;
    assert.deepEqual(verified, run);
    const best = [];
    assert.equal(record(run, best), 100);
    assert.equal(record(verified, best), 0);
  }
});
