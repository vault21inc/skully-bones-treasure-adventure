import type { Puzzle } from "./game.ts";
/** Dedicated lessons, never included in the campaign map list or scoring. */
export const lessons: Puzzle[] = [
  {
    band: "easy",
    regions: [0, 1, 2, 2, 0, 0, 2, 2, 0, 0, 3, 3, 0, 3, 3, 3],
    solution: [1, 7, 8, 14],
  },
  {
    band: "easy",
    regions: [0, 0, 0, 3, 2, 1, 1, 3, 1, 1, 1, 3, 1, 1, 3, 3],
    solution: [2, 4, 11, 13],
  },
];
