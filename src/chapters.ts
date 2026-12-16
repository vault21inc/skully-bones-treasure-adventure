import type { Puzzle } from "./game.ts";

// The chapter follows the verified band, so old guest saves need no new map IDs.
export const chapters = {
  easy: {
    name: "Biscuit Beach",
    image: "lagoon",
    number: 1,
    line: "One coin per island. Keep the receipts!",
    rules: "Three hearts · Full refill on a find",
  },
  medium: {
    name: "Shipwreck Shore",
    image: "wreck",
    number: 2,
    line: "That wreck was on the horizon this morning. Now it’s on my expense report.",
    rules: "Three hearts · Each find restores one",
  },
  hard: {
    name: "Crooked Cove",
    image: "cove",
    number: 3,
    line: "Notice of benefits termination! The Guild has reviewed your holes. All 847 of them.",
    rules: "Three hearts · No refills on a find",
  },
  master: {
    name: "Dead Man’s Lagoon",
    image: "moonlight",
    number: 4,
    line: "That cliff looks familiar, Skelly. My ledger can only take you so far on this one.",
    rules: "Two hearts · No refills",
  },
} satisfies Record<Puzzle["band"], unknown>;
