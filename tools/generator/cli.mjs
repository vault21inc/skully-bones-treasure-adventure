import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { generate } from "./pipeline.ts";

const docs = fileURLToPath(new URL("../../docs/", import.meta.url));
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const campaign = read(new URL("./campaign.json", import.meta.url));
function check(entries, dirFor, reportDir) {
  const report = readFileSync(join(reportDir, "report.jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  assert.equal(report.length, entries.length);
  entries.forEach(({ level, trace, report: metrics }, i) => {
    const dir = dirFor(i);
    for (const [folder, value] of [
      ["levels", level],
      ["traces", trace],
    ]) {
      const path = join(dir, folder, level.id + ".json");
      assert.deepEqual(value, read(path), path);
    }
    assert.deepEqual(metrics, report[i], level.id + " metrics");
  });
}

const [command, input, out, ...extra] = process.argv.slice(2);
if (
  extra.length ||
  !(
    (command === "verify" && !input) ||
    (command === "scan" && input && !out) ||
    (command === "export" && input && out)
  )
)
  throw Error(
    "Expected verify | scan recipes.json | export recipes.json new-directory",
  );
const recipes = input ? read(input) : campaign;
if (!Array.isArray(recipes) || !recipes.length)
  throw Error("Expected nonempty recipe array");
const { entries, counts } = generate(recipes);
console.error(counts);
if (command === "scan") {
  entries.sort(
    (a, b) =>
      a.report.band.localeCompare(b.report.band) ||
      a.report.size - b.report.size ||
      b.report.score - a.report.score ||
      (a.report.clear ?? 0) - (b.report.clear ?? 0) ||
      a.recipe.seed - b.recipe.seed,
  );
  for (const {
    recipe,
    report: { id, ...metrics },
  } of entries)
    console.log(JSON.stringify({ recipe, ...metrics }));
} else {
  assert.equal(
    entries.length,
    recipes.length,
    "Rejected recipe in ordered pack",
  );
  if (command === "verify") {
    assert.equal(entries.length, 25);
    const current = join(docs, "phase-1k/resistance");
    check(
      entries,
      (i) =>
        i < 6
          ? join(docs, i < 3 ? "phase-0a" : i === 3 ? "phase-1f" : "phase-1h")
          : current,
      current,
    );
    console.log(
      "Matched 25 levels, deduction traces and reports across 200 orientation checks.",
    );
  } else {
    mkdirSync(out);
    for (const folder of ["levels", "traces"]) mkdirSync(join(out, folder));
    for (const { level, trace } of entries) {
      writeFileSync(
        join(out, "levels", level.id + ".json"),
        JSON.stringify(level) + "\n",
      );
      writeFileSync(
        join(out, "traces", level.id + ".json"),
        JSON.stringify(trace) + "\n",
      );
    }
    writeFileSync(
      join(out, "report.jsonl"),
      entries.map((e) => JSON.stringify(e.report)).join("\n") + "\n",
    );
    writeFileSync(
      join(out, "manifest.json"),
      JSON.stringify({ revision: 1, recipes }) + "\n",
    );
    check(entries, () => out, out);
  }
}
