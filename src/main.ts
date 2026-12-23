import { current } from "./account.ts";
import { queueKey } from "./api.ts";
import { previewGuest, guestRecorder } from "./guestSync.ts";
import { recorder } from "./activity.ts";
import { balance } from "./trade.ts";
import { scores } from "./scores.ts";
import { chapters } from "./chapters.ts";
import { junk, beachMark } from "./beachFinds.ts";
import { showMove } from "./dig.ts";
import { addHarbor, addBeach, paceAmbience } from "./beach.ts";
import { crewChat, crewActions } from "./crew.ts";
import { islandMusic, digSound, mapCue, surf } from "./music.ts";
import { islandMap } from "./islands.ts";
import { approveBenefits, clearBenefits } from "./benefits.ts";
import { bindSquare } from "./gestures.ts";
import { collection, finds, hulls, sets } from "./collection.ts";
import { dressDock } from "./uniform.ts";
import { vessel } from "./ship.ts";
import { port } from "./port.ts";
import { training } from "./camp.ts";
import {
  guild,
  highlighted,
  milestone,
  portrait,
  ranks,
  tools,
  type Tool,
} from "./guild.ts";
import { updateChest, reveal } from "./treasure.ts";
import { coin } from "./coin.ts";
import {
  puzzleFor,
  consult,
  explainClue,
  health,
  rating,
  finished,
  fresh,
  maps,
  play,
  record,
  state,
  undo,
} from "./game.ts";
import { load, save, playtestLevel } from "./save.ts";
const el = (id: string) => document.getElementById(id)!;
const dialog = document.querySelector("dialog")!;
const board = el("board");
const playtesting = playtestLevel !== undefined;
const profile = current ? queueKey(current) : previewGuest();
const data = load(profile);
const harbor = port(data, panel, (shop = data.shop) => {
  if (playtesting || !save({ ...data, shop }, profile)) return false;
  data.shop = shop;
  if (!landing.hidden) paintShip();
  return true;
});
let run = data.run;
const session = profile ? crypto.randomUUID() : undefined;
const capture = recorder(
  String(playtestLevel ?? "campaign"),
  profile,
  profile && session
    ? guestRecorder(
        profile,
        session,
        () => !game.hidden && !finished(run),
        current,
      )
    : undefined,
  session,
);

let tool: Tool | undefined;
let selected = -1;
function endTool() {
  tool = undefined;
  selected = -1;
}
let audio: AudioContext | undefined;
let stopMusic: (() => void) | undefined;
let stopSurf: (() => void) | undefined;
let currentScore: (typeof scores)[number] | undefined;
function activeScore() {
  return scores[game.hidden ? 0 : run.level];
}
const mail = {
  name: "Buccaneer Isles",
  image: "harbor",
  number: 5,
  line: "The Misplaced Mail! A whole sack addressed to Captain Skelly. Every single envelope contains a bill.",
};
function chapterFor(level: number) {
  if (level >= 25) return mail;
  return chapters[maps[level].band];
}
const titleSound = el("titleSound");
function refreshSoundButton() {
  titleSound.hidden =
    !landing.classList.contains("intro") ||
    data.focusMode ||
    !window.AudioContext;
  titleSound.textContent = data.mute
    ? "♪ Unmute"
    : audio?.state === "running"
      ? "♪ Mute"
      : "♪ Play sound";
}

function syncAmbience() {
  const score = activeScore();

  const audible =
    !data.focusMode && !data.mute && !document.hidden && !!window.AudioContext;
  if (!audible || !data.music || currentScore !== score) {
    stopMusic?.();
    stopMusic = undefined;
  }
  if (!audible || !data.beachSounds || currentScore !== score) {
    stopSurf?.();
    stopSurf = undefined;
  }
  currentScore = score;
  if (!audible || !(data.music || data.beachSounds)) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  if (data.music) {
    stopMusic ??= islandMusic(audio, score);
  }
  if (data.beachSounds) stopSurf ??= surf(audio, score);
}
// One inactivity timer for all screens, independent of optional crew chatter.
let restTimer: number;
function refreshMotion() {
  clearTimeout(restTimer);
  document.body.classList.toggle("resting", document.hidden);
  if (!document.hidden) {
    restTimer = window.setTimeout(
      () => document.body.classList.add("resting"),
      30000,
    );
  }
}
for (const event of ["pointerdown", "keydown", "visibilitychange"]) {
  document.addEventListener(event, refreshMotion, true);
}
refreshMotion();
document.addEventListener("visibilitychange", () => {
  if (audio) syncAmbience();
});
function soundContext() {
  if (data.focusMode || data.mute || document.hidden || !window.AudioContext)
    return;
  syncAmbience();
  audio ??= new AudioContext();
  const ctx = audio;
  ctx.onstatechange ??= refreshSoundButton;
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}
function soundDig(miss: boolean) {
  const ctx = soundContext();
  if (ctx) digSound(ctx, miss, activeScore());
}
function chime(notes: number[], duration = 0.4, delay = 0) {
  const ctx = soundContext();
  if (!ctx) return;
  notes.forEach((frequency, i) => {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain(),
      start = ctx.currentTime + delay + i * 0.11;
    tone.type = "triangle";
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0.14, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    tone.connect(gain).connect(ctx.destination);
    tone.start(start);
    tone.stop(start + duration + 0.01);
  });
}
const heart =
  '<svg viewBox="0 0 48 48"><path fill="currentColor" stroke="#571329" stroke-width="2" d="M24 44C-20 18 11 -8 24 10C37 -8 68 18 24 44Z"/><path d="M9 17Q10 10 16 11" stroke="white" stroke-width="4" stroke-linecap="round" fill="none"/></svg>';
