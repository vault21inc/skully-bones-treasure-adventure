import type { Move } from "./voyage.ts";

type Point = { x: number; y: number };
type Stroke = Point & {
  start: number;
  pressedAt: number;
  mode?: "mark" | "erase";
};
const doubleTapMs = 300;
const holdMs = 480;

// The view owns the timer and coordinate space. Keeping this interpreter
// independent of native events lets sparse swipes and cancellations be tested.
export function boardTouch(
  read: (cell: number) => string,
  act: (move: Move) => void,
  highlight: (cell?: number) => void,
  schedule: (callback: () => void, ms: number) => () => void,
) {
  let side = 0;
  let count = 0;
  let stroke: Stroke | undefined;
  let pending:
    | { cell: number; releasedAt: number; cancel: () => void }
    | undefined;

  function cellAt({ x, y }: Point) {
    if (x < 0 || y < 0 || x >= side || y >= side) return -1;
    return (
      Math.floor((y * count) / side) * count + Math.floor((x * count) / side)
    );
  }
  function clear() {
    pending?.cancel();
    pending = undefined;
    highlight();
  }
  function commit() {
    if (!pending) return;
    const { cell } = pending;
    clear();
    act({ type: "mark", cells: [cell] });
  }
  function interrupt() {
    stroke = undefined;
    commit();
  }
  function move(point: Point) {
    if (!stroke) return;
    const dx = point.x - stroke.x,
      dy = point.y - stroke.y;
    const distance = Math.hypot(dx, dy);
    const cells: number[] = [];
    if (!stroke.mode) {
      if (distance <= 10) return;
      commit();
      const from = read(stroke.start);
      if (from !== "empty" && from !== "mark") {
        stroke = undefined;
        return;
      }
      stroke.mode = from === "empty" ? "mark" : "erase";
      cells.push(stroke.start);
    }
    const steps = Math.ceil(distance / Math.max(1, side / count / 3));
    for (let n = 1; n <= steps; n++) {
      const cell = cellAt({
        x: stroke.x + (dx * n) / steps,
        y: stroke.y + (dy * n) / steps,
      });
      if (cell >= 0 && cells.at(-1) !== cell) cells.push(cell);
    }
    stroke.x = point.x;
    stroke.y = point.y;
    if (cells.length) act({ type: stroke.mode, cells });
  }
  return {
    resize(width: number, size: number) {
      if (side !== width || count !== size) interrupt();
      side = width;
      count = size;
    },
    start(point: Point, pressedAt: number) {
      const start = cellAt(point);
      // Measure release to press using native timestamps. Do not let the
      // single-tap timer turn a valid second press into an X under the finger.
      if (
        pending?.cell === start &&
        pressedAt - pending.releasedAt <= doubleTapMs
      )
        pending.cancel();
      else commit();
      stroke = start < 0 ? undefined : { ...point, start, pressedAt };
    },
    move,
    end(point: Point, releasedAt: number) {
      move(point);
      const tap = stroke;
      stroke = undefined;
      if (!tap || tap.mode) return;
      const cell = tap.start;
      const from = read(cell);
      if (from === "mark") act({ type: "erase", cells: [cell] });
      else if (from === "empty") {
        if (pending?.cell === cell) {
          if (releasedAt - tap.pressedAt >= holdMs) return commit();
          clear();
          act({ type: "dig", cell });
        } else {
          highlight(cell);
          pending = { cell, releasedAt, cancel: schedule(commit, doubleTapMs) };
        }
      }
    },
    interrupt,
    dispose() {
      pending?.cancel();
      pending = undefined;
      stroke = undefined;
    },
  };
}
