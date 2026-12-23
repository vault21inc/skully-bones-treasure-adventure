// Only an empty square can become a dig. Highlight the first tap immediately,
// but keep it out of saves, undo, audio and replay until we know it's an X.
const doubleTapMs = 300;
let pending:
  | {
      cell: HTMLButtonElement;
      pointerType: string;
      timer: number;
      mark: () => void;
    }
  | undefined;

function takeTap() {
  const tap = pending;
  if (tap) {
    pending = undefined;
    clearTimeout(tap.timer);
    delete tap.cell.dataset.tapped;
  }
  return tap;
}

function commitTap() {
  const tap = takeTap();
  if (tap?.cell.isConnected && tap.cell.dataset.state === "empty") tap.mark();
}

// A different square, Undo or a menu must see every preceding tap in order.
document.addEventListener(
  "pointerdown",
  (e) => {
    if (
      pending &&
      (e.target !== pending.cell || e.pointerType !== pending.pointerType)
    )
      commitTap();
  },
  true,
);
document.addEventListener("keydown", commitTap, true);
document.addEventListener("visibilitychange", commitTap);
window.addEventListener("pagehide", commitTap);

/** Choose one operation for the entire stroke, so crossing an existing X
 * never toggles it by accident. Mouse users can still hold to start a stroke. */
export function bindSquare(
  cell: HTMLButtonElement,
  index: number,
  act: (index: number, dig: boolean) => void,
) {
  cell.dataset.index = String(index);
  let consumed = false;
  let touch = false;

  cell.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    touch = e.pointerType !== "mouse";
    if (e.button !== 0) return;
    consumed = false;
    cell.setPointerCapture(e.pointerId);
    const grid = cell.parentElement!;
    let x = e.clientX,
      y = e.clientY;
    let mode: string | undefined;
    let spacing = 1;
    const visited = new Set([index]);
    const startStroke = () => {
      consumed = true;
      if (!cell.isConnected || !cell.getClientRects().length) return;
      commitTap();
      const state = cell.dataset.state;
      if (
        !grid.classList.contains("survey") &&
        (state === "empty" || state === "mark")
      ) {
        mode = state;
        spacing = Math.max(1, cell.getBoundingClientRect().width / 3);
        act(index, false);
      } else if (!touch) {
        act(index, false);
      }
    };
    const timer = touch ? undefined : window.setTimeout(startStroke, 480);

    // A second finger can rest on the board before native zoom cancels the pointer.
    const cancel = (other: PointerEvent) => {
      if (other.pointerType !== "touch" || other.pointerId === e.pointerId)
        return;
      consumed = true;
      mode = undefined;
      clearTimeout(timer);
    };
    document.addEventListener("pointerdown", cancel, true);
    const move = (event: PointerEvent) => {
      if (event.pointerId !== e.pointerId) return;
      const dx = event.clientX - x,
        dy = event.clientY - y;
      const distance = Math.hypot(dx, dy);
      if (!mode) {
        if (consumed || distance <= 10) return;
        clearTimeout(timer);
        consumed = true;
        if (touch) startStroke();
        if (!mode) return;
      }
      // Sample between sparse events so quick swipes don't leave gaps.
      const steps = Math.ceil(distance / spacing);
      for (let n = 1; n <= steps; n++) {
        const target = document
          .elementFromPoint(x + (dx * n) / steps, y + (dy * n) / steps)
          ?.closest("button");
        if (target?.parentElement !== grid || target.dataset.state !== mode)
          continue;
        const i = Number(target.dataset.index);
        if (visited.has(i)) continue;
        visited.add(i);
        act(i, false);
      }
      x = event.clientX;
      y = event.clientY;
    };
    const end = (event: PointerEvent) => {
      if (event.pointerId !== e.pointerId) return;
      if (event.type === "pointerup") move(event);
      else consumed = true;
      clearTimeout(timer);
      document.removeEventListener("pointerdown", cancel, true);
      cell.onpointermove =
        cell.onpointerup =
        cell.onpointercancel =
        cell.onlostpointercapture =
          null;
      if (!touch || consumed) return;
      const state = cell.dataset.state;
      if (grid.classList.contains("survey") || state !== "empty") {
        // Inspect tools and practice skulls with one tap. Erase Xs immediately.
        act(index, state !== "mark");
      } else if (pending?.cell === cell) {
        takeTap();
        act(index, true);
      } else {
        cell.dataset.tapped = "";
        pending = {
          cell,
          pointerType: e.pointerType,
          timer: window.setTimeout(commitTap, doubleTapMs),
          mark: () => act(index, false),
        };
      }
    };
    cell.onpointermove = move;
    cell.onpointerup = cell.onpointercancel = cell.onlostpointercapture = end;
  };
  cell.oncontextmenu = (e) => {
    e.preventDefault();
    if (touch) return;
    consumed = true;
    act(index, false);
  };
  cell.onclick = (e) => {
    // Touch was handled on release. Keep mouse clicks and keyboard activation.
    if (!e.detail || (!touch && !consumed)) act(index, true);
  };
}