const art = {
  empty: "",
  mark: beachMark,
  seal: '<svg viewBox="0 0 50 50"><path stroke="currentColor" stroke-width="5" stroke-linecap="round" d="M10 33L40 45M10 45L40 33"/><path fill="currentColor" fill-rule="evenodd" d="M19 32V28C0 20 12 3 25 3S50 20 31 28V32Z M13 18a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M27 18a5 5 0 1 0 10 0a5 5 0 1 0 -10 0"/></svg>',
};
// Keep shape cues distinct for player notes, automatic exclusions and misses.
const focusArt = {
  empty: "",
  mark: '<svg viewBox="0 0 40 40"><path d="M11 11L29 29M11 29L29 11" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>',
  seal: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="5" fill="currentColor"/></svg>',
  token:
    '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="currentColor"/><path d="M13 20l5 5 9-10" stroke="white" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  miss: '<svg viewBox="0 0 40 40"><path d="M20 4L36 20 20 36 4 20Z" fill="#982641"/><path d="M20 13v8m0 5v1" stroke="white" stroke-width="3" stroke-linecap="round"/></svg>',
};
let cells: HTMLButtonElement[] = [];
function buildGrid(size: number) {
  board.replaceChildren();
  board.style.setProperty("--side", String(size));
  cells = Array.from({ length: size * size }, (_, i) => {
    const cell = document.createElement("button");
    cell.tabIndex = i === 0 ? 0 : -1;
    bindSquare(cell, i, act);
    cell.onfocus = () => {
      if (cell.tabIndex === 0) return;
      const previous = cells.find((c) => c.tabIndex === 0);
      if (previous) previous.tabIndex = -1;
      cell.tabIndex = 0;
    };
    cell.onkeydown = (e) => {
      const key = e.key.toLowerCase();
      const next: Record<string, number> = {
        arrowleft: i % size ? i - 1 : i,
        arrowright: i % size === size - 1 ? i : i + 1,
        arrowup: Math.max(i - size, i % size),
        arrowdown: i + size < size * size ? i + size : i,
      };
      if (Object.hasOwn(next, key)) {
        e.preventDefault();
        cells[next[key]].focus();
      }
      if (key === "enter" || key === "x") {
        e.preventDefault();
        if (!e.repeat) act(i, key === "enter");
      }
    };
    board.append(cell);
    return cell;
  });
}
// Both the source and the destination of confinement can be islands.
// Resolve the displayed label so existing saved hints work too.
function namedIsland() {
  const clue = run.clue;
  if (!clue?.squares.length) return;
  return [clue.group, clue.target]
    .find((name) => name?.startsWith("Island "))
    ?.slice(7);
}

