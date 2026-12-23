import { junk } from "./beachFinds.ts";
import { showMove } from "./dig.ts";
import { addBeach } from "./beach.ts";
import { islandMap } from "./islands.ts";
import { bindSquare } from "./gestures.ts";
import { coin } from "./coin.ts";
import {
  clueFor,
  explainClue,
  conflict,
  fresh,
  state,
  play,
  undo,
} from "./game.ts";
import { advancedLesson, lessons } from "./practice.ts";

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
  chime: (notes: number[], duration?: number, delay?: number) => void,
  soundDig: (miss: boolean) => void,
  exit: (passed: boolean) => void,
  returning: boolean,
  advanced = false,
  onward = false,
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
    addBeach(camp);
    camp.querySelector("button")?.focus({ preventScroll: true });
  };
  const leave = onward
    ? "Skip to Map 04"
    : returning
      ? "Back to game"
      : "Skip tour";
  camp.hidden = false;
  if (advanced) {
    if (!onward) return practice(2);
    page(
      "welcome",
      `<section class="practiceInvite" aria-labelledby="practiceTitle">
      <div class="teacher" aria-hidden="true"></div>
      <strong>Optional practice · Before Map 04</strong>
      <h2 id="practiceTitle">Advanced Bootcamp</h2>
      <p>Join Clack on a small practice board. Learn to rule out five squares without guessing. No hearts or scores are at stake.</p>
      ${btn("train", "Start practice")}${btn("skip", leave)}
      <small>Replay anytime from the Guild book.</small>
    </section>`,
    );
    get("train").onclick = () => practice(2);
    get("skip").onclick = () => finish();
    return;
  }
  page(
    "welcome",
    `<div class="poster"><div role="img" aria-label="Bootcamp Beach · Treasure Hunting Academy. Skelly holds up her shovel as Clack reviews his checklist."></div>${btn("train", "▶ Start training")}${btn("skip", leave)}</div>`,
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
    const example = camp.querySelector<HTMLElement>(".mini")!;
    example.classList.add("islandExample");
    example.style.setProperty(
      "--islands",
      islandMap([...cards[0][2]].map((c) => (c === "A" ? 0 : -1))),
    );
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
    const puzzle = advanced ? advancedLesson : lessons[level],
      run = fresh(0, puzzle);
    let reveal = false;
    const complete = () => run.tokens.length === (advanced ? 1 : 4);
    let stage = -1;
    page(
      advanced ? "practice advanced" : "practice",
      `<div class="campBanner">${advanced ? "<span>Advanced Bootcamp<small>Optional practice</small></span>" : level ? "Solo challenge" : "Bootcamp Beach"} ${btn("skip", leave)}</div>
   <div class="workshop"><div class="coach"><button id="coachClack" class="teacher"><span>Ask Clack<br>Free</span></button><div id="lesson" role="status"></div></div>
   <div id="trainingGrid" role="group" aria-label="Practice map. Tap to toggle an X. Drag to mark, or drag from an X to erase. Double-tap an empty square to dig. Left-click digs, right-click marks. Arrow keys move, X marks, Enter digs."></div>
   <div class="trainingTools"><div id="tally"></div><div id="moves">${btn("pUndo", "↶ Undo")}</div>
   ${btn("advance", "Continue")}${btn("again", "Restart")}${btn("sweep", "Replay sweep")}${btn("recap", "Rules")}</div></div>`,
    );
    get("skip").onclick = () => finish();
    get("coachClack").onclick = () => {
      if (advanced) {
        reveal = true;
        paint();
        return;
      }
      const clue = clueFor(run, puzzle.regions);
      if (!clue) return;
      paint(explainClue(clue, run));
      for (const i of clue.squares) {
        cells[i].classList.add("clue", "safeDig");
        cells[i].setAttribute(
          "aria-label",
          "Clack’s clue. " + cells[i].getAttribute("aria-label"),
        );
      }
    };
    get("again").onclick = () => practice(level);
    get("recap").onclick = () => {
      get("lesson").textContent =
        "One coin per island, row and column. No touching. Tap or right-click for an X. Double-tap or left-click to dig.";
    };
    get("pUndo").onclick = () => {
      undo(run, puzzle);
      if (advanced) {
        reveal = false;
        paint();
        return;
      }
      paint("Undo only changes shell marks. Junk and skulls stay locked.");
    };
    get("sweep").onclick = () => {
      sweep(0);
    };
    get("trainingGrid").style.setProperty(
      "--islands",
      islandMap(puzzle.regions, colors),
    );
    const cells = puzzle.regions.map((region, i) => {
      const cell = document.createElement("button");
      cell.style.borderLeftWidth =
        i % 4 && puzzle.regions[i - 1] !== region ? "var(--wall)" : "1px";
      cell.style.borderTopWidth =
        i >= 4 && puzzle.regions[i - 4] !== region ? "var(--wall)" : "1px";
      cell.tabIndex = i === 0 ? 0 : -1;
      cell.onfocus = () =>
        cells.forEach((c) => (c.tabIndex = c === cell ? 0 : -1));
      bindSquare(cell, i, act);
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
          if (stage < 0 && !complete()) get("pUndo").click();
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
        done = complete(),
        watch = stage >= 0,
        steps = sweepSteps();
      const tip = level
        ? "Find four coins. Tap or right-click for an X. Drag to mark several. Double-tap or left-click to dig."
        : n === 0
          ? "Every island needs a coin. Double-tap or left-click the one-square island to dig. A single tap marks an X."
          : n === 1
            ? run.tokens[0] === 1 && !run.misses.includes(11)
              ? "C has one opening. A coin there blocks the square below. Tap or right-click that lower square to mark it for free."
              : "Find an island with one opening. Tap any skull to see why it’s blocked."
            : "Look for a row, column or island with one opening. Tap a skull to see why it’s blocked.";
      get("lesson").textContent =
        message ||
        (done
          ? level
            ? "Four coins! My hints cost one heart outside Bootcamp. Easy finds refill hearts. Fewer mistakes earn more stars."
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
      get("coachClack").disabled = watch || done;
      get("sweep").hidden = watch || !n || !!level || done;
      get("recap").hidden = watch || done;

      const clue = advanced && !done ? clueFor(run, puzzle.regions) : undefined;
      if (advanced) {
        get("recap").hidden = true;
        get("tally").textContent = done
          ? "Lesson complete"
          : "Practice · Free · " + run.marks.length + " / 5 marked";
        if (done) {
          get("lesson").textContent =
            "Five marks, one certain dig! On larger maps, keep marking until only one spot remains. Ask me again for free until your next find.";
          get("advance").textContent = onward ? "Play Map 04" : "Back to game";
          get("advance").onclick = () => finish(true);
        } else if (clue) {
          const questions = [
            "Investigate the blue dots. Island C needs Column 2. Which square outside C must be empty? Tap or right-click to mark it.",
            "A coin touching every blue dot would block Island C. Which square just left of C touches all three, even at corners?",
            "Same rule, other side. Mark the square just right of Island C that touches all three blue dots.",
            "Look at the two dotted squares in Row 3. Mark the square above the gap. A coin there would touch both corners.",
            "Now look below that gap. Which square would leave Row 3 without a coin? Mark it too.",
            "Safe to dig! Three Xs in Column 3 leave one opening. Double-tap or left-click the green ring to dig.",
          ];
          get("lesson").textContent =
            message ||
            (reveal && clue.family
              ? explainClue(clue, run) +
                " Tap or right-click the yellow square."
              : questions[run.marks.length]);
        }
      } else if (done)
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
        const evidence = clue?.evidence?.includes(i);
        const target = clue?.squares.includes(i) && (reveal || !clue.family);
        if (evidence) cell.classList.add("evidence");
        if (target)
          cell.classList.add("clue", clue?.family ? "markTarget" : "safeDig");
        if (cell.dataset.state !== status) {
          cell.innerHTML =
            status === "token"
              ? coin(200 + i)
              : status === "miss"
                ? junk[run.junkByCell[i]].svg
                : art[status];
          cell.dataset.state = status;
        }
        cell.setAttribute(
          "aria-label",
          (evidence
            ? "Investigate here. "
            : target
              ? clue?.family
                ? "Mark this. "
                : "Safe to dig. "
              : "") +
            `Row ${1 + Math.floor(i / 4)}, column ${1 + (i % 4)}, island ${cell.dataset.region}, ${status === "seal" ? "skull, tap to explain" : status === "miss" ? junk[run.junkByCell[i]].name + ", miss, already dug" : status === "mark" ? "shell mark" : status}`,
        );
      });
      if (watch || done) get("advance").focus({ preventScroll: true });
    }
    function act(i: number, dig: boolean) {
      if (complete()) return;
      if (advanced) {
        const clue = clueFor(run, puzzle.regions);
        if (!clue) return;
        if (run.marks.includes(i) && !dig) {
          if (i === run.marks.at(-1)) get("pUndo").click();
          else paint("Use Undo to retrace your deductions in order.");
          return;
        }
        if (dig && clue.family) {
          paint(
            "Don’t dig yet! Tap or right-click to mark. Ask Clack for a free demonstration.",
          );
          return;
        }
        if (!clue.squares.includes(i) || (!dig && !clue.family)) {
          paint(
            clue.family
              ? "Keep that square open for now. Ask Clack to see why another spot is impossible."
              : "Look for the green ring. Double-tap or left-click it to dig.",
          );
          return;
        }
        reveal = false;
      }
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
        paint("Junk means you already dug here. It stays until you restart.");
        return;
      }
      const result = play(run, i, dig, puzzle);
      if (result === "locked") return;

      if (result === "miss") {
        run.lives = 3;
        soundDig(true);
        paint(
          !level && !run.tokens.length
            ? "Try counting squares. A one-square island must hold its coin. Practice misses cost no hearts."
            : "Junk! A red badge means a miss. Practice is free. On Easy maps, a miss costs a heart and a find refills all hearts.",
        );
      }
      if (advanced && result === "marked") paint();
      else if (result === "marked") {
        if (!run.marks.includes(i))
          paint(
            "Shell X erased. Double-tap or left-click the empty square to dig.",
          );
        else if (
          !level &&
          run.tokens.length === 1 &&
          run.tokens[0] === 1 &&
          i === 11
        )
          paint(
            "Exactly! Double-tap or left-click the opening on C to dig. Watch your shell X become a skull.",
          );
        else
          paint(
            "Tap or right-click an X to erase it. On touchscreens, drag to mark several squares or drag from an X to erase.",
          );
      }
      if (result === "clear")
        paint("Tap or right-click to erase your shell X before digging.");
      if (result === "found") {
        soundDig(false);
        chime([523, 784], 0.4, 0.23);
        if (!level && run.tokens.length === 1) sweep(0);
        else paint();
      }
      showMove(cells[i], result, puzzle.regions, i);
    }
    paint();
    cells[0].focus({ preventScroll: true });
  }
}
