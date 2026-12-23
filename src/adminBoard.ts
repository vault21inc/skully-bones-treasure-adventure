import { fresh, puzzleFor, state, type Run } from "./game.ts";
import { history, position, type Frame } from "./replay.ts";
import { el, input, date, report, esc, type Attempt } from "./adminData.ts";

const colors = [
  "#ffdc8c",
  "#86d9c6",
  "#f7ada4",
  "#aed3ff",
  "#dac5f0",
  "#d4e9a4",
  "#f7cce4",
  "#f5ba83",
  "#b6e6ee",
  "#ffd5b9",
  "#98b9db",
  "#d4d3be",
];
const symbols = { empty: "", token: "✓", mark: "×", miss: "◆", seal: "•" };

/** Render archived regions from the game pack without mounting game input or persistence. */
function board(run: Run, current?: number, counts?: number[]) {
  const puzzle = puzzleFor(run),
    size = puzzle.solution.length,
    peak = Math.max(1, ...(counts ?? []));
  const grid = el("board");
  grid.style.gridTemplateColumns = "repeat(" + size + ",1fr)";
  grid.replaceChildren(
    ...puzzle.regions.map((region, i) => {
      const cell = document.createElement("span");
      const row = Math.floor(i / size),
        col = i % size;
      if (col && region !== puzzle.regions[i - 1])
        cell.style.borderLeft = "3px solid #203c48";
      if (row && region !== puzzle.regions[i - size])
        cell.style.borderTop = "3px solid #203c48";
      cell.style.background = counts
        ? "hsl(35 94% " + (97 - (50 * counts[i]) / peak) + "%)"
        : colors[region % colors.length];
      const value = counts
        ? String(counts[i] || "")
        : symbols[state(run, i, puzzle)];
      cell.textContent = value;
      cell.title = "R" + (row + 1) + " C" + (col + 1) + " · " + (value || "–");
      if (i === current) cell.className = "current";
      else if (run.clue?.squares.includes(i)) cell.className = "clue";
      return cell;
    }),
  );
}
const grid =
  '<div class="board" id="board" role="img" aria-label="Recorded puzzle board"></div>';
type Heat = { attempt: string; action: string; cell: number | null };
/** Apply the same population and period as the map table before counting squares. */
export async function heatmap(attempts: Attempt[], signal: AbortSignal) {
  const a = attempts[0],
    ids = new Set(attempts.map((x) => x.id));
  const rows = (await report<Heat[]>("heat/" + a.id, signal)).filter((r) =>
    ids.has(r.attempt),
  );
  if (signal.aborted) return;
  const run = { ...fresh(a.map - 1), layoutVersion: a.version };
  el("heat").innerHTML =
    '<div class="split">' +
    grid +
    '<div><h3>Board heatmap</h3><select id="layer" aria-label="Heatmap layer"><option value="miss">Incorrect digs</option><option value="mark">X marks</option><option value="found">First token found</option><option value="hint">Last cell before hint</option></select><h2 id="samples"></h2><p>Darker cells have higher counts. Hint context counts only the immediately preceding move when it has a recorded square.</p></div></div>';
  const draw = () => {
    const values = Array(puzzleFor(run).regions.length).fill(0);
    for (const r of rows)
      if (r.cell !== null && r.action === input("layer").value)
        values[r.cell]++;
    el("samples").textContent =
      values.reduce((a, b) => a + b, 0) +
      " recorded · " +
      attempts.length +
      " attempts";
    board(run, undefined, values);
  };
  el("layer").onchange = draw;
  draw();
}