function render(message = "", foundAt = -1) {
  const { level, lives, tokens } = run;
  const { regions, solution, band } = puzzleFor(run);
  const size = solution.length;
  if (cells.length !== regions.length) buildGrid(size);
  updateChest(tokens.length, foundAt >= 0, size);
  const newMap =
    board.dataset.level !== String(level) ||
    board.dataset.version !== String(run.layoutVersion);
  if (newMap || !tokens.length) board.querySelector(".gold-coast")?.remove();
  if (newMap) {
    board.style.setProperty("--islands", islandMap(regions));
    board.dataset.level = String(level);
    board.dataset.version = String(run.layoutVersion);
    el("maps").textContent = mapName(level) + " ▾";
  }
  const modeChanged =
    document.body.classList.contains("focus") !== data.focusMode;
  document.body.classList.toggle("focus", data.focusMode);
  const mode = el("mode");
  const target = data.focusMode ? "Adventure" : "Focus";
  if (mode.textContent !== target || !mode.title) {
    mode.textContent = target;
    mode.title = "Switch to " + target + " Mode";
    mode.setAttribute("aria-label", mode.title);
  }
  document.body.classList.toggle("contrast", data.contrast);
  document.body.classList.toggle("quiet", data.quiet);
  const hearts = el("lives");
  const label = lives + (lives === 1 ? " heart" : " hearts");
  if (newMap || hearts.getAttribute("aria-label") !== label) {
    hearts.innerHTML = Array.from(
      { length: health[band].capacity },
      (_, i) =>
        '<span class="' +
        (i < lives ? "full" : "lost") +
        '">' +
        heart +
        "</span>",
    ).join("");
    hearts.setAttribute("aria-label", label);
  }
  const fee = run.clue?.family ? "Free" : run.clue ? "Reread" : "−1 ♥";
  if (el("fee").textContent !== fee) {
    el("fee").textContent = fee;
    for (const id of ["askActor", "askClack"])
      el(id).setAttribute(
        "aria-label",
        run.clue
          ? "Ask Clack again for free"
          : "Ask Clack for a hint, costs 1 heart",
      );
  }
  el("undo").setAttribute("aria-disabled", String(!run.undo.length));
  const { rank } = guild(data.best);
  const badge = playtesting ? "⚑ Playtest" : "⚑ " + rank.name;
  if (el("book").textContent !== badge) el("book").textContent = badge;

  const toolLabel = tool ? "Done" : "Tools";
  if (el("toolLabel").textContent !== toolLabel)
    el("toolLabel").textContent = toolLabel;
  el("tools").setAttribute("aria-pressed", String(!!tool));
  board.classList.toggle("survey", !!tool);
  const island = !tool && namedIsland();
  cells.forEach((cell, i) => {
    const region = regions[i],
      status = state(run, i),
      letter = "ABCDEFGHIJKL"[region];
    const clue = !tool && !!run.clue?.squares.includes(i);
    const evidence = !tool && run.clue?.evidence?.includes(i);
    const classes =
      "r" +
      region +
      " " +
      status +
      (highlighted(tool, selected, i, regions) ? " lit" : "") +
      (clue
        ? run.clue?.family
          ? " clue"
          : " clue safeDig"
        : evidence
          ? " evidence"
          : "") +
      (letter === island ? " namedIsland" : "");
    const disabled = String(
      !tool && ["seal", "token", "miss"].includes(status),
    );
    // A shell mark normally changes just one square. Survey mode can also
    // change accessibility without changing the art.
    if (
      !modeChanged &&
      !newMap &&
      cell.className === classes &&
      cell.getAttribute("aria-disabled") === disabled
    )
      return;
    cell.className = classes;
    if (newMap) {
      cell.dataset.region = letter;
      cell.style.borderLeftWidth =
        i % size && regions[i - 1] !== region ? "var(--wall)" : "1px";
      cell.style.borderTopWidth =
        i >= size && regions[i - size] !== region ? "var(--wall)" : "1px";
    }
    if (modeChanged || cell.dataset.state !== status) {
      cell.innerHTML = data.focusMode
        ? focusArt[status]
        : status === "token"
          ? coin(i)
          : status === "miss"
            ? junk[run.junkByCell[i]].svg
            : art[status];
      cell.dataset.state = status;
      if (!data.focusMode && foundAt >= 0 && status === "seal") {
        const distance = Math.max(
          Math.abs(Math.floor(i / size) - Math.floor(foundAt / size)),
          Math.abs((i % size) - (foundAt % size)),
        );
        cell.querySelector("svg")!.style.animationDelay = 24 * distance + "ms";
      }
    }
    cell.setAttribute(
      "aria-label",
      (clue
        ? run.clue?.family
          ? "Clack suggests marking this. "
          : "Safe to dig. "
        : evidence
          ? "Investigate here. "
          : "") +
        `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}, region ${letter}, ${status === "seal" ? "automatically excluded" : status === "token" ? "gold coin" : status === "miss" ? junk[run.junkByCell[i]].name + ", miss, already dug" : status === "mark" ? (data.focusMode ? "X mark" : "shell mark") : status}`,
    );
    cell.setAttribute("aria-disabled", disabled);
  });
  const mistakes =
    run.mistakes + (run.mistakes === 1 ? " mistake" : " mistakes");
  let tip = tokens.length + " / " + size + " found · " + mistakes;
  if (band !== "easy")
    tip =
      (size > 8
        ? size + "×" + size + " " + difficulty(level)
        : difficulty(level)) +
      " · " +
      tokens.length +
      "/" +
      size +
      " · " +
      mistakes;
  if (run.clue && !run.clue.family && run.clue.squares.length)
    tip = "Safe to dig · Green ring";
  if (run.clue?.family && run.clue.squares.length)
    tip = run.clue.squares.every(
      (i) => run.marks.includes(i) || run.misses.includes(i),
    )
      ? "Ask Clack again · Free"
      : "Clack · Mark yellow outlines";
  if (tool) {
    tip =
      selected < 0
        ? tool + " · Pick a square"
        : tool === "Spyglass"
          ? "Row " +
            (1 + Math.floor(selected / size)) +
            " · Column " +
            (1 + (selected % size))
          : "Island " + "ABCDEFGHIJKL"[regions[selected]];
    if (tool === "Ledger" && selected >= 0)
      tip +=
        " · " +
        cells.filter(
          (c) => c.classList.contains("lit") && c.dataset.state === "empty",
        ).length +
        " open";
  }
  if (el("note").textContent !== (message || tip))
    el("note").textContent = message || tip;
  save(data, profile);
}
// Only one performer reacts to a miss. A later dig cancels the hold,
// and CSS reverses the fade from its current opacity.
const skelly = document.querySelector<HTMLElement>("#crew .skully")!;
const clack = document.querySelector<HTMLElement>("#crew .clack")!;
let settle: number | undefined;
function react(event?: "found" | "miss", before = run.lives) {
  clearBenefits();
  clearTimeout(settle);
  const pose = finished(run) ? (run.lives ? "victory" : "defeat") : "idle";
  if (pose !== "idle" || event === "miss") performers.reset();
  skelly.dataset.pose = clack.dataset.pose = pose;
  if (finished(run)) return;
  if (event === "miss") {
    const actor = run.lives === 1 ? clack : skelly;
    actor.dataset.pose = "miss";
    settle = window.setTimeout(() => (actor.dataset.pose = "idle"), 2400);
  }
  if (!data.focusMode && event === "found" && run.lives > before)
    approveBenefits();
}
function act(i: number, dig: boolean) {
  if (tool) {
    selected = i;
    render();
    return;
  }
  const before = run.lives;
  const result = play(run, i, dig);
  if (result === "locked") return;
  if (result === "marked")
    capture(run, run.marks.includes(i) ? "mark" : "erase", i);
  else if (result !== "clear") capture(run, result, i);

  let note = "";
  const previous = guild(data.best);
  if (result === "clear")
    note = "Tap or right-click to erase your X before digging.";
  if (result === "marked" || result === "found") {
    const ctx = soundContext();
    if (ctx)
      mapCue(
        ctx,
        activeScore(),
        result === "marked" ? "mark" : "coin",
        run.tokens.length,
      );
  }
  if (result === "miss") {
    note = `Miss #${run.mistakes} · ${run.lives} ${run.lives === 1 ? "heart" : "hearts"} left`;
  }
  if (result === "found") {
    if (!playtesting) data.gain = record(run, data.best, data.solo);
    if (run.lives > before)
      note = `+${run.lives - before} ${run.lives - before === 1 ? "heart" : "hearts"} · ${run.mistakes} ${run.mistakes === 1 ? "mistake" : "mistakes"}`;
  }

  render(note, result === "found" ? i : -1);
  if (!data.focusMode) showMove(cells[i], result, puzzleFor(run).regions, i);
  if (result === "found" || result === "miss") {
    soundDig(result === "miss");
    react(result, before);
    chat.dig(result === "found");
  }
  if (finished(run)) {
    const current = guild(data.best);
    const promoted = previous.index !== current.index;
    if (run.lives) {
      const ctx = soundContext();
      if (ctx) mapCue(ctx, activeScore(), promoted ? "promotion" : "clear");
    }
    results(true, promoted, previous.seals < current.seals);
  }
}
function start(level: number) {
  if (level === 3 && !data.advancedSeen && !data.best[3] && run.level !== 3) {
    bootcamp(true, () => start(level));
    return;
  }
  const chapter = chapterFor(level);
  const arriving =
    level > 0 &&
    chapter !== chapterFor(level - 1) &&
    !data.best[level] &&
    run.level !== level;
  dialog.close();
  if (!finished(run)) capture(run, run.level === level ? "restart" : "leave");
  data.run = run = fresh(level);
  enterBoard(true);
  cells.forEach((c, i) => (c.tabIndex = i === 0 ? 0 : -1));
  if (level === 1 && data.best[0] && !data.best[1] && !data.spyglassSeen) {
    data.spyglassSeen = true;
    save(data, profile);
    introduceSpyglass();
  } else if (arriving && !data.focusMode)
    panel(
      chapter.name,
      `<div class="arrival"><img alt="" src="/${chapter.image}.webp"><strong>Chapter ${chapter.number} · ${difficulty(level)}</strong></div><p>Clack · “${chapter.line}”</p><p><strong>${maps[level].solution.length}×${maps[level].solution.length} · ${chapters[maps[level].band].rules}</strong></p>`,
      { ["Dig in · " + mapName(level)]: close },
    );
}
function panel(
  title: string,
  body: string,
  actions: Record<string, () => void>,
) {
  chat.clear();
  el("title").textContent = title;
  el("panel").innerHTML = body;
  dialog.scrollTop = 0;
  for (const [label, action] of Object.entries(actions)) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = action;
    el("panel").append(b);
  }
  if (!dialog.open) dialog.showModal();
}
const close = () => dialog.close();
function mapName(i: number) {
  return "Map " + String(i + 1).padStart(2, "0");
}
function difficulty(i: number) {
  const band =
    i === run.level && !finished(run) ? puzzleFor(run).band : maps[i].band;
  return band[0].toUpperCase() + band.slice(1);
}
function starTotal() {
  const sum = (a: number, b: number) => a + b;
  return `★ ${data.best.reduce(sum, 0)} / ${maps.length * 3}`;
}
function totals() {
  return `<p>${starTotal()} · ${collection(data.best).earned} coins earned</p>`;
}
function results(celebrate = false, promoted = false, firstClear = false) {
  if (!run.lives) {
    panel(
      "Out of lives!",
      data.focusMode
        ? "<p>Try this map again with full hearts.</p>"
        : `<div class="bill${celebrate ? " unfold" : ""}" role="img" aria-label="Clack presents a huge invoice. Skelly sits tangled in paperwork."><div class="captain-bill"></div><div class="invoice"></div></div><p>Clack’s invoice for holes in the beach. Payment due in sand.</p>`,
      {
        "Try again": () => start(run.level),
        Maps: choose,
        "Main menu": () => showMenu(),
      },
    );
    return;
  }
  const stars = rating(run);
  const benefit =
    celebrate && health[puzzleFor(run).band].refill
      ? '<span class="benefitStamp">HEALTH BENEFITS APPROVED</span>'
      : '<span class="verified">VERIFIED</span>';
  const prize = run.level;
  const find = finds[prize];
  const last = run.level === maps.length - 1;
  const { index, rank } = guild(data.best);
  const seal =
    run.assisted === false ? '<span class="soloSeal">★ Unassisted</span>' : "";
  const summary = data.focusMode
    ? run.assisted
      ? ""
      : "<p>★ Unassisted</p>"
    : reveal(prize, celebrate, stars === 3, seal);
  if (playtesting) {
    panel(
      mapName(run.level) + " complete!",
      `${summary}<p>${"★".repeat(stars)}${"☆".repeat(3 - stars)} · ${run.mistakes} ${run.mistakes === 1 ? "mistake" : "mistakes"}</p><p>Playtest only · Campaign unchanged</p>`,
      {
        [testLabel(nextTest())]: () => switchTestMap(nextTest()),
        Replay: () => start(run.level),
        "Main menu": () => showMenu(),
      },
    );
    return;
  }
  const fleet = collection(data.best);
  const available = balance(fleet.earned, data.shop);
  const animate = celebrate && data.gain > 0 && !data.focusMode;
  const payout = `<div class="payout${animate ? " paid" : ""}">
    <div>Guild pay <strong>+${data.gain} coins</strong></div>
    <div>Available <strong>${available} coins</strong></div>
    ${data.focusMode ? "" : coin(200)}
  </div>`;
  const upgraded = firstClear && fleet.seals === hulls[fleet.stage].seals;
  const reward =
    firstClear && fleet.completed[find.set] ? sets[find.set][1] : "";
  const news = [
    upgraded ? "Ship upgraded · " + fleet.hull : "",
    reward && "Unlocked · " + reward,
  ]
    .filter(Boolean)
    .join("<br>");
  const uniform = promoted
    ? `<span class="uniformChange">${portrait(index - 1)}${portrait(index)}</span>`
    : portrait(index);
  const appraisal =
    prize === 0 ? "Clack’s rating for the sock" : "Clack’s ledger";
  const award = promoted ? "Promoted! " + rank.name : "Verified · " + rank.name;

  panel(
    prize === 24
      ? "Voyage complete!"
      : last
        ? "Mail run complete!"
        : "Chest opened!",
    data.focusMode
      ? `${summary}<p>${"★".repeat(stars)}${"☆".repeat(3 - stars)} · ${run.mistakes} ${run.mistakes === 1 ? "mistake" : "mistakes"}</p>${payout}<p>${award}</p><p>${find.name} · ${find.use}</p>${news ? "<p>" + news + "</p>" : ""}${promoted ? "<p>" + rank.prize + " unlocked</p>" : ""}`
      : `${summary}<b aria-label="${stars} of 3 stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</b> <span>${run.mistakes} ${run.mistakes === 1 ? "mistake" : "mistakes"}</span><p class="appraisal">${find.name} · ${appraisal} · <strong class="verdict">${find.stamp}</strong></p><p class="payoff">${find.use}</p>${news ? `<div class="shipNews">${news}</div>` : ""}${starTotal()} · ${benefit}${payout}<div class="award${promoted ? " promoted" : ""}">${uniform}<div>${award}<small>${promoted ? rank.prize + " unlocked" : milestone(data.best)}</small></div></div>`,
    {
      ...(!last ? { "Next map": () => start(run.level + 1) } : {}),
      ...(!data.focusMode
        ? {
            "View ship": () =>
              harbor.ship(() => results(false, promoted, firstClear), prize),
          }
        : {}),
      ...(last ? { Maps: choose } : {}),
      Replay: () => start(run.level),
      "Main menu": () => showMenu(),
    },
  );
}
// Preserve the original comparison pair. Encore links cycle through the new boards.
function nextTest() {
  if (run.level === 8) return 9;
  if (run.level === 9) return 8;
  return run.level === maps.length - 1 ? 10 : run.level + 1;
}
function testLabel(level: number) {
  const size = maps[level].solution.length;
  return mapName(level) + " · " + difficulty(level) + " " + size + "×" + size;
}
function switchTestMap(level: number) {
  const url = new URL(location.href);
  url.searchParams.set("playtest", String(level + 1).padStart(2, "0"));
  location.assign(url);
}
function choose() {
  if (playtesting) {
    const actions: Record<string, () => void> = {};
    for (let i = 8; i < maps.length; i++)
      if (i !== run.level) actions[testLabel(i)] = () => switchTestMap(i);
    panel(
      "Playtest · " + mapName(run.level),
      "<p>Try another map in this tab. Your campaign stays unchanged.</p>",
      {
        ...actions,
        "Main menu": () => showMenu(),
        Back: () => (finished(run) ? results() : close()),
      },
    );
    return;
  }
  const actions: Record<string, () => void> = {};
  data.best.forEach((score, i) => {
    const locked = i > 0 && !data.best[i - 1];
    actions[
      `${mapName(i)} · ${difficulty(i)}  ${locked ? "🔒" : "★".repeat(score) + "☆".repeat(3 - score)}`
    ] = () => {
      if (i === run.level && !finished(run)) enterBoard();
      else if (
        !finished(run) &&
        (run.tokens.length || run.marks.length || run.mistakes || run.clue)
      )
        confirmStart(i);
      else start(i);
    };
  });
  actions.Back = () => (landing.hidden && finished(run) ? results() : close());
  panel("Choose a map", totals(), actions);
  el("panel").querySelector("p")!.classList.add("mapTotals");
  el("panel")
    .querySelectorAll("button")
    .forEach((b, i) => {
      b.disabled = b.textContent.includes("🔒");
      if (i >= maps.length) return;
      if (i === run.level) b.setAttribute("aria-current", "true");
      if (i === 0 || chapterFor(i) !== chapterFor(i - 1)) {
        const heading = document.createElement("h3");
        heading.textContent =
          i === 25
            ? "Buccaneer Isles · The Misplaced Mail"
            : (i >= 10 ? "Encore · " : "") + chapterFor(i).name;
        b.before(heading);
      }
    });
}
function confirmStart(i: number) {
  panel(
    i === run.level ? "Restart map?" : "Switch maps?",
    "<p>This clears the current attempt. Your best scores stay safe.</p>",
    {
      [i === run.level ? "Restart map" : "Switch maps"]: () => start(i),
      Cancel: close,
    },
  );
}
// Show the island in place even when the dialog covers the actual board.
function cluePortrait(portrait: string) {
  const letter = namedIsland();
  if (!letter) return portrait;
  const size = puzzleFor(run).solution.length;
  const coordinates: string[] = [];
  const grid = puzzleFor(run)
    .regions.map((id, i) => {
      if ("ABCDEFGHIJKL"[id] !== letter) return "<span></span>";
      coordinates.push(
        "row " + (1 + Math.floor(i / size)) + ", column " + (1 + (i % size)),
      );
      return "<span>" + letter + "</span>";
    })
    .join("");
  return `<div class="clueGuide">${portrait}<div class="islandLocator" style="--side:${size}" role="img" aria-label="Island ${letter} occupies ${coordinates.join(", ")}">${grid}</div></div>`;
}

