export const metrics = {
  earned: "Lifetime coins",
  cleared: "Maps cleared",
  stars: "Stars",
  perfect: "Perfect solves",
  unassisted: "Unassisted",
};
export type Metric = keyof typeof metrics;
export type Pirate = { nickname: string; avatar: number };
export type Member = Pirate & Record<Metric, number> & { you: boolean };
export type Membership = Pirate & {
  id: string;
  name: string;
  inviteActive: boolean;
};
export type Crew = { id: string; name: string; members: Member[] };
export type CrewState = { crew: Crew | null; crews: Membership[] };
export type Invitation = { name: string; joinedId: string | null };

// Stable ordering keeps tied pirates in join order. A shared first place
// occupies both slots, so the next player is third.
export function standings(members: Member[], metric: Metric) {
  let place = 0;
  return [...members]
    .sort((a, b) => b[metric] - a[metric])
    .map((member, i, ordered) => {
      if (!i || ordered[i - 1][metric] !== member[metric]) place = i + 1;
      return { ...member, place };
    });
}