/** Read every page in sequence. Follow mode renders the newest recorded position. */
export async function replay(a: Attempt, live: boolean, signal: AbortSignal) {
  const records: Frame[] = [];
  let after: number | null = -1;
  do {
    const page: { frames: Frame[]; next: number | null } = await report(
      "attempts/" + a.id + "/replay?after=" + after,
      signal,
    );
    records.push(...page.frames);
    after = page.next;
  } while (after !== null && !signal.aborted);
  if (signal.aborted) return;
  const { frames, incomplete } = history(records);
  if (!frames.length) {
    el("replay").textContent = "No moves available.";
    return;
  }
  const size = puzzleFor(frames[0].board).solution.length;
  const label = (f: Frame) =>
    esc(f.action) +
    (f.cell == null
      ? ""
      : " · R" +
        (1 + Math.floor(f.cell / size)) +
        " C" +
        (1 + (f.cell % size)));
  el("replay").innerHTML =
    (incomplete
      ? '<p class="warn">Partial recording · some moves are missing.</p>'
      : "") +
    '<div class="split"><div>' +
    grid +
    '<p>✓ Token · × Mark · ◆ Miss · • Auto mark</p></div><div><h2 id="move"></h2><p id="info"></p>' +
    (live
      ? '<a href="#replay/' + a.id + '">Review from start →</a>'
      : '<input type="range" id="seek" aria-label="Move" min="0" max="' +
        (frames.length - 1) +
        '"><div class="controls"><button id="prev">← Back</button><button id="play">Play</button><button id="next">Next →</button><select aria-label="Speed" id="speed"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select><label><input type="checkbox" id="original"> Original timing</label></div>') +
    '<div id="moves">' +
    frames
      .map(
        (f, i) =>
          '<button class="' +
          (f.action === "miss" || f.action === "hint" ? "warn" : "") +
          '" data-step="' +
          i +
          '" ' +
          (live ? "disabled" : "") +
          ">" +
          (f.sequence + 1) +
          " · " +
          label(f) +
          "</button>",
      )
      .join("") +
    "</div></div></div>";
  let index = 0,
    timer = 0;
  const moves = el("moves");
  function draw(n: number) {
    index = n;
    const f = position(frames, frames[n].sequence)!;
    board(f.board, f.cell);
    el("move").innerHTML = n + 1 + " / " + frames.length + " · " + label(f);
    el("info").textContent =
      date(f.at) +
      " · " +
      f.board.lives +
      " lives · " +
      f.board.tokens.length +
      " found · " +
      f.board.mistakes +
      " misses";
    moves.querySelector(".selected")?.classList.remove("selected");
    const selected = moves.children[n] as HTMLElement;
    selected.classList.add("selected");
    moves.scrollTop = selected.offsetTop - moves.clientHeight / 2;
    if (live) return;
    input("seek").value = String(n);
    input("prev").disabled = !n;
    input("next").disabled = n === frames.length - 1;
    if (n === frames.length - 1) stop();
  }
  function stop() {
    clearTimeout(timer);
    timer = 0;
    if (!signal.aborted) el("play").textContent = "Play";
  }
  function advance() {
    if (index === frames.length - 1) return stop();
    const delay = input("original").checked
      ? Math.max(
          0,
          Date.parse(frames[index + 1].at) - Date.parse(frames[index].at),
        )
      : 850;
    timer = window.setTimeout(
      () => {
        draw(index + 1);
        advance();
      },
      Math.min(2147483647, delay / Number(input("speed").value)),
    );
  }
  draw(live ? frames.length - 1 : 0);
  if (live) return;
  const seek = (i: number) => {
    stop();
    draw(i);
  };
  el("prev").onclick = () => seek(index - 1);
  el("next").onclick = () => seek(index + 1);
  el("seek").oninput = () => seek(Number(input("seek").value));
  moves.onclick = (e) => {
    const step = (e.target as HTMLElement).dataset.step;
    if (step !== undefined) seek(Number(step));
  };
  el("play").onclick = () => {
    if (timer) return stop();
    if (index === frames.length - 1) draw(0);
    el("play").textContent = "Pause";
    advance();
  };
  input("play").disabled = frames.length === 1;
  el("speed").onchange = el("original").onchange = () => {
    if (timer) {
      clearTimeout(timer);
      advance();
    }
  };
  signal.addEventListener("abort", () => clearTimeout(timer));
  document.addEventListener("visibilitychange", stop, { signal });
}