function askClack() {
  if (finished(run)) return;
  const portrait = data.focusMode ? "" : '<div class="teacher advisor"></div>';
  const showClue = () => {
    const clue = consult(run);
    if (clue || run.clue) capture(run, "hint");
    if (!clue) {
      render();
      panel(
        "No fee today",
        portrait +
          "<p>I’ve run out of deductions I can show you. No extra charge.</p>",
        { Back: close },
      );
      return;
    }
    endTool();
    render();
    react();
    panel(
      clue.family ? "Clack · Don’t dig yet!" : "Clack · Safe to dig",
      cluePortrait(portrait) +
        (clue.family
          ? "<p><strong>Investigate here</strong> · Blue dots show the options for " +
            clue.group +
            ".</p>"
          : "") +
        "<p>" +
        explainClue(clue, run) +
        "</p>" +
        (clue.family
          ? "<p><strong>Mark these</strong> · Tap or right-click the yellow outlines. Ask again for free until your next find.</p>"
          : ""),
      { [clue.family ? "Let’s mark them" : "Show me on the map"]: close },
    );
    dialog.querySelector("button")?.focus();
  };
  if (run.clue) return showClue();
  if (run.lives <= 1) {
    panel(
      "Keep that heart!",
      portrait +
        "<p>My fee is one heart. I won’t take your last one! Look for a row, column or island with one opening.</p>",
      { Back: close },
    );
    return;
  }
  const left = run.lives - 1;
  panel(
    "Ask Clack?",
    portrait +
      '<p>“One hint, one heart. I’ll handle the paperwork.”</p><strong class="balance">' +
      run.lives +
      " hearts → " +
      left +
      (left === 1 ? " heart" : " hearts") +
      "</strong><p>I’ll show you what to mark or where to look. Follow-ups are free until your next find. Stars stay intact. This run won’t earn the unassisted seal.</p>",
    { "Spend 1 heart": showClue, Cancel: close },
  );
  dialog.querySelectorAll("button")[1].focus();
}
el("askActor").onclick = el("askClack").onclick = askClack;

