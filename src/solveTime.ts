import { mapIds } from "./game.ts";

export type SolveBests = Record<string, number>;

/** Keep an uncapped stopwatch for one attempt. Only the accumulated duration
 * survives a reload. A legacy attempt without a known start stays untimed. */
export function solveClock(
  initial: number | null,
  now = () => performance.now(),
) {
  let elapsed = initial;
  let since: number | undefined;
  return {
    resume() {
      if (elapsed !== null) since ??= now();
    },
    pause() {
      if (since === undefined || elapsed === null) return false;
      elapsed += now() - since;
      since = undefined;
      return true;
    },
    read() {
      if (elapsed === null) return null;
      return Math.round(elapsed + (since === undefined ? 0 : now() - since));
    },
  };
}

/** Return true only for a first time or a strict improvement. The fastest
 * attempt can differ from the one earning the most stars. */
export function keepBest(bests: SolveBests, id: string, ms: number | null) {
  if (
    ms === null ||
    !Number.isSafeInteger(ms) ||
    ms <= 0 ||
    !mapIds.includes(id) ||
    ms >= (bests[id] ?? Infinity)
  )
    return false;
  bests[id] = ms;
  return true;
}

/** Show milliseconds so even a small improvement has a distinct display. */
export function formatSolveTime(ms: number) {
  const minutes = Math.floor(ms / 60000);
  const seconds = String(Math.floor(ms / 1000) % 60).padStart(2, "0");
  return minutes + ":" + seconds + "." + String(ms % 1000).padStart(3, "0");
}
