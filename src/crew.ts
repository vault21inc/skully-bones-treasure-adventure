import { dressCrew } from "./uniform.ts";
import { chapters } from "./chapters.ts";
import type { Run } from "./game.ts";

// Each strip starts with the map's resting drawing. Subsequent drawings
// tell a short story, with a longer hold at its turning point.
const activities = [
  [
    [0, 1, 2, 3],
    [0, 1, 2, 4],
  ], // Study the chart / turn a ledger page
  [
    [6, 7, 9, 5],
    [15, 16, 17, 16],
  ], // Inspect a loose coin / run the adding machine
  [
    [9, 8, 9],
    [8, 6, 7, 8],
  ], // Test the gold / stamp the appraisal
  [
    [10, 11, 13, 11],
    [11, 10, 11],
  ], // Inspect the boot / appraise it
  [
    [27, 26, 27],
    [2, 4, 1],
  ], // Polish a tooth / leaf through the ledger
  [
    [16, 17, 18, 19],
    [25, 26, 27, 26],
  ], // Check the horizon / hug the haul
  [
    [21, 20, 21, 23],
    [12, 13, 14, 13],
  ], // Read the charges / consult the manual
  [
    [25, 26, 28, 26],
    [6, 7, 8],
  ], // Flex and flash the gold tooth / stamp
  [
    [24, 23, 21, 23],
    [23, 21, 22],
  ], // Stand to read / unfold the bill
  [
    [15, 16, 17, 19],
    [18, 16, 17, 18],
  ], // Scan the horizon / double-check the totals
  // Encore maps use the remaining resting poses and related gesture frames.
  [
    [2, 3, 1],
    [3, 4, 1],
  ],
  [
    [7, 8, 9],
    [7, 6, 8],
  ],
  [
    [11, 10, 13],
    [10, 11, 13],
  ],
  [
    [26, 25, 28],
    [26, 27, 25],
  ],
  [
    [20, 21, 23],
    [13, 14, 12],
  ],
  [
    [1, 2, 3, 0],
    [1, 2, 4],
  ],
  [
    [23, 24, 21],
    [21, 22, 23],
  ],
  [
    [13, 11, 10],
    [14, 12, 13],
  ],
  [
    [28, 26, 25],
    [27, 25, 26],
  ],
  [
    [5, 6, 9],
    [16, 17, 15],
  ],
  [
    [22, 21, 20],
    [22, 23, 21],
  ],
  [
    [4, 2, 1],
    [4, 1, 2],
  ],
  [
    [12, 13, 11],
    [17, 18, 16],
  ],
  [
    [14, 11, 13, 12],
    [9, 8, 7],
  ],
  [
    [17, 18, 16, 15],
    [28, 27, 25],
  ],
  [
    [10, 11, 13],
    [12, 13, 14],
  ],
  [
    [22, 20, 21],
    [22, 21, 23],
  ],
  [
    [15, 16, 18],
    [16, 15, 17],
  ],
  [
    [12, 11, 10],
    [8, 7, 9],
  ],
  [
    [28, 26, 25],
    [27, 26, 25],
  ],
  [
    [10, 13, 11],
    [12, 14, 13],
  ],
  [
    [22, 21, 20],
    [22, 23, 21],
  ],
  [
    [12, 10, 11],
    [8, 9, 7],
  ],
  [
    [15, 18, 16],
    [16, 17, 15],
  ],
  [
    [28, 25, 26],
    [27, 25, 26],
  ],
  [
    [11, 13, 10],
    [13, 12, 14],
  ],
  [
    [18, 15, 16],
    [17, 15, 16],
  ],
  [
    [10, 12, 11],
    [7, 9, 8],
  ],
  [
    [21, 20, 22],
    [23, 21, 22],
  ],
  [
    [26, 28, 25],
    [25, 27, 26],
  ],
  [
    [13, 10, 11],
    [14, 12, 13],
  ],
  [
    [15, 16, 18],
    [16, 17, 15],
  ],
  [
    [12, 11, 10],
    [9, 8, 7],
  ],
  [
    [22, 20, 21],
    [21, 23, 22],
  ],
  [
    [28, 26, 25],
    [26, 25, 27],
  ],
  [
    [10, 13, 14],
    [13, 14, 10],
  ],
  [
    [16, 18, 17],
    [18, 17, 16],
  ],
  [
    [8, 7, 9],
    [7, 9, 8],
  ],
  [
    [21, 23, 20],
    [23, 20, 21],
  ],
  [
    [26, 28, 27],
    [28, 27, 26],
  ],
] as const;

/** Share the three standalone illustrations with the title and dock. */
function skellyArt(frame: number, jacket: boolean) {
  if (jacket && frame === 0) return "/skelly-chart.webp";
  if (frame === 17) return "/skelly-lookout.webp";
  if (frame === 28) return "/skelly-title.webp";
  return `/skelly/${jacket ? "e" : "f"}${String(frame).padStart(2, "0")}.webp`;
}

/** Only Clack still uses a five-column sprite sheet. */
function draw(
  layer: HTMLElement,
  index: number,
  frame: number,
  jacket: boolean,
) {
  if (index === 0)
    layer.style.backgroundImage = `url("${skellyArt(frame, jacket)}")`;
  else
    layer.style.backgroundPosition =
      (frame % 5) * 25 + "% " + Math.floor(frame / 5) * 20 + "%";
}

