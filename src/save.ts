import { fresh } from "./game.ts";
const initial = {
  run: fresh(),
  best: [0, 0, 0],
  gain: 0,
  mute: false,
  contrast: false,
  quiet: false,
  guide: true,
};
// A complete guest save is tiny. Commit it synchronously before the next input
// or navigation. Bump this key if the bundled puzzle layouts change.
const key = "skully-biscuit-v1";
function warn() {
  document.querySelector("#warning")!.textContent =
    "Saving unavailable. Keep this tab open.";
}
export function load(): typeof initial {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    warn();
  }
  return initial;
}
export function save(data: typeof initial) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    warn();
  }
}