function help() {
  panel(
    "How to Play",
    `<p>Skelly hunts treasure for the Skully Bones Guild. Clack certifies her finds. Each new chest adds a find to the Treasure Museum. Visit My Ship to see her repairs. Spend earned coins at the Trading Post to decorate her ship.</p><p>Find one treasure per row, column and island. Find eight coins on an 8×8 board, ten on a 10×10, or twelve on a 12×12. They can’t touch, even at corners.</p><p><strong>Tap once</strong> to add or erase a free shell X. <strong>Double-tap</strong> an empty square to dig.</p>
    <p><strong>Drag</strong> from an empty square to mark several at once. Start on an X to erase instead. Undo changes one square at a time.</p>
    <p><strong>Mouse</strong> · Left-click to dig. Right-click to add or erase an X. Hold the left button until the first square changes, then drag to mark or erase more.</p>
    <p>Erase any X before digging. A miss costs one heart and leaves junk with a red badge. Skulls rule out squares automatically.</p>
    <p><strong>Focus Mode</strong> pauses sound and hides the scenery. A dot rules out a square, an X is your mark, a check means a coin and a red diamond means a miss. Tap Adventure to switch back.</p><p>Start small. A one-square island must hide a coin. Easy finds refill all hearts. Medium finds restore one. Hard and Master give no refills. Master starts with two hearts. Mistakes still count.</p><p>Ask Clack for a hint. Free in Bootcamp, one heart for help until your next find. Master requires a deduction you must make yourself. He never takes your last heart.</p><p>0 mistakes · ★★★ · 100 coins<br>1–2 mistakes · ★★ · 60 coins<br>3+ mistakes · ★ · 30 coins</p><p>Arrow keys move · X marks · Enter digs · Ctrl/⌘ Z undoes.</p>`,
    {
      Done: close,
      "Bootcamp Beach": () => bootcamp(),
      "Advanced Bootcamp": () => bootcamp(true),
    },
  );
}
function switchMode() {
  data.focusMode = !data.focusMode;
  clearBenefits();
  board.querySelector(".gold-coast")?.remove();
  chat.reset();
  syncAmbience();
  render();
}
el("mode").onclick = switchMode;

