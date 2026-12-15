import { bindSquare } from "./gestures.ts";
import { coin } from "./coin.ts";
import { conflict, fresh, state, play, undo } from "./game.ts";
import { lessons } from "./practice.ts";

const camp = document.getElementById("camp")!;
const colors = [0, 4, 2, 5];
const btn = (id: string, label: string) =>
  `<button id="${id}">${label}</button>`;
const get = (id: string) => camp.querySelector<HTMLButtonElement>("#" + id)!;
const names = ["same row", "same column", "touching corners", "same island"];
const hints = [
  "One coin per row. Skulls block the other squares across.",
  "One coin per column. Look above and below the coin.",
  "Coins can’t touch at corners. Farther diagonals are fine.",
  "Only one coin fits on each island.",
];

/** The entire tour owns a disposable practice run. The host alone can resume the campaign. */
export function training(
  art: Record<string, string>,
  chime: (notes: number[]) => void,
  exit: (passed: boolean) => void,
  returning: boolean,
) {
  let timer: number | undefined;
  const finish = (passed = false) => {
    clearTimeout(timer);
    camp.replaceChildren();
    camp.hidden = true;
    exit(passed);
  };
  const page = (mode: string, html: string) => {
    camp.className = mode;
    window.scrollTo(0, 0);
    camp.innerHTML = html;
    camp.querySelector("button")?.focus({ preventScroll: true });
  };
  const leave = returning ? "Back to game" : "Skip tour";
  camp.hidden = false;
  page(
    "welcome",
    `<div class="poster"><div role="img" aria-label="Bootcamp Beach · Treasure Hunting Academy. Skelly raises her shovel as Clack reviews his checklist."></div>${btn("train", "▶ Start training")}${btn("skip", leave)}</div>`,
  );
  get("skip").onclick = () => finish();
  get("train").onclick = () => {
    chime([392, 523]);
    const cards = [
      [
        "One per island",
        "Each island hides one coin. On a one-square island, there’s only one place it can be!",
        "AA.AAA.A.",
      ],
      [
        "Rows & columns",
        "Find one coin in each row and one in each column.",
        ".X.X.X.X.",
      ],
      [
        "No touching",
        "Coins can’t touch, even at corners. Farther diagonals are fine.",
        "XXXX.XXXX",
      ],
    ];
    page(
      "rules",
      `<div class="campBanner">Clack’s three rules</div><div class="ruleCards">${cards.map(([title, copy, pattern], i) => `<div class="rule"><div class="mini" aria-hidden="true">${[...pattern].map((c, k) => `<span class="${c === "A" ? "r0" : c === "X" ? "r4" : ""}">${k === 4 ? coin(100 + i) : c === "X" ? art.seal : ""}</span>`).join("")}</div><div><h3>${title}</h3>${copy}</div></div>`).join("")}</div>
    <div class="brief"><div class="teacher"></div><div><b>Skully Bones Guild · Field duty</b><br>Apprentice: Skelly<br>Supervisor: Clack, CPA · <span class="volunteer">Volunteered</span></div></div>
    <div>${btn("tryIt", "Try it →")} ${btn("skip", leave)}</div>`,
    );
    get("skip").onclick = () => finish();
    get("tryIt").onclick = () => practice(0);
  };
  function graduate() {
    chime([523, 659, 784, 1046]);
    page(
      "graduation",
      `<div class="certificate"><div role="img" aria-label="Bootcamp Beach certificate of graduation. Clack stamps Skelly Qualified to Dig!"></div>${btn("sail", returning ? "Back to game" : "Sail to Biscuit Beach →")}</div>`,
    );
    get("sail").onclick = () => finish(true);
  }
  function practice(level: number) {
    clearTimeout(timer);
    const puzzle = lessons[level],
      run = fresh(0, puzzle);
    let stage = -1;
    page(
      "practice",
      `<div class="campBanner">${level ? "Solo challenge" : "Bootcamp Beach"} ${btn("skip", leave)}</div>
   <div class="workshop"><div class="coach"><div class="teacher"></div><div id="lesson" role="status"></div></div>
   <div id="trainingGrid" role="group" aria-label="Practice map. Tap to dig, hold or right-click to mark. Arrow keys move, X marks, Enter digs."></div>
   <div class="trainingTools"><div id="tally"></div><div id="moves">${btn("pUndo", "↶ Undo")}</div>
   ${btn("advance", "Continue")}${btn("again", "Restart")}${btn("sweep", "Replay sweep")}${btn("recap", "Rules")}</div></div>`,
    );
    get("skip").onclick = () => finish();
    get("again").onclick = () => practice(level);
    get("recap").onclick = () => {
      get("lesson").textContent =
        "One per island, row and column. No touching. Tap to dig. Hold or right-click for a free X. Circled X = miss.";
    };
    get("pUndo").onclick = () => {
      undo(run, puzzle);
      paint(
        "Undo only changes pencil marks. Red misses and skulls stay locked.",
      );
    };
    get("sweep").onclick = () => {
      sweep(0);
    };
    const cells = puzzle.regions.map((region, i) => {
      const cell = document.createElement("button");
      cell.style.borderLeftWidth =
        i % 4 && puzzle.regions[i - 1] !== region ? "var(--wall)" : "1px";
      cell.style.borderTopWidth =
        i >= 4 && puzzle.regions[i - 4] !== region ? "var(--wall)" : "1px";
      cell.tabIndex = i === 0 ? 0 : -1;
      cell.onfocus = () =>
        cells.forEach((c) => (c.tabIndex = c === cell ? 0 : -1));
      bindSquare(cell, (dig) => act(i, dig));
      cell.onkeydown = (e) => {
        const key = e.key.toLowerCase();
        const next: Record<string, number> = {
          arrowup: i - 4,
          arrowdown: i + 4,
          arrowleft: i % 4 ? i - 1 : i,
          arrowright: i % 4 === 3 ? i : i + 1,
        };
        if (Object.hasOwn(next, key)) {
          e.preventDefault();
          cells[next[key]]?.focus();
        }
        if ((e.ctrlKey || e.metaKey) && key === "z") {
          e.preventDefault();
          if (stage < 0 && run.tokens.length < 4) get("pUndo").click();
        }
        if (key === "x" || key === "enter") {
          e.preventDefault();
          if (!e.repeat) act(i, key === "enter");
        }
      };
      get("trainingGrid").append(cell);
      return cell;
    });
    // Replay only the first dig. Never change the player's current notes or tokens.
    const sweepSteps = () => (run.tokens[0] === 1 ? 3 : 4);
    function sweep(step: number) {
      clearTimeout(timer);

      const last = sweepSteps() - 1;
      stage = step;
      get("advance").onclick = () => {
        clearTimeout(timer);
        if (stage < last) sweep(stage + 1);
        else {
          stage = -1;
          paint();
          cells.find((c) => !c.tabIndex)?.focus();
        }
      };
      const firstCoin = step === 0 && run.tokens[0] === 1;
      paint(
        firstCoin
          ? "One square, one guaranteed coin! Now the other squares in its row are out."
          : hints[step],
      );
      if (
        step < last &&
        !document.body.classList.contains("quiet") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        timer = window.setTimeout(() => sweep(step + 1), 3200);
    }
    function paint(message = "") {
      const n = run.tokens.length,
        done = n === 4,
        watch = stage >= 0,
        steps = sweepSteps();
      const tip = level
        ? "Find four coins on your own. Hold or right-click to mark. Tap to dig."
        : n === 0
          ? "Start small! Every island needs a coin. Find an island with just one square. Tap it for a sure find."
          : n === 1
            ? run.tokens[0] === 1 && !run.misses.includes(11)
              ? "C has one opening. A coin there blocks the square below. Hold or right-click that lower square to mark it for free."
              : "Find an island with one opening. Tap any skull to see why it’s blocked."
            : "Look for a row, column or island with one opening. Tap a skull to see why it’s blocked.";
      get("lesson").textContent =
        message ||
        (done
          ? level
            ? "Four coins! On Easy maps, each find refills your hearts. Fewer mistakes earn more stars."
            : "Try a new map. Start with a one-square island, then look for just one open spot in a row, column or island."
          : tip);
      get("tally").textContent = watch
        ? `Skull sweep · ${stage + 1} of ${steps}`
        : `${n} / 4 found · Unlimited tries`;
      get("moves").hidden = watch || done;
      get("advance").hidden = !watch && !done;
      get("advance").textContent = watch
        ? stage < steps - 1
          ? "Next rule →"
          : "Back to digging"
        : level
          ? "Graduate!"
          : "Solo challenge →";
      get("sweep").hidden = watch || !n || !!level || done;
      get("recap").hidden = watch || done;

      if (done)
        get("advance").onclick = () => (level ? graduate() : practice(1));
      cells.forEach((cell, i) => {
        const region = puzzle.regions[i];
        const reason = watch
          ? conflict(run.tokens[0], i, puzzle.regions)
          : undefined;
        const phase = names.indexOf(reason ?? "");
        const status = watch
          ? i === run.tokens[0]
            ? "token"
            : phase >= 0 && phase <= stage
              ? "seal"
              : "empty"
          : state(run, i, puzzle);
        cell.dataset.region = "ABCD"[region];
        cell.className =
          "r" +
          colors[region] +
          " " +
          status +
          (watch && stage === phase && status === "seal" ? " flash" : "");
        if (cell.dataset.state !== status) {
          cell.innerHTML = status === "token" ? coin(200 + i) : art[status];
          cell.dataset.state = status;
        }
        cell.setAttribute(
          "aria-label",
          `Row ${1 + Math.floor(i / 4)}, column ${1 + (i % 4)}, island ${cell.dataset.region}, ${status === "seal" ? "skull, tap to explain" : status === "miss" ? "miss, already dug" : status === "mark" ? "pencil mark" : status}`,
        );
      });
      if (watch || done) get("advance").focus({ preventScroll: true });
    }
    function act(i: number, dig: boolean) {
      if (run.tokens.length === 4) return;
      if (cells[i].dataset.state === "seal") {
        const source = run.tokens.find((t) => conflict(t, i, puzzle.regions))!;
        const reason = conflict(source, i, puzzle.regions);
        cells.forEach((c) => c.classList.remove("because"));
        cells[source].classList.add("because");
        get("lesson").textContent =
          "Coin in row " +
          (1 + Math.floor(source / 4)) +
          ", column " +
          ((source % 4) + 1) +
          " · " +
          reason +
          ". " +
          hints[names.indexOf(reason!)];
        return;
      }
      if (stage >= 0) return;
      if (run.misses.includes(i)) {
        paint(
          "The red circled X means you already dug here. It stays until you restart.",
        );
        return;
      }
      const result = play(run, i, dig, puzzle);
      if (result === "locked") return;

      if (result === "miss") {
        run.lives = 3;
        chime([220, 165]);
        paint(
          !level && !run.tokens.length
            ? "Try counting squares. A one-square island must hold its coin. Practice misses cost no hearts."
            : "Just sand! The red X is a miss. Practice is free. On Easy maps, a miss costs a heart and a find refills all hearts.",
        );
      }
      if (result === "marked") {
        if (!run.marks.includes(i))
          paint("Pencil X erased. You can tap that square to dig.");
        else if (
          !level &&
          run.tokens.length === 1 &&
          run.tokens[0] === 1 &&
          i === 11
        )
          paint(
            "Exactly! Tap the opening on C to dig. Watch your pencil X become a skull.",
          );
        else
          paint(
            "A pencil X is a free note. Hold or right-click again to erase it, or use Undo.",
          );
      }
      if (result === "clear")
        paint("Hold or right-click to erase your pencil X before digging.");
      if (result === "found") {
        chime([523, 784]);
        if (!level && run.tokens.length === 1) sweep(0);
        else paint();
      }
    }
    paint();
    cells[0].focus({ preventScroll: true });
  }
}
