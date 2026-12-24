import { fresh, mapIds, puzzleFor } from "../../src/game.ts";
import { chapters } from "../../src/chapters.ts";

// Measure the scroll viewport inside the safe area. In landscape, reserve a
// column for the map buttons so the whole chart fits beside them.
export function previewLayout(width: number, height: number) {
  const padding = 12;
  const gap = 18;
  const controls = 264;
  const maxChart = 552;
  const sideBySide = width > height && width >= 560;
  const chartWidth = sideBySide
    ? Math.min(
        maxChart,
        height - 2 * padding,
        width - 2 * padding - gap - controls,
      )
    : Math.min(maxChart, width - 2 * padding);
  return { sideBySide, chartWidth: Math.max(0, chartWidth), padding, gap };
}

// Static board metadata stays separate from answers and mutable attempts.
export const previews = ["level_0001", "level_0015", "level_0025"].map((id) => {
  const level = mapIds.indexOf(id);
  if (level < 0) throw new Error("Missing preview map " + id);
  const run = fresh(level);
  const { band, regions } = puzzleFor(run);
  const size = Math.sqrt(regions.length);
  return {
    id,
    number: String(level + 1).padStart(2, "0"),
    chapter: chapters[band].name,
    band,
    hearts: run.lives,
    size,
    rows: Array.from({ length: size }, (_, row) =>
      regions.slice(row * size, (row + 1) * size),
    ),
  };
});