function settings() {
  panel("Settings", "", {
    Done: close,
    "How to Play": help,
    "Guild field book": fieldBook,
    ...(landing.hidden ? { "Main menu": () => showMenu() } : {}),
  });
  for (const [key, label] of [
    ["focusMode", "Focus Mode · simple board, sound and crew paused"],
    ["mute", "Mute sounds"],
    ["music", "Island music · " + activeScore().title],
    ["beachSounds", "Beach sounds"],
    ["chatter", "Crew chatter & reminders"],
    ["contrast", "High contrast & region letters"],
    ["quiet", "Reduce motion"],
  ] as const) {
    const wrap = document.createElement("label"),
      input = document.createElement("input");
    input.type = "checkbox";
    input.checked = data[key];
    input.onchange = () => {
      if (key === "focusMode") return switchMode();
      data[key] = input.checked;
      syncAmbience();
      render();
    };
    wrap.append(input, label);
    if (
      key === "quiet" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      input.checked = true;
      input.disabled = true;
      wrap.append(" (enabled by device)");
    }
    el("panel").insertBefore(wrap, el("panel").querySelector("button"));
  }
}
function bootcamp(advanced = false, onward?: () => void) {
  chat.clear();
  clearBenefits();
  const wasMenu = !landing.hidden,
    returning = data.started;
  close();
  if (!game.hidden) capture(run, "pause");
  landing.hidden = game.hidden = true;
  if (audio) syncAmbience();
  training(
    art,
    chime,
    soundDig,
    (passed) => {
      if (advanced) data.advancedSeen ||= passed || !!onward;
      else if (passed) data.graduated = true;
      save(data, profile);
      if (onward) return onward();
      if (returning && wasMenu) showMenu();
      else enterBoard();
    },
    returning,
    advanced,
    !!onward,
  );
}
function fieldBook() {
  const { index } = guild(data.best);
  const soloMaps = data.solo.map((i) => mapName(i)).join(", ");
  const cards = ranks
    .map(
      (rank, i) =>
        `<div class="rankCard ${i === index ? "current" : ""}">${portrait(i)}<div>${rank.name}<small>${rank.prize}</small><small>${i === index ? "Equipped" : i < index ? "Earned" : rank.seals + (rank.seals === 1 ? " seal" : " seals")}</small></div></div>`,
    )
    .join("");
  panel(
    "Skully Bones Guild",
    `<p>Skelly · ${milestone(data.best)}</p><div class="ranks">${cards}</div><p>★ Unassisted · ${soloMaps || "Finish a map without buying a hint."}<br>One rank seal per new chest.<br><small>${maps.length} maps · 25 seals to become Captain</small></p>`,
    {
      Done: close,
      "Treasure Museum": () => harbor.museum(fieldBook),
      "My Ship": () => harbor.ship(fieldBook),
      [data.graduated ? "✓ Replay Bootcamp Beach" : "Bootcamp Beach"]: () =>
        bootcamp(),
      "Advanced Bootcamp": () => bootcamp(true),
    },
  );
}
el("membership").onclick = fieldBook;
el("book").onclick = playtesting ? choose : fieldBook;
const spyglassHelp =
  () => `<div class="spyglassHelp"><p>Tap any square to outline its row and column. Each needs one coin.</p>
  <p>${puzzleFor(run).solution.length === 8 ? "Seven" : puzzleFor(run).solution.length - 1} ${data.focusMode ? "dots" : "skulls"} leave just one possible spot for the coin. Check your own X marks before trusting them.</p>
  <p>Looking costs no hearts. Tap <strong>Done</strong>, then double-tap or left-click an empty square to dig.</p></div>`;

