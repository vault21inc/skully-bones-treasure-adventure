import { collection } from "./collection.ts";
import { maps } from "./game.ts";
import { guild } from "./guild.ts";
import type { SolveBests } from "./solveTime.ts";

export type CampaignRecord = {
  best: number[];
  solo: number[];
  solveBests: SolveBests;
};

const difficultyXP = { easy: 10, medium: 15, hard: 20, master: 25 };

/** Read the active campaign's per-map bests, including restored saves. A seal
 * and a perfect score may come from separate attempts on the same map. */
export function personalRecord(campaign: CampaignRecord) {
  const best = maps.map((_, i) => {
    const stars = campaign.best[i];
    return Number.isInteger(stars) && stars >= 1 && stars <= 3 ? stars : 0;
  });
  const { rank, index, seals } = guild(best);
  const { earned } = collection(best);
  const unassisted = new Set(
    campaign.solo.filter((i) => Number.isInteger(i) && best[i] > 0),
  );
  // Phase 3A trial. Derive level for display without persisting XP or
  // changing the rank, unlocks or pay awarded by the campaign.
  const xp = best.reduce((sum, stars, i) => {
    if (!stars) return sum;
    return sum + difficultyXP[maps[i].band] + 5 * (stars - 1);
  }, unassisted.size * 5);
  return {
    rank: rank.name,
    uniform: index,
    level: 1 + Math.floor(xp / 160),
    xp,
    earned,
    cleared: seals,
    stars: best.reduce((sum, stars) => sum + stars, 0),
    perfect: best.filter((stars) => stars === 3).length,
    unassisted: unassisted.size,
  };
}

/** Only the public game title and aggregate scores enter the share preview. */
export function recordText(record: ReturnType<typeof personalRecord>) {
  return [
    "Skully Bones Treasure Adventure",
    record.rank + " · Level " + record.level,
    record.earned.toLocaleString("en-US") + " lifetime coins",
    record.cleared + " / " + maps.length + " maps cleared",
    "Stars · " + record.stars,
    "Perfect solves · " + record.perfect,
    "Unassisted · " + record.unassisted,
  ].join("\n");
}
