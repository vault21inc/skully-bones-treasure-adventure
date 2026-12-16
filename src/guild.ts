export const ranks = [
  {
    name: "Apprentice",
    seals: 0,
    prize: "Guild field book",
    uniform: "Ragged jacket and scuffed boots",
    x: 1.5,
  },
  {
    name: "Beachcomber",
    seals: 1,
    prize: "Brass spyglass",
    uniform: "Brass guild badge",
    x: 24.7,
  },
  {
    name: "Treasure Scout",
    seals: 3,
    prize: "Surveyor’s chalk",
    uniform: "Teal shoulder cape and gold cuffs",
    x: 47.6,
  },
  {
    name: "First Mate",
    seals: 10,
    prize: "Clack’s ledger",
    uniform: "Long cape and high collar",
    x: 70.9,
  },
  {
    name: "Captain",
    seals: 25,
    prize: "Captain’s portrait",
    uniform: "Plumed tricorn and gold epaulettes",
    x: 95.5,
  },
];
/** Only distinct cleared maps count, even when a replay improves the score. */
export function guild(best: number[]) {
  const seals = best.filter((score) => score > 0).length;
  const index = ranks.reduce(
    (current, rank, i) => (seals >= rank.seals ? i : current),
    0,
  );
  return { seals, index, rank: ranks[index], next: ranks[index + 1] };
}
export function portrait(i: number) {
  return `<span role="img" aria-label="${ranks[i].uniform}" class="portrait" style="background-position:${ranks[i].x}% top"></span>`;
}
export function milestone(best: number[]) {
  const { seals, next } = guild(best);
  return next
    ? `${seals} / ${next.seals} ${next.seals === 1 ? "seal" : "seals"} to ${next.name}`
    : "Captain · All ranks earned";
}
export type Tool = "Spyglass" | "Chalk" | "Ledger";
export const tools: Tool[] = ["Spyglass", "Chalk", "Ledger"];
/** These overlays have no access to hidden positions. */
export function highlighted(
  tool: Tool | undefined,
  selected: number,
  i: number,
  regions: number[],
) {
  if (selected < 0) return false;
  const size = Math.sqrt(regions.length);
  if (tool === "Spyglass")
    return (
      Math.floor(i / size) === Math.floor(selected / size) ||
      i % size === selected % size
    );
  return !!tool && regions[i] === regions[selected];
}
