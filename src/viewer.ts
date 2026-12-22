import { openActivity, readActivity } from "./activity.ts";
import { puzzleFor, state } from "./game.ts";
import { history, position, type Frame } from "./replay.ts";
import "./viewer.css";

document.title = "Local activity · Skully Bones";
document.body.className = "activity";
document.body.innerHTML = `
<div class="log" role="main">
<div class="heading"><div><small>SKULLY BONES &nbsp; / &nbsp; THIS BROWSER</small><h1>Voyage log</h1></div><a href="./">Back to game</a></div>
<p id="summary" role="status">Reading saved activity…</p>
<div id="review" hidden>
<div><label>Attempt<select id="attempt"></select></label>
<h2 id="title"></h2>
<p id="stats"></p><p id="gap"></p>
<div id="grid" role="img"></div>
<p class="key">✓ Find · × Mark · ◆ Miss · • Auto mark</p></div>
<div class="playback">
<h2 id="move" aria-live="polite"></h2><p id="time"></p>
<input id="seek" aria-label="Replay position" type="range" min="0" value="0">
<div class="buttons">
<button id="prev" aria-label="Previous move">←</button>
<button id="playbackToggle">Play</button>
<button id="next" aria-label="Next move">→</button>
<select id="speed" aria-label="Playback speed"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select>
</div>
<p id="details"></p>
<p>Each step shows the recorded board. Playback skips waiting time and never changes your save.</p>
</div></div>
<details hidden id="breakdown"><summary>Activity by map</summary>
<table><thead><tr><th>Map</th><th>Tries</th><th>Won</th><th>Lost</th><th>Restarts</th></tr></thead><tbody id="rows"></tbody></table>
<p>Counts cover attempts in the most recent 1,000 events on this browser. Unfinished maps and restarts are excluded from losses.</p></details></div>`;

/** Resolve fixed controls from the isolated viewer document. */
function control<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}
const select = control<HTMLSelectElement>("attempt"),
  seek = control<HTMLInputElement>("seek"),
  speed = control<HTMLSelectElement>("speed");
let frames: Frame[] = [],
  timer: number | undefined;
const colors = [
  "#ffcb7d",
  "#9ae5dc",
  "#c6b6fe",
  "#f9a6a1",
  "#b2da88",
  "#f8db98",
  "#a2cef3",
  "#f6b6d4",
  "#c4e2fc",
  "#eba585",
  "#c9edaf",
  "#d6cfee",
];
const symbols = { empty: "", token: "✓", mark: "×", miss: "◆", seal: "•" };

/** Render saved cells with heavy region boundaries and shape-coded marks.
 * Archived layouts resolve through the same version lookup as game saves. */
function draw(index: number) {
  const frame = position(frames, frames[index].sequence)!;
  const { board, action, cell } = frame;
  const puzzle = puzzleFor(board),
    size = puzzle.solution.length;
  const grid = control("grid");
  grid.style.gridTemplateRows = grid.style.gridTemplateColumns =
    "repeat(" + size + ",1fr)";
  grid.setAttribute(
    "aria-label",
    size +
      " by " +
      size +
      " board with " +
      board.tokens.length +
      " finds and " +
      board.marks.length +
      " marks",
  );
  grid.replaceChildren();
  puzzle.regions.forEach((region, i) => {
    const square = document.createElement("span");
    square.style.backgroundColor = colors[region % colors.length];
    if (i % size && region !== puzzle.regions[i - 1])
      square.style.borderLeft = "3px solid";
    if (i >= size && region !== puzzle.regions[i - size])
      square.style.borderTop = "3px solid";
    if (cell === i) square.className = "current";
    else if (board.clue?.squares.includes(i)) square.className = "clue";
    square.textContent = symbols[state(board, i, puzzle)];
    grid.append(square);
  });
  seek.value = String(index);
  control("move").textContent =
    index +
    1 +
    " / " +
    frames.length +
    " · " +
    action +
    (cell === undefined
      ? ""
      : " · R" + (1 + Math.floor(cell / size)) + " C" + (1 + (cell % size)));
  control("time").textContent = new Date(frame.at).toLocaleString();
  control("details").textContent = [
    count(board.lives, "heart"),
    count(board.tokens.length, "find"),
    count(board.mistakes, "miss", "misses"),
  ].join(" · ");
  control<HTMLButtonElement>("prev").disabled = index === 0;
  control<HTMLButtonElement>("next").disabled = index === frames.length - 1;
  control<HTMLButtonElement>("playbackToggle").disabled = frames.length < 2;
  if (index === frames.length - 1) stop();
}

