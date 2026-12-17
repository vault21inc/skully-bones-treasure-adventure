import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fresh, maps, play, puzzleFor, state } from "../src/game.ts";

function report(file) {
  return readFileSync("docs/phase-1k/resistance/" + file + ".jsonl", "utf8")
    .trim()
    .split("\n")
    .map(JSON.parse);
}

// Independent of the Dart shortcut. Play every legal smallest-island dig,
// including misses, through the same interaction rules as the browser.
function blindOdds(start) {
  const { regions, solution } = puzzleFor(start);
  const cache = new Map();
  function visit(run) {
    const found = run.tokens.length;
    if (!run.lives || found === solution.length)
      return [Number(found >= 5), Number(found === solution.length)];
    const key = [run.lives, run.tokens.toSorted(), run.misses.toSorted()].join(
      "/",
    );
    if (cache.has(key)) return cache.get(key);
    const groups = new Map();
    regions.forEach((id, cell) => {
      if (state(run, cell) !== "empty") return;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(cell);
    });
    const open = [...groups.values()];
    const fewest = Math.min(...open.map((g) => g.length));
    const choices = open.filter((g) => g.length === fewest).flat();
    const odds = [0, 0];
    for (const cell of choices) {
      const next = structuredClone(run);
      play(next, cell, true);
      const [five, clear] = visit(next);
      odds[0] += five / choices.length;
      odds[1] += clear / choices.length;
    }
    cache.set(key, odds);
    return odds;
  }
  return visit(start);
}

test("blind play matches both audits and every replacement reduces both risks", () => {
  const before = report("baseline"),
    after = report("report");
  for (let level = 6; level < after.length; level++) {
    const old = { ...fresh(level), layoutVersion: 4 };
    const current = fresh(level);
    const floor = maps[level].band === "master" ? 5 : 4;
    for (const [run, row] of [
      [old, before[level]],
      [current, after[level]],
    ]) {
      const [five, clear] = blindOdds(run);
      assert.ok(Math.abs(row.reachFive - five) < 1e-10, row.id);
      assert.ok(Math.abs(row.clear - clear) < 1e-10, row.id);
    }
    const row = after[level];
    assert.ok(row.minIsland >= floor && row.atFloor <= 3);
    assert.equal(row.resistant, true);
    assert.ok(row.reachFive < before[level].reachFive, row.id);
    assert.ok(row.clear < before[level].clear, row.id);
    const previous = puzzleFor(old);
    assert.notDeepEqual(previous.solution, maps[level].solution);
    for (const i of previous.solution)
      assert.equal(play(old, i, true), "found");
    assert.equal(puzzleFor(fresh(level)), maps[level]);
  }
});

test("the mail challenges meet the blind play limits in the browser rules", () => {
  const rows = readFileSync("docs/phase-2/mail/report.jsonl", "utf8")
    .trim()
    .split("\n")
    .map(JSON.parse);
  for (let level = 25; level < maps.length; level++) {
    if (!["hard", "master"].includes(maps[level].band)) continue;
    const row = rows[level - 25];
    const [five, clear] = blindOdds(fresh(level));
    assert.ok(Math.abs(row.reachFive - five) < 1e-10);
    assert.ok(Math.abs(row.clear - clear) < 1e-10);
    assert.ok(five <= (maps[level].band === "hard" ? 0.3 : 0.08));
    assert.ok(clear <= (maps[level].band === "hard" ? 0.2 : 0.03));
    assert.ok(row.minIsland >= 5);
  }
});