function inspect(t: Tool) {
  close();
  tool = t;
  selected = -1;
  render();
}

// Teach the deduction on a sample row, without consulting the live solution.
function introduceSpyglass() {
  const example = Array.from({ length: 8 }, (_, i) =>
    i === 4
      ? "<span>?</span>"
      : "<span>" + (data.focusMode ? focusArt.seal : art.seal) + "</span>",
  ).join("");
  panel(
    "Brass spyglass unlocked!",
    `<svg class="spyglass" aria-hidden="true" viewBox="0 0 140 78">
      <g transform="rotate(-23 70 39)" stroke="#053349" stroke-width="3" stroke-linejoin="round">
      <path fill="#137697" d="M14 31h55v16H14z"/>
      <path fill="#f4ad26" d="M39 26h52v26H39z"/>
      <path fill="#15748c" d="M68 21h44v36H68z"/>
      <path fill="#ffce43" d="M9 27h10v24H9zM64 19h10v40H64zM102 15h12v48h-12z"/>
      <path stroke="#fff2aa" stroke-linecap="round" d="M44 31h14m21-4h18"/>
      <ellipse cx="114" cy="39" rx="12" ry="24" fill="#ffcd46"/>
      <ellipse cx="115" cy="39" rx="8" ry="19" fill="#21cce8"/>
      <path stroke="white" stroke-linecap="round" d="M114 27l-2 6"/>
      </g></svg>
      ${data.focusMode ? "" : "<p>Clack says, “The sock’s worthless. You earned this from the Guild for opening the chest!”</p>"}
      <div class="sampleLine" role="img" aria-label="Example row. Seven exclusions rule out every square except the fifth.">${example}</div>
      ${spyglassHelp()}
      <small>Find it anytime in Tools → Brass spyglass.</small>`,
    { "Try spyglass": () => inspect("Spyglass"), "Start digging": close },
  );
}

el("tools").onclick = () => {
  if (tool) {
    endTool();
    render();
    chat.reset();
    return;
  }
  if (!guild(data.best).index) {
    panel(
      "Guild tools",
      "<p>Open your first chest and the Guild will give you a brass spyglass, whatever’s inside!</p><p>Use it to check a row and column without digging or spending a heart.</p>",
      { Done: close, "Guild field book": fieldBook },
    );
    return;
  }
  const actions: Record<string, () => void> = {};
  for (const [i, t] of tools.entries()) {
    if (i >= guild(data.best).index) break;
    actions[ranks[i + 1].prize] = () => inspect(t);
  }
  actions.Cancel = close;
  panel(
    "Guild tools",
    "<strong>Brass spyglass guide</strong>" +
      spyglassHelp() +
      (guild(data.best).index >= 2 ? "<p>Chalk traces the island.</p>" : "") +
      (guild(data.best).index >= 3
        ? "<p>Ledger counts unmarked squares.</p>"
        : ""),
    actions,
  );
};
el("undo").onclick = () => {
  endTool();
  const cell = run.undo.at(-1);
  undo(run);
  if (cell !== undefined && !finished(run)) capture(run, "undo", cell);

  render();
};
el("restart").onclick = () => confirmStart(run.level);
el("maps").onclick = choose;
el("settings").onclick = settings;
dialog.oncancel = (e) => {
  const back = dialog.querySelector<HTMLButtonElement>(".portBack");
  if (back) {
    e.preventDefault();
    back.click();
    return;
  }
  if (landing.hidden && finished(run)) {
    e.preventDefault();
    results();
  }
};
// Board focus also moves automatically when maps open. Show the cursor
// only after keyboard navigation, until the next pointer interaction.
document.addEventListener(
  "pointerdown",
  () => {
    document.body.classList.remove("keyboard-nav");
  },
  true,
);
// Test scoring independently of heart limits, including one-star Master wins.
// Leave the last dig to act() so promotions, finds and replay payouts stay in sync.
function testCompletion() {
  panel(
    "Test completion · " + mapName(run.level),
    `<p>${playtesting ? "Playtest only · Campaign unchanged" : "This saves an assisted win to your campaign."}</p>
    <form id="testCompletion">
      <label>Mistakes <input name="mistakes" type="number" min="0" max="999" required value="${run.mistakes}"></label>
      <button type="submit">Complete map</button>
    </form>`,
    { Cancel: close },
  );
  const form = el("testCompletion") as HTMLFormElement;
  const input = form.querySelector("input")!;
  input.select();
  form.onsubmit = (event) => {
    event.preventDefault();
    const puzzle = puzzleFor(run);
    const attempt = fresh(run.level, puzzle);
    attempt.layoutVersion = run.layoutVersion;
    attempt.mistakes = input.valueAsNumber;
    attempt.assisted = true;
    attempt.tokens = puzzle.solution.slice(0, -1);
    close();
    endTool();
    data.run = run = attempt;
    capture(run, "resume");
    act(puzzle.solution.at(-1)!, true);
  };
}

