import { coin } from "./coin.ts";
import {
  collection,
  finds,
  hulls,
  relicFile,
  repairText,
  sets,
} from "./collection.ts";
import { mapIds, maps, rating } from "./game.ts";
import { guild, milestone, portrait } from "./guild.ts";
import type { load } from "./save.ts";
import { vessel } from "./ship.ts";
import { formatSolveTime } from "./solveTime.ts";
import { balance } from "./trade.ts";
import { reveal, windfall } from "./treasure.ts";
import "./rewards.css";

export type Win = {
  celebrate?: boolean;
  firstClear?: boolean;
  promoted?: boolean;
  newBest?: boolean;
};
type Actions = {
  panel: (
    title: string,
    body: string,
    actions: Record<string, () => void>,
  ) => void;
  ship: (back: () => void) => void;
  next: () => void;
  replay: () => void;
  menu: () => void;
};
type Reward = {
  id: string;
  title: string;
  art: (animate: boolean) => string;
  caption: () => string;
};

function starArt(count: number) {
  const stars = [0, 1, 2]
    .map(
      (i) => `
    <svg viewBox="0 0 100 100" aria-hidden="true" class="${i < count ? "earnedStar" : "emptyStar"}">
      <defs><linearGradient id="star${i}" x2="0" y2="1">
        <stop stop-color="#fffca5"/><stop offset=".45" stop-color="#ffdf22"/>
        <stop offset="1" stop-color="#ff8c04"/>
      </linearGradient></defs>
      <path d="M50 6 64 34 95 39 72 61 78 93 50 78 22 93 28 61 5 39 36 34Z"
        stroke-linejoin="round" stroke-width="6" stroke="${i < count ? "#903909" : "#06445b"}"
        fill="${i < count ? "url(#star" + i + ")" : "#237d8c"}"/>
      <path d="M50 15 40 39 17 42 46 46Z" fill="#fff" opacity=".72"/>
    </svg>`,
    )
    .join("");
  return `<div class="starLine" role="img" aria-label="${count} of 3 stars">${stars}</div>`;
}

const watch = `<svg class="rewardWatch" viewBox="0 0 120 132" aria-hidden="true">
  <defs><linearGradient id="brass" x2="0.3" y2="1">
    <stop stop-color="#fffdb9"/><stop offset=".42" stop-color="#ffdc23"/>
    <stop offset=".78" stop-color="#ff9208"/><stop offset="1" stop-color="#ffdc47"/>
  </linearGradient></defs>
  <g stroke="#74360b" stroke-width="4" fill="url(#brass)">
    <path d="M55 12h10v15H55zm37 20 10-12 11 9-10 12Z"/>
    <rect x="47" y="3" width="26" height="12" rx="4"/>
    <circle cx="60" cy="74" r="55"/>
    <circle cx="60" cy="73" r="44" fill="#fff7d6"/>
  </g>
  <g stroke="#08435b" stroke-width="5" stroke-linecap="round">
    ${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 60 73)" d="M60 36v${i % 3 ? 3 : 6}"/>`).join("")}
  </g>
  <path class="watchHand" fill="#e54224" stroke="#7a2010" stroke-width="2" d="M51 80 84 49 65 78Z"/>
  <circle cx="60" cy="73" r="6" stroke="#592707" stroke-width="3" fill="#ffa915"/>