/** Reuse two alternating drawings so a frame only changes while invisible.
 * The beach clock drives the holds. No per-actor polling or sprite scrolling. */
export function crewActions(skelly: HTMLElement, clack: HTMLElement) {
  const actors = [skelly, clack].map((actor) => {
    const rest = actor.querySelector<HTMLElement>(".rest")!;
    const layers = [0, 1].map(() => {
      const layer = document.createElement("span");
      layer.className = "gesture";
      rest.after(layer);
      return layer;
    });
    return { actor, rest, layers };
  });
  let level = 0;
  let next = 0;
  let step = 0;
  let due = 0;

  function reset() {
    for (const { actor, layers } of actors) {
      actor.classList.remove("acting");
      for (const layer of layers) layer.classList.remove("shown");
    }
    step = 0;
    due = performance.now() + 3800 + Math.random() * 1200;
  }

  let jacket = false;
  let drawings: HTMLImageElement[] | undefined;
  // The ambient clock only ticks during visible, animated Adventure play.
  // Load the current strip before fading out the resting drawing.
  function prepareStrip() {
    return [...new Set(activities[level][0].slice(1))].map((frame) => {
      const image = new Image();
      image.src = skellyArt(frame, jacket);
      return image;
    });
  }
  function stage(map: number, rank: number) {
    jacket = dressCrew(skelly, map, rank);
    level = map;
    skelly.classList.toggle("chart", map === 0 && jacket);
    drawings = undefined;
    for (const layer of actors[0].layers) layer.style.backgroundImage = "";
    next = map % 2;
    reset();
    actors.forEach(({ rest }, index) => {
      const frame = activities[level][index][0];
      draw(rest, index, frame, jacket);
      // The separate eyelids only align with the two reading drawings.
      rest.querySelector("svg")!.style.display = frame === 0 ? "" : "none";
    });
  }

  function tick(now: number) {
    drawings ??= prepareStrip();
    if (now < due) return;
    if (actors.some(({ actor }) => actor.dataset.pose !== "idle")) {
      reset();
      return;
    }
    const { actor, layers } = actors[next];
    const strip = activities[level][next];
    if (
      next === 0 &&
      drawings.some((image) => !image.complete || !image.naturalWidth)
    ) {
      reset();
      next = 1;
      return;
    }
    step++;
    if (step === strip.length) {
      reset();
      next = 1 - next;
      due = now + 4400 + Math.random() * 3200;
      return;
    }
    const incoming = layers[step % 2];
    draw(incoming, next, strip[step], jacket);
    layers[1 - (step % 2)].classList.remove("shown");
    incoming.classList.add("shown");
    actor.classList.add("acting");
    due = now + (step === Math.ceil((strip.length - 1) / 2) ? 1450 : 820);
  }
  return { stage, tick, reset };
}

/** Keep conversation off the puzzle and stop stale replies on navigation or input. */
export function crewChat(
  game: HTMLElement,
  getRun: () => Run,
  enabled: () => boolean,
) {
  const bubble = document.createElement("div");
  bubble.className = "speech";
  bubble.hidden = true;
  bubble.setAttribute("role", "status");
  game.querySelector("section")!.append(bubble);
  let idle: number, reply: number, fade: number;
  let offered = false;
  function clear() {
    clearTimeout(idle);
    clearTimeout(reply);
    clearTimeout(fade);
    bubble.hidden = true;
  }
  function say(who: "Skelly" | "Clack", words: string) {
    if (!enabled() || document.hidden) return;
    const name = document.createElement("strong");
    name.textContent = who;
    bubble.dataset.who = who;
    bubble.replaceChildren(name, words);
    bubble.hidden = false;
    clearTimeout(fade);
    fade = window.setTimeout(() => (bubble.hidden = true), 6000);
  }
  function reset() {
    clear();
    if (!enabled() || document.hidden || offered) return;
    idle = window.setTimeout(() => {
      if (!enabled() || document.hidden) return;
      offered = true;
      const run = getRun();
      say(
        "Clack",
        run.clue
          ? "Reread my clue for free!"
          : run.lives === 1
            ? "Last heart! Count openings."
            : "Stuck? One hint costs 1 heart.",
      );
      reply = window.setTimeout(
        () =>
          say(
            "Skelly",
            run.clue || run.lives === 1
              ? "Time to check my map!"
              : "Do I get a receipt?",
          ),
        6500,
      );
    }, 30000);
  }
  function dig(found: boolean) {
    offered = false;
    reset();
    if (!enabled()) return;
    if (!found) {
      say(
        "Clack",
        getRun().lives === 1
          ? "One heart. No more guesses!"
          : "More sand. Keep the receipt.",
      );
      return;
    }
  }
  for (const event of ["pointerdown", "keydown"])
    game.addEventListener(event, reset, true);
  document.addEventListener("visibilitychange", reset);
  function enter() {
    offered = false;
    reset();
    if (
      enabled() &&
      getRun().level === 0 &&
      !getRun().tokens.length &&
      !getRun().mistakes &&
      !getRun().marks.length &&
      !getRun().clue
    )
      say("Clack", chapters.easy.line);
  }
  return { clear, reset, dig, enter };
}
