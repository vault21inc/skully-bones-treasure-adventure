import { restoreShop } from "./trade.ts";
import { keepBest, type SolveBests } from "./solveTime.ts";
import { junkNames, pickJunk } from "./core/junk.ts";
import {
  fresh,
  health,
  layoutVersion,
  maps,
  clueFor,
  puzzleFor,
} from "./game.ts";
const initial = {
  started: false,
  run: fresh(),
  best: maps.map(() => 0),
  solveBests: {} as SolveBests,
  solveMs: 0 as number | null,
  gain: 0,
  shipName: "",
  shop: restoreShop(),
  decorations: [] as number[],
  solo: [] as number[],
  chatter: true,
  music: true,
  beachSounds: true,
  mute: false,
  contrast: false,
  quiet: false,
  focusMode: false,
  graduated: false,
  advancedSeen: false,
  spyglassSeen: false,
};
// A complete guest save is tiny. Commit it synchronously before the next input
// or navigation. Each attempt records its layout version.
const key = "skully-biscuit-v1";
let lastCampaignSave: string | null = null;
const requested = new URLSearchParams(globalThis.location?.search).get(
  "playtest",
);
export const playtestLevel =
  requested &&
  /^(09|[1-9]\d)$/.test(requested) &&
  Number(requested) <= maps.length
    ? Number(requested) - 1
    : undefined;
const testKey = key + "-test-v" + layoutVersion + "-" + requested;
function warn() {
  document.querySelector("#warning")!.textContent =
    "Saving unavailable. Keep this tab open.";
}
/** Playtest links borrow preferences and unlocked tools, never campaign moves.
 * Separate per-map tab saves allow switching boards without losing an attempt.
 * A profile key is captured at page start so another tab cannot redirect a save. */
export function load(profile?: string): typeof initial {
  const data = loadCampaign(profile);
  if (playtestLevel === undefined) return data;
  data.started = true;
  data.run = fresh(playtestLevel);
  try {
    const raw = sessionStorage.getItem(storageKey(testKey, profile));
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.run.level === playtestLevel)
        return { ...structuredClone(initial), ...saved };
    }
  } catch {
    warn();
  }
  return data;
}

function loadCampaign(profile?: string): typeof initial {
  try {
    const raw = localStorage.getItem(storageKey(key, profile));
    // Existing saves predate the title screen.
    if (raw) {
      const saved = JSON.parse(raw);
      const data = {
        ...structuredClone(initial),
        started: true,
        ...saved,
      };
      data.solveBests = {};
      for (const [id, ms] of Object.entries(saved.solveBests ?? {})) {
        if (typeof ms === "number") keepBest(data.solveBests, id, ms);
      }
      // Earlier versions saved lives but not the coordinates of failed digs.
      data.shop = restoreShop(data.shop);
      data.run.misses ??= [];
      data.run.junkByCell ??= {};
      // An untouched board can upgrade immediately. Preserve actual moves,
      // paid clues, and completed result screens across the pack change.
      const inProgress =
        data.run.tokens.length ||
        data.run.misses.length ||
        data.run.marks.length ||
        data.run.undo.length ||
        data.run.clue;
      if (!inProgress) {
        // An untouched Map 28 now starts with two hearts instead of three.
        if (
          data.run.layoutVersion === 5 &&
          data.run.level >= 25 &&
          data.run.level < 30
        )
          data.run = fresh(data.run.level);
        data.run.layoutVersion = layoutVersion;
      } else data.run.layoutVersion ??= 1;
      let previous: number | undefined;
      for (const cell of data.run.misses) {
        const id = data.run.junkByCell[cell];
        if (!Number.isInteger(id) || !junkNames[id])
          data.run.junkByCell[cell] = pickJunk(previous);
        previous = data.run.junkByCell[cell];
      }
      data.best = maps.map((_, i) => data.best[i] ?? 0);
      // Old mid-map saves did not record previous consultations.
      data.run.assisted ??= !!data.run.clue || data.run.tokens.length > 0;
      // Before recovery, every missing heart represented one mistake. Some
      // older saves tracked lost hearts without the corresponding squares.
      data.run.mistakes ??= Math.max(
        data.run.misses.length,
        health[puzzleFor(data.run).band].capacity - data.run.lives,
      );
      // Older saves can reveal a past dig only through a lost heart.
      // Start a new timer only on a board with no evidence of earlier play.
      const untouched = !inProgress && !data.run.assisted && !data.run.mistakes;
      data.solveMs =
        Number.isSafeInteger(saved.solveMs) && saved.solveMs >= 0
          ? saved.solveMs
          : saved.solveMs === undefined && untouched
            ? 0
            : null;
      // Older giveaway hints outlined the entire group.
      if (data.run.clue && !data.run.clue.family)
        data.run.clue = clueFor(data.run, puzzleFor(data.run).regions);
      return data;
    }
  } catch {
    warn();
  }
  return structuredClone(initial);
}
/** Keep the unscoped legacy guest save intact when a separate profile opens. */
function storageKey(base: string, profile?: string) {
  return profile ? base + "-" + profile : base;
}

/** Hiding a tab must never overwrite a newer campaign from another tab. */
export function savePausedTime(data: typeof initial, profile?: string) {
  if (playtestLevel !== undefined || !lastCampaignSave) return;
  try {
    if (localStorage.getItem(storageKey(key, profile)) === lastCampaignSave)
      save(data, profile);
  } catch {
    warn();
  }
}

export function save(data: typeof initial, profile?: string) {
  try {
    if (playtestLevel === undefined) {
      const serialized = JSON.stringify(data);
      localStorage.setItem(storageKey(key, profile), serialized);
      lastCampaignSave = serialized;
    } else
      sessionStorage.setItem(
        storageKey(testKey, profile),
        JSON.stringify(data),
      );
    return true;
  } catch {
    warn();
    return false;
  }
}