</svg>`;

/** The win has already been saved. Moving between rewards only presents it. */
export function showRewards(
  data: ReturnType<typeof load>,
  win: Win,
  actions: Actions,
) {
  const { run, best, solveMs, gain, focusMode } = data;
  const level = run.level;
  const last = level === maps.length - 1;
  const find = finds[level];
  const fleet = collection(best);
  const upgraded = win.firstClear && fleet.seals === hulls[fleet.stage].seals;
  const { index, rank } = guild(best);
  const stars = rating(run);
  // The player can reach the promotion before its portrait loads on demand.
  if (!focusMode && win.promoted) new Image().src = `/skelly/r${index}.webp`;
  const pages: Reward[] = [
    {
      id: "find",
      title:
        level === 24
          ? "Voyage complete!"
          : last
            ? "Mail run complete!"
            : "Chest opened!",
      art: (animate) => reveal(level, animate, false),
      caption: () => `<h3>${find.name}</h3>
        <p class="appraisal">Clack’s verdict · <strong class="verdict">${find.stamp}</strong></p>`,
    },
    {
      id: "ship",
      title: upgraded ? "Ship upgraded!" : "Aboard your ship",
      art: () => `<div class="repairScene">
        ${vessel(fleet, data.decorations, level, data.shop.equipped)}
        <button class="viewRepair">View ship</button>
      </div>`,
      caption: () => `<h3>${fleet.hull}</h3><p>${repairText(fleet, level)}</p>`,
    },
  ];
  if (win.firstClear && fleet.completed[find.set]) {
    const [set, prize] = sets[find.set];
    pages.push({
      id: "collection",
      title: "Set complete!",
      art: () =>
        `<img class="setPrize" alt="" src="${relicFile("set" + find.set)}">`,
      caption: () =>
        `<h3>${prize}</h3><p>Unlocked all five finds in ${set}</p>`,
    });
  }
  pages.push({
    id: "stars",
    title: stars === 3 ? "Perfect solve!" : "Your stars",
    art: () => starArt(stars),
    caption:
      () => `<h3>${focusMode ? "★".repeat(stars) + "☆".repeat(3 - stars) + " · " : ""}${run.mistakes} ${run.mistakes === 1 ? "mistake" : "mistakes"}</h3>
      <p>${best.reduce((a, b) => a + b, 0)} / ${maps.length * 3} stars ${run.assisted ? "" : '<span class="soloSeal">★ Unassisted</span>'}</p>`,
  });
  if (solveMs) {
    const record = data.solveBests[mapIds[level]];
    let comparison = "Personal best";
    if (win.newBest) comparison = "New personal best!";
    else if (record < solveMs) comparison = "Best " + formatSolveTime(record);
    else if (win.celebrate) comparison = "Matched your best";
    pages.push({
      id: "time",
      title: "Solve time",
      art: () => watch,
      caption: () => `<div class="finishTime${win.newBest ? " newBest" : ""}">
        <h3><strong>${formatSolveTime(solveMs)}</strong></h3>
        <p class="bestLabel">${comparison}</p>
      </div>`,
    });
  }
  pages.push(
    {
      id: "coins",
      title: "Guild pay",
      art: (
        animate,
      ) => `<div class="rewardCoins">${coin(200)}${coin(210)}${coin(208)}</div>
      ${animate && stars === 3 ? windfall() : ""}`,
      caption:
        () => `<div class="payout${win.celebrate && gain > 0 ? " paid" : ""}">
      <h3><strong>+${gain} coins</strong></h3>
      <p>Available <strong>${balance(fleet.earned, data.shop)} coins</strong></p></div>`,
    },
    {
      id: "rank",
      title: win.promoted ? "Promoted!" : "Guild rank",
      art: (animate) =>
        animate && win.promoted
          ? `<span class="uniformChange">${portrait(index - 1)}${portrait(index)}</span>`
          : portrait(index),
      caption: () => `<div class="award${win.promoted ? " promoted" : ""}">
      <h3>${rank.name}</h3>
      <p>${win.promoted ? rank.prize + " unlocked" : milestone(best)}</p>
      </div>`,
    },
  );

  const seen = new Set<number>();
  const destination = last ? "Maps" : "Next map";
  function show(i: number) {
    const page = pages[i];
    const animate = !!win.celebrate && !focusMode && !seen.has(i);
    seen.add(i);
    const final = i === pages.length - 1;
    const dots = pages
      .map(
        ({ title, id }, step) => `
      <button data-step-id="${id}" aria-label="Show ${title}" ${step === i ? 'aria-current="step"' : ""}></button>`,
      )
      .join("");
    actions.panel(
      page.title,
      `
      <div class="rewardFlow${animate ? " celebrating" : ""}" data-reward="${page.id}">
        ${i ? '<button class="rewardBack" aria-label="Previous reward"></button>' : ""}
        <div class="rewardBody">
          ${focusMode ? "" : `<div class="rewardArt">${page.art(animate)}</div>`}
          <div class="rewardCaption" id="rewardCaption">${page.caption()}</div>
        </div>
        <div class="rewardSteps" role="group" aria-label="Reward ${i + 1} of ${pages.length}">${dots}</div>
        <button autofocus class="rewardNext" aria-describedby="title rewardCaption">${final ? destination : "Continue"}</button>
        <div class="rewardLinks">${
          final
            ? '<button class="rewardReplay">Replay</button><button class="rewardMenu">Main menu</button>'
            : `<button class="rewardSkip" aria-label="${destination}">${destination}</button>`
        }</div>
      </div>`,
      {},
    );
    const root = document.querySelector<HTMLElement>("#panel .rewardFlow")!;
    // A touch dig wins on pointerup. Its following click can land on the
    // newly opened reward. Accept the very next fresh tap without a delay.
    let pressed = false;
    root.addEventListener("pointerdown", () => {
      pressed = true;
    });
    root.addEventListener(
      "click",
      (event) => {
        if (event.detail && !pressed) {
          event.preventDefault();
          event.stopPropagation();
        }
        pressed = false;
      },
      true,
    );
    const next = root.querySelector<HTMLButtonElement>(".rewardNext")!;
    next.onclick = final ? actions.next : () => show(i + 1);
    next.focus({ preventScroll: true });
    root
      .querySelectorAll<HTMLButtonElement>("[data-step-id]")
      .forEach((button, step) => {
        button.onclick = () => show(step);
      });
    root
      .querySelector(".rewardBack")
      ?.addEventListener("click", () => show(i - 1));
    root.querySelector(".rewardSkip")?.addEventListener("click", actions.next);
    root
      .querySelector(".rewardReplay")
      ?.addEventListener("click", actions.replay);
    root.querySelector(".rewardMenu")?.addEventListener("click", actions.menu);
    root
      .querySelector(".viewRepair")
      ?.addEventListener("click", () => actions.ship(() => show(i)));
    root.querySelector(".rewardBody")!.addEventListener("click", (e) => {
      if (!(e.target as Element).closest("button")) next.click();
    });
    root.onkeydown = (e) => {
      if (e.key === "ArrowLeft" && i > 0) show(i - 1);
      else if (e.key === "ArrowRight" && !final) show(i + 1);
      else return;
      e.preventDefault();
    };
  }
  show(0);
}
