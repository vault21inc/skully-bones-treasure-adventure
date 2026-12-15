import { coin } from "./coin.ts";
import {
  coins,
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
let digging = false;
let audio: AudioContext | undefined;
function chime(notes: number[]) {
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
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
    tone.connect(gain).connect(ctx.destination);
    tone.start(start);
    tone.stop(start + 0.41);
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
  cell.onclick = () => act(i, digging);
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
function render(message = "") {
  const { level, lives, tokens } = run;
  const { regions } = maps[level];
  document.body.classList.toggle("contrast", data.contrast);
  document.body.classList.toggle("quiet", data.quiet);
  el("maps").textContent = "Map 0" + (level + 1) + " ▾";
  el("lives").innerHTML = [0, 1, 2]
    .map(
      (i) =>
        '<span class="' +
        (i < lives ? "full" : "lost") +
        '">' +
        heart +
        "</span>",
    )
    .join("");
  el("lives").setAttribute("aria-label", lives + " lives");
  el("undo").setAttribute("aria-disabled", String(!run.undo.length));
  el("mark").setAttribute("aria-pressed", String(!digging));
  el("dig").setAttribute("aria-pressed", String(digging));
  board.classList.toggle("digging", digging);
  const guide = data.guide && !level && !data.best[0] && tokens.length === 0;
  cells.forEach((cell, i) => {
    const region = regions[i],
      status = state(run, i),
      letter = "ABCDEFGH"[region];
    cell.className =
      "r" + region + " " + status + (guide && i === 53 ? " hint" : "");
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
      `Row ${(i >> 3) + 1}, column ${(i % 8) + 1}, region ${letter}, ${status === "seal" ? "automatically excluded" : status === "token" ? "gold coin" : status}`,
    );
    cell.setAttribute(
      "aria-disabled",
      String(["seal", "token"].includes(status)),
    );
  });
  const tip =
    guide && run.marks.includes(53)
      ? "Use Mark to erase the X inside the ring."
      : digging
        ? guide
          ? "Tap the ringed square to dig!"
          : "Pick one empty square to dig."
        : guide
          ? "Tap Dig, then the island with just one square."
          : data.guide && !level && tokens.length === 1 && !data.best[0]
            ? "Check the bottom left. One spot left in that island!"
            : `${tokens.length} / 8 found · ${lives} ${lives === 1 ? "life" : "lives"} left`;
  el("note").textContent = message || tip;
  save(data);
}
function act(i: number, dig: boolean) {
  const result = play(run, i, dig);
  if (result === "locked") return;
  digging = false;
  let note = "";
  if (result === "clear") note = "Erase the X with Mark before digging.";
  if (result === "marked") chime([245 + Math.random() * 35]);
  if (result === "miss") {
    chime([196, 125, 82]);
    note = `Just a boot! ${run.lives} ${run.lives === 1 ? "life" : "lives"} left.`;
    const boot = document.createElement("span");
    boot.className = "boot";
    boot.textContent = "🥾";
    cells[i].append(boot);
    setTimeout(() => boot.remove(), 650);
  }
  if (result === "found") {
    chime([[392, 494, 587, 523, 494, 440, 494, 784][run.tokens.length - 1]]);
    data.gain = record(run, data.best);
  }
  render(note);
  if (finished(run)) {
    if (run.lives) chime([523, 659, 784, 1046]);
    results();
  }
}
function start(level: number) {
  dialog.close();
  data.run = run = fresh(level);
  digging = false;
  render();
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
function results() {
  if (!run.lives) {
    panel(
      "Out of lives!",
      "<b>🧾</b><p>Clack’s invoice for three holes in the beach. Payment due in sand.</p>",
      { "Try again": () => start(run.level), Maps: choose },
    );
    return;
  }
  const jokes = [
    "A damp left sock! Clack stamps it “LEFT”.",
    "The other sock! Also left.",
    "A spare left foot. Finally, a customer!",
  ];
  const last = run.level === 2;
  const find = ["🧦", "🧦", "🦶"][run.level];
  panel(
    last ? "Voyage complete!" : "Treasure found!",
    `<b>${"★".repeat(run.lives)}${"☆".repeat(3 - run.lives)}</b><div class="prize">${find}</div><p>${jokes[run.level]}</p>+${data.gain} coins this run${totals()}`,
    {
      [last ? "Choose map" : "Next map"]: () =>
        last ? choose() : start(run.level + 1),
      Replay: () => start(run.level),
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
      if (i === run.level && !finished(run)) close();
      else if (
        !finished(run) &&
        (run.tokens.length || run.marks.length || run.lives < 3)
      )
        confirmStart(i);
      else start(i);
    };
  });
  actions.Back = () => (finished(run) ? results() : close());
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
function settings() {
  panel(
    "Ship’s rules",
    `<p>Find eight treasures. One per row, column and colored island. They can’t touch, even at corners.</p><p><strong>Mark</strong> toggles an X. <strong>Dig</strong> tries one square. A miss costs a heart. Skull marks are automatic. Undo only changes your X marks.</p><p>Arrow keys move · X marks · Enter digs · Ctrl/⌘ Z undoes.</p>`,
    { Done: close },
  );
  for (const [key, label] of [
    ["mute", "Mute sounds"],
    ["contrast", "High contrast & region letters"],
    ["quiet", "Reduce motion"],
    ["guide", "First map guidance"],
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
el("dig").onclick = () => {
  digging = true;
  render();
};
el("mark").onclick = () => {
  digging = false;
  render();
};
el("undo").onclick = () => {
  undo(run);
  digging = false;
  render();
};
el("restart").onclick = () => confirmStart(run.level);
el("maps").onclick = choose;
el("settings").onclick = settings;
dialog.oncancel = (e) => {
  if (finished(run)) {
    e.preventDefault();
    results();
  }
};
document.onkeydown = (e) => {
  if (!dialog.open && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    el("undo").click();
  }
};
render();
if (finished(run)) results();
