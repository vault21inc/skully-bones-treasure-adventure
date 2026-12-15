import { fresh } from "./game.ts";
const initial = {
  started: false,
  run: fresh(),
  best: [0, 0, 0],
  gain: 0,
  mute: false,
  contrast: false,
  quiet: false,
  graduated: false,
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
    // Existing saves predate the title screen.
    if (raw) {
      const data = { ...initial, started: true, ...JSON.parse(raw) };
      // Earlier versions saved lives but not the coordinates of failed digs.
      data.run.misses ??= [];
      // Before recovery, every missing heart represented one mistake. Some
      // older saves tracked lost hearts without the corresponding squares.
      data.run.mistakes ??= Math.max(
        data.run.misses.length,
        3 - data.run.lives,
      );
      return data;
    }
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
