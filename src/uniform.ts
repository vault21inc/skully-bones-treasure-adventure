import { portrait } from "./guild.ts";

/** Use the earned uniform on the dock. During the middle ranks Skelly uses her spyglass. */
export function dressDock(landing: HTMLElement, rank: number, title: boolean) {
  const captain = landing.querySelector<HTMLElement>(".captain")!;
  captain.innerHTML =
    !title && (rank === 0 || rank === 4) ? portrait(rank) : "";
}

/** The first two activity strips also have jacket drawings from before the cape promotion. */
export function dressCrew(actor: HTMLElement, map: number, rank: number) {
  const jacket = map < 3 && rank < 2;
  actor.classList.toggle("apprentice", jacket);
  return jacket;
}
