import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  blocks,
  canonical,
  countSolutions,
  range,
  validate,
  views,
} from "../tools/generator/board.ts";
import { search } from "../tools/generator/search.ts";
import { generate } from "../tools/generator/pipeline.ts";
import recipes from "../tools/generator/campaign.json" with { type: "json" };

const cli = fileURLToPath(
  new URL("../tools/generator/cli.mjs", import.meta.url),
);
const run = (...args) =>
  execFileSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    stdio: "pipe",
  });

test("replay all 25 frozen campaign seeds with published traces and metrics", () => {
  assert.match(run("verify"), /Matched 25 levels/);
});

test("only touching diagonals conflict, every region must connect, and the answer must be unique", () => {
  const tokens = [0, 2, 4, 6, 1, 3, 5, 7].map((c, r) => r * 8 + c);
  assert.ok(
    tokens.every((x, i) => tokens.slice(i + 1).every((y) => !blocks(x, y, 8))),
  );
  assert.ok(blocks(0, 9, 8));
  const board = search(recipes[0]);
  const stripes = range(64).map((x) => Math.floor(x / 8));
  assert.equal(countSolutions(stripes, 8).count, 2);
  assert.throws(() => validate({ ...board, regions: stripes }), /one solution/);
  const disconnected = stripes.slice();
  disconnected[63] = 0;
  assert.throws(
    () => validate({ ...board, regions: disconnected }),
    /Disconnected/,
  );
  assert.throws(
    () => validate({ ...board, solution: tokens }),
    /Incorrect answer/,
  );
  assert.throws(() => search({ ...recipes[0], seed: -1 }), /seed/);
});

test("reject repeated layouts and report the stage where each seed stops", () => {
  const board = search(recipes[0]);
  for (const v of views(board))
    assert.equal(
      canonical({ ...v, regions: v.regions.map((i) => 7 - i) }),
      canonical(board),
    );
  const inputs = [
    recipes[0],
    recipes[0],
    ...[1, 2, 23, 31].map((seed) => ({ size: 8, seed, minimum: 3 })),
    { size: 8, seed: 69, minimum: 4 },
  ];
  assert.deepEqual(generate(inputs).counts, {
    accepted: 1,
    search: 1,
    duplicate: 1,
    stalled: 1,
    unstable: 1,
    resistance: 1,
    pacing: 1,
  });
});

test("ordered export replays byte-for-byte and refuses partial packs or overwrites", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "skully-pack-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "recipes.json"),
    a = join(dir, "a"),
    b = join(dir, "b");
  const subset = [recipes[0], recipes[6]];
  writeFileSync(path, JSON.stringify(subset));
  run("export", path, a);
  run("export", path, b);
  for (const name of [
    "manifest.json",
    "report.jsonl",
    ...["levels", "traces"].flatMap((folder) =>
      ["0001", "0002"].map((num) => folder + "/level_" + num + ".json"),
    ),
  ]) {
    assert.deepEqual(readFileSync(join(a, name)), readFileSync(join(b, name)));
  }
  assert.throws(() => run("export", path, a), /EEXIST/);
  writeFileSync(path, JSON.stringify([...subset, subset[0]]));
  assert.throws(() => run("export", path, join(dir, "bad")), /Rejected recipe/);
  assert.equal(run("scan", path).trim().split("\n").length, 2);
});

import mail from "../docs/phase-2/mail/manifest.json" with { type: "json" };
import { solve } from "../tools/generator/proof.ts";
import { pacing } from "../tools/generator/grade.ts";

test("The Misplaced Mail reproduces the published levels, proofs and reports after the frozen 25", () => {
  assert.deepEqual(mail.recipes.slice(0, 25), recipes);
  const root = new URL("../docs/phase-2/mail/", import.meta.url);
  const reports = readFileSync(new URL("report.jsonl", root), "utf8")
    .trim()
    .split("\n")
    .map(JSON.parse);
  const { entries } = generate(mail.recipes);
  assert.equal(entries.length, 50);
  assert.deepEqual(
    entries.slice(25).map((e) => e.report),
    reports,
  );
  for (const { level, trace, recipe } of entries.slice(25)) {
    for (const [dir, expected] of [
      ["levels", level],
      ["traces", trace],
    ]) {
      assert.deepEqual(
        JSON.parse(readFileSync(new URL(dir + "/" + level.id + ".json", root))),
        expected,
      );
    }
    // Include the Medium recovery board. Every published orientation
    // needs a fresh elimination with five, four and three tokens left.
    for (const view of views(search(recipe))) {
      const { chains, cascade } = pacing(solve(view.size, view.regions));
      assert.ok(
        chains.slice(-5, -2).every((depth) => depth > 0),
        level.id,
      );
      // Golden hour ends with a longer chain before the sixth placement.
      if (level.id === "level_0040") assert.ok(chains.at(-5) >= 3);
      if (level.id === "level_0045") assert.ok(chains.at(-5) >= 2);
      if (level.id === "level_0050") {
        assert.deepEqual(chains.slice(-5), [3, 1, 1, 0, 0]);
      }
      assert.equal(cascade, 2);
    }
  }
});
