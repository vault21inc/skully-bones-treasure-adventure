// These numeric positions are saved in attempts and replays. Append new items at the end.
export const junkNames = [
  "leaky boot",
  "rusty can",
  "fish skeleton",
  "smelly sock",
  "empty bottle",
  "banana peel",
] as const;

// Roll once per confirmed miss. Avoid immediately repeating a find.
export function pickJunk(previous?: number) {
  const count = junkNames.length;
  if (previous === undefined) return Math.floor(Math.random() * count);
  return (previous + 1 + Math.floor(Math.random() * (count - 1))) % count;
}