document.onkeydown = (e) => {
  if (
    e.code === "KeyK" &&
    e.altKey &&
    e.shiftKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.repeat &&
    !game.hidden &&
    !dialog.open &&
    !finished(run)
  ) {
    e.preventDefault();
    testCompletion();
    return;
  }
  if (
    ["Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
  )
    document.body.classList.add("keyboard-nav");
  if (
    !game.hidden &&
    !dialog.open &&
    (e.ctrlKey || e.metaKey) &&
    e.key.toLowerCase() === "z"
  ) {
    e.preventDefault();
    el("undo").click();
  }
};
const landing = el("landing");
const game = el("game");
addBeach(landing);
addBeach(game);
addHarbor(game);
const performers = crewActions(skelly, clack);
paceAmbience(game, dialog, performers);
const chat = crewChat(
  game,
  () => run,
  () =>
    !data.focusMode &&
    data.chatter &&
    !game.hidden &&
    !dialog.open &&
    !tool &&
    !finished(run),
);
dialog.addEventListener("close", chat.reset);
function enterBoard(newAttempt = false) {
  capture(run, newAttempt ? "start" : "resume");
  close();
  endTool();
  data.started = true;
  landing.hidden = true;
  const chapter = chapterFor(run.level);
  performers.stage(run.level, guild(data.best).index);
  game.dataset.chapter = chapter.image;
  // Blend only the two adjacent times of day. Replays use the same light.
  const evening = run.level >= 45;
  game.classList.toggle("eveningHarbor", evening);
  const sunset = run.level >= 40;
  const golden = run.level >= 35;
  game.classList.toggle("sunsetHarbor", sunset);
  game.classList.toggle("lateHarbor", run.level >= 30);
  game.classList.toggle("goldHarbor", golden);
  const blend =
    (run.level - (evening ? 44 : sunset ? 39 : golden ? 34 : 29)) / 5;
  game.style.setProperty(
    "--lightBlend",
    String(Math.min(1, Math.max(0, blend))),
  );
  game.style.setProperty(
    "--scene",
    `url("/${evening ? "harbor-sunset" : sunset ? "harbor-gold" : golden ? "harbor-late" : chapter.image}.webp")`,
  );
  el("home").textContent = "☰ " + chapter.name;
  el("home").setAttribute("aria-label", "Main menu · " + chapter.name);
  document.title = "Skully Bones Treasure Adventure · " + chapter.name;
  game.hidden = false;
  if (audio) syncAmbience();
  chat.enter();

  const art = finds[run.level].art;
  if (!data.focusMode && art) new Image().src = "/find" + art.number + ".webp";
  react();
  render();
  if (finished(run)) results();
  else cells.find((c) => c.tabIndex === 0)?.focus({ preventScroll: true });
}
function paintShip(title = false) {
  const fleet = collection(data.best);
  el("mooring").innerHTML = title
    ? ""
    : vessel(fleet, data.decorations, -1, data.shop.equipped);
  el("purse").textContent = balance(fleet.earned, data.shop) + " coins";
  el("purse").title = "Available to spend";
  el("shipProgress").textContent = fleet.next
    ? `Next · ${fleet.next.name} · ${fleet.seals}/${fleet.next.seals}`
    : data.shipName || fleet.hull;
}
document.addEventListener("visibilitychange", () => {
  if (!game.hidden) capture(run, document.hidden ? "pause" : "resume");
});
function showMenu(title = false) {
  if (!game.hidden) capture(run, "pause");
  if (playtesting) {
    const url = new URL(location.href);
    url.searchParams.delete("playtest");
    location.assign(url);
    return;
  }
  chat.clear();
  clearBenefits();
  close();
  game.hidden = true;
  if (audio) syncAmbience();
  const { index, rank } = guild(data.best);

  el("membership").innerHTML = portrait(index) + "Guild book";
  el("membership").setAttribute("aria-label", rank.name + " · Guild book");
  paintShip(title);
  dressDock(landing, index, title);
  landing.hidden = false;
  landing.classList.toggle("intro", title);
  refreshSoundButton();
  const logo = el("logo") as HTMLButtonElement;
  logo.disabled = title;
  logo.setAttribute(
    "aria-label",
    title ? "Skully Bones Treasure Adventure" : "Replay title screen",
  );
  logo.title = title ? "" : "Replay title screen";
  const next = continueLevel();
  el("lastChest").hidden = title || next === run.level;
  el("action").innerHTML = title
    ? "Play"
    : `Continue<small>${chapterFor(next).name} · ${mapName(next)}</small>`;
  el("play").focus({ preventScroll: true });
}
el("logo").onclick = () => {
  showMenu(true);
  chime([392, 494, 587]);
};
el("home").onclick = () => showMenu();
// Preserve the result for review until the next board actually starts.
function continueLevel() {
  return finished(run) && run.lives && run.level < maps.length - 1
    ? run.level + 1
    : run.level;
}
el("lastChest").onclick = () => enterBoard();
el("play").onclick = () => {
  chime([523, 659, 784]);
  if (continueLevel() !== run.level) start(continueLevel());
  else if (data.started) enterBoard();
  else bootcamp();
};
el("tradingPost").onclick = () => harbor.shop(close);
el("myShip").onclick = () => harbor.ship(close);
el("museum").onclick = () => harbor.museum(close);
el("select").onclick = choose;
el("help").onclick = help;
el("options").onclick = settings;
document.body.classList.toggle("quiet", data.quiet);
// Browsers may suspend a fresh context until a gesture. Only schedule the
// title loop once playback is allowed, and reuse it on the first beach.
if (
  !playtesting &&
  !data.focusMode &&
  !data.mute &&
  window.AudioContext &&
  (data.music || data.beachSounds)
) {
  audio = new AudioContext();
  audio.onstatechange = () => {
    if (audio?.state === "running") syncAmbience();
    refreshSoundButton();
  };
  if (audio.state === "running") syncAmbience();
}
titleSound.onclick = () => {
  data.mute = !data.mute && audio?.state === "running";
  if (data.mute) syncAmbience();
  else chime([392, 494, 587]);
  refreshSoundButton();
  save(data, profile);
};
landing.addEventListener(
  "click",
  (event) => {
    if (
      event.target === titleSound ||
      event.target === el("logo") ||
      el("play").contains(event.target as Node)
    )
      return;
    if (
      audio?.state !== "running" ||
      (event.target as Element).closest("button")
    )
      chime([523, 659], 0.18);
  },
  true,
);
if (playtesting) {
  el("book").setAttribute("aria-label", "Playtest maps");
  enterBoard();
} else showMenu(!data.started);
