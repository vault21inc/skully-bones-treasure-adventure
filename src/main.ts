import { approveBenefits, clearBenefits } from "./benefits.ts";
import { bindSquare } from "./gestures.ts";
import { setUniform } from "./uniform.ts";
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
import { finds, updateChest, reveal } from "./treasure.ts";
import { coin } from "./coin.ts";
import {
  coins,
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
import { load, save } from "./save.ts";
const el = (id: string) => document.getElementById(id)!;
const dialog = document.querySelector("dialog")!;
const board = el("board");
const data = load();
let run = data.run;

let tool: Tool | undefined;
let selected = -1;
function endTool() {
  tool = undefined;
  selected = -1;
}
let audio: AudioContext | undefined;
function chime(notes: number[], duration = 0.4) {
  if (data.mute || !window.AudioContext) return;
  audio ??= new AudioContext();
  const ctx = audio;
  if (ctx.state === "suspended") void ctx.resume();
  notes.forEach((frequency, i) => {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain(),
      start = ctx.currentTime + i * 0.11;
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
  miss: '<svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="22" fill="#fff5de" stroke="#8b1526" stroke-width="3"/><path d="M15 15L35 35M35 15L15 35" stroke="#d41128" stroke-width="7" stroke-linecap="round"/></svg>',
  mark: '<svg viewBox="0 0 50 50"><path fill="#2b2430" d="M6 10L11 4 25 20 41 4 46 9 30 25 45 41 39 46 24 30 9 46 4 40 20 25Z"/></svg>',
  seal: '<svg viewBox="0 0 50 50"><path stroke="currentColor" stroke-width="5" stroke-linecap="round" d="M10 33L40 45M10 45L40 33"/><path fill="currentColor" fill-rule="evenodd" d="M19 32V28C0 20 12 3 25 3S50 20 31 28V32Z M13 18a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M27 18a5 5 0 1 0 10 0a5 5 0 1 0 -10 0"/></svg>',
};
const cells = Array.from({ length: 64 }, (_, i) => {
  const cell = document.createElement("button");
  cell.tabIndex = i === 0 ? 0 : -1;
  bindSquare(cell, (dig) => act(i, dig));
  cell.onfocus = () => cells.forEach((c) => (c.tabIndex = c === cell ? 0 : -1));
  cell.onkeydown = (e) => {
    const key = e.key.toLowerCase();
    const next: Record<string, number> = {
      arrowleft: i % 8 ? i - 1 : i,
      arrowright: i % 8 === 7 ? i : i + 1,
      arrowup: Math.max(i - 8, i % 8),
      arrowdown: i < 56 ? i + 8 : i,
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
function render(message = "", found = false) {
  const { level, lives, tokens } = run;
  updateChest(tokens.length, found);
  const { regions } = maps[level];
  document.body.classList.toggle("contrast", data.contrast);
  document.body.classList.toggle("quiet", data.quiet);
  el("maps").textContent = "Map 0" + (level + 1) + " ▾";
  el("lives").innerHTML = Array.from(
    { length: health[maps[level].band].capacity },
    (_, i) =>
      '<span class="' +
      (i < lives ? "full" : "lost") +
      '">' +
      heart +
      "</span>",
  ).join("");
  el("lives").setAttribute(
    "aria-label",
    lives + (lives === 1 ? " heart" : " hearts"),
  );
  el("undo").setAttribute("aria-disabled", String(!run.undo.length));
  const { rank, index } = guild(data.best);
  setUniform(index);
  el("book").textContent = "⚑ " + rank.name;

  el("toolLabel").textContent = tool ? "Done" : "Tools";
  el("tools").setAttribute("aria-pressed", String(!!tool));
  board.classList.toggle("survey", !!tool);
  cells.forEach((cell, i) => {
    const region = regions[i],
      status = state(run, i),
      letter = "ABCDEFGH"[region];
    cell.className =
      "r" +
      region +
      " " +
      status +
      (highlighted(tool, selected, i, regions) ? " lit" : "");
    cell.style.borderLeftWidth =
      i % 8 && regions[i - 1] !== region ? "var(--wall)" : "1px";
    cell.style.borderTopWidth =
      i >= 8 && regions[i - 8] !== region ? "var(--wall)" : "1px";
    if (cell.dataset.state !== status) {
      cell.innerHTML = status === "token" ? coin(i) : art[status];
      cell.dataset.state = status;
    }
    cell.dataset.region = letter;
    cell.setAttribute(
      "aria-label",
      `Row ${(i >> 3) + 1}, column ${(i % 8) + 1}, region ${letter}, ${status === "seal" ? "automatically excluded" : status === "token" ? "gold coin" : status === "miss" ? "miss, already dug" : status === "mark" ? "pencil mark" : status}`,
    );
    cell.setAttribute(
      "aria-disabled",
      String(!tool && ["seal", "token", "miss"].includes(status)),
    );
  });
  const mistakes =
    run.mistakes + (run.mistakes === 1 ? " mistake" : " mistakes");
  let tip = tokens.length + " / 8 found · " + mistakes;
  if (tool) {
    tip =
      selected < 0
        ? tool + " · Pick a square"
        : tool === "Spyglass"
          ? "Row " + (1 + (selected >> 3)) + " · Column " + (1 + (selected % 8))
          : "Island " + "ABCDEFGH"[regions[selected]];
    if (tool === "Ledger" && selected >= 0)
      tip +=
        " · " +
        cells.filter(
          (c) => c.classList.contains("lit") && c.dataset.state === "empty",
        ).length +
        " open";
  }
  el("note").textContent = message || tip;
  save(data);
}
// Each performer keeps their own loop running until their cue. A new dig
// cancels any outstanding cue or return to rest from the previous dig.
function performer(selector: string, duration: number) {
  const actor = document.querySelector<HTMLElement>(selector)!;
  actor.style.setProperty("--dig-reaction", duration + "ms");
  let timer: number | undefined;
  return (rest: string, event?: "found" | "miss", delay = 0) => {
    clearTimeout(timer);
    if (!event) {
      actor.dataset.pose = rest;
      return;
    }
    const start = () => {
      if (actor.dataset.pose === event)
        actor
          .getAnimations()
          .forEach((animation) => (animation.currentTime = 0));
      actor.dataset.pose = event;
      timer = window.setTimeout(() => (actor.dataset.pose = rest), duration);
    };
    if (delay) timer = window.setTimeout(start, delay);
    else start();
  };
}
const skully = performer("#crew .skully", 3500);
const clack = performer("#crew .clack", 3200);
function react(event?: "found" | "miss", before = run.lives) {
  clearBenefits();
  if (finished(run)) {
    const ending = run.lives ? "victory" : "defeat";
    skully(ending);
    clack(ending);
    return;
  }
  const rest = run.lives === 1 ? "worried" : "idle";
  skully(rest, event);
  const delay = 550 + Math.random() * 300;
  clack(rest, event, delay);
  if (event === "found" && health[maps[run.level].band].refill) {
    approveBenefits(
      cells[run.tokens.at(-1)!],
      heart,
      run.lives - before,
      data.quiet || matchMedia("(prefers-reduced-motion: reduce)").matches,
      delay + 900,
    );
  }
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

  let note = "";
  const previous = guild(data.best);
  if (result === "clear") note = "Hold or right-click to erase your X.";
  if (result === "marked") chime([245 + Math.random() * 35]);
  if (result === "miss") {
    chime([196, 125, 82]);
    note = `Miss #${run.mistakes} · ${run.lives} ${run.lives === 1 ? "heart" : "hearts"} left`;
  }
  if (result === "found") {
    chime([2400], 0.045);
    chime([[392, 494, 587, 523, 494, 440, 494, 784][run.tokens.length - 1]]);
    data.gain = record(run, data.best);
    if (run.lives > before)
      note = `+${run.lives - before} ${run.lives - before === 1 ? "heart" : "hearts"} · ${run.mistakes} ${run.mistakes === 1 ? "mistake" : "mistakes"}`;
  }

  render(note, result === "found");
  if (result === "found" || result === "miss") react(result, before);
  if (result === "miss") {
    const boot = document.createElement("span");
    boot.className = "boot";
    boot.textContent = "🥾";
    cells[i].append(boot);
    setTimeout(() => boot.remove(), 650);
  }
  if (result === "found") cells[i].querySelector("svg")?.classList.add("dug");
  if (finished(run)) {
    if (run.lives) chime([523, 659, 784, 1046]);
    results(true, previous.index !== guild(data.best).index);
  }
}
function start(level: number) {
  dialog.close();
  data.run = run = fresh(level);
  enterBoard();
  cells.forEach((c, i) => (c.tabIndex = i === 0 ? 0 : -1));
}
function panel(
  title: string,
  body: string,
  actions: Record<string, () => void>,
) {
  el("title").textContent = title;
  el("panel").innerHTML = body;
  for (const [label, action] of Object.entries(actions)) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = action;
    el("panel").append(b);
  }
  if (!dialog.open) dialog.showModal();
}
const close = () => dialog.close();
function totals() {
  const sum = (a: number, b: number) => a + b;
  return `<p>★ ${data.best.reduce(sum, 0)} / 9 · ${data.best.map((n) => coins[n]).reduce(sum, 0)} coins</p>`;
}
function results(celebrate = false, promoted = false) {
  if (!run.lives) {
    panel(
      "Out of lives!",
      `<div class="bill${celebrate ? " unfold" : ""}" role="img" aria-label="Clack presents a huge invoice. Skelly sits in the paperwork and raises her tiny shovel."><div class="captain-bill"></div><div class="invoice"></div></div><p>Clack’s invoice for three holes in the beach. Payment due in sand.</p>`,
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
    celebrate && health[maps[run.level].band].refill
      ? '<span class="benefitStamp">HEALTH BENEFITS APPROVED</span>'
      : '<span class="verified">VERIFIED</span>';
  const find = finds[run.level];
  const last = run.level === maps.length - 1;
  const { index, rank } = guild(data.best);
  const award = promoted ? "Promoted! " + rank.name : "Verified · " + rank.name;

  panel(
    last ? "Voyage complete!" : "Treasure found!",
    `${reveal(run.level, celebrate, stars === 3)}<b aria-label="${stars} of 3 stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</b> <span>${run.mistakes} ${run.mistakes === 1 ? "mistake" : "mistakes"}</span><p>${find.title}<br>Clack’s ledger · <strong>${find.stamp}</strong></p>+${data.gain} coins · ${benefit}${totals()}<div class="award">${portrait(index)}<div>${award}<small>${promoted ? rank.prize + " unlocked" : milestone(data.best)}</small></div></div>`,
    {
      [last ? "Choose map" : "Next map"]: () =>
        last ? choose() : start(run.level + 1),
      Replay: () => start(run.level),
      "Main menu": () => showMenu(),
    },
  );
}
function choose() {
  const actions: Record<string, () => void> = {};
  data.best.forEach((score, i) => {
    const locked = i > 0 && !data.best[i - 1];
    actions[
      `Map 0${i + 1}   ${locked ? "🔒" : "★".repeat(score) + "☆".repeat(3 - score)}`
    ] = () => {
      if (i === run.level && !finished(run)) enterBoard();
      else if (
        !finished(run) &&
        (run.tokens.length || run.marks.length || run.mistakes)
      )
        confirmStart(i);
      else start(i);
    };
  });
  actions.Back = () => (landing.hidden && finished(run) ? results() : close());
  panel("Biscuit Beach", totals(), actions);
  el("panel")
    .querySelectorAll("button")
    .forEach((b) => (b.disabled = b.textContent.includes("🔒")));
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
function help() {
  panel(
    "How to Play",
    `<p>Skelly hunts treasure for the Skully Bones Guild. Clack certifies her finds.</p><p>Find eight treasures. One per row, column and colored island. They can’t touch, even at corners.</p><p><strong>Tap or click</strong> an empty square to dig. A miss costs one heart and leaves a locked red circled X. Skulls rule out squares automatically.</p><p><strong>Hold or right-click</strong> to add or erase a pencil X for free. Erase it before digging. Undo only changes pencil marks.</p><p>Start small. A one-square island must hide a coin. On Easy maps every find refills your hearts. Mistakes still count.</p><p>0 mistakes · ★★★ · 100 coins<br>1–2 mistakes · ★★ · 60 coins<br>3+ mistakes · ★ · 30 coins</p><p>Arrow keys move · X marks · Enter digs · Ctrl/⌘ Z undoes.</p>`,
    { Done: close, "Bootcamp Beach": bootcamp },
  );
}
function settings() {
  panel("Settings", "", {
    Done: close,
    "How to Play": help,
    "Guild field book": fieldBook,
    ...(landing.hidden ? { "Main menu": () => showMenu() } : {}),
  });
  for (const [key, label] of [
    ["mute", "Mute sounds"],
    ["contrast", "High contrast & region letters"],
    ["quiet", "Reduce motion"],
  ] as const) {
    const wrap = document.createElement("label"),
      input = document.createElement("input");
    input.type = "checkbox";
    input.checked = data[key];
    input.onchange = () => {
      data[key] = input.checked;
      render();
    };
    wrap.append(input, label);
    el("panel").insertBefore(wrap, el("panel").querySelector("button"));
  }
}
function bootcamp() {
  clearBenefits();
  const wasMenu = !landing.hidden,
    returning = data.started;
  close();
  landing.hidden = game.hidden = true;
  training(
    art,
    chime,
    (passed) => {
      if (passed) data.graduated = true;
      save(data);
      if (returning && wasMenu) showMenu();
      else enterBoard();
    },
    returning,
  );
}
function fieldBook() {
  const { index } = guild(data.best);
  const cards = ranks
    .map(
      (rank, i) =>
        `<div class="rankCard ${i === index ? "current" : ""}">${portrait(i)}<div>${rank.name}<small>${rank.prize}</small><small>${i === index ? "Equipped" : i < index ? "Earned" : rank.seals + (rank.seals === 1 ? " seal" : " seals")}</small></div></div>`,
    )
    .join("");
  panel(
    "Skully Bones Guild",
    `<p>Skelly · ${milestone(data.best)}</p><div class="ranks">${cards}</div><p>One seal per new chest.<br><small>3 maps now · More ranks on future voyages</small></p>`,
    {
      Done: close,
      [data.graduated ? "✓ Replay Bootcamp Beach" : "Bootcamp Beach"]: bootcamp,
    },
  );
}
el("membership").onclick = el("book").onclick = fieldBook;
el("tools").onclick = () => {
  if (tool) {
    endTool();
    render();
    return;
  }
  if (!guild(data.best).index) {
    panel(
      "Guild tools",
      "<p>Open your first chest to unlock the brass spyglass.</p><p>Tap to dig. Hold or right-click to pencil in an X for free.</p>",
      { Done: close, "Guild field book": fieldBook },
    );
    return;
  }
  const actions: Record<string, () => void> = {};
  for (const [i, t] of tools.entries()) {
    if (i >= guild(data.best).index) break;
    actions[ranks[i + 1].prize] = () => {
      close();

      tool = t;
      render();
    };
  }
  actions.Cancel = close;
  panel(
    "Guild tools",
    "<p>Pick a tool, then tap squares to inspect them safely. Done returns to digging.</p><p>Spyglass traces the row and column.</p>" +
      (guild(data.best).index >= 2 ? "<p>Chalk traces the island.</p>" : "") +
      (guild(data.best).index >= 3
        ? "<p>Ledger counts unmarked squares.</p>"
        : ""),
    actions,
  );
};
el("undo").onclick = () => {
  endTool();
  undo(run);

  render();
};
el("restart").onclick = () => confirmStart(run.level);
el("maps").onclick = choose;
el("settings").onclick = settings;
dialog.oncancel = (e) => {
  if (landing.hidden && finished(run)) {
    e.preventDefault();
    results();
  }
};
document.onkeydown = (e) => {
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
function enterBoard() {
  close();
  endTool();
  data.started = true;
  landing.hidden = true;
  game.hidden = false;

  new Image().src = "/find" + (run.level + 1) + ".webp";
  react();
  render();
  if (finished(run)) results();
  else cells.find((c) => c.tabIndex === 0)?.focus({ preventScroll: true });
}
function showMenu(title = false) {
  clearBenefits();
  close();
  game.hidden = true;
  const { index, rank } = guild(data.best);
  setUniform(index);
  el("membership").innerHTML =
    portrait(index) + "<span>" + rank.name + " · Guild book</span>";
  landing.hidden = false;
  landing.classList.toggle("intro", title);
  const logo = el("logo") as HTMLButtonElement;
  logo.disabled = title;
  logo.setAttribute(
    "aria-label",
    title ? "Skully Bones Treasure Adventure" : "Replay title screen",
  );
  logo.title = title ? "" : "Replay title screen";
  el("action").innerHTML = title
    ? "Play"
    : `Continue<small>Biscuit Beach · Map 0${run.level + 1}</small>`;
  el("play").focus({ preventScroll: true });
}
el("logo").onclick = () => {
  showMenu(true);
  chime([392, 494, 587]);
};
el("home").onclick = () => showMenu();
el("play").onclick = () => {
  chime([523, 659, 784]);
  if (data.started) enterBoard();
  else bootcamp();
};
el("select").onclick = choose;
el("help").onclick = help;
el("options").onclick = settings;
document.body.classList.toggle("quiet", data.quiet);
showMenu(!data.started);