/** Stop advancing before a seek, attempt change, end or hidden tab. */
function stop() {
  clearInterval(timer);
  timer = undefined;
  control("playbackToggle").textContent = "Play";
}
/** Step at a predictable cadence so long idle gaps do not stall playback. */
function play() {
  if (timer !== undefined) return stop();
  if (+seek.value === frames.length - 1) draw(0);
  control("playbackToggle").textContent = "Pause";
  timer = window.setInterval(
    () => draw(+seek.value + 1),
    850 / Number(speed.value),
  );
}
control("playbackToggle").onclick = play;
speed.onchange = () => {
  if (timer !== undefined) {
    stop();
    play();
  }
};
document.onvisibilitychange = stop;
seek.oninput = () => {
  stop();
  draw(+seek.value);
};
control("prev").onclick = () => {
  stop();
  draw(+seek.value - 1);
};
control("next").onclick = () => {
  stop();
  draw(+seek.value + 1);
};

/** Format exact counts consistently across attempt and position summaries. */
function count(n: number, noun: string, plural = noun + "s") {
  return n + " " + (n === 1 ? noun : plural);
}

/** Load the selected full attempt only, including events beyond the recent window. */
async function review(db: IDBDatabase) {
  stop();
  const id = select.value;
  const result = history(await readActivity(db, id));
  if (select.value !== id) return;
  frames = result.frames;
  const final = frames.at(-1)!;
  seek.max = String(frames.length - 1);
  control("title").textContent =
    "Map " +
    (final.board.level + 1) +
    " · " +
    (final.outcome === "playing" ? "unfinished" : final.outcome);
  control("stats").textContent =
    Math.round(frames.reduce((sum, f) => sum + f.activeMs, 0) / 1000) +
    "s active · " +
    count(frames.filter((f) => f.action === "hint").length, "hint") +
    " · " +
    count(frames.filter((f) => f.action === "undo").length, "undo");
  control("gap").textContent = result.incomplete
    ? "Partial replay · some positions are missing."
    : "";
  draw(0);
  control("review").hidden = false;
}

/** Summarize the latest thousand events without starting a session or issuing requests. */
async function load() {
  const db = await openActivity(),
    recent = await readActivity(db);
  const latest = new Map<string, Frame>();
  for (const frame of recent)
    if (!latest.has(frame.attempt)) latest.set(frame.attempt, frame);
  control("summary").textContent = recent.length
    ? count(latest.size, "attempt") +
      " · " +
      [...latest.values()].filter((f) => f.outcome === "won").length +
      " solved · " +
      count(recent.length, "recent event")
    : "No local moves yet. Open a map to begin.";
  if (!recent.length) return;
  const groups = new Map<string, Frame[]>();
  for (const [id, f] of latest) {
    const name =
      (f.scope === "campaign" ? "Campaign" : "Playtest") +
      " " +
      (f.board.level + 1);
    const date = new Date(f.at).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
    select.add(new Option(name + " · " + date, id));
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name)!.push(f);
  }
  for (const [name, attempts] of groups) {
    const row = document.createElement("tr");
    const totals = ["won", "lost", "restart"].map(
      (status) => attempts.filter((f) => f.outcome === status).length,
    );
    for (const value of [name, attempts.length, ...totals]) {
      const cell = document.createElement("td");
      cell.textContent = String(value);
      row.append(cell);
    }
    control("rows").append(row);
  }
  control("breakdown").hidden = false;
  select.onchange = () => review(db).catch(unavailable);
  await review(db);
}
/** Leave the game link accessible when storage is disabled or a record cannot be read. */
function unavailable() {
  stop();
  control("review").hidden = true;
  control("summary").textContent =
    "Local activity unavailable. Check browser storage or reload.";
}
load().catch(unavailable);
